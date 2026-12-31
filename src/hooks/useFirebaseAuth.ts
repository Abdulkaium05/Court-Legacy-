import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  activateFirebaseSlot,
  ADMIN_EMAIL,
  createGoogleProvider,
  DEFAULT_SLOT_ID,
  getActiveAuth,
  getActiveDb,
  getActiveSlotId,
  getSlotFirebase,
  handleFirestoreError,
  OperationType,
  sanitizeImageUrl,
  testConnection,
} from '../firebase';
import type { PlayerAccount } from '../types/legacy';
import { pickLang } from '../utils/lang';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const SAVED_ACCOUNTS_KEY = 'court_legacy_saved_accounts_v1';
const MAX_SAVED_ACCOUNTS = 6;
const SLOT_POOL = ['default', 'acct_2', 'acct_3', 'acct_4', 'acct_5', 'acct_6'];

export interface SavedAccountEntry {
  uid: string;
  slotId: string;
  role: 'admin' | 'player';
  method: 'google' | 'phone';
  displayName: string;
  photoUrl: string;
  /** Non-sensitive login hint: email for Google accounts, phone number for phone accounts. */
  identifier: string;
  lastUsedAt: number;
  /** True when Firebase holds a live signed-in session in IndexedDB for this account (instant 1-tap switch). */
  sessionActive?: boolean;
}

function loadSavedAccounts(): SavedAccountEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Omit<SavedAccountEntry, 'slotId'> & { slotId?: unknown } =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof item.uid === 'string' &&
              (item.role === 'admin' || item.role === 'player') &&
              (item.method === 'google' || item.method === 'phone') &&
              typeof item.displayName === 'string' &&
              typeof item.identifier === 'string'
          )
      )
      .map((item) => ({
        uid: item.uid,
        slotId: typeof item.slotId === 'string' ? item.slotId : '',
        role: item.role,
        method: item.method,
        displayName: item.displayName,
        photoUrl: typeof item.photoUrl === 'string' ? item.photoUrl : '',
        identifier: item.identifier,
        lastUsedAt: typeof item.lastUsedAt === 'number' ? item.lastUsedAt : Date.now(),
      }))
      .slice(0, MAX_SAVED_ACCOUNTS);
  } catch {
    return [];
  }
}

function persistSavedAccounts(list: SavedAccountEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = list.slice(0, MAX_SAVED_ACCOUNTS).map(({ sessionActive: _omit, ...rest }) => rest);
    window.localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(clean));
  } catch {
    // localStorage unavailable
  }
}

function pickNextSlotId(
  currentList: SavedAccountEntry[],
  liveSlots: Set<string>,
  currentActiveSlotId: string
): string {
  const used = new Set<string>([currentActiveSlotId, ...liveSlots]);
  for (const item of currentList) {
    if (item.slotId) used.add(item.slotId);
  }
  const free = SLOT_POOL.find((slot) => !used.has(slot));
  return free ?? `acct_${Date.now().toString(36)}`;
}

export function toAsciiDigits(raw: string): string {
  let out = raw;
  BN_DIGITS.forEach((bn, idx) => {
    out = out.split(bn).join(String(idx));
  });
  return out;
}

export function normalizePhoneDigits(raw: string): string {
  const digits = toAsciiDigits(raw).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('01') && digits.length === 11) {
    return `88${digits}`;
  }
  return digits;
}

export function sanitizePhoneForStorage(raw: string): string {
  const ascii = toAsciiDigits(raw).trim();
  const digits = ascii.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('01') && digits.length === 11) {
    return digits;
  }
  if (digits.startsWith('8801') && digits.length === 13) {
    return `+${digits}`;
  }
  return digits.slice(0, 20);
}

export function isValidPhoneInput(raw: string): boolean {
  const digits = normalizePhoneDigits(raw);
  return digits.length >= 8 && digits.length <= 15;
}

export function phoneToSyntheticEmail(raw: string): string | null {
  const digits = normalizePhoneDigits(raw);
  if (digits.length < 8 || digits.length > 15) return null;
  return `${digits}@players.courtlegacy.app`;
}

export function isSyntheticPhoneEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.toLowerCase().endsWith('@players.courtlegacy.app'));
}

