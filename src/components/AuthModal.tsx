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
import { useLanguage } from '../context/LanguageContext';
import { ADMIN_EMAIL, isValidImageUrl } from '../firebase';
import {
  isSyntheticPhoneEmail,
  isValidPhoneInput,
  type AuthState,
} from '../hooks/useFirebaseAuth';
import { AvatarImage } from './AvatarImage';
import { SwitchAccountPanel } from './SwitchAccountPanel';

interface AuthModalProps {
  auth: AuthState;
  onClose: () => void;
  onOpenAdminStudio?: () => void;
  onOpenSwitchPage?: (tab: 'login' | 'signup' | 'admin') => void;
  onAccountSwitched?: (targetRole: 'admin' | 'player') => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  auth,
  onClose,
  onOpenAdminStudio,
  onOpenSwitchPage,
  onAccountSwitched,
}) => {
  const { t } = useLanguage();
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
      setFeedback({
        ok: false,
        text: t('ছবির লিংকটি অবশ্যই https:// বা http:// দিয়ে শুরু হতে হবে।', 'Image URL must start with https:// or http://.'),
      });
      return;
    }
    if (phone.trim() && !isValidPhoneInput(phone)) {
      setFeedback({
        ok: false,
        text: t('সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।', 'Enter a valid mobile number (e.g. 017XXXXXXXX).'),
      });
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
        text: t(
          'আপনার আবেদন জমা হয়েছে! অ্যাডমিন অ্যাপ্রুভ করলে আপনি প্লেয়ার হিসেবে সাইন-ইন থাকতে পারবেন।',
          'Application submitted! Once approved by the admin, you can sign in as an active player.'
        ),
      });
    } else {
      setFeedback({ ok: false, text: res.error || t('সমস্যা হয়েছে।', 'Something went wrong.') });
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (photoUrl.trim() && !isValidImageUrl(photoUrl)) {
      setFeedback({
        ok: false,
        text: t('ছবির লিংকটি অবশ্যই https:// বা http:// দিয়ে শুরু হতে হবে।', 'Image URL must start with https:// or http://.'),
      });
      return;
    }
    if (phone.trim() && !isValidPhoneInput(phone)) {
      setFeedback({
        ok: false,
        text: t('সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।', 'Enter a valid mobile number (e.g. 017XXXXXXXX).'),
      });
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
      setFeedback({ ok: true, text: t('আপনার প্রোফাইল আপডেট হয়েছে।', 'Your profile has been updated.') });
    } else {
      setFeedback({ ok: false, text: res.error || t('আপডেট করা যায়নি।', 'Could not update profile.') });
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('অ্যাকাউন্ট লগইন', 'Account Login')}
    >
      <div
        className="court-panel w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl p-6 space-y-5 animate-modal-spring"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-purple-500/20">
          <div>
            <h2 className="text-xl font-bold text-white">
              {!user
                ? t('সাইন-ইন ও সাইন-আপ', 'Sign In & Sign Up')
                : isAdmin
                ? t('অ্যাডমিন অ্যাকাউন্ট', 'Admin Account')
                : t('খেলোয়াড় অ্যাকাউন্ট', 'Player Account')}
            </h2>
            <p className="text-xs text-purple-300/75 mt-0.5">
              {t(
                'মোবাইল ও পাসওয়ার্ড অথবা Google দিয়ে প্লেয়ার ও অ্যাডমিন অ্যাকাউন্ট।',
                'Sign in with Mobile & Password or Google for player and admin access.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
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
            <SwitchAccountPanel
              auth={auth}
              showRoleActions={false}
              onSwitched={(role) => {
                onClose();
                onAccountSwitched?.(role);
              }}
            />

            <button
              type="button"
              onClick={() => {
                clearAuthError();
                void signInWithGoogle();
              }}
              className="w-full inline-flex items-center justify-center gap-3 rounded-2xl bg-purple-600 hover:bg-purple-500 px-5 py-3.5 text-sm font-semibold text-white cursor-pointer transition-colors"
            >
              <UserCheck className="w-5 h-5" />
              {t('Google দিয়ে সাইন-ইন / সাইন-আপ করুন', 'Continue with Google')}
            </button>

            <div className="rounded-2xl border border-purple-500/20 bg-[#0B0714] p-4 space-y-2 text-xs text-purple-200/80 leading-relaxed">
              <div className="font-semibold text-purple-100 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-purple-300" />
                {t('কীভাবে কাজ করে?', 'How it works')}
              </div>
              <p>
                • <strong className="text-white">{t('নতুন খেলোয়াড়:', 'New Players:')}</strong>{' '}
                {t(
                  'Google দিয়ে সাইন-আপ করলে আপনার আবেদন অ্যাডমিন অনুমোদনের জন্য অপেক্ষায় থাকবে। অ্যাপ্রুভ হলে আপনি খেলোয়াড় হিসেবে প্রবেশ করতে পারবেন।',
                  'After signing up, your application awaits admin approval before you can enter as a registered player.'
                )}
              </p>
              <p>
                • <strong className="text-white">{t('অ্যাডমিন:', 'Admin:')}</strong>{' '}
                {t(
                  'নির্ধারিত অ্যাডমিন ইমেইল দিয়ে সাইন-ইন করলেই পোস্ট, খেলোয়াড় ও লাইভ টুর্নামেন্ট এডিট করার পূর্ণ অ্যাক্সেস পাবেন।',
                  'Sign in with the designated admin email for full control over posts, players, and live tournaments.'
                )}
              </p>
              <p className="text-purple-300/70">
                • {t(
                  'সাধারণ দর্শকরা লগইন ছাড়াই সব পোস্ট ও লাইভ টুর্নামেন্ট দেখতে পারবেন।',
                  'Public viewers can browse all stories and live tournaments without signing in.'
                )}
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
                    {t('পূর্ণ এডিট ও প্লেয়ার অ্যাপ্রুভাল ক্ষমতা সক্রিয়', 'Full edit & player approval access active')}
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
                  {t('কমান্ড স্টুডিও খুলুন', 'Open Command Studio')}
                </button>
              )}
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-[#06120E] hover:bg-emerald-950 px-4 py-2.5 text-sm text-emerald-100 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                {t('লগআউট', 'Sign Out')}
              </button>
            </div>

            <SwitchAccountPanel
              auth={auth}
              onOpenPage={(tab) => {
                onClose();
                onOpenSwitchPage?.(tab);
              }}
              onSwitched={(role) => {
                onClose();
                onAccountSwitched?.(role);
              }}
            />
          </div>
        )}

        {/* 3) Signed in as Player — Loading */}
        {user && !isAdmin && playerLoading && (
          <div className="py-8 text-center text-sm text-purple-200/80">
            {t('অ্যাকাউন্টের অবস্থা যাচাই করা হচ্ছে...', 'Checking account status...')}
          </div>
        )}

        {/* 4) Signed in as New Player — Complete Signup Form */}
        {user && !isAdmin && !playerLoading && !playerAccount && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div className="rounded-xl border border-purple-500/25 bg-[#0B0714] px-3.5 py-2.5 flex items-center gap-3 text-xs text-purple-200/85">
              <UserPlus className="w-4 h-4 text-purple-300 shrink-0" />
              <span className="truncate">
                {t('নতুন প্লেয়ার নিবন্ধন', 'New Player Registration')}
                {user.email && !isSyntheticPhoneEmail(user.email) ? `: ${user.email}` : ''}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <AvatarImage src={photoUrl || user.photoURL} alt={displayName || 'P'} sizeClass="w-14 h-14" />
              <div className="flex-1">
                <label className="block text-xs font-medium text-purple-200 mb-1">
                  {t('প্রোফাইল ছবির লিংক (Image URL)', 'Profile Photo URL')}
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
              <label className="block text-xs font-medium text-purple-200 mb-1">
                {t('আপনার নাম *', 'Full Name *')}
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t('যেমন: রাফি আহমেদ', 'e.g. Rafi Ahmed')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">
                {t('মোবাইল নম্বর', 'Mobile Number')}
              </label>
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
                {t('পছন্দের শট', 'Favorite Shot')}
              </label>
              <input
                type="text"
                value={favoriteShot}
                onChange={(e) => setFavoriteShot(e.target.value)}
                placeholder={t('যেমন: জাম্প স্ম্যাশ / নেট ড্রপ', 'e.g. Jump Smash / Net Drop')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">
                {t('সংক্ষিপ্ত পরিচয়', 'Short Bio')}
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={t('আপনার খেলার ধরন লিখুন...', 'Describe your play style...')}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                {submitting ? t('জমা হচ্ছে...', 'Submitting...') : t('অ্যাপ্রুভালের জন্য জমা দিন', 'Submit for Approval')}
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="rounded-xl border border-purple-500/35 bg-[#140D24] px-3.5 py-2.5 text-xs text-purple-200 cursor-pointer"
              >
                {t('বাতিল', 'Cancel')}
              </button>
            </div>
          </form>
        )}

        {/* 5) Pending Approval State */}
        {user && !isAdmin && playerAccount?.status === 'pending' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-5 text-center space-y-2.5">
              <Clock className="w-9 h-9 text-amber-300 mx-auto" />
              <h3 className="text-base font-bold text-white">
                {t('অ্যাডমিন অনুমোদনের অপেক্ষায়', 'Awaiting Admin Approval')}
              </h3>
              <p className="text-xs text-amber-100/90 leading-relaxed">
                {t(
                  `ধন্যবাদ, ${playerAccount.displayName}! আপনার প্লেয়ার অ্যাকাউন্টটি অ্যাডমিন অ্যাপ্রুভ করলেই আপনি সক্রিয় খেলোয়াড় হিসেবে লগইন করতে পারবেন। তবে এখনই আপনি সব পোস্ট ও লাইভ টুর্নামেন্ট দেখতে পারবেন।`,
                  `Thank you, ${playerAccount.displayName}! Once the admin approves your account you can sign in as an active player. In the meantime you can browse all stories and live tournaments.`
                )}
              </p>
            </div>
            <SwitchAccountPanel
              auth={auth}
              onOpenPage={(tab) => {
                onClose();
                onOpenSwitchPage?.(tab);
              }}
              onSwitched={(role) => {
                onClose();
                onAccountSwitched?.(role);
              }}
            />
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2.5 text-sm text-purple-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              {t('লগআউট করুন', 'Sign Out')}
            </button>
          </div>
        )}

        {/* 6) Rejected State */}
        {user && !isAdmin && playerAccount?.status === 'rejected' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-rose-400/40 bg-rose-500/10 p-5 text-center space-y-2.5">
              <XCircle className="w-9 h-9 text-rose-300 mx-auto" />
              <h3 className="text-base font-bold text-white">
                {t('আবেদন অনুমোদিত হয়নি', 'Application Not Approved')}
              </h3>
              <p className="text-xs text-rose-100/90 leading-relaxed">
                {t(
                  'আপনার প্লেয়ার সাইন-আপ আবেদনটি অ্যাডমিন অনুমোদন করেননি। প্রয়োজনে ক্লাব অ্যাডমিনের সাথে যোগাযোগ করুন।',
                  'Your player signup request was not approved. Please contact the club admin if needed.'
                )}
              </p>
            </div>
            <SwitchAccountPanel
              auth={auth}
              onOpenPage={(tab) => {
                onClose();
                onOpenSwitchPage?.(tab);
              }}
              onSwitched={(role) => {
                onClose();
                onAccountSwitched?.(role);
              }}
            />
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2.5 text-sm text-purple-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              {t('লগআউট করুন', 'Sign Out')}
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
                  {t('অনুমোদিত খেলোয়াড় · লাইভ ভিউ সক্রিয় (রিড-অনলি)', 'Approved Player · Live View Active (Read-only)')}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">
                {t('নাম', 'Name')}
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">
                {t('মোবাইল নম্বর', 'Mobile Number')}
              </label>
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
                {t('প্রোফাইল ছবির লিংক (Image URL)', 'Profile Photo URL')}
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
              <label className="block text-xs font-medium text-purple-200 mb-1">
                {t('পছন্দের শট', 'Favorite Shot')}
              </label>
              <input
                type="text"
                value={favoriteShot}
                onChange={(e) => setFavoriteShot(e.target.value)}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">
                {t('সংক্ষিপ্ত পরিচয়', 'Short Bio')}
              </label>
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
                {submitting ? t('সেভ হচ্ছে...', 'Saving...') : t('প্রোফাইল আপডেট', 'Update Profile')}
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#140D24] px-4 py-2.5 text-xs text-purple-100 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                {t('লগআউট', 'Sign Out')}
              </button>
            </div>

            <SwitchAccountPanel
              auth={auth}
              onOpenPage={(tab) => {
                onClose();
                onOpenSwitchPage?.(tab);
              }}
              onSwitched={(role) => {
                onClose();
                onAccountSwitched?.(role);
              }}
            />
          </form>
        )}
      </div>
    </div>
  );
};
