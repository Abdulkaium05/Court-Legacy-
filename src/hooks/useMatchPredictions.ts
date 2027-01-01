import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getActiveDb, handleFirestoreError, OperationType } from '../firebase';
import type { MatchPredictionVote, PlayerAccount, PredictionChoice } from '../types/legacy';
import { toPredictionMatchKey } from '../utils/imageTransform';
import { pickLang } from '../utils/lang';

export interface MatchPredictionSummary {
  total: number;
  countA: number;
  countB: number;
  pctA: number;
  pctB: number;
  myChoice: PredictionChoice | null;
  votes: MatchPredictionVote[];
}

export function useMatchPredictions(
  currentUid: string | null,
  isApprovedPlayer: boolean,
  playerAccount: PlayerAccount | null,
  sessionKey = 'default'
) {
  const [votes, setVotes] = useState<MatchPredictionVote[]>([]);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  useEffect(() => {
    const activeDb = getActiveDb();
    const unsub = onSnapshot(
      query(collection(activeDb, 'matchPredictions'), limit(400)),
      (snap) => {
        const next: MatchPredictionVote[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          if (d.choice !== 'A' && d.choice !== 'B') return;
          next.push({
            id: docSnap.id,
            matchKey: String(d.matchKey ?? ''),
            uid: String(d.uid ?? ''),
            choice: d.choice,
            voterName: String(d.voterName ?? ''),
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          });
        });
        setVotes(next);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'matchPredictions')
    );
    return () => unsub();
  }, [sessionKey]);

  const byMatchKey = useMemo(() => {
    const map = new Map<string, MatchPredictionVote[]>();
    for (const v of votes) {
      const list = map.get(v.matchKey);
      if (list) list.push(v);
      else map.set(v.matchKey, [v]);
    }
    return map;
  }, [votes]);

  const getSummary = useCallback(
    (rawMatchId: string): MatchPredictionSummary => {
      const matchKey = toPredictionMatchKey(rawMatchId);
      const list = byMatchKey.get(matchKey) ?? [];
      let countA = 0;
      let countB = 0;
      let myChoice: PredictionChoice | null = null;
      for (const v of list) {
        if (v.choice === 'A') countA += 1;
        else countB += 1;
        if (currentUid && v.uid === currentUid) {
          myChoice = v.choice;
        }
      }
      const total = countA + countB;
      const pctA = total > 0 ? Math.round((countA / total) * 100) : 0;
      const pctB = total > 0 ? 100 - pctA : 0;
      return { total, countA, countB, pctA, pctB, myChoice, votes: list };
    },
    [byMatchKey, currentUid]
  );

  const castVote = useCallback(
    async (
      rawMatchId: string,
      choice: PredictionChoice
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!isApprovedPlayer || !currentUid) {
        return {
          ok: false,
          error: pickLang(
            'শুধু অনুমোদিত প্লেয়ার অ্যাকাউন্ট দিয়ে প্রেডিকশন ভোট দেওয়া যাবে।',
            'Only approved player accounts can vote on match predictions.'
          ),
        };
      }
      const matchKey = toPredictionMatchKey(rawMatchId);
      const voteId = `${matchKey}__${currentUid}`;
      const voterName = (playerAccount?.displayName || 'Player').trim().slice(0, 120) || 'Player';
      const existing = votes.find((v) => v.id === voteId);

      setBusyKey(matchKey);
      try {
        const ref = doc(getActiveDb(), 'matchPredictions', voteId);
        if (existing && existing.choice === choice) {
          // Clicking the active choice toggles off (removes the vote)
          await deleteDoc(ref);
          return { ok: true };
        }
        if (existing) {
          await updateDoc(ref, {
            choice,
            voterName,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            matchKey,
            uid: currentUid,
            choice,
            voterName,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `matchPredictions/${voteId}`);
        return {
          ok: false,
          error: pickLang('ভোট সংরক্ষণ করা যায়নি।', 'Could not save your prediction vote.'),
        };
      } finally {
        setBusyKey(null);
      }
    },
    [isApprovedPlayer, currentUid, playerAccount, votes]
  );

  return {
    votes,
    busyKey,
    getSummary,
    castVote,
  };
}
