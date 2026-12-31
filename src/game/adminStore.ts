import {
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../firebase';

export const ANNOUNCEMENT_MAX = 120;
export const MAINTENANCE_MSG_MAX = 140;
export const SECRET_CODE_MIN = 4;
export const SECRET_CODE_MAX = 32;

export interface GameLiveConfig {
  announcement: string;
  announcementEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  scoreMultiplier: number;
  speedMultiplier: number;
}

export const DEFAULT_LIVE_CONFIG: GameLiveConfig = {
  announcement: '',
  announcementEnabled: false,
  maintenanceMode: false,
  maintenanceMessage: '현재 게임 점검 중입니다. 잠시 후 다시 접속해 주세요.',
  scoreMultiplier: 1.0,
  speedMultiplier: 1.0,
};

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function normalizeLiveConfig(data: Partial<GameLiveConfig> | undefined): GameLiveConfig {
  if (!data) return { ...DEFAULT_LIVE_CONFIG };
  return {
    announcement: String(data.announcement ?? '').slice(0, ANNOUNCEMENT_MAX),
    announcementEnabled: Boolean(data.announcementEnabled),
    maintenanceMode: Boolean(data.maintenanceMode),
    maintenanceMessage: String(
      data.maintenanceMessage ?? DEFAULT_LIVE_CONFIG.maintenanceMessage
    ).slice(0, MAINTENANCE_MSG_MAX),
    scoreMultiplier: clamp(Number(data.scoreMultiplier ?? 1.0), 0.5, 3.0),
    speedMultiplier: clamp(Number(data.speedMultiplier ?? 1.0), 0.7, 1.4),
  };
}

export function subscribeLiveGameConfig(
  onData: (config: GameLiveConfig) => void
): () => void {
  const ref = doc(db, 'game_config', 'live');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData({ ...DEFAULT_LIVE_CONFIG });
        return;
      }
      onData(normalizeLiveConfig(snap.data() as Partial<GameLiveConfig>));
    },
    () => {
      onData({ ...DEFAULT_LIVE_CONFIG });
    }
  );
}

export async function saveLiveGameConfig(config: GameLiveConfig): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('제작자 로그인이 필요합니다.');

  const payload = {
    announcement: config.announcement.trim().slice(0, ANNOUNCEMENT_MAX),
    announcementEnabled: Boolean(config.announcementEnabled),
    maintenanceMode: Boolean(config.maintenanceMode),
    maintenanceMessage: (config.maintenanceMessage.trim() || DEFAULT_LIVE_CONFIG.maintenanceMessage).slice(
      0,
      MAINTENANCE_MSG_MAX
    ),
    scoreMultiplier: Number(clamp(config.scoreMultiplier, 0.5, 3.0).toFixed(2)),
    speedMultiplier: Number(clamp(config.speedMultiplier, 0.7, 1.4).toFixed(2)),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  try {
    await setDoc(doc(db, 'game_config', 'live'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'game_config/live');
  }
}

export async function deleteRankingEntryByAdmin(rankingId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rankings', rankingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rankings/${rankingId}`);
  }
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSaltHex(): string {
  const buf = new Uint8Array(16);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return bytesToHex(new Uint8Array(digest));
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export type CreatorAccessStatus =
  | 'unauthenticated'
  | 'unauthorized'
  | 'needs_setup'
  | 'configured';

export async function checkCreatorSecretStatus(): Promise<CreatorAccessStatus> {
  if (!auth.currentUser) return 'unauthenticated';
  try {
    const snap = await getDoc(doc(db, 'creator_config', 'secret'));
    return snap.exists() ? 'configured' : 'needs_setup';
  } catch {
    return 'unauthorized';
  }
}

export async function saveCreatorSecretCode(rawCode: string): Promise<{ ok: boolean; error?: string }> {
  const uid = auth.currentUser?.uid;
  if (!uid) return { ok: false, error: '로그인이 필요합니다.' };

  const code = rawCode.trim();
  if (code.length < SECRET_CODE_MIN || code.length > SECRET_CODE_MAX) {
    return {
      ok: false,
      error: `비밀코드는 ${SECRET_CODE_MIN}~${SECRET_CODE_MAX}자로 설정해 주세요.`,
    };
  }

  const salt = generateSaltHex();
  const codeHash = await sha256Hex(`${salt}:${code}`);

  try {
    await setDoc(doc(db, 'creator_config', 'secret'), {
      salt,
      codeHash,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: '비밀코드 저장 권한이 없습니다.' };
  }
}

export async function verifyCreatorSecretCode(rawCode: string): Promise<boolean> {
  if (!auth.currentUser) return false;
  const code = rawCode.trim();
  if (!code) return false;

  try {
    const snap = await getDoc(doc(db, 'creator_config', 'secret'));
    if (!snap.exists()) return false;
    const data = snap.data();
    const salt = String(data.salt ?? '');
    const storedHash = String(data.codeHash ?? '');
    if (salt.length < 16 || storedHash.length !== 64) return false;
    const candidateHash = await sha256Hex(`${salt}:${code}`);
    return constantTimeEqualHex(candidateHash, storedHash);
  } catch {
    return false;
  }
}
