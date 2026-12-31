import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import { DifficultyId, TOTAL_ALTITUDE_METERS } from './types';

// Validation constants mirrored verbatim from firebase-blueprint.json
export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 12;
const MAX_SCORE = 10_000_000;
const MAX_ELAPSED_SECONDS = 3600;
const MAX_METEORS_SMASHED = 5000;
const VALID_DIFFICULTIES: readonly DifficultyId[] = ['easy', 'normal', 'hard', 'impossible'];

export interface AuthUser {
  uid: string;
  username: string; // uid alias for UI key consistency
  nickname: string;
  email: string;
}

export interface RankingEntry {
  id: string;
  uid: string;
  username: string;
  nickname: string;
  difficulty: DifficultyId;
  score: number;
  cleared: boolean;
  altitude: number;
  elapsedSeconds: number;
  meteorsSmashed: number;
}

function sanitizeNickname(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, NICKNAME_MAX);
  if (cleaned.length >= NICKNAME_MIN) return cleaned;
  return '코알라';
}

function validateNickname(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < NICKNAME_MIN || trimmed.length > NICKNAME_MAX) {
    return `닉네임은 ${NICKNAME_MIN}~${NICKNAME_MAX}자로 입력해 주세요.`;
  }
  return null;
}

function deriveDefaultNickname(fbUser: User): string {
  if (fbUser.displayName && fbUser.displayName.trim().length >= NICKNAME_MIN) {
    return sanitizeNickname(fbUser.displayName);
  }
  if (fbUser.email) {
    const prefix = fbUser.email.split('@')[0] || '코알라';
    return sanitizeNickname(prefix);
  }
  return '코알라';
}

export function subscribeToAuth(
  onReady: (user: AuthUser | null) => void
): () => void {
  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      onReady(null);
      return;
    }
    try {
      const profile = await ensureUserProfile(fbUser);
      onReady(profile);
    } catch {
      onReady({
        uid: fbUser.uid,
        username: fbUser.uid,
        nickname: deriveDefaultNickname(fbUser),
        email: fbUser.email ?? '',
      });
    }
  });
}

async function ensureUserProfile(fbUser: User): Promise<AuthUser> {
  const userPath = `users/${fbUser.uid}`;
  const userRef = doc(db, 'users', fbUser.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (snap.exists()) {
    const data = snap.data();
    return {
      uid: fbUser.uid,
      username: fbUser.uid,
      nickname: sanitizeNickname(String(data.nickname ?? deriveDefaultNickname(fbUser))),
      email: String(data.email ?? fbUser.email ?? ''),
    };
  }

  const nickname = deriveDefaultNickname(fbUser);
  const email = (fbUser.email ?? '').slice(0, 254);

  if (fbUser.emailVerified && email.length >= 3) {
    try {
      await setDoc(userRef, {
        uid: fbUser.uid,
        nickname,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  }

  return {
    uid: fbUser.uid,
    username: fbUser.uid,
    nickname,
    email,
  };
}

export async function signInWithGoogle(): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
  let fbUser: User;
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    fbUser = credential.user;
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    console.error('Google Sign-In error:', code, err);
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { ok: false, error: '로그인이 취소되었습니다.' };
    }
    if (code === 'auth/popup-blocked') {
      return { ok: false, error: '브라우저 팝업 차단을 해제하고 다시 시도해 주세요.' };
    }
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      return {
        ok: false,
        error: `Firebase 승인된 도메인에 '${host}'가 등록되지 않았습니다. (auth/unauthorized-domain)`,
      };
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        ok: false,
        error: 'Firebase 콘솔에서 Google 로그인 제공업체를 활성화해 주세요. (auth/operation-not-allowed)',
      };
    }
    if (code === 'auth/network-request-failed') {
      return { ok: false, error: '네트워크 연결을 확인한 뒤 다시 시도해 주세요. (auth/network-request-failed)' };
    }
    const suffix = code ? ` (${code})` : '';
    return {
      ok: false,
      error: `Google 로그인 중 문제가 발생했습니다.${suffix} 다시 시도해 주세요.`,
    };
  }

  try {
    const profile = await ensureUserProfile(fbUser);
    return { ok: true, user: profile };
  } catch (err) {
    console.error('Profile sync fallback after Google Sign-In:', err);
    return {
      ok: true,
      user: {
        uid: fbUser.uid,
        username: fbUser.uid,
        nickname: deriveDefaultNickname(fbUser),
        email: fbUser.email ?? '',
      },
    };
  }
}

