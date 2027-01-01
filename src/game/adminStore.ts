import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../firebase';

export const ANNOUNCEMENT_MAX = 120;
export const MAINTENANCE_MSG_MAX = 140;
export const SEASON_LABEL_MAX = 20;
export const SECRET_CODE_MIN = 4;
export const SECRET_CODE_MAX = 32;
export const ADMIN_LOG_SUMMARY_MAX = 100;

export type AnnouncementTone = 'amber' | 'sky' | 'rose' | 'emerald';

const VALID_TONES: readonly AnnouncementTone[] = ['amber', 'sky', 'rose', 'emerald'];

export interface GameLiveConfig {
  announcement: string;
  announcementEnabled: boolean;
  announcementTone: AnnouncementTone;
  seasonLabel: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  scoreMultiplier: number;
  speedMultiplier: number;
  meteorRateMultiplier: number;
  heartRateMultiplier: number;
  superRateMultiplier: number;
  rockWidthMultiplier: number;
}

export const DEFAULT_LIVE_CONFIG: GameLiveConfig = {
  announcement: '',
  announcementEnabled: false,
  announcementTone: 'amber',
  seasonLabel: '',
  maintenanceMode: false,
  maintenanceMessage: '현재 게임 점검 중입니다. 잠시 후 다시 접속해 주세요.',
  scoreMultiplier: 1.0,
  speedMultiplier: 1.0,
  meteorRateMultiplier: 1.0,
  heartRateMultiplier: 1.0,
  superRateMultiplier: 1.0,
  rockWidthMultiplier: 1.0,
};

export interface LiveEventPreset {
  id: string;
  label: string;
  description: string;
  patch: Partial<GameLiveConfig>;
}

export const LIVE_EVENT_PRESETS: LiveEventPreset[] = [
  {
    id: 'default',
    label: '기본값',
    description: '모든 배수 1.0x 초기화',
    patch: {
      scoreMultiplier: 1.0,
      speedMultiplier: 1.0,
      meteorRateMultiplier: 1.0,
      heartRateMultiplier: 1.0,
      superRateMultiplier: 1.0,
      rockWidthMultiplier: 1.0,
    },
  },
  {
    id: 'golden',
    label: '골든 타임',
    description: '점수 2.0x · 바위 1.2x',
    patch: {
      announcementTone: 'amber',
      seasonLabel: '골든 타임 2x',
      scoreMultiplier: 2.0,
      speedMultiplier: 1.05,
      meteorRateMultiplier: 1.0,
      heartRateMultiplier: 1.3,
      superRateMultiplier: 1.4,
      rockWidthMultiplier: 1.2,
    },
  },
  {
    id: 'meteor_storm',
    label: '운석 폭우',
    description: '점수 2.5x · 운석 1.6x',
    patch: {
      announcementTone: 'rose',
      seasonLabel: '운석 폭우 이벤트',
      scoreMultiplier: 2.5,
      speedMultiplier: 1.2,
      meteorRateMultiplier: 1.6,
      heartRateMultiplier: 1.2,
      superRateMultiplier: 1.3,
      rockWidthMultiplier: 0.9,
    },
  },
  {
    id: 'super_fever',
    label: '슈퍼 피버',
    description: '슈퍼 S 2.4x · 하트 1.8x',
    patch: {
      announcementTone: 'emerald',
      seasonLabel: '슈퍼 피버',
      scoreMultiplier: 1.5,
      speedMultiplier: 1.1,
      meteorRateMultiplier: 1.2,
      heartRateMultiplier: 1.8,
      superRateMultiplier: 2.4,
      rockWidthMultiplier: 1.15,
    },
  },
];

export type AdminLogAction =
  | 'config_update'
  | 'ranking_delete'
  | 'ranking_reset'
  | 'email_add'
  | 'email_update'
  | 'email_delete'
  | 'secret_rotate';

