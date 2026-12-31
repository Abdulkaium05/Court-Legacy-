import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LogOut,
  ShieldCheck,
  Terminal,
  UserCheck,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { ADMIN_EMAIL, isValidImageUrl } from '../firebase';
import {
  isSyntheticPhoneEmail,
  isValidPhoneInput,
  type AuthState,
} from '../hooks/useFirebaseAuth';
import { AvatarImage } from './AvatarImage';

interface AuthModalProps {
  auth: AuthState;
  onClose: () => void;
  onOpenAdminStudio?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  auth,
  onClose,
  onOpenAdminStudio,
}) => {
  const {
    user,
    isAdmin,
    playerAccount,
    playerLoading,
    authError,
    signInWithGoogle,
    signOutUser,
    registerPlayerAccount,
    updateOwnPlayerProfile,
    clearAuthError,
  } = auth;

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [favoriteShot, setFavoriteShot] = useState('');
  const [bio, setBio] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (playerAccount) {
      setDisplayName(playerAccount.displayName);
      setPhone(playerAccount.phone || '');
      setPhotoUrl(playerAccount.photoUrl || '');
      setFavoriteShot(playerAccount.favoriteShot || '');
      setBio(playerAccount.bio || '');
    } else if (user) {
      setDisplayName(user.displayName || '');
      setPhone('');
      setPhotoUrl(user.photoURL || '');
      setFavoriteShot('');
      setBio('');
    }
  }, [user, playerAccount]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (photoUrl.trim() && !isValidImageUrl(photoUrl)) {
      setFeedback({ ok: false, text: 'ছবির লিংকটি অবশ্যই https:// বা http:// দিয়ে শুরু হতে হবে।' });
      return;
    }
    if (phone.trim() && !isValidPhoneInput(phone)) {
      setFeedback({ ok: false, text: 'সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।' });
      return;
    }
    setSubmitting(true);
    const res = await registerPlayerAccount({
      displayName,
      phone,
      photoUrl,
      favoriteShot,
      bio,
    });
    setSubmitting(false);
    if (res.ok) {
      setFeedback({
        ok: true,
        text: 'আপনার আবেদন জমা হয়েছে! অ্যাডমিন অ্যাপ্রুভ করলে আপনি প্লেয়ার হিসেবে সাইন-ইন থাকতে পারবেন।',
      });
    } else {
      setFeedback({ ok: false, text: res.error || 'সমস্যা হয়েছে।' });
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (photoUrl.trim() && !isValidImageUrl(photoUrl)) {
      setFeedback({ ok: false, text: 'ছবির লিংকটি অবশ্যই https:// বা http:// দিয়ে শুরু হতে হবে।' });
      return;
    }
    if (phone.trim() && !isValidPhoneInput(phone)) {
      setFeedback({ ok: false, text: 'সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।' });
      return;
    }
    setSubmitting(true);
    const res = await updateOwnPlayerProfile({
      displayName,
      phone,
      photoUrl,
      favoriteShot,
      bio,
    });
    setSubmitting(false);
    if (res.ok) {
      setFeedback({ ok: true, text: 'আপনার প্রোফাইল আপডেট হয়েছে।' });
    } else {
      setFeedback({ ok: false, text: res.error || 'আপডেট করা যায়নি।' });
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="অ্যাকাউন্ট লগইন"
    >
      <div
        className="court-panel w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl p-6 space-y-5 animate-modal-spring"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-purple-500/20">
          <div>
            <h2 className="text-xl font-bold text-white">
              {!user
                ? 'সাইন-ইন ও সাইন-আপ'
                : isAdmin
                ? 'অ্যাডমিন অ্যাকাউন্ট'
                : 'খেলোয়াড় অ্যাকাউন্ট'}
            </h2>
            <p className="text-xs text-purple-300/75 mt-0.5">
              মোবাইল ও পাসওয়ার্ড অথবা Google দিয়ে প্লেয়ার ও অ্যাডমিন অ্যাকাউন্ট।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-2 rounded-xl text-purple-200/75 hover:text-white hover:bg-purple-500/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {(authError || feedback) && (
          <div
            className={`rounded-xl px-4 py-3 text-xs border ${
              feedback?.ok
                ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-200'
                : 'bg-rose-500/10 border-rose-400/35 text-rose-200'
            }`}
          >
            {feedback?.text || authError}
          </div>
        )}

        {/* 1) Signed Out State */}
        {!user && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                clearAuthError();
                void signInWithGoogle();
              }}
              className="w-full inline-flex items-center justify-center gap-3 rounded-2xl bg-purple-600 hover:bg-purple-500 px-5 py-3.5 text-sm font-semibold text-white cursor-pointer transition-colors"
            >
              <UserCheck className="w-5 h-5" />
              Google দিয়ে সাইন-ইন / সাইন-আপ করুন
            </button>

            <div className="rounded-2xl border border-purple-500/20 bg-[#0B0714] p-4 space-y-2 text-xs text-purple-200/80 leading-relaxed">
              <div className="font-semibold text-purple-100 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-purple-300" />
                কীভাবে কাজ করে?
              </div>
              <p>
                • <strong className="text-white">নতুন খেলোয়াড়:</strong> Google দিয়ে সাইন-আপ করলে
                আপনার আবেদন <span className="text-amber-300">অ্যাডমিন অনুমোদনের</span> জন্য অপেক্ষায়
                থাকবে। অ্যাপ্রুভ হলে আপনি খেলোয়াড় হিসেবে প্রবেশ করতে পারবেন।
              </p>
              <p>
                • <strong className="text-white">অ্যাডমিন:</strong> নির্ধারিত অ্যাডমিন ইমেইল দিয়ে
                সাইন-ইন করলেই পোস্ট, খেলোয়াড় ও লাইভ টুর্নামেন্ট এডিট করার পূর্ণ অ্যাক্সেস পাবেন।
              </p>
              <p className="text-purple-300/70">
                • সাধারণ দর্শকরা লগইন ছাড়াই সব পোস্ট ও লাইভ টুর্নামেন্ট দেখতে পারবেন।
              </p>
            </div>
          </div>
        )}

        {/* 2) Signed in as Verified Owner Admin */}
        {user && isAdmin && (
          <div className="space-y-4">
            <div className="admin-console-surface relative overflow-hidden rounded-2xl border border-emerald-400/45 bg-[#040B08] p-4 space-y-3 shadow-[0_12px_30px_-14px_rgba(16,185,129,0.5)]">
              <span aria-hidden="true" className="admin-scan-bar" />
              <div className="relative z-10 flex items-center justify-between gap-2 pb-2 border-b border-emerald-500/25 font-mono-tabular text-[10px] tracking-widest uppercase">
                <span className="inline-flex items-center gap-1.5 text-cyan-300 font-bold">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  CLEARANCE: OWNER_ADMIN
                </span>
                <span className="text-emerald-300 font-bold">ROOT</span>
              </div>
              <div className="relative z-10 flex items-center gap-3.5">
                <AvatarImage src={user.photoURL} alt={user.displayName || 'Admin'} sizeClass="w-12 h-12" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-50">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="truncate">{user.displayName || 'Admin'}</span>
                  </div>
                  <div className="font-mono-tabular text-xs text-cyan-300/90 truncate">{ADMIN_EMAIL}</div>
                  <div className="text-[11px] text-emerald-200/75 mt-0.5">
                    পূর্ণ এডিট ও প্লেয়ার অ্যাপ্রুভাল ক্ষমতা সক্রিয়
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {onOpenAdminStudio && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdminStudio();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 border border-emerald-300/40 px-4 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  <Terminal className="w-4 h-4" />
                  কমান্ড স্টুডিও খুলুন
                </button>
              )}
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-[#06120E] hover:bg-emerald-950 px-4 py-2.5 text-sm text-emerald-100 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                লগআউট
              </button>
            </div>
          </div>
        )}

        {/* 3) Signed in as Player — Loading */}
        {user && !isAdmin && playerLoading && (
          <div className="py-8 text-center text-sm text-purple-200/80">
            অ্যাকাউন্টের অবস্থা যাচাই করা হচ্ছে...
          </div>
        )}

        {/* 4) Signed in as New Player — Complete Signup Form */}
        {user && !isAdmin && !playerLoading && !playerAccount && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div className="rounded-xl border border-purple-500/25 bg-[#0B0714] px-3.5 py-2.5 flex items-center gap-3 text-xs text-purple-200/85">
              <UserPlus className="w-4 h-4 text-purple-300 shrink-0" />
              <span className="truncate">
                নতুন প্লেয়ার নিবন্ধন
                {user.email && !isSyntheticPhoneEmail(user.email) ? `: ${user.email}` : ''}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <AvatarImage src={photoUrl || user.photoURL} alt={displayName || 'P'} sizeClass="w-14 h-14" />
              <div className="flex-1">
                <label className="block text-xs font-medium text-purple-200 mb-1">
                  প্রোফাইল ছবির লিংক (Image URL)
                </label>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">আপনার নাম *</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="যেমন: রাফি আহমেদ"
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">মোবাইল নম্বর</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">পছন্দের শট</label>
              <input
                type="text"
                value={favoriteShot}
                onChange={(e) => setFavoriteShot(e.target.value)}
                placeholder="যেমন: জাম্প স্ম্যাশ / নেট ড্রপ"
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">সংক্ষিপ্ত পরিচয়</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="আপনার খেলার ধরন লিখুন..."
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                {submitting ? 'জমা হচ্ছে...' : 'অ্যাপ্রুভালের জন্য জমা দিন'}
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="rounded-xl border border-purple-500/35 bg-[#140D24] px-3.5 py-2.5 text-xs text-purple-200 cursor-pointer"
              >
                বাতিল
              </button>
            </div>
          </form>
        )}

        {/* 5) Pending Approval State */}
        {user && !isAdmin && playerAccount?.status === 'pending' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-5 text-center space-y-2.5">
              <Clock className="w-9 h-9 text-amber-300 mx-auto" />
              <h3 className="text-base font-bold text-white">অ্যাডমিন অনুমোদনের অপেক্ষায়</h3>
              <p className="text-xs text-amber-100/90 leading-relaxed">
                ধন্যবাদ, <strong>{playerAccount.displayName}</strong>! আপনার প্লেয়ার অ্যাকাউন্টটি
                অ্যাডমিন অ্যাপ্রুভ করলেই আপনি সক্রিয় খেলোয়াড় হিসেবে লগইন করতে পারবেন।
                তবে এখনই আপনি সব পোস্ট ও লাইভ টুর্নামেন্ট দেখতে পারবেন।
              </p>
            </div>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2.5 text-sm text-purple-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              লগআউট করুন
            </button>
          </div>
        )}

        {/* 6) Rejected State */}
        {user && !isAdmin && playerAccount?.status === 'rejected' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-rose-400/40 bg-rose-500/10 p-5 text-center space-y-2.5">
              <XCircle className="w-9 h-9 text-rose-300 mx-auto" />
              <h3 className="text-base font-bold text-white">আবেদন অনুমোদিত হয়নি</h3>
              <p className="text-xs text-rose-100/90 leading-relaxed">
                আপনার প্লেয়ার সাইন-আপ আবেদনটি অ্যাডমিন অনুমোদন করেননি। প্রয়োজনে ক্লাব অ্যাডমিনের
                সাথে যোগাযোগ করুন।
              </p>
            </div>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2.5 text-sm text-purple-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              লগআউট করুন
            </button>
          </div>
        )}

        {/* 7) Approved Player Profile View */}
        {user && !isAdmin && playerAccount?.status === 'approved' && (
          <form onSubmit={handleUpdateProfile} className="space-y-3.5">
            <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 flex items-center gap-3">
              <AvatarImage src={photoUrl || playerAccount.photoUrl} alt={playerAccount.displayName} sizeClass="w-12 h-12" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span className="truncate">{playerAccount.displayName}</span>
                </div>
                <div className="text-[11px] text-emerald-200/90">
                  অনুমোদিত খেলোয়াড় · লাইভ ভিউ সক্রিয় (রিড-অনলি)
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">নাম</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">মোবাইল নম্বর</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">
                প্রোফাইল ছবির লিংক (Image URL)
              </label>
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">পছন্দের শট</label>
              <input
                type="text"
                value={favoriteShot}
                onChange={(e) => setFavoriteShot(e.target.value)}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">সংক্ষিপ্ত পরিচয়</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                {submitting ? 'সেভ হচ্ছে...' : 'প্রোফাইল আপডেট'}
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#140D24] px-4 py-2.5 text-xs text-purple-100 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                লগআউট
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