export async function updateUserNickname(
  user: AuthUser,
  rawNickname: string
): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
  const errMsg = validateNickname(rawNickname);
  if (errMsg) return { ok: false, error: errMsg };
  const nickname = rawNickname.trim();

  const userPath = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      nickname,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  // Sync updated nickname onto any existing public ranking records for this user
  for (const diff of VALID_DIFFICULTIES) {
    const rankId = `${user.uid}_${diff}`;
    const rankRef = doc(db, 'rankings', rankId);
    try {
      const existing = await getDoc(rankRef);
      if (existing.exists()) {
        await updateDoc(rankRef, {
          nickname,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // non-fatal sync miss for unplayed difficulty
    }
  }

  return {
    ok: true,
    user: { ...user, nickname },
  };
}

export async function logoutAccount(): Promise<void> {
  await signOut(auth);
}

export interface RecordRunPayload {
  user: AuthUser;
  difficulty: DifficultyId;
  score: number;
  cleared: boolean;
  altitude: number;
  elapsedSeconds: number;
  meteorsSmashed: number;
}

export async function recordRankingEntry(payload: RecordRunPayload): Promise<{
  saved: boolean;
  isNewPersonalBest: boolean;
}> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    return { saved: false, isNewPersonalBest: false };
  }

  const difficulty = VALID_DIFFICULTIES.includes(payload.difficulty)
    ? payload.difficulty
    : 'normal';
  const score = Math.max(0, Math.min(MAX_SCORE, Math.floor(payload.score)));
  const altitude = Math.max(0, Math.min(TOTAL_ALTITUDE_METERS, Math.round(payload.altitude)));
  const elapsedSeconds = Math.max(0, Math.min(MAX_ELAPSED_SECONDS, Number(payload.elapsedSeconds.toFixed(2))));
  const meteorsSmashed = Math.max(0, Math.min(MAX_METEORS_SMASHED, Math.floor(payload.meteorsSmashed)));
  const nickname = sanitizeNickname(payload.user.nickname);

  const rankId = `${payload.user.uid}_${difficulty}`;
  const path = `rankings/${rankId}`;
  const rankRef = doc(db, 'rankings', rankId);

  let existingSnap;
  try {
    existingSnap = await getDoc(rankRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(rankRef, {
        uid: payload.user.uid,
        nickname,
        difficulty,
        score,
        cleared: Boolean(payload.cleared),
        altitude,
        elapsedSeconds,
        meteorsSmashed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { saved: true, isNewPersonalBest: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const currentBest = Number(existingSnap.data().score ?? 0);
  if (score <= currentBest) {
    return { saved: true, isNewPersonalBest: false };
  }

  try {
    await updateDoc(rankRef, {
      nickname,
      score,
      cleared: Boolean(payload.cleared),
      altitude,
      elapsedSeconds,
      meteorsSmashed,
      updatedAt: serverTimestamp(),
    });
    return { saved: true, isNewPersonalBest: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function compareRankings(a: RankingEntry, b: RankingEntry): number {
  if (b.score !== a.score) return b.score - a.score;
  if (a.cleared !== b.cleared) return a.cleared ? -1 : 1;
  return a.elapsedSeconds - b.elapsedSeconds;
}

export function subscribeRankings(
  difficulty: DifficultyId,
  onData: (entries: RankingEntry[]) => void,
  onError: (err: unknown) => void
): () => void {
  const path = 'rankings';
  const q = query(
    collection(db, path),
    where('difficulty', '==', difficulty),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: RankingEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: String(data.uid ?? ''),
          username: String(data.uid ?? ''),
          nickname: sanitizeNickname(String(data.nickname ?? '코알라')),
          difficulty: VALID_DIFFICULTIES.includes(data.difficulty as DifficultyId)
            ? (data.difficulty as DifficultyId)
            : difficulty,
          score: Math.max(0, Math.floor(Number(data.score ?? 0))),
          cleared: Boolean(data.cleared),
          altitude: Math.max(0, Math.round(Number(data.altitude ?? 0))),
          elapsedSeconds: Math.max(0, Number(data.elapsedSeconds ?? 0)),
          meteorsSmashed: Math.max(0, Math.floor(Number(data.meteorsSmashed ?? 0))),
        };
      });
      items.sort(compareRankings);
      onData(items.slice(0, 30));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function getBestScoreForUser(
  uid: string,
  difficulty: DifficultyId
): Promise<number> {
  const rankId = `${uid}_${difficulty}`;
  const path = `rankings/${rankId}`;
  try {
    const snap = await getDoc(doc(db, 'rankings', rankId));
    if (!snap.exists()) return 0;
    return Math.max(0, Math.floor(Number(snap.data().score ?? 0)));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchUserBestScores(uid: string): Promise<Record<DifficultyId, number>> {
  const result: Record<DifficultyId, number> = {
    easy: 0,
    normal: 0,
    hard: 0,
    impossible: 0,
  };
  try {
    const snaps = await Promise.all(
      VALID_DIFFICULTIES.map((diff) => getDoc(doc(db, 'rankings', `${uid}_${diff}`)))
    );
    VALID_DIFFICULTIES.forEach((diff, idx) => {
      const snap = snaps[idx];
      if (snap.exists()) {
        result[diff] = Math.max(0, Math.floor(Number(snap.data().score ?? 0)));
      }
    });
    return result;
  } catch {
    return result;
  }
}