function mapFirebaseAuthError(error: unknown, mode: 'login' | 'signup' | 'google'): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : '';
  const combined = `${code} ${msg}`;

  if (combined.includes('auth/operation-not-allowed')) {
    return pickLang(
      'ফোন ও পাসওয়ার্ড লগইন চালু করতে Firebase Console → Authentication → Sign-in method থেকে "Email/Password" অপশনটি Enable করুন।',
      'Enable "Email/Password" in Firebase Console → Authentication → Sign-in method to use phone & password login.'
    );
  }
  if (combined.includes('auth/email-already-in-use')) {
    return pickLang(
      'এই ফোন নম্বর দিয়ে আগে থেকেই একটি অ্যাকাউন্ট খোলা আছে। অনুগ্রহ করে লগইন করুন।',
      'An account with this phone number already exists. Please sign in.'
    );
  }
  if (combined.includes('auth/weak-password')) {
    return pickLang(
      'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।',
      'Password must be at least 6 characters.'
    );
  }
  if (
    combined.includes('auth/invalid-credential') ||
    combined.includes('auth/wrong-password') ||
    combined.includes('auth/user-not-found')
  ) {
    return pickLang(
      'ফোন নম্বর বা পাসওয়ার্ড সঠিক নয়। আবার যাচাই করুন।',
      'Incorrect phone number or password. Please check and try again.'
    );
  }
  if (combined.includes('auth/invalid-email')) {
    return pickLang(
      'সঠিক ফোন নম্বর দিন (যেমন: 017XXXXXXXX)।',
      'Enter a valid phone number (e.g. 017XXXXXXXX).'
    );
  }
  if (combined.includes('auth/too-many-requests')) {
    return pickLang(
      'অনেকবার ভুল চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
      'Too many failed attempts. Please wait a moment and try again.'
    );
  }
  if (combined.includes('auth/network-request-failed')) {
    return pickLang(
      'ইন্টারনেট সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।',
      'Network connection error. Please try again.'
    );
  }
  if (combined.includes('popup-closed-by-user')) {
    return pickLang(
      'সাইন-ইন পপআপ বন্ধ করা হয়েছে।',
      'Sign-in popup was closed.'
    );
  }
  if (combined.includes('popup-blocked')) {
    return pickLang(
      'ব্রাউজার পপআপ ব্লক করেছে। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।',
      'Browser blocked the popup. Please allow popups and try again.'
    );
  }

  if (mode === 'signup') {
    return pickLang(
      'সাইন-আপ সম্পন্ন হয়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।',
      'Sign-up failed. Please check your details and try again.'
    );
  }
  if (mode === 'google') {
    return pickLang(
      'Google সাইন-ইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।',
      'Google sign-in failed. Please try again.'
    );
  }
  return pickLang(
    'লগইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।',
    'Sign-in failed. Please try again.'
  );
}

export interface AuthActionOptions {
  /** When true, signs in inside a brand-new isolated slot so existing signed-in accounts stay logged in. */
  newSlot?: boolean;
}

