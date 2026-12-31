import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  Palette,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { LEGACY_IMAGES } from '../data/legacyMock';
import { ADMIN_EMAIL, isValidImageUrl } from '../firebase';
import {
  isSyntheticPhoneEmail,
  isValidPhoneInput,
  type AuthState,
} from '../hooks/useFirebaseAuth';
import type { AppTheme } from '../types/theme';
import { AvatarImage } from './AvatarImage';
import { SwitchAccountPanel } from './SwitchAccountPanel';

interface AuthPageProps {
  auth: AuthState;
  brandName: string;
  foundedYear: number;
  currentSeason: number;
  tagline: string;
  clubHeroImageUrl?: string;
  theme: AppTheme;
  initialTab?: 'login' | 'signup' | 'admin';
  forceSwitch?: boolean;
  onCancelSwitch?: () => void;
  onAccountSwitched?: (targetRole: 'admin' | 'player') => void;
  onContinueAsViewer: () => void;
  onEnterApp: () => void;
  onOpenAdminStudio: () => void;
  onOpenThemePicker: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  auth,
  brandName,
  foundedYear,
  currentSeason,
  tagline,
  clubHeroImageUrl,
  theme,
  initialTab = 'login',
  forceSwitch = false,
  onCancelSwitch,
  onAccountSwitched,
  onContinueAsViewer,
  onEnterApp,
  onOpenAdminStudio,
  onOpenThemePicker,
}) => {
  const {
    user,
    isAdmin,
    playerAccount,
    playerLoading,
    authError,
    clearAuthError,
    signInWithGoogle,
    signInWithPhonePassword,
    signUpWithPhonePassword,
    registerPlayerAccount,
    signOutUser,
  } = auth;

  const { lang, setLang, t, num } = useLanguage();
  const isSky = theme === 'sky';
  const [mode, setMode] = useState<'login' | 'signup' | 'admin'>(initialTab);
  const [showSwitchForm, setShowSwitchForm] = useState(forceSwitch);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [adminSigningIn, setAdminSigningIn] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Login form state
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Signup / Complete profile form state
  const [fullName, setFullName] = useState(user?.displayName || '');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [photoUrl, setPhotoUrl] = useState(user?.photoURL || '');
  const [favoriteShot, setFavoriteShot] = useState('');
  const [bio, setBio] = useState('');

  const switchMode = (next: 'login' | 'signup' | 'admin') => {
    setMode(next);
    setFeedback(null);
    clearAuthError();
  };

  const handleAdminGoogleSignIn = async () => {
    setFeedback(null);
    clearAuthError();
    setAdminSigningIn(true);
    const ok = await signInWithGoogle(ADMIN_EMAIL, { newSlot: Boolean(showSwitchForm && user) });
    setAdminSigningIn(false);
    if (ok && (showSwitchForm || user)) {
      setShowSwitchForm(false);
      onAccountSwitched?.('admin');
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    clearAuthError();
    if (!isValidPhoneInput(loginPhone)) {
      setFeedback({
        ok: false,
        text: t('সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।', 'Enter a valid mobile number (e.g. 017XXXXXXXX).'),
      });
      return;
    }
    setSubmitting(true);
    const res = await signInWithPhonePassword(loginPhone, loginPassword, {
      newSlot: Boolean(showSwitchForm && user),
    });
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ ok: false, text: res.error || t('লগইন করা যায়নি।', 'Login failed.') });
    } else if (showSwitchForm || user) {
      setShowSwitchForm(false);
      onAccountSwitched?.('player');
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    clearAuthError();

    if (!fullName.trim()) {
      setFeedback({ ok: false, text: t('আপনার পুরো নাম লিখুন।', 'Please enter your full name.') });
      return;
    }
    if (!isValidPhoneInput(signupPhone)) {
      setFeedback({
        ok: false,
        text: t('সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।', 'Enter a valid mobile number (e.g. 017XXXXXXXX).'),
      });
      return;
    }
    if (signupPassword.length < 6) {
      setFeedback({
        ok: false,
        text: t('পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।', 'Password must be at least 6 characters.'),
      });
      return;
    }
    if (signupPassword !== confirmPassword) {
      setFeedback({ ok: false, text: t('দুইটি পাসওয়ার্ড এক রকম হয়নি।', 'Passwords do not match.') });
      return;
    }
    if (photoUrl.trim() && !isValidImageUrl(photoUrl)) {
      setFeedback({
        ok: false,
        text: t(
          'ছবির লিংকটি https:// বা http:// দিয়ে শুরু হতে হবে।',
          'Image URL must start with https:// or http://.'
        ),
      });
      return;
    }

    setSubmitting(true);
    const res = await signUpWithPhonePassword(
      {
        displayName: fullName,
        phone: signupPhone,
        password: signupPassword,
        photoUrl,
        favoriteShot,
        bio,
      },
      { newSlot: Boolean(showSwitchForm && user) }
    );
    setSubmitting(false);

    if (res.ok) {
      setFeedback({
        ok: true,
        text: t(
          'সাইন-আপ সম্পন্ন হয়েছে! অ্যাডমিন অ্যাপ্রুভ করলে আপনি প্লেয়ার হিসেবে প্রবেশ করতে পারবেন।',
          'Sign-up complete! Once approved by the admin, you can access your player profile.'
        ),
      });
    } else {
      setFeedback({ ok: false, text: res.error || t('সাইন-আপ করা যায়নি।', 'Sign-up failed.') });
    }
  };

  const handleCompleteGoogleProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!fullName.trim()) {
      setFeedback({ ok: false, text: t('আপনার পুরো নাম লিখুন।', 'Please enter your full name.') });
      return;
    }
    if (signupPhone.trim() && !isValidPhoneInput(signupPhone)) {
      setFeedback({
        ok: false,
        text: t('সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।', 'Enter a valid mobile number (e.g. 017XXXXXXXX).'),
      });
      return;
    }
    if (photoUrl.trim() && !isValidImageUrl(photoUrl)) {
      setFeedback({
        ok: false,
        text: t(
          'ছবির লিংকটি https:// বা http:// দিয়ে শুরু হতে হবে।',
          'Image URL must start with https:// or http://.'
        ),
      });
      return;
    }

    setSubmitting(true);
    const res = await registerPlayerAccount({
      displayName: fullName,
      phone: signupPhone,
      photoUrl,
      favoriteShot,
      bio,
    });
    setSubmitting(false);
    if (res.ok) {
      setFeedback({
        ok: true,
        text: t(
          'আপনার আবেদন জমা হয়েছে! অ্যাডমিন অ্যাপ্রুভ করলে আপনি সক্রিয় খেলোয়াড় হিসেবে প্রবেশ করতে পারবেন।',
          'Request submitted! Once approved by the admin, you will have player access.'
        ),
      });
    } else {
      setFeedback({ ok: false, text: res.error || t('আবেদন জমা দেওয়া যায়নি।', 'Could not submit request.') });
    }
  };

  const inputClass = isSky
    ? 'w-full rounded-xl bg-white border border-sky-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500'
    : 'w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2.5 text-sm text-white placeholder:text-purple-300/40 focus:outline-none focus:border-purple-400';

  const labelClass = isSky
    ? 'block text-xs font-medium text-slate-700 mb-1'
    : 'block text-xs font-medium text-purple-200 mb-1';

  const subtleBtnClass = isSky
    ? 'inline-flex items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50/80 hover:bg-sky-100 px-4 py-2.5 text-sm font-medium text-sky-900 cursor-pointer transition-colors'
    : 'inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2.5 text-sm font-medium text-purple-100 cursor-pointer transition-colors';

  const yearsPlaying = Math.max(1, new Date().getFullYear() - foundedYear + 1);

  return (
    <div
      className={`min-h-dvh flex flex-col ${
        isSky ? 'text-slate-900' : 'text-[#F5F3FF]'
      }`}
    >
      {/* Top minimal bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div
          className={`font-script text-2xl sm:text-3xl ${
            isSky ? 'text-sky-600' : 'text-[#E9D5FF]'
          }`}
        >
          {brandName}
        </div>
        <div className="flex items-center gap-2">
          <div
            className={`inline-flex items-center rounded-xl border p-0.5 text-xs font-semibold ${
              isSky
                ? 'border-sky-200 bg-white/90'
                : 'border-purple-500/30 bg-[#140D24]/90'
            }`}
          >
            <button
              type="button"
              onClick={() => setLang('bn')}
              className={`px-2 py-1 rounded-lg cursor-pointer transition-colors ${
                lang === 'bn'
                  ? 'bg-purple-600 text-white'
                  : isSky
                  ? 'text-slate-600 hover:text-slate-900'
                  : 'text-purple-200/75 hover:text-white'
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2 py-1 rounded-lg cursor-pointer transition-colors ${
                lang === 'en'
                  ? 'bg-purple-600 text-white'
                  : isSky
                  ? 'text-slate-600 hover:text-slate-900'
                  : 'text-purple-200/75 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>
          <button
            type="button"
            onClick={onContinueAsViewer}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
              isSky
                ? 'border-sky-200 bg-white/90 hover:bg-sky-50 text-sky-700'
                : 'border-purple-500/30 bg-[#140D24]/90 hover:bg-purple-900/40 text-purple-100'
            }`}
          >
            <Eye className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t('ভিউয়ার মোড', 'Viewer Mode')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenThemePicker}
            aria-label={t('থিম পরিবর্তন করুন', 'Change theme')}
            className={`inline-flex items-center justify-center rounded-xl border w-9 h-9 sm:w-10 sm:h-10 cursor-pointer transition-colors ${
              isSky
                ? 'border-sky-200 bg-white/90 hover:bg-sky-50 text-sky-700'
                : 'border-purple-500/30 bg-[#140D24]/90 hover:bg-purple-900/40 text-purple-100'
            }`}
          >
            <Palette className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-8 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Left Editorial Showcase (visible on desktop) */}
          <div className="hidden lg:flex lg:col-span-6 flex-col gap-6">
            <div className="space-y-3">
              <div
                className={`text-xs font-semibold tracking-wide flex items-center gap-2 ${
                  isSky ? 'text-sky-700' : 'text-purple-300'
                }`}
              >
                <span>{t(`যাত্রা শুরু ${num(foundedYear)}`, `Est. ${foundedYear}`)}</span>
                <span aria-hidden="true">·</span>
                <span>{t(`সিজন ${num(currentSeason)} চলছে`, `Season ${currentSeason}`)}</span>
                <span aria-hidden="true">·</span>
                <span>{t(`${num(yearsPlaying)} বছরের ঐতিহ্য`, `${yearsPlaying} years legacy`)}</span>
              </div>
              <h1
                className={`text-4xl xl:text-5xl font-bold leading-tight text-balance ${
                  isSky ? 'text-slate-900' : 'text-white'
                }`}
              >
                {t('আমাদের মাঠ, আমাদের স্মৃতি, আমাদের লড়াই।', 'Our court, our memories, our battle.')}
              </h1>
              <p
                className={`text-sm leading-relaxed max-w-lg ${
                  isSky ? 'text-slate-600' : 'text-purple-200/80'
                }`}
              >
                {t(
                  `${num(foundedYear)} সাল থেকে শুরু হওয়া আমাদের ব্যাডমিন্টন ক্লাবের প্রতিটি সিজন, খেলোয়াড়দের প্রোফাইল, পোস্ট ও লাইভ টুর্নামেন্টের স্কোর দেখতে ভিউয়ার হিসেবে প্রবেশ করুন — অথবা খেলোয়াড় হিসেবে সাইন-আপ করুন।`,
                  `Explore every season since ${foundedYear}, player profiles, stories, and live tournament scores as a viewer — or sign up as a player.`
                )}
              </p>
            </div>

            <div className="relative rounded-3xl overflow-hidden border border-purple-500/30 aspect-[16/10] bg-[#0D0818]">
              <img
                src={isValidImageUrl(clubHeroImageUrl) ? clubHeroImageUrl!.trim() : LEGACY_IMAGES.hero}
                alt={t('Court Legacy রাতের ব্যাডমিন্টন কোর্ট', 'Court Legacy night badminton court')}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07050D]/85 via-[#07050D]/20 to-transparent" />
              <div className="photo-scrim-text absolute bottom-5 left-5 right-5">
                <div className="font-script text-2xl text-[#E9D5FF]">{tagline}</div>
                <div className="text-xs text-purple-200/85 mt-1">
                  {t(
                    'সাধারণ দর্শকদের কোনো লগইন লাগবে না — সরাসরি লাইভ টুর্নামেন্ট ও পোস্ট দেখুন।',
                    'No login required for viewers — explore live tournaments and stories directly.'
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Focused Auth Card */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto">
            <div className="court-panel rounded-3xl p-5 sm:p-7 space-y-5">
              {/* Mobile intro heading */}
              <div className="lg:hidden text-center space-y-1">
                <div
                  className={`text-[11px] font-semibold ${
                    isSky ? 'text-sky-700' : 'text-purple-300'
                  }`}
                >
                  {t(
                    `শুরু ${num(foundedYear)} · সিজন ${num(currentSeason)}`,
                    `Est. ${num(foundedYear)} · Season ${num(currentSeason)}`
                  )}
                </div>
                <h1
                  className={`text-xl font-bold ${isSky ? 'text-slate-900' : 'text-white'}`}
                >
                  {t(`${brandName}-এ স্বাগতম`, `Welcome to ${brandName}`)}
                </h1>
              </div>

              {(feedback || authError) && (
                <div
                  className={`rounded-xl px-4 py-3 text-xs leading-relaxed border ${
                    feedback?.ok
                      ? isSky
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200'
                      : isSky
                      ? 'bg-rose-50 border-rose-300 text-rose-800'
                      : 'bg-rose-500/12 border-rose-400/40 text-rose-200'
                  }`}
                >
                  {feedback?.text || authError}
                </div>
              )}

              {/* STATE A: Signed Out — OR Switching Account While Signed In */}
              {(!user || showSwitchForm) && (
                <>
                  {user && showSwitchForm && (
                    <div
                      className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs ${
                        isSky
                          ? 'border-sky-200 bg-sky-50 text-sky-900'
                          : 'border-purple-500/30 bg-[#120B21] text-purple-100'
                      }`}
                    >
                      <span className="truncate">
                        {t('বর্তমান অ্যাকাউন্ট:', 'Active:')}{' '}
                        <strong>
                          {isAdmin
                            ? t('অ্যাডমিন', 'Admin')
                            : playerAccount?.displayName || user.displayName || t('প্লেয়ার', 'Player')}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowSwitchForm(false);
                          onCancelSwitch?.();
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-purple-300 hover:underline shrink-0 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        {t('ফিরে যান', 'Back')}
                      </button>
                    </div>
                  )}

                  <SwitchAccountPanel
                    auth={auth}
                    isSky={isSky}
                    showRoleActions={false}
                    onSwitched={(role) => {
                      setShowSwitchForm(false);
                      onAccountSwitched?.(role);
                    }}
                  />

                  <div
                    className={`grid grid-cols-3 gap-1 p-1 rounded-2xl border ${
                      isSky
                        ? 'bg-sky-50 border-sky-200'
                        : 'bg-[#0B0714] border-purple-500/25'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className={`py-2.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                        mode === 'login'
                          ? 'bg-purple-600 text-white'
                          : isSky
                          ? 'text-slate-600 hover:text-slate-900'
                          : 'text-purple-200/75 hover:text-white'
                      }`}
                    >
                      {t('লগইন', 'Login')}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className={`py-2.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                        mode === 'signup'
                          ? 'bg-purple-600 text-white'
                          : isSky
                          ? 'text-slate-600 hover:text-slate-900'
                          : 'text-purple-200/75 hover:text-white'
                      }`}
                    >
                      {t('সাইন-আপ', 'Sign Up')}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('admin')}
                      className={`inline-flex items-center justify-center gap-1 py-2.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                        mode === 'admin'
                          ? 'bg-emerald-600 text-white'
                          : isSky
                          ? 'text-emerald-700 hover:text-emerald-900'
                          : 'text-emerald-300/85 hover:text-emerald-100'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('অ্যাডমিন', 'Admin')}</span>
                    </button>
                  </div>

                  {mode === 'admin' ? (
                    <div className="space-y-4 py-1">
                      <div className="admin-console-surface relative overflow-hidden rounded-2xl border border-emerald-400/45 bg-[#040B08] p-5 space-y-4 text-left shadow-[0_14px_40px_-14px_rgba(16,185,129,0.45)]">
                        {/* Subtle cyan scan sweep */}
                        <span aria-hidden="true" className="admin-scan-bar" />

                        {/* Console top chrome */}
                        <div className="relative z-10 flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-500/25">
                          <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold tracking-wider text-cyan-300">
                            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                            <span>CONSOLE // ADMIN_ACCESS</span>
                          </div>
                          <span className="font-mono-tabular text-[10px] font-bold tracking-widest text-emerald-300/90 uppercase">
                            OWNER
                          </span>
                        </div>

                        <div className="relative z-10 flex items-center gap-3.5">
                          <div className="relative w-14 h-14 shrink-0 rounded-2xl bg-[#071611] border border-emerald-400/50 flex items-center justify-center text-emerald-300 shadow-[0_0_24px_-6px_rgba(34,211,238,0.55)]">
                            <ShieldCheck className="w-7 h-7" />
                            <Code2 className="w-3.5 h-3.5 text-cyan-300 absolute -bottom-1 -right-1 bg-[#040B08] rounded p-0.5 border border-cyan-400/50" />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <h2 className="text-lg font-bold text-emerald-50 leading-tight">
                              {t('অ্যাডমিন কমান্ড পোর্টাল', 'Admin Command Portal')}
                            </h2>
                            <p className="text-xs text-emerald-200/75 leading-relaxed">
                              {t(
                                'শুধুমাত্র অনুমোদিত ক্লাব মালিকের ভেরিফায়েড Google অ্যাকাউন্ট দিয়ে প্রবেশ।',
                                'Restricted to the verified club owner Google account.'
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="relative z-10 rounded-xl border border-cyan-400/30 bg-[#020705]/90 px-3 py-2 flex items-center justify-between gap-2">
                          <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-cyan-400/80 shrink-0">
                            ID:
                          </span>
                          <span className="font-mono-tabular text-xs font-medium text-emerald-200 truncate">
                            {ADMIN_EMAIL}
                          </span>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-emerald-500/25 bg-[#050E0B] p-4 space-y-2.5">
                        <div className="font-mono-tabular text-[10px] font-bold uppercase tracking-widest text-cyan-300/90 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          <span>{t('অ্যাডমিন নিয়ন্ত্রণসমূহ', 'PRIVILEGE_SCOPE')}</span>
                        </div>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {[
                            t('পোস্ট ও হিস্টরি প্রকাশ', 'Posts & History'),
                            t('খেলোয়াড় ও ব্যাচ প্রদান', 'Players & Badges'),
                            t('প্লেয়ার সাইন-আপ অ্যাপ্রুভাল', 'Player Approvals'),
                            t('লাইভ স্কোর ও ড্র পরিচালনা', 'Live Scores & Draw'),
                          ].map((perm) => (
                            <li
                              key={perm}
                              className="flex items-center gap-1.5 text-emerald-100/90"
                            >
                              <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              <span>{perm}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        disabled={adminSigningIn}
                        onClick={() => void handleAdminGoogleSignIn()}
                        className="w-full relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 disabled:opacity-60 border border-emerald-300/40 px-5 py-3 text-sm font-bold text-white cursor-pointer transition-all shadow-[0_8px_24px_-8px_rgba(16,185,129,0.6)]"
                      >
                        <Terminal className="w-4 h-4 shrink-0" />
                        <span className="font-mono-tabular tracking-wide">
                          {adminSigningIn
                            ? t('যাচাই করা হচ্ছে...', 'VERIFYING...')
                            : t('Google দিয়ে অ্যাডমিন লগইন', 'AUTH // Google Admin')}
                        </span>
                      </button>

                      <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-[#120D04] px-3 py-2.5 text-[11px] leading-relaxed text-amber-200/90">
                        <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                        <span>
                          {t(
                            'অন্য কোনো অ্যাকাউন্ট দিয়ে লগইন করলে এডিট অ্যাক্সেস পাওয়া যাবে না; আপনি শুধুমাত্র ভিউয়ার বা অনুমোদিত প্লেয়ার হিসেবে দেখতে পারবেন।',
                            'Other accounts receive viewer or approved player read-only access only.'
                          )}
                        </span>
                      </div>
                    </div>
                  ) : mode === 'login' ? (
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                      <div>
                        <label htmlFor="login-phone" className={labelClass}>
                          {t('মোবাইল নম্বর', 'Mobile Number')}
                        </label>
                        <div className="relative">
                          <Phone
                            className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                              isSky ? 'text-sky-500' : 'text-purple-300/70'
                            }`}
                          />
                          <input
                            id="login-phone"
                            type="tel"
                            inputMode="tel"
                            required
                            autoComplete="tel"
                            value={loginPhone}
                            onChange={(e) => setLoginPhone(e.target.value)}
                            placeholder="017XXXXXXXX"
                            className={`${inputClass} pl-10`}
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="login-password" className={labelClass}>
                          {t('পাসওয়ার্ড', 'Password')}
                        </label>
                        <div className="relative">
                          <Lock
                            className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                              isSky ? 'text-sky-500' : 'text-purple-300/70'
                            }`}
                          />
                          <input
                            id="login-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder={t('আপনার পাসওয়ার্ড', 'Your password')}
                            className={`${inputClass} pl-10 pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            aria-label={
                              showPassword
                                ? t('পাসওয়ার্ড লুকান', 'Hide password')
                                : t('পাসওয়ার্ড দেখুন', 'Show password')
                            }
                            className={`absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer ${
                              isSky ? 'text-slate-500' : 'text-purple-300/70'
                            }`}
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 px-5 py-3 text-sm font-semibold text-white cursor-pointer transition-colors"
                      >
                        <LogIn className="w-4 h-4" />
                        {submitting ? t('লগইন হচ্ছে...', 'Signing in...') : t('লগইন করুন', 'Sign In')}
                      </button>

                      <div className="relative flex items-center py-1">
                        <div
                          className={`flex-grow border-t ${
                            isSky ? 'border-sky-200' : 'border-purple-500/25'
                          }`}
                        />
                        <span
                          className={`px-3 text-[11px] ${
                            isSky ? 'text-slate-500' : 'text-purple-300/70'
                          }`}
                        >
                          {t('অথবা', 'OR')}
                        </span>
                        <div
                          className={`flex-grow border-t ${
                            isSky ? 'border-sky-200' : 'border-purple-500/25'
                          }`}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => switchMode('admin')}
                        className={`${subtleBtnClass} w-full`}
                      >
                        <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-500" />
                        <span>{t('অ্যাডমিন পোর্টালে যান', 'Open Admin Portal')}</span>
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleSignupSubmit} className="space-y-3.5">
                      <div className="flex items-center gap-3">
                        <AvatarImage
                          src={photoUrl}
                          alt={fullName || 'P'}
                          sizeClass="w-12 h-12"
                        />
                        <div className="flex-1 min-w-0">
                          <label htmlFor="signup-photo" className={labelClass}>
                            {t('ছবির লিংক (ঐচ্ছিক, Image URL)', 'Photo URL (Optional)')}
                          </label>
                          <input
                            id="signup-photo"
                            type="url"
                            value={photoUrl}
                            onChange={(e) => setPhotoUrl(e.target.value)}
                            placeholder="https://example.com/photo.jpg"
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="signup-name" className={labelClass}>
                          {t('আপনার পুরো নাম *', 'Full Name *')}
                        </label>
                        <input
                          id="signup-name"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder={t('যেমন: রাফি আহমেদ', 'e.g. Rafi Ahmed')}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="signup-phone" className={labelClass}>
                          {t('মোবাইল নম্বর *', 'Mobile Number *')}
                        </label>
                        <div className="relative">
                          <Phone
                            className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                              isSky ? 'text-sky-500' : 'text-purple-300/70'
                            }`}
                          />
                          <input
                            id="signup-phone"
                            type="tel"
                            inputMode="tel"
                            required
                            autoComplete="tel"
                            value={signupPhone}
                            onChange={(e) => setSignupPhone(e.target.value)}
                            placeholder="017XXXXXXXX"
                            className={`${inputClass} pl-10`}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="signup-pass" className={labelClass}>
                            {t('পাসওয়ার্ড *', 'Password *')}
                          </label>
                          <div className="relative">
                            <input
                              id="signup-pass"
                              type={showPassword ? 'text' : 'password'}
                              required
                              minLength={6}
                              autoComplete="new-password"
                              value={signupPassword}
                              onChange={(e) => setSignupPassword(e.target.value)}
                              placeholder={t('কমপক্ষে ৬ অক্ষর', 'Min 6 characters')}
                              className={`${inputClass} pr-9`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((v) => !v)}
                              aria-label={
                                showPassword
                                  ? t('পাসওয়ার্ড লুকান', 'Hide password')
                                  : t('পাসওয়ার্ড দেখুন', 'Show password')
                              }
                              className={`absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer ${
                                isSky ? 'text-slate-500' : 'text-purple-300/70'
                              }`}
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                        <div>
                          <label htmlFor="signup-confirm" className={labelClass}>
                            {t('পাসওয়ার্ড নিশ্চিত *', 'Confirm Password *')}
                          </label>
                          <input
                            id="signup-confirm"
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder={t('আবার লিখুন', 'Re-enter')}
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="signup-shot" className={labelClass}>
                          {t('পছন্দের শট (ঐচ্ছিক)', 'Signature Shot (Optional)')}
                        </label>
                        <input
                          id="signup-shot"
                          type="text"
                          value={favoriteShot}
                          onChange={(e) => setFavoriteShot(e.target.value)}
                          placeholder={t('যেমন: জাম্প স্ম্যাশ / নেট ড্রপ', 'e.g. Jump smash / Net drop')}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label htmlFor="signup-bio" className={labelClass}>
                          {t('সংক্ষিপ্ত পরিচয় (ঐচ্ছিক)', 'Short Bio (Optional)')}
                        </label>
                        <textarea
                          id="signup-bio"
                          rows={2}
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                          placeholder={t('আপনার খেলার ধরন সম্পর্কে সংক্ষেপে লিখুন...', 'Briefly describe your playing style...')}
                          className={inputClass}
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 px-5 py-3 text-sm font-semibold text-white cursor-pointer transition-colors"
                      >
                        <UserPlus className="w-4 h-4" />
                        {submitting
                          ? t('আবেদন জমা হচ্ছে...', 'Submitting...')
                          : t('অ্যাপ্রুভালের জন্য সাইন-আপ করুন', 'Request Player Account')}
                      </button>

                      <p
                        className={`text-[11px] leading-relaxed text-center ${
                          isSky ? 'text-slate-500' : 'text-purple-300/75'
                        }`}
                      >
                        {t(
                          'সাইন-আপের পর অ্যাডমিন অনুমোদন দিলে আপনার প্লেয়ার অ্যাকাউন্ট সক্রিয় হবে।',
                          'Your player account activates once approved by the club admin.'
                        )}
                      </p>
                    </form>
                  )}

                  {/* Viewer Bypass Button (No Login Required) */}
                  <div
                    className={`pt-4 border-t ${
                      isSky ? 'border-sky-200' : 'border-purple-500/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={onContinueAsViewer}
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold cursor-pointer transition-colors ${
                        isSky
                          ? 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800'
                          : 'border-emerald-400/35 bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-200'
                      }`}
                    >
                      <Eye className="w-4 h-4 shrink-0" />
                      <span>{t('লগইন ছাড়াই ভিউয়ার হিসেবে দেখুন', 'Continue as Viewer (No Login)')}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                </>
              )}

              {/* STATE B: Signed in as Admin */}
              {user && !showSwitchForm && isAdmin && (
                <div className="space-y-4">
                  <div className="admin-console-surface relative overflow-hidden rounded-2xl border border-emerald-400/45 bg-[#040B08] p-4 space-y-3 shadow-[0_12px_32px_-12px_rgba(16,185,129,0.45)]">
                    <span aria-hidden="true" className="admin-scan-bar" />
                    <div className="relative z-10 flex items-center justify-between gap-2 pb-2 border-b border-emerald-500/25 font-mono-tabular text-[10px] tracking-widest uppercase">
                      <span className="inline-flex items-center gap-1.5 text-cyan-300 font-bold">
                        <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                        OWNER_ADMIN
                      </span>
                      <span className="text-emerald-300 font-bold">VERIFIED</span>
                    </div>
                    <div className="relative z-10 flex items-center gap-3.5">
                      <AvatarImage
                        src={user.photoURL}
                        alt={user.displayName || 'Admin'}
                        sizeClass="w-12 h-12"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-50">
                          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span className="truncate">{user.displayName || 'Admin'}</span>
                        </div>
                        <div className="font-mono-tabular text-xs text-cyan-300/90 truncate">
                          {ADMIN_EMAIL}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={onOpenAdminStudio}
                      className="rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 border border-emerald-300/40 px-4 py-2.5 text-sm font-bold text-white cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Terminal className="w-4 h-4" />
                      {t('কমান্ড স্টুডিও', 'Admin Studio')}
                    </button>
                    <button
                      type="button"
                      onClick={onEnterApp}
                      className="rounded-xl border border-emerald-400/35 bg-[#06120E] hover:bg-emerald-950 px-4 py-2.5 text-sm font-semibold text-emerald-100 cursor-pointer"
                    >
                      {t('হোমপেজে যান', 'Enter App')}
                    </button>
                  </div>
                  <SwitchAccountPanel
                    auth={auth}
                    isSky={isSky}
                    onOpenPage={(tab) => {
                      switchMode(tab);
                      setShowSwitchForm(true);
                    }}
                    onSwitched={(role) => onAccountSwitched?.(role)}
                  />
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-rose-400 hover:underline py-1 cursor-pointer font-mono-tabular"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    {t('লগআউট করুন', 'SIGN_OUT')}
                  </button>
                </div>
              )}

              {/* STATE C: Checking Player Account */}
              {user && !showSwitchForm && !isAdmin && playerLoading && (
                <div
                  className={`py-8 text-center text-sm ${
                    isSky ? 'text-slate-600' : 'text-purple-200/80'
                  }`}
                >
                  {t('অ্যাকাউন্টের অবস্থা যাচাই করা হচ্ছে...', 'Checking account status...')}
                </div>
              )}

              {/* STATE D: New Google/Auth User Without Firestore Profile */}
              {user && !showSwitchForm && !isAdmin && !playerLoading && !playerAccount && (
                <form onSubmit={handleCompleteGoogleProfile} className="space-y-3.5">
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                      isSky
                        ? 'border-sky-200 bg-sky-50 text-sky-900'
                        : 'border-purple-500/25 bg-[#0B0714] text-purple-200'
                    }`}
                  >
                    <div className="font-semibold">
                      {t('প্লেয়ার নিবন্ধন সম্পূর্ণ করুন', 'Complete Player Registration')}
                    </div>
                    {user.email && !isSyntheticPhoneEmail(user.email) && (
                      <div className="opacity-80 truncate">{user.email}</div>
                    )}
                  </div>

                  <div>
                    <label htmlFor="complete-name" className={labelClass}>
                      {t('আপনার নাম *', 'Your Name *')}
                    </label>
                    <input
                      id="complete-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={t('যেমন: রাফি আহমেদ', 'e.g. Rafi Ahmed')}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="complete-phone" className={labelClass}>
                      {t('মোবাইল নম্বর (ঐচ্ছিক)', 'Mobile Number (Optional)')}
                    </label>
                    <input
                      id="complete-phone"
                      type="tel"
                      value={signupPhone}
                      onChange={(e) => setSignupPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="complete-photo" className={labelClass}>
                      {t('প্রোফাইল ছবির লিংক (ঐচ্ছিক)', 'Profile Photo URL (Optional)')}
                    </label>
                    <input
                      id="complete-photo"
                      type="url"
                      value={photoUrl}
                      onChange={(e) => setPhotoUrl(e.target.value)}
                      placeholder="https://example.com/photo.jpg"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="complete-shot" className={labelClass}>
                      {t('পছন্দের শট', 'Signature Shot')}
                    </label>
                    <input
                      id="complete-shot"
                      type="text"
                      value={favoriteShot}
                      onChange={(e) => setFavoriteShot(e.target.value)}
                      placeholder={t('যেমন: জাম্প স্ম্যাশ', 'e.g. Jump smash')}
                      className={inputClass}
                    />
                  </div>

                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
                    >
                      {submitting ? t('জমা হচ্ছে...', 'Submitting...') : t('জমা দিন', 'Submit')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void signOutUser()}
                      className={subtleBtnClass}
                    >
                      {t('বাতিল', 'Cancel')}
                    </button>
                  </div>
                </form>
              )}

              {/* STATE E: Pending Approval */}
              {user && !showSwitchForm && !isAdmin && playerAccount?.status === 'pending' && (
                <div className="space-y-4">
                  <div
                    className={`rounded-2xl border p-5 text-center space-y-2.5 ${
                      isSky
                        ? 'border-amber-300 bg-amber-50'
                        : 'border-amber-400/40 bg-amber-500/10'
                    }`}
                  >
                    <Clock className="w-9 h-9 text-amber-500 mx-auto" />
                    <h2
                      className={`text-base font-bold ${
                        isSky ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {t('অ্যাডমিন অনুমোদনের অপেক্ষায়', 'Awaiting Admin Approval')}
                    </h2>
                    <p
                      className={`text-xs leading-relaxed ${
                        isSky ? 'text-amber-900' : 'text-amber-100/90'
                      }`}
                    >
                      {lang === 'en' ? (
                        <>
                          Thank you, <strong>{playerAccount.displayName}</strong>! Once the admin
                          approves your request, you will gain player access. Meanwhile, feel free
                          to continue as a viewer.
                        </>
                      ) : (
                        <>
                          ধন্যবাদ, <strong>{playerAccount.displayName}</strong>! আপনার প্লেয়ার
                          অ্যাকাউন্টটি অ্যাডমিন অনুমোদন করলেই আপনি সক্রিয় খেলোয়াড় হিসেবে প্রবেশ
                          করতে পারবেন। চাইলে এখনই ভিউয়ার হিসেবে সব পোস্ট ও লাইভ খেলা দেখতে পারেন।
                        </>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onContinueAsViewer}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-3 text-sm font-semibold text-white cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    {t('ভিউয়ার হিসেবে দেখুন', 'Continue as Viewer')}
                  </button>
                  <SwitchAccountPanel
                    auth={auth}
                    isSky={isSky}
                    onOpenPage={(tab) => {
                      switchMode(tab);
                      setShowSwitchForm(true);
                    }}
                    onSwitched={(role) => onAccountSwitched?.(role)}
                  />
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className={`${subtleBtnClass} w-full`}
                  >
                    <LogOut className="w-4 h-4" />
                    {t('লগআউট করুন', 'Sign Out')}
                  </button>
                </div>
              )}

              {/* STATE F: Rejected */}
              {user && !showSwitchForm && !isAdmin && playerAccount?.status === 'rejected' && (
                <div className="space-y-4">
                  <div
                    className={`rounded-2xl border p-5 text-center space-y-2.5 ${
                      isSky
                        ? 'border-rose-300 bg-rose-50'
                        : 'border-rose-400/40 bg-rose-500/10'
                    }`}
                  >
                    <XCircle className="w-9 h-9 text-rose-500 mx-auto" />
                    <h2
                      className={`text-base font-bold ${
                        isSky ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {t('আবেদন অনুমোদিত হয়নি', 'Request Not Approved')}
                    </h2>
                    <p
                      className={`text-xs leading-relaxed ${
                        isSky ? 'text-rose-900' : 'text-rose-100/90'
                      }`}
                    >
                      {t(
                        'আপনার প্লেয়ার সাইন-আপ আবেদনটি অ্যাডমিন অনুমোদন করেননি। প্রয়োজনে ক্লাব অ্যাডমিনের সাথে যোগাযোগ করুন।',
                        'Your player registration request was not approved. Please contact the club admin if needed.'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onContinueAsViewer}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-3 text-sm font-semibold text-white cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    {t('ভিউয়ার হিসেবে দেখুন', 'Continue as Viewer')}
                  </button>
                  <SwitchAccountPanel
                    auth={auth}
                    isSky={isSky}
                    onOpenPage={(tab) => {
                      switchMode(tab);
                      setShowSwitchForm(true);
                    }}
                    onSwitched={(role) => onAccountSwitched?.(role)}
                  />
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className={`${subtleBtnClass} w-full`}
                  >
                    <LogOut className="w-4 h-4" />
                    {t('লগআউট করুন', 'Sign Out')}
                  </button>
                </div>
              )}

              {/* STATE G: Approved Player */}
              {user && !showSwitchForm && !isAdmin && playerAccount?.status === 'approved' && (
                <div className="space-y-4">
                  <div
                    className={`rounded-2xl border p-4 flex items-center gap-3.5 ${
                      isSky
                        ? 'border-emerald-300 bg-emerald-50'
                        : 'border-emerald-400/35 bg-emerald-500/10'
                    }`}
                  >
                    <AvatarImage
                      src={playerAccount.photoUrl || user.photoURL}
                      alt={playerAccount.displayName}
                      sizeClass="w-12 h-12"
                    />
                    <div className="min-w-0">
                      <div
                        className={`flex items-center gap-1.5 text-sm font-bold ${
                          isSky ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span className="truncate">{playerAccount.displayName}</span>
                      </div>
                      <div
                        className={`text-xs ${
                          isSky ? 'text-emerald-700' : 'text-emerald-200/90'
                        }`}
                      >
                        {t('অনুমোদিত খেলোয়াড় · লাইভ ভিউ সক্রিয়', 'Approved Player · Live View Active')}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onEnterApp}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-4 py-3 text-sm font-semibold text-white cursor-pointer"
                  >
                    {t('অ্যাপে প্রবেশ করুন', 'Enter App')}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <SwitchAccountPanel
                    auth={auth}
                    isSky={isSky}
                    onOpenPage={(tab) => {
                      switchMode(tab);
                      setShowSwitchForm(true);
                    }}
                    onSwitched={(role) => onAccountSwitched?.(role)}
                  />
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className={`${subtleBtnClass} w-full`}
                  >
                    <LogOut className="w-4 h-4" />
                    {t('লগআউট করুন', 'Sign Out')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