export interface AdminLogEntry {
  id: string;
  action: AdminLogAction;
  summary: string;
  actorUid: string;
  actorEmail: string;
  createdAtMs: number;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function normalizeTone(raw: unknown): AnnouncementTone {
  return typeof raw === 'string' && VALID_TONES.includes(raw as AnnouncementTone)
    ? (raw as AnnouncementTone)
    : 'amber';
}

function normalizeLiveConfig(data: Partial<GameLiveConfig> | undefined): GameLiveConfig {
  if (!data) return { ...DEFAULT_LIVE_CONFIG };
  return {
    announcement: String(data.announcement ?? '').slice(0, ANNOUNCEMENT_MAX),
    announcementEnabled: Boolean(data.announcementEnabled),
    announcementTone: normalizeTone(data.announcementTone),
    seasonLabel: String(data.seasonLabel ?? '').slice(0, SEASON_LABEL_MAX),
    maintenanceMode: Boolean(data.maintenanceMode),
    maintenanceMessage: String(
      data.maintenanceMessage ?? DEFAULT_LIVE_CONFIG.maintenanceMessage
    ).slice(0, MAINTENANCE_MSG_MAX),
    scoreMultiplier: clamp(Number(data.scoreMultiplier ?? 1.0), 0.5, 3.0),
    speedMultiplier: clamp(Number(data.speedMultiplier ?? 1.0), 0.7, 1.4),
    meteorRateMultiplier: clamp(Number(data.meteorRateMultiplier ?? 1.0), 0.5, 1.8),
    heartRateMultiplier: clamp(Number(data.heartRateMultiplier ?? 1.0), 0.5, 2.5),
    superRateMultiplier: clamp(Number(data.superRateMultiplier ?? 1.0), 0.5, 2.5),
    rockWidthMultiplier: clamp(Number(data.rockWidthMultiplier ?? 1.0), 0.7, 1.5),
  };
}

function createLogId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `log_${Date.now()}_${rand}`;
}

export async function recordAdminLog(action: AdminLogAction, rawSummary: string): Promise<void> {
  const user = auth.currentUser;
  const email = user?.email ?? '';
  if (!user || !user.emailVerified || email.length < 3 || email.length > 254) return;
  const summary = rawSummary.trim().slice(0, ADMIN_LOG_SUMMARY_MAX);
  if (!summary) return;
  try {
    await setDoc(doc(db, 'admin_logs', createLogId()), {
      action,
      summary,
      actorUid: user.uid,
      actorEmail: email,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal audit miss so primary creator action always completes smoothly
  }
}

export function subscribeAdminLogs(
  onData: (logs: AdminLogEntry[]) => void,
  onError: () => void
): () => void {
  const q = query(
    collection(db, 'admin_logs'),
    where('createdAt', '>', Timestamp.fromMillis(0)),
    orderBy('createdAt', 'desc'),
    limit(25)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AdminLogEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt;
        const createdAtMs =
          ts instanceof Timestamp ? ts.toMillis() : Date.now();
        return {
          id: d.id,
          action: String(data.action ?? 'config_update') as AdminLogAction,
          summary: String(data.summary ?? ''),
          actorUid: String(data.actorUid ?? ''),
          actorEmail: String(data.actorEmail ?? ''),
          createdAtMs,
        };
      });
      onData(items);
    },
    () => {
      onError();
    }
  );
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
    announcementTone: normalizeTone(config.announcementTone),
    seasonLabel: config.seasonLabel.trim().slice(0, SEASON_LABEL_MAX),
    maintenanceMode: Boolean(config.maintenanceMode),
    maintenanceMessage: (
      config.maintenanceMessage.trim() || DEFAULT_LIVE_CONFIG.maintenanceMessage
    ).slice(0, MAINTENANCE_MSG_MAX),
    scoreMultiplier: Number(clamp(config.scoreMultiplier, 0.5, 3.0).toFixed(2)),
    speedMultiplier: Number(clamp(config.speedMultiplier, 0.7, 1.4).toFixed(2)),
    meteorRateMultiplier: Number(clamp(config.meteorRateMultiplier, 0.5, 1.8).toFixed(2)),
    heartRateMultiplier: Number(clamp(config.heartRateMultiplier, 0.5, 2.5).toFixed(2)),
    superRateMultiplier: Number(clamp(config.superRateMultiplier, 0.5, 2.5).toFixed(2)),
    rockWidthMultiplier: Number(clamp(config.rockWidthMultiplier, 0.7, 1.5).toFixed(2)),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  try {
    await setDoc(doc(db, 'game_config', 'live'), payload);
    const parts = [
      `점수 ${payload.scoreMultiplier.toFixed(1)}x`,
      `속도 ${payload.speedMultiplier.toFixed(2)}x`,
      `운석 ${payload.meteorRateMultiplier.toFixed(1)}x`,
      `바위 ${payload.rockWidthMultiplier.toFixed(2)}x`,
    ];
    if (payload.maintenanceMode) parts.push('점검 ON');
    if (payload.announcementEnabled && payload.announcement) parts.push('공지 ON');
    void recordAdminLog('config_update', parts.join(' · '));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'game_config/live');
  }
}

export async function deleteRankingEntryByAdmin(
  rankingId: string,
  labelSummary?: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rankings', rankingId));
    void recordAdminLog('ranking_delete', labelSummary ? `랭킹 삭제: ${labelSummary}` : `랭킹 삭제: ${rankingId}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rankings/${rankingId}`);
  }
}