export interface AuthState {
  authReady: boolean;
  activeSlotId: string;
  user: User | null;
  isAdmin: boolean;
  playerAccount: PlayerAccount | null;
  playerLoading: boolean;
  isApprovedPlayer: boolean;
  savedAccounts: SavedAccountEntry[];
  switchToAccount: (uid: string) => Promise<{ ok: boolean; role?: 'admin' | 'player'; needsAuth?: boolean }>;
  removeSavedAccount: (uid: string) => void;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: (loginHint?: string, options?: AuthActionOptions) => Promise<boolean>;
  signInWithPhonePassword: (
    phone: string,
    password: string,
    options?: AuthActionOptions
  ) => Promise<{ ok: boolean; error?: string }>;
  signUpWithPhonePassword: (
    input: {
      displayName: string;
      phone: string;
      password: string;
      photoUrl: string;
      favoriteShot: string;
      bio: string;
    },
    options?: AuthActionOptions
  ) => Promise<{ ok: boolean; error?: string }>;
  signOutUser: () => Promise<void>;
  registerPlayerAccount: (input: {
    displayName: string;
    phone?: string;
    photoUrl: string;
    favoriteShot: string;
    bio: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateOwnPlayerProfile: (input: {
    displayName: string;
    phone?: string;
    photoUrl: string;
    favoriteShot: string;
    bio: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

export function useFirebaseAuth(
  currentSeason = Math.max(1, new Date().getFullYear() - 2017)
): AuthState {
  const [activeSlotId, setActiveSlotId] = useState<string>(() => getActiveSlotId());
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [playerAccount, setPlayerAccount] = useState<PlayerAccount | null>(null);
  const [playerLoading, setPlayerLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [rawSavedAccounts, setRawSavedAccounts] = useState<SavedAccountEntry[]>(loadSavedAccounts);
  const [liveSlotIds, setLiveSlotIds] = useState<Set<string>>(() => new Set());
  const syncedPlayerUidRef = useRef<string | null>(null);
  const prevAuthUidRef = useRef<string | null>(null);
  const savedAccountsRef = useRef<SavedAccountEntry[]>(rawSavedAccounts);
  savedAccountsRef.current = rawSavedAccounts;
  const liveSlotsRef = useRef<Set<string>>(liveSlotIds);
  liveSlotsRef.current = liveSlotIds;

  const markSlotLive = useCallback((slotId: string, isLive: boolean) => {
    setLiveSlotIds((prev) => {
      const has = prev.has(slotId);
      if (isLive && has) return prev;
      if (!isLive && !has) return prev;
      const next = new Set(prev);
      if (isLive) next.add(slotId);
      else next.delete(slotId);
      return next;
    });
  }, []);

  const upsertSavedAccount = useCallback((entry: SavedAccountEntry) => {
    setRawSavedAccounts((prev) => {
      const next = [entry, ...prev.filter((item) => item.uid !== entry.uid)].slice(
        0,
        MAX_SAVED_ACCOUNTS
      );
      persistSavedAccounts(next);
      return next;
    });
  }, []);

  const removeSavedAccount = useCallback(
    (uid: string) => {
      const target = savedAccountsRef.current.find((a) => a.uid === uid);
      if (target?.slotId && target.slotId !== activeSlotId) {
        try {
          const slotAuth = getSlotFirebase(target.slotId).auth;
          void signOut(slotAuth);
        } catch {
          // Ignore background slot sign-out errors
        }
        markSlotLive(target.slotId, false);
      }
      setRawSavedAccounts((prev) => {
        const next = prev.filter((item) => item.uid !== uid);
        persistSavedAccounts(next);
        return next;
      });
    },
    [activeSlotId, markSlotLive]
  );

  // Startup connectivity check
  useEffect(() => {
    void testConnection();
  }, []);

  // Probe all known slots in IndexedDB on mount so we know which accounts can switch instantly (0 passwords / 0 popups)
  useEffect(() => {
    let cancelled = false;
    const slotsToProbe = new Set<string>([DEFAULT_SLOT_ID, activeSlotId]);
    for (const acc of savedAccountsRef.current) {
      if (acc.slotId) slotsToProbe.add(acc.slotId);
    }

    void (async () => {
      const nextLive = new Set<string>();
      await Promise.all(
        Array.from(slotsToProbe).map(async (slotId) => {
          try {
            const slotAuth = getSlotFirebase(slotId).auth;
            await slotAuth.authStateReady();
            if (slotAuth.currentUser) {
              nextLive.add(slotId);
            }
          } catch {
            // Ignore unreadable slot
          }
        })
      );
      if (!cancelled) {
        setLiveSlotIds(nextLive);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeSlotId]);

  // Listen to auth state changes on the currently active slot ONLY
  useEffect(() => {
    const activeAuth = getSlotFirebase(activeSlotId).auth;
    const unsub = onAuthStateChanged(activeAuth, (fbUser) => {
      const nextUid = fbUser?.uid ?? null;
      if (prevAuthUidRef.current !== nextUid) {
        setPlayerAccount(null);
        prevAuthUidRef.current = nextUid;
      }
      setUser(fbUser);
      markSlotLive(activeSlotId, Boolean(fbUser));
      setAuthReady(true);
    });
    return () => unsub();
  }, [activeSlotId, markSlotLive]);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  // Remember verified admin account + live slot metadata locally
  useEffect(() => {
    if (!user || !isAdmin) return;
    markSlotLive(activeSlotId, true);
    upsertSavedAccount({
      uid: user.uid,
      slotId: activeSlotId,
      role: 'admin',
      method: 'google',
      displayName: (user.displayName || 'Admin').trim().slice(0, 120),
      photoUrl: sanitizeImageUrl(user.photoURL),
      identifier: user.email || ADMIN_EMAIL,
      lastUsedAt: Date.now(),
    });
  }, [user, isAdmin, activeSlotId, markSlotLive, upsertSavedAccount]);

  // Subscribe to signed-in non-admin user's own account status using the active slot's Firestore instance
  useEffect(() => {
    if (!user || isAdmin) {
      setPlayerAccount(null);
      setPlayerLoading(false);
      return;
    }

    setPlayerLoading(true);
    const activeDb = getSlotFirebase(activeSlotId).db;
    const ref = doc(activeDb, 'playerAccounts', user.uid);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as PlayerAccount;
          setPlayerAccount(data);
          const isPhone = isSyntheticPhoneEmail(user.email);
          const identifier = isPhone ? data.phone || '' : user.email || '';
          markSlotLive(activeSlotId, true);
          upsertSavedAccount({
            uid: user.uid,
            slotId: activeSlotId,
            role: 'player',
            method: isPhone ? 'phone' : 'google',
            displayName: (data.displayName || user.displayName || 'Player').trim().slice(0, 120),
            photoUrl: sanitizeImageUrl(data.photoUrl || user.photoURL),
            identifier,
            lastUsedAt: Date.now(),
          });
        } else {
          setPlayerAccount(null);
        }
        setPlayerLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `playerAccounts/${user.uid}`);
        setPlayerAccount(null);
        setPlayerLoading(false);
      }
    );

    return () => unsub();
  }, [user, isAdmin, activeSlotId, markSlotLive, upsertSavedAccount]);

  // Automatically ensure an approved logged-in player appears in the public Players directory
  useEffect(() => {
    if (!user || isAdmin || !playerAccount || playerAccount.status !== 'approved') return;
    if (syncedPlayerUidRef.current === user.uid) return;
    syncedPlayerUidRef.current = user.uid;

    const publicId = `acct_${user.uid}`;
    const activeDb = getSlotFirebase(activeSlotId).db;
    const playerRef = doc(activeDb, 'legacyPlayers', publicId);
    void (async () => {
      try {
        const snap = await getDoc(playerRef);
        const safeName = (
          playerAccount.displayName ||
          user.displayName ||
          pickLang('ক্লাব সদস্য', 'Club Member')
        )
          .trim()
          .slice(0, 120);
        const safePhoto = sanitizeImageUrl(playerAccount.photoUrl || user.photoURL);
        const safeShot = (playerAccount.favoriteShot || pickLang('অলরাউন্ড', 'All-round'))
          .trim()
          .slice(0, 140);
        const safeBio = (
          playerAccount.bio ||
          pickLang('Court Legacy-এর নিবন্ধিত সদস্য।', 'Registered member of Court Legacy.')
        )
          .trim()
          .slice(0, 2000);
        if (!snap.exists()) {
          const seasonNum = Math.max(1, Math.min(200, Math.round(currentSeason || 1)));
          await setDoc(playerRef, {
            name: safeName,
            role: pickLang('ক্লাব খেলোয়াড়', 'Club Player'),
            joinedSeason: seasonNum,
            seasonsPlayed: [seasonNum],
            titles: 0,
            runnersUp: 0,
            favoriteShot: safeShot,
            bio: safeBio,
            photoUrl: safePhoto,
            badges: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `legacyPlayers/${publicId}`);
      }
    })();
  }, [user, isAdmin, playerAccount, currentSeason, activeSlotId]);

  /**
   * Activates a slot after a successful sign-in, deduplicating if that exact UID already lives in another slot.
   */
  const finalizeSlotSignIn = useCallback(
    async (targetSlotId: string, signedInUser: User) => {
      const existing = savedAccountsRef.current.find(
        (a) => a.uid === signedInUser.uid && a.slotId && a.slotId !== targetSlotId
      );
      if (existing?.slotId) {
        try {
          await signOut(getSlotFirebase(existing.slotId).auth);
        } catch {
          // Non-fatal cleanup of duplicate slot
        }
        markSlotLive(existing.slotId, false);
      }

      activateFirebaseSlot(targetSlotId);
      markSlotLive(targetSlotId, true);
      prevAuthUidRef.current = signedInUser.uid;
      setPlayerAccount(null);
      setUser(signedInUser);
      setActiveSlotId(targetSlotId);
      setAuthReady(true);
    },
    [markSlotLive]
  );

  const chooseTargetSlot = useCallback(
    (options?: AuthActionOptions): string => {
      if (options?.newSlot && user) {
        return pickNextSlotId(savedAccountsRef.current, liveSlotsRef.current, activeSlotId);
      }
      return activeSlotId;
    },
    [user, activeSlotId]
  );

  /**
   * Instant, passwordless, popup-free account switch using Firebase's isolated named-app IndexedDB session.
   */
  const switchToAccount = useCallback(
    async (
      uid: string
    ): Promise<{ ok: boolean; role?: 'admin' | 'player'; needsAuth?: boolean }> => {
      setAuthError(null);
      const entry = savedAccountsRef.current.find((a) => a.uid === uid);
      if (!entry || !entry.slotId) {
        return { ok: false, needsAuth: true };
      }

      try {
        const bundle = getSlotFirebase(entry.slotId);
        await bundle.auth.authStateReady();
        const slotUser = bundle.auth.currentUser;
        if (!slotUser || slotUser.uid !== uid) {
          markSlotLive(entry.slotId, false);
          return { ok: false, needsAuth: true };
        }

        activateFirebaseSlot(entry.slotId);
        markSlotLive(entry.slotId, true);
        prevAuthUidRef.current = slotUser.uid;
        setPlayerAccount(null);
        setUser(slotUser);
        setActiveSlotId(entry.slotId);
        setAuthReady(true);

        upsertSavedAccount({
          ...entry,
          lastUsedAt: Date.now(),
        });

        return { ok: true, role: entry.role };
      } catch {
        markSlotLive(entry.slotId, false);
        return { ok: false, needsAuth: true };
      }
    },
    [markSlotLive, upsertSavedAccount]
  );

  const signInWithGoogle = useCallback(
    async (loginHint?: string, options?: AuthActionOptions): Promise<boolean> => {
      setAuthError(null);
      const targetSlotId = chooseTargetSlot(options);
      try {
        const targetAuth = getSlotFirebase(targetSlotId).auth;
        const provider = createGoogleProvider(loginHint);
        const cred = await signInWithPopup(targetAuth, provider);
        await finalizeSlotSignIn(targetSlotId, cred.user);
        return true;
      } catch (error) {
        setAuthError(mapFirebaseAuthError(error, 'google'));
        console.error('Google Sign-In error:', error);
        return false;
      }
    },
    [chooseTargetSlot, finalizeSlotSignIn]
  );

  const signInWithPhonePassword = useCallback(
    async (
      phone: string,
      password: string,
      options?: AuthActionOptions
    ): Promise<{ ok: boolean; error?: string }> => {
      setAuthError(null);
      const email = phoneToSyntheticEmail(phone);
      if (!email) {
        const error = pickLang(
          'সঠিক মোবাইল নম্বর দিন (কমপক্ষে ৮ সংখ্যা, যেমন: 017XXXXXXXX)।',
          'Enter a valid phone number (at least 8 digits, e.g. 017XXXXXXXX).'
        );
        setAuthError(error);
        return { ok: false, error };
      }
      if (!password || password.length < 6) {
        const error = pickLang(
          'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।',
          'Password must be at least 6 characters.'
        );
        setAuthError(error);
        return { ok: false, error };
      }

      const targetSlotId = chooseTargetSlot(options);
      try {
        const targetAuth = getSlotFirebase(targetSlotId).auth;
        const cred = await signInWithEmailAndPassword(targetAuth, email, password);
        await finalizeSlotSignIn(targetSlotId, cred.user);
        return { ok: true };
      } catch (err) {
        const msg = mapFirebaseAuthError(err, 'login');
        setAuthError(msg);
        return { ok: false, error: msg };
      }
    },
    [chooseTargetSlot, finalizeSlotSignIn]
  );

  const signUpWithPhonePassword = useCallback(
    async (
      input: {
        displayName: string;
        phone: string;
        password: string;
        photoUrl: string;
        favoriteShot: string;
        bio: string;
      },
      options?: AuthActionOptions
    ): Promise<{ ok: boolean; error?: string }> => {
      setAuthError(null);
      const displayName = input.displayName.trim().slice(0, 120);
      if (!displayName) {
        const error = pickLang('আপনার পুরো নাম লিখুন।', 'Enter your full name.');
        setAuthError(error);
        return { ok: false, error };
      }

      const email = phoneToSyntheticEmail(input.phone);
      const cleanedPhone = sanitizePhoneForStorage(input.phone);
      if (!email || !cleanedPhone) {
        const error = pickLang(
          'সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।',
          'Enter a valid phone number (e.g. 017XXXXXXXX).'
        );
        setAuthError(error);
        return { ok: false, error };
      }

      if (!input.password || input.password.length < 6) {
        const error = pickLang(
          'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।',
          'Password must be at least 6 characters.'
        );
        setAuthError(error);
        return { ok: false, error };
      }

      const photoUrl = sanitizeImageUrl(input.photoUrl);
      const favoriteShot =
        input.favoriteShot.trim().slice(0, 140) || pickLang('অলরাউন্ড', 'All-round');
      const bio = input.bio.trim().slice(0, 600);

      const targetSlotId = chooseTargetSlot(options);
      try {
        const bundle = getSlotFirebase(targetSlotId);
        const cred = await createUserWithEmailAndPassword(bundle.auth, email, input.password);
        try {
          await updateProfile(cred.user, {
            displayName,
            ...(photoUrl ? { photoURL: photoUrl } : {}),
          });
        } catch {
          // Non-fatal profile sync error
        }

        await setDoc(doc(bundle.db, 'playerAccounts', cred.user.uid), {
          uid: cred.user.uid,
          email,
          phone: cleanedPhone,
          displayName,
          photoUrl,
          favoriteShot,
          bio,
          role: 'player',
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await finalizeSlotSignIn(targetSlotId, cred.user);
        return { ok: true };
      } catch (err) {
        const msg = mapFirebaseAuthError(err, 'signup');
        setAuthError(msg);
        return { ok: false, error: msg };
      }
    },
    [chooseTargetSlot, finalizeSlotSignIn]
  );

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    const signingOutSlotId = activeSlotId;
    const signingOutUid = user?.uid ?? null;
    try {
      await signOut(getActiveAuth());
      markSlotLive(signingOutSlotId, false);

      const remaining = savedAccountsRef.current.filter((a) => a.uid !== signingOutUid);
      setRawSavedAccounts(remaining);
      persistSavedAccounts(remaining);

      // If another live signed-in account exists on this device, switch straight to it smoothly
      for (const candidate of remaining) {
        if (!candidate.slotId) continue;
        const bundle = getSlotFirebase(candidate.slotId);
        await bundle.auth.authStateReady();
        if (bundle.auth.currentUser) {
          activateFirebaseSlot(candidate.slotId);
          markSlotLive(candidate.slotId, true);
          prevAuthUidRef.current = bundle.auth.currentUser.uid;
          setPlayerAccount(null);
          setUser(bundle.auth.currentUser);
          setActiveSlotId(candidate.slotId);
          return;
        }
      }

      activateFirebaseSlot(DEFAULT_SLOT_ID);
      prevAuthUidRef.current = null;
      setPlayerAccount(null);
      setUser(null);
      setActiveSlotId(DEFAULT_SLOT_ID);
    } catch (error) {
      console.error('Sign-out error:', error);
      setAuthError(pickLang('লগআউট করা যায়নি।', 'Failed to sign out.'));
    }
  }, [activeSlotId, user?.uid, markSlotLive]);

  const registerPlayerAccount = useCallback(
    async (input: {
      displayName: string;
      phone?: string;
      photoUrl: string;
      favoriteShot: string;
      bio: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!user || !user.email) {
        return { ok: false, error: pickLang('প্রথমে সাইন-ইন করুন।', 'Please sign in first.') };
      }
      const displayName = input.displayName.trim().slice(0, 120);
      if (!displayName) {
        return { ok: false, error: pickLang('আপনার নাম লিখুন।', 'Enter your name.') };
      }
      const rawPhone = input.phone?.trim() ?? '';
      if (rawPhone && !isValidPhoneInput(rawPhone)) {
        return {
          ok: false,
          error: pickLang(
            'সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।',
            'Enter a valid phone number (e.g. 017XXXXXXXX).'
          ),
        };
      }
      const phone = rawPhone ? sanitizePhoneForStorage(rawPhone) : '';
      const photoUrl = sanitizeImageUrl(input.photoUrl);
      const favoriteShot =
        input.favoriteShot.trim().slice(0, 140) || pickLang('অলরাউন্ড', 'All-round');
      const bio = input.bio.trim().slice(0, 600);

      try {
        await setDoc(doc(getActiveDb(), 'playerAccounts', user.uid), {
          uid: user.uid,
          email: user.email,
          phone,
          displayName,
          photoUrl,
          favoriteShot,
          bio,
          role: 'player',
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `playerAccounts/${user.uid}`);
        return {
          ok: false,
          error: pickLang(
            'নিবন্ধন জমা দেওয়া যায়নি। আবার চেষ্টা করুন।',
            'Could not submit registration. Please try again.'
          ),
        };
      }
    },
    [user]
  );

  const updateOwnPlayerProfile = useCallback(
    async (input: {
      displayName: string;
      phone?: string;
      photoUrl: string;
      favoriteShot: string;
      bio: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!user || !playerAccount) {
        return { ok: false, error: pickLang('প্রোফাইল পাওয়া যায়নি।', 'Profile not found.') };
      }
      const displayName = input.displayName.trim().slice(0, 120);
      if (!displayName) {
        return { ok: false, error: pickLang('নাম খালি রাখা যাবে না।', 'Name cannot be empty.') };
      }
      const rawPhone = input.phone !== undefined ? input.phone.trim() : playerAccount.phone ?? '';
      if (rawPhone && !isValidPhoneInput(rawPhone)) {
        return {
          ok: false,
          error: pickLang(
            'সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।',
            'Enter a valid phone number (e.g. 017XXXXXXXX).'
          ),
        };
      }
      const phone = rawPhone ? sanitizePhoneForStorage(rawPhone) : '';
      const photoUrl = sanitizeImageUrl(input.photoUrl);
      const favoriteShot = input.favoriteShot.trim().slice(0, 140);
      const bio = input.bio.trim().slice(0, 600);

      const activeDb = getActiveDb();
      try {
        await updateDoc(doc(activeDb, 'playerAccounts', user.uid), {
          displayName,
          phone,
          photoUrl,
          favoriteShot,
          bio,
          updatedAt: serverTimestamp(),
        });
        if (playerAccount.status === 'approved') {
          const publicRef = doc(activeDb, 'legacyPlayers', `acct_${user.uid}`);
          try {
            const existing = await getDoc(publicRef);
            if (existing.exists()) {
              await updateDoc(publicRef, {
                name: displayName,
                photoUrl,
                favoriteShot: favoriteShot || pickLang('অলরাউন্ড', 'All-round'),
                bio:
                  bio ||
                  pickLang('Court Legacy-এর নিবন্ধিত সদস্য।', 'Registered member of Court Legacy.'),
                updatedAt: serverTimestamp(),
              });
            } else {
              const seasonNum = Math.max(1, Math.min(200, Math.round(currentSeason || 1)));
              await setDoc(publicRef, {
                name: displayName,
                role: pickLang('ক্লাব খেলোয়াড়', 'Club Player'),
                joinedSeason: seasonNum,
                seasonsPlayed: [seasonNum],
                titles: 0,
                runnersUp: 0,
                favoriteShot: favoriteShot || pickLang('অলরাউন্ড', 'All-round'),
                bio:
                  bio ||
                  pickLang('Court Legacy-এর নিবন্ধিত সদস্য।', 'Registered member of Court Legacy.'),
                photoUrl,
                badges: [],
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } catch (syncErr) {
            handleFirestoreError(syncErr, OperationType.WRITE, `legacyPlayers/acct_${user.uid}`);
          }
        }
        return { ok: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `playerAccounts/${user.uid}`);
        return {
          ok: false,
          error: pickLang('প্রোফাইল আপডেট করা যায়নি।', 'Failed to update profile.'),
        };
      }
    },
    [user, playerAccount, currentSeason]
  );

  const savedAccounts = useMemo<SavedAccountEntry[]>(
    () =>
      rawSavedAccounts.map((acc) => ({
        ...acc,
        sessionActive: Boolean(acc.slotId && liveSlotIds.has(acc.slotId)),
      })),
    [rawSavedAccounts, liveSlotIds]
  );

  const isApprovedPlayer = Boolean(!isAdmin && playerAccount?.status === 'approved');

  return {
    authReady,
    activeSlotId,
    user,
    isAdmin,
    playerAccount,
    playerLoading,
    isApprovedPlayer,
    savedAccounts,
    switchToAccount,
    removeSavedAccount,
    authError,
    clearAuthError: () => setAuthError(null),
    signInWithGoogle,
    signInWithPhonePassword,
    signUpWithPhonePassword,
    signOutUser,
    registerPlayerAccount,
    updateOwnPlayerProfile,
  };
}
