import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { StudioProject } from './studioData';
import {
  BLUEPRINT_LIMITS,
  DEFAULT_SECURITY_PREFERENCES,
  buildFirestoreProjectPayload,
  isSafeHttpsUrl,
  sanitizeId,
  sanitizeText,
  type SecurityEventType,
  type SecurityLogEntry,
  type SecurityPreferences,
  type SecuritySeverity,
} from './security';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutAccount() {
  return signOut(auth);
}

function makeLogId(): string {
  return `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function tsToIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function upsertUserProfile(user: User): Promise<void> {
  const uid = sanitizeId(user.uid, 'usr');
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const displayName =
    sanitizeText(user.displayName || user.email?.split('@')[0] || 'Workspace User', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) ||
    'Workspace User';
  const email = sanitizeText(user.email || '', BLUEPRINT_LIMITS.EMAIL_MAX);
  const safePhoto = isSafeHttpsUrl(user.photoURL) ? user.photoURL : undefined;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName,
        email,
        ...(safePhoto ? { photoURL: safePhoto } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        email,
        ...(safePhoto ? { photoURL: safePhoto } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserPreferences(uid: string): Promise<SecurityPreferences | null> {
  const safeUid = sanitizeId(uid, 'usr');
  const path = `users/${safeUid}/preferences/settings`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid, 'preferences', 'settings'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      theme:
        data.theme === 'dark' || data.theme === 'light' || data.theme === 'high-contrast'
          ? data.theme
          : DEFAULT_SECURITY_PREFERENCES.theme,
      scanSpeed:
        data.scanSpeed === 'fast' || data.scanSpeed === 'cinematic'
          ? data.scanSpeed
          : DEFAULT_SECURITY_PREFERENCES.scanSpeed,
      autoRedactPii: typeof data.autoRedactPii === 'boolean' ? data.autoRedactPii : true,
      strictInjectionGuard:
        typeof data.strictInjectionGuard === 'boolean' ? data.strictInjectionGuard : true,
      idleLockMinutes:
        typeof data.idleLockMinutes === 'number' && data.idleLockMinutes >= 0 && data.idleLockMinutes <= 120
          ? data.idleLockMinutes
          : 15,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPreferences(uid: string, prefs: SecurityPreferences): Promise<void> {
  const safeUid = sanitizeId(uid, 'usr');
  const path = `users/${safeUid}/preferences/settings`;
  const ref = doc(db, 'users', safeUid, 'preferences', 'settings');
  const sanitized = {
    ownerId: safeUid,
    theme: prefs.theme,
    scanSpeed: prefs.scanSpeed,
    autoRedactPii: Boolean(prefs.autoRedactPii),
    strictInjectionGuard: Boolean(prefs.strictInjectionGuard),
    idleLockMinutes: Math.max(0, Math.min(120, Math.round(prefs.idleLockMinutes))),
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, sanitized);
    } else {
      await updateDoc(ref, {
        theme: sanitized.theme,
        scanSpeed: sanitized.scanSpeed,
        autoRedactPii: sanitized.autoRedactPii,
        strictInjectionGuard: sanitized.strictInjectionGuard,
        idleLockMinutes: sanitized.idleLockMinutes,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserProjects(uid: string): Promise<StudioProject[]> {
  const safeUid = sanitizeId(uid, 'usr');
  const path = `users/${safeUid}/projects`;
  try {
    const q = query(collection(db, 'users', safeUid, 'projects'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        name: String(data.name || 'Untitled Project'),
        createdAt: String(data.createdAtDate || new Date().toISOString().slice(0, 10)),
        status: data.status || 'Draft',
        overview: String(data.overview || ''),
        sourceRequest: String(data.sourceRequest || ''),
        deliverables: Array.isArray(data.deliverables) ? data.deliverables : [],
        constraints: Array.isArray(data.constraints) ? data.constraints : [],
        deadlines: Array.isArray(data.deadlines) ? data.deadlines : [],
        responsibilities: Array.isArray(data.responsibilities) ? data.responsibilities : [],
        acceptanceCriteria: Array.isArray(data.acceptanceCriteria) ? data.acceptanceCriteria : [],
        requirements: Array.isArray(data.requirements) ? data.requirements : [],
        conflicts: Array.isArray(data.conflicts) ? data.conflicts : [],
        versions: Array.isArray(data.versions) ? data.versions : [],
        questions: Array.isArray(data.questions) ? data.questions : [],
      } as StudioProject;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserProject(uid: string, project: StudioProject): Promise<void> {
  const safeUid = sanitizeId(uid, 'usr');
  const payload = buildFirestoreProjectPayload(project, safeUid);
  const path = `users/${safeUid}/projects/${payload.id}`;
  const ref = doc(db, 'users', safeUid, 'projects', payload.id);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: payload.name,
        createdAtDate: payload.createdAtDate,
        status: payload.status,
        overview: payload.overview,
        sourceRequest: payload.sourceRequest,
        deliverables: payload.deliverables,
        constraints: payload.constraints,
        deadlines: payload.deadlines,
        responsibilities: payload.responsibilities,
        acceptanceCriteria: payload.acceptanceCriteria,
        requirements: payload.requirements,
        conflicts: payload.conflicts,
        versions: payload.versions,
        questions: payload.questions,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserProject(uid: string, projectId: string): Promise<void> {
  const safeUid = sanitizeId(uid, 'usr');
  const safeId = sanitizeId(projectId, 'proj');
  const path = `users/${safeUid}/projects/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'projects', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadSecurityLogs(uid: string): Promise<SecurityLogEntry[]> {
  const safeUid = sanitizeId(uid, 'usr');
  const path = `users/${safeUid}/securityLogs`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'securityLogs'),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        eventType: data.eventType as SecurityEventType,
        summary: String(data.summary || ''),
        severity: (data.severity as SecuritySeverity) || 'info',
        timestampIso: tsToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function appendSecurityLog(
  uid: string,
  eventType: SecurityEventType,
  summary: string,
  severity: SecuritySeverity = 'info'
): Promise<SecurityLogEntry> {
  const safeUid = sanitizeId(uid, 'usr');
  const logId = makeLogId();
  const safeSummary = sanitizeText(summary, BLUEPRINT_LIMITS.SUMMARY_MAX) || eventType;
  const path = `users/${safeUid}/securityLogs/${logId}`;

  try {
    await setDoc(doc(db, 'users', safeUid, 'securityLogs', logId), {
      id: logId,
      ownerId: safeUid,
      eventType,
      summary: safeSummary,
      severity,
      createdAt: serverTimestamp(),
    });
    return {
      id: logId,
      eventType,
      summary: safeSummary,
      severity,
      timestampIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function clearUserSecurityLogs(uid: string): Promise<void> {
  const safeUid = sanitizeId(uid, 'usr');
  const path = `users/${safeUid}/securityLogs`;
  try {
    const snap = await getDocs(query(collection(db, 'users', safeUid, 'securityLogs'), limit(100)));
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllUserCloudData(uid: string): Promise<void> {
  const safeUid = sanitizeId(uid, 'usr');
  try {
    const [projSnap, logSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', safeUid, 'projects'), limit(100))),
      getDocs(query(collection(db, 'users', safeUid, 'securityLogs'), limit(100))),
    ]);

    const batch = writeBatch(db);
    projSnap.docs.forEach((d) => batch.delete(d.ref));
    logSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', safeUid, 'preferences', 'settings'));
    batch.delete(doc(db, 'users', safeUid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${safeUid}`);
  }
}
