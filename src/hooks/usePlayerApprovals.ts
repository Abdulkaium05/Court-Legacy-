import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, sanitizeImageUrl } from '../firebase';
import type { PlayerAccount, PlayerAccountStatus } from '../types/legacy';

export function usePlayerApprovals(isAdmin: boolean, currentSeason = 1) {
  const [accounts, setAccounts] = useState<PlayerAccount[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      setAccounts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(collection(db, 'playerAccounts'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: PlayerAccount[] = [];
        snap.forEach((docSnap) => {
          list.push(docSnap.data() as PlayerAccount);
        });
        list.sort((a, b) => {
          const order: Record<PlayerAccountStatus, number> = {
            pending: 0,
            approved: 1,
            rejected: 2,
          };
          return order[a.status] - order[b.status];
        });
        setAccounts(list);
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'playerAccounts');
        setLoading(false);
      }
    );

    return () => unsub();
  }, [isAdmin]);

  const syncAccountToPublicPlayers = useCallback(
    async (account: PlayerAccount) => {
      const publicId = `acct_${account.uid}`;
      const playerRef = doc(db, 'legacyPlayers', publicId);
      try {
        const existingSnap = await getDoc(playerRef);
        const safeName = (account.displayName || 'ক্লাব সদস্য').trim().slice(0, 120);
        const safePhoto = sanitizeImageUrl(account.photoUrl);
        const safeShot = (account.favoriteShot || 'অলরাউন্ড').trim().slice(0, 140);
        const safeBio = (account.bio || 'Court Legacy-এর নিবন্ধিত সদস্য।').trim().slice(0, 2000);
        if (!existingSnap.exists()) {
          const seasonNum = Math.max(1, Math.min(200, Math.round(currentSeason || 1)));
          await setDoc(playerRef, {
            name: safeName,
            role: 'ক্লাব খেলোয়াড়',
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
        } else {
          await updateDoc(playerRef, {
            name: safeName,
            photoUrl: safePhoto,
            favoriteShot: safeShot,
            bio: safeBio,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `legacyPlayers/${publicId}`);
      }
    },
    [currentSeason]
  );

  const setAccountStatus = useCallback(
    async (uid: string, status: PlayerAccountStatus): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) return { ok: false, error: 'শুধু অ্যাডমিন পরিবর্তন করতে পারবেন।' };
      try {
        await updateDoc(doc(db, 'playerAccounts', uid), {
          status,
          updatedAt: serverTimestamp(),
        });
        if (status === 'approved') {
          const acct = accounts.find((a) => a.uid === uid);
          if (acct) {
            await syncAccountToPublicPlayers(acct);
          }
        }
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `playerAccounts/${uid}`);
        return { ok: false, error: 'স্ট্যাটাস আপডেট করা যায়নি।' };
      }
    },
    [isAdmin, accounts, syncAccountToPublicPlayers]
  );

  const deleteAccount = useCallback(
    async (uid: string): Promise<{ ok: boolean; error?: string }> => {
      if (!isAdmin) return { ok: false, error: 'শুধু অ্যাডমিন মুছে ফেলতে পারবেন।' };
      try {
        await deleteDoc(doc(db, 'playerAccounts', uid));
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `playerAccounts/${uid}`);
        return { ok: false, error: 'অ্যাকাউন্ট মোছা যায়নি।' };
      }
    },
    [isAdmin]
  );

  const pendingCount = accounts.filter((a) => a.status === 'pending').length;

  return {
    accounts,
    loading,
    pendingCount,
    approvePlayer: (uid: string) => setAccountStatus(uid, 'approved'),
    rejectPlayer: (uid: string) => setAccountStatus(uid, 'rejected'),
    setPending: (uid: string) => setAccountStatus(uid, 'pending'),
    deleteAccount,
  };
}
