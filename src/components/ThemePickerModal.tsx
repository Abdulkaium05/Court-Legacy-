import React, { useEffect } from 'react';
import { Check, Palette, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { THEME_OPTIONS, type AppTheme } from '../types/theme';

interface ThemePickerModalProps {
  theme: AppTheme;
  onSelectTheme: (theme: AppTheme) => void;
  onClose: () => void;
}

export const ThemePickerModal: React.FC<ThemePickerModalProps> = ({
  theme,
  onSelectTheme,
  onClose,
}) => {
  const { lang, t } = useLanguage();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="no-print fixed inset-0 z-[85] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-picker-title"
    >
      <div
        className="court-panel w-full max-w-xl rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5 animate-modal-spring"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-purple-500/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/15 border border-purple-400/35 flex items-center justify-center">
              <Palette className="w-5 h-5 text-purple-300" />
            </div>
            <div>
              <h3 id="theme-picker-title" className="text-lg sm:text-xl font-bold text-white">
                {t('অ্যাপের থিম নির্বাচন করুন', 'Choose App Theme')}
              </h3>
              <p className="text-xs text-purple-300/75">
                {t(
                  'পছন্দের থিম বেছে নিন — স্বয়ংক্রিয়ভাবে সেভ হয়ে থাকবে।',
                  'Pick your preferred look — saved automatically.'
                )}
              </p>
            </div>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {THEME_OPTIONS.map((opt) => {
            const active = theme === opt.id;
            const [bg, card, accent] = opt.swatches;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectTheme(opt.id)}
                className={`group relative rounded-2xl border p-3.5 text-left cursor-pointer transition-all ${
                  opt.id === 'admin' ? 'sm:col-span-2' : ''
                } ${
                  active
                    ? 'border-purple-400 ring-2 ring-purple-500/35 bg-purple-500/10'
                    : 'border-purple-500/25 bg-[#0B0714] hover:border-purple-400/60'
                }`}
              >
                {/* Live Mini Preview Card */}
                <div
                  className={`rounded-xl p-3 mb-3 border overflow-hidden ${
                    opt.id === 'admin' ? 'admin-console-surface' : ''
                  }`}
                  style={{
                    backgroundColor: bg,
                    borderColor:
                      opt.id === 'admin'
                        ? 'rgba(16,185,129,0.4)'
                        : opt.mode === 'light'
                        ? 'rgba(2,132,199,0.22)'
                        : 'rgba(255,255,255,0.1)',
                  }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className="h-2 w-14 rounded-full"
                      style={{ backgroundColor: accent }}
                    />
                    <span
                      className="h-3.5 w-8 rounded-md"
                      style={{ backgroundColor: accent, opacity: 0.9 }}
                    />
                  </div>
                  <div
                    className="rounded-lg p-2 space-y-1.5 border"
                    style={{
                      backgroundColor: card,
                      borderColor: opt.mode === 'light' ? 'rgba(14,165,233,0.18)' : 'rgba(255,255,255,0.08)',
                    }}
                  >
                    <div
                      className="h-1.5 w-2/3 rounded-full"
                      style={{ backgroundColor: opt.mode === 'light' ? '#0f172a' : '#f8fafc', opacity: 0.78 }}
                    />
                    <div
                      className="h-1.5 w-1/2 rounded-full"
                      style={{ backgroundColor: accent, opacity: 0.65 }}
                    />
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white flex items-center gap-1.5">
                      <span>{lang === 'en' ? opt.labelEn : opt.label}</span>
                    </div>
                    <div className="text-[11px] text-purple-300/75 mt-0.5">
                      {lang === 'en' ? opt.subtitleEn : opt.subtitle}
                    </div>
                  </div>
                  {active && (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-purple-600 text-white shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-semibold text-white cursor-pointer"
          >
            {t('সম্পন্ন', 'Done')}
          </button>
        </div>
      </div>
    </div>
  );
};
