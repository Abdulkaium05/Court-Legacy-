import React, { useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { t } = useLanguage();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/40 bg-purple-900/40 hover:bg-purple-800/50 px-3 py-1.5 text-xs font-medium text-purple-100 transition-colors cursor-pointer whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5" />
        {t('অ্যাপ ইনস্টল করুন', 'Install App')}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/40 bg-purple-900/40 hover:bg-purple-800/50 px-3 py-1.5 text-xs font-medium text-purple-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          {t('ফোনে ইনস্টল', 'Install on Phone')}
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="court-panel w-full max-w-sm rounded-2xl p-6 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-bold text-white">
                {t('iPhone / iPad-এ ইনস্টল করুন', 'Install on iPhone / iPad')}
              </h3>
              <p className="text-sm text-purple-200/85 leading-relaxed">
                {t('১. Safari নিচের ', '1. Tap the ')}
                <strong>Share</strong>
                {t(' বাটনে ট্যাপ করুন।', ' button in Safari.')}
                <br />
                {t('২. ', '2. Choose ')}
                <strong>Add to Home Screen</strong>
                {t(' নির্বাচন করুন।', '.')}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-purple-600 hover:bg-purple-500 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                {t('বুঝেছি', 'Got it')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const { t } = useLanguage();
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-40 inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-[#1B1205]/95 px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>
        {t(
          'অফলাইন মোড — লোকাল স্টোরেজে সেভ হচ্ছে',
          'Offline mode — saving to local storage'
        )}
      </span>
    </div>
  );
};
