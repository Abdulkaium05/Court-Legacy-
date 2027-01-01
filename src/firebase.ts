import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const ADMIN_EMAIL = 'abdulkaiumiqbel2005@gmail.com';
export const DEFAULT_SLOT_ID = 'default';
export const ACTIVE_SLOT_STORAGE_KEY = 'court_legacy_active_slot_v1';

export interface FirebaseSlotBundle {
  slotId: string;
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

const VALID_SLOT_RE = /^(default|acct_[a-zA-Z0-9_-]{1,24})$/;
const slotCache = new Map<string, FirebaseSlotBundle>();

export function getStoredActiveSlotId(): string {
  if (typeof window === 'undefined') return DEFAULT_SLOT_ID;
  try {
    const raw = window.localStorage.getItem(ACTIVE_SLOT_STORAGE_KEY);
    if (raw && VALID_SLOT_RE.test(raw)) return raw;
  } catch {
    // localStorage unavailable
  }
  return DEFAULT_SLOT_ID;
}

export function createGoogleProvider(loginHint?: string): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters(
    loginHint
      ? { prompt: 'select_account', login_hint: loginHint }
      : { prompt: 'select_account' }
  );
  return provider;
}

/**
 * Returns an isolated FirebaseApp + Auth + Firestore bundle for the given slot ID.
 * Each named FirebaseApp maintains its own independent IndexedDB Auth persistence,
 * allowing multiple accounts (e.g. Admin + Player) to stay signed in simultaneously
 * with zero password storage and instant, popup-free switching.
 */
export function getSlotFirebase(rawSlotId: string): FirebaseSlotBundle {
  const slotId = VALID_SLOT_RE.test(rawSlotId) ? rawSlotId : DEFAULT_SLOT_ID;
  const cached = slotCache.get(slotId);
  if (cached) return cached;

  const isDefault = slotId === DEFAULT_SLOT_ID;
  const targetAppName = isDefault ? '[DEFAULT]' : slotId;
  const existingApp = getApps().find((a) => a.name === targetAppName);
  const app =
    existingApp ??
    (isDefault ? initializeApp(firebaseConfig) : initializeApp(firebaseConfig, slotId));

  const slotAuth = getAuth(app);
  // Explicitly pass the provisioned Firestore database ID so every slot connects to the right DB
  const slotDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);

  const bundle: FirebaseSlotBundle = {
    slotId,
    app,
    auth: slotAuth,
    db: slotDb,
  };
  slotCache.set(slotId, bundle);
  return bundle;
}

let activeBundle: FirebaseSlotBundle = getSlotFirebase(getStoredActiveSlotId());

export function getActiveSlotId(): string {
  return activeBundle.slotId;
}

export function getActiveAuth(): Auth {
  return activeBundle.auth;
}

export function getActiveDb(): Firestore {
  return activeBundle.db;
}

export function activateFirebaseSlot(slotId: string): FirebaseSlotBundle {
  activeBundle = getSlotFirebase(slotId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ACTIVE_SLOT_STORAGE_KEY, activeBundle.slotId);
    } catch {
      // localStorage unavailable
    }
  }
  return activeBundle;
}

export const googleProvider = createGoogleProvider();
// Keep initial exports pointed at the startup active slot
export const auth = activeBundle.auth;
export const db = activeBundle.db;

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
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): void {
  const currentUser = getActiveAuth().currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(getActiveDb(), 'club', 'main'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client appears offline.');
    }
    return false;
  }
}

export function isValidImageUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return /^https?:\/\/.+/i.test(trimmed);
}

export function sanitizeImageUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.length > 1000) return '';
  return /^https?:\/\/.+/i.test(trimmed)
    ? trimmed.replace(/^https?:\/\//i, (prefix) => prefix.toLowerCase())
    : '';
}