export async function resetDifficultyRankingsByAdmin(
  rankingIds: string[],
  difficultyLabel: string
): Promise<{ deletedCount: number }> {
  if (rankingIds.length === 0) return { deletedCount: 0 };
  const targetIds = rankingIds.slice(0, 450);
  try {
    const batch = writeBatch(db);
    for (const id of targetIds) {
      batch.delete(doc(db, 'rankings', id));
    }
    await batch.commit();
    void recordAdminLog(
      'ranking_reset',
      `${difficultyLabel} 난이도 랭킹 ${targetIds.length}건 초기화`
    );
    return { deletedCount: targetIds.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'rankings');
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
    void recordAdminLog('secret_rotate', '제작자 비밀코드 설정/변경');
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

export const ADMIN_NOTE_MAX = 40;
const EMAIL_REGEX = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;

export interface AllowedAdminEmail {
  email: string;
  note: string;
  createdBy: string;
}

export function normalizeAdminEmail(raw: string): string {
  return raw.trim().toLowerCase().slice(0, 254);
}

export function isValidAdminEmail(raw: string): boolean {
  const email = normalizeAdminEmail(raw);
  return email.length >= 3 && email.length <= 254 && EMAIL_REGEX.test(email);
}

export function subscribeAllowedAdminEmails(
  onData: (items: AllowedAdminEmail[]) => void,
  onUnauthorized: () => void
): () => void {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    onUnauthorized();
    return () => {};
  }
  const q = query(
    collection(db, 'allowed_admins'),
    where('createdBy', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: AllowedAdminEmail[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          email: String(data.email ?? d.id),
          note: String(data.note ?? ''),
          createdBy: String(data.createdBy ?? ''),
        };
      });
      list.sort((a, b) => a.email.localeCompare(b.email));
      onData(list);
    },
    () => {
      onUnauthorized();
    }
  );
}

export async function addAllowedAdminEmail(
  rawEmail: string,
  rawNote: string
): Promise<{ ok: boolean; error?: string }> {
  const uid = auth.currentUser?.uid;
  if (!uid) return { ok: false, error: '로그인이 필요합니다.' };

  const email = normalizeAdminEmail(rawEmail);
  if (!isValidAdminEmail(email)) {
    return { ok: false, error: '올바른 이메일 주소를 입력해 주세요.' };
  }
  const note = rawNote.trim().slice(0, ADMIN_NOTE_MAX);

  try {
    await setDoc(doc(db, 'allowed_admins', email), {
      email,
      note,
      createdAt: serverTimestamp(),
      createdBy: uid,
    });
    void recordAdminLog('email_add', `접근 이메일 추가: ${email}`);
    return { ok: true };
  } catch {
    return { ok: false, error: '기본 제작자 계정에서만 이메일을 추가할 수 있습니다.' };
  }
}

export async function replaceAllowedAdminEmail(
  oldEmailRaw: string,
  newEmailRaw: string,
  rawNote: string
): Promise<{ ok: boolean; error?: string }> {
  const uid = auth.currentUser?.uid;
  if (!uid) return { ok: false, error: '로그인이 필요합니다.' };

  const oldEmail = normalizeAdminEmail(oldEmailRaw);
  const newEmail = normalizeAdminEmail(newEmailRaw);
  if (!isValidAdminEmail(newEmail)) {
    return { ok: false, error: '올바른 이메일 주소를 입력해 주세요.' };
  }
  const note = rawNote.trim().slice(0, ADMIN_NOTE_MAX);

  try {
    if (oldEmail === newEmail) {
      await setDoc(
        doc(db, 'allowed_admins', newEmail),
        { note },
        { merge: true }
      );
      void recordAdminLog('email_update', `이메일 메모 수정: ${newEmail}`);
      return { ok: true };
    }
    const batch = writeBatch(db);
    batch.set(doc(db, 'allowed_admins', newEmail), {
      email: newEmail,
      note,
      createdAt: serverTimestamp(),
      createdBy: uid,
    });
    batch.delete(doc(db, 'allowed_admins', oldEmail));
    await batch.commit();
    void recordAdminLog('email_update', `이메일 변경: ${oldEmail} → ${newEmail}`);
    return { ok: true };
  } catch {
    return { ok: false, error: '이메일 수정 권한이 없거나 오류가 발생했습니다.' };
  }
}

export async function deleteAllowedAdminEmail(
  rawEmail: string
): Promise<{ ok: boolean; error?: string }> {
  const email = normalizeAdminEmail(rawEmail);
  try {
    await deleteDoc(doc(db, 'allowed_admins', email));
    void recordAdminLog('email_delete', `접근 이메일 삭제: ${email}`);
    return { ok: true };
  } catch {
    return { ok: false, error: '이메일 삭제 권한이 없습니다.' };
  }
}
