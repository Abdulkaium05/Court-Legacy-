import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Sparkles, Upload, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { MatchFormat, TournamentSettings } from '../types';

interface SettingsModalProps {
  settings: TournamentSettings;
  onUpdateSettings: (patch: Partial<TournamentSettings>) => void;
  onExportJson: () => string;
  onImportJson: (text: string) => { ok: boolean; error?: string };
  onLoadSample: () => void;
  onResetEmpty: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onExportJson,
  onImportJson,
  onLoadSample,
  onResetEmpty,
  onClose,
}) => {
  const { t } = useLanguage();
  const [title, setTitle] = useState(settings.title);
  const [subtitle, setSubtitle] = useState(settings.subtitle);
  const [tagline, setTagline] = useState(settings.tagline);
  const [defaultDeuceRule, setDefaultDeuceRule] = useState(settings.defaultDeuceRule);
  const [defaultMatchTime, setDefaultMatchTime] = useState(settings.defaultMatchTime || '21:00');
  const [matchFormat, setMatchFormat] = useState<MatchFormat>(
    settings.matchFormat === 'triple' ? 'triple' : 'single'
  );
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState<'sample' | 'empty' | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTitle(settings.title);
    setSubtitle(settings.subtitle);
    setTagline(settings.tagline);
    setDefaultDeuceRule(settings.defaultDeuceRule);
    setDefaultMatchTime(settings.defaultMatchTime || '21:00');
    setMatchFormat(settings.matchFormat === 'triple' ? 'triple' : 'single');
  }, [settings]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      title: title.trim() || 'Court Legacy Championship',
      subtitle: subtitle.trim() || t('লড়াই · বন্ধুত্ব · গৌরব', 'Competition · Friendship · Legacy'),
      tagline:
        tagline.trim() ||
        t('২০১৮ থেকে একসাথে — প্রতিটি পয়েন্টেই স্মৃতি', 'Together Since 2018 — Every Point a Memory'),
      defaultDeuceRule,
      defaultMatchTime: defaultMatchTime || '21:00',
      matchFormat,
    });
    setNotice({
      kind: 'ok',
      text: t('টুর্নামেন্টের তথ্য সংরক্ষিত হয়েছে।', 'Tournament settings saved.'),
    });
  };

  const handleExport = () => {
    const data = onExportJson();
    const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `badminton-tournament-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice({
      kind: 'ok',
      text: t('ব্যাকআপ ফাইল ডাউনলোড হয়েছে।', 'Backup file downloaded.'),
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = onImportJson(text);
      if (result.ok) {
        setNotice({
          kind: 'ok',
          text: t('ব্যাকআপ থেকে সব ডেটা পুনরুদ্ধার হয়েছে।', 'Data restored from backup.'),
        });
      } else {
        setNotice({
          kind: 'err',
          text: result.error || t('ফাইল ইমপোর্ট করা যায়নি।', 'Could not import file.'),
        });
      }
    } catch {
      setNotice({
        kind: 'err',
        text: t('ফাইল পড়তে সমস্যা হয়েছে।', 'Failed to read file.'),
      });
    }
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        className="court-panel w-full max-w-lg rounded-2xl p-5 sm:p-6 shadow-2xl border-purple-400/40 max-h-[90dvh] overflow-y-auto space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-purple-500/20">
          <div>
            <h3 id="settings-modal-title" className="text-xl font-bold text-white">
              {t('টুর্নামেন্ট সেটিংস ও ব্যাকআপ', 'Tournament Settings & Backup')}
            </h3>
            <p className="text-xs text-purple-300/75 mt-0.5">
              {t(
                'ডিফল্ট খেলার সময়, স্কোর নিয়ম এবং JSON ব্যাকআপ পরিচালনা করুন।',
                'Manage default match time, scoring rules, and JSON backups.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
            className="p-2 rounded-xl text-purple-200/70 hover:text-white hover:bg-purple-500/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {notice && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs border ${
              notice.kind === 'ok'
                ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                : 'bg-rose-500/10 border-rose-400/30 text-rose-200'
            }`}
          >
            {notice.text}
          </div>
        )}

        <form onSubmit={handleSaveSettings} className="space-y-4">
          <label className="block space-y-1 text-xs text-purple-200">
            <span>{t('টুর্নামেন্টের শিরোনাম', 'Tournament Title')}</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1 text-xs text-purple-200">
              <span>{t('সাবটাইটেল', 'Subtitle')}</span>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
              />
            </label>
            <label className="block space-y-1 text-xs text-purple-200">
              <span>{t('ট্যাগলাইন', 'Tagline')}</span>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs text-purple-200">
            <span>{t('ডিফল্ট খেলার সময় (টাইমারের জন্য, রাত ৯টা ডিফল্ট)', 'Default Match Time (for countdown, 9:00 PM default)')}</span>
            <input
              type="time"
              value={defaultMatchTime}
              onChange={(e) => setDefaultMatchTime(e.target.value || '21:00')}
              className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white font-mono-tabular"
            />
          </label>
          <div className="space-y-1.5 text-xs text-purple-200">
            <span>{t('ম্যাচ ফরম্যাট (হোস্ট পরিবর্তন করতে পারবেন)', 'Match Format (Host can change anytime)')}</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMatchFormat('single')}
                className={`rounded-xl border px-3.5 py-2.5 text-left cursor-pointer transition-colors ${
                  matchFormat === 'single'
                    ? 'border-purple-400 bg-purple-600/25 text-white'
                    : 'border-purple-500/25 bg-[#0B0714] text-purple-200/80 hover:border-purple-400/50'
                }`}
              >
                <div className="font-semibold text-sm">{t('সিঙ্গেল ম্যাচ', 'Single Match')}</div>
                <div className="text-[11px] opacity-80 mt-0.5">
                  {t('১ গেমেই বিজয়ী নির্ধারণ', 'Winner decided in 1 game')}
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMatchFormat('triple')}
                className={`rounded-xl border px-3.5 py-2.5 text-left cursor-pointer transition-colors ${
                  matchFormat === 'triple'
                    ? 'border-amber-400/70 bg-amber-500/15 text-amber-100'
                    : 'border-purple-500/25 bg-[#0B0714] text-purple-200/80 hover:border-amber-400/40'
                }`}
              >
                <div className="font-semibold text-sm">{t('ট্রিপল ম্যাচ (বেস্ট অফ ৩)', 'Triple Match (Best of 3)')}</div>
                <div className="text-[11px] opacity-80 mt-0.5">
                  {t('প্রথম ২টি জিতলেই শেষ (২–০)', 'First to 2 wins (2–0 ends early)')}
                </div>
              </button>
            </div>
          </div>
          <label className="flex items-center gap-2.5 text-xs text-purple-200 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={defaultDeuceRule}
              onChange={(e) => setDefaultDeuceRule(e.target.checked)}
              className="accent-purple-600 w-4 h-4"
            />
            <span>{t('ডিফল্ট স্কোরিংয়ে ডিউস নিয়ম চালু রাখুন (২১+, ২ পয়েন্ট লিড)', 'Enable deuce rule by default (21+, 2-point lead)')}</span>
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-semibold text-white cursor-pointer"
            >
              {t('সেটিংস সেভ', 'Save Settings')}
            </button>
          </div>
        </form>

        {/* Offline JSON Backup */}
        <div className="pt-4 border-t border-purple-500/20 space-y-3">
          <div className="text-sm font-semibold text-white">
            {t('অফলাইন ব্যাকআপ ও রিস্টোর', 'Offline Backup & Restore')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2.5 text-sm text-purple-100 cursor-pointer min-h-[42px]"
            >
              <Download className="w-4 h-4 text-purple-300" />
              {t('ব্যাকআপ ডাউনলোড', 'Download Backup')}
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2.5 text-sm text-purple-100 cursor-pointer min-h-[42px]"
            >
              <Upload className="w-4 h-4 text-purple-300" />
              {t('ব্যাকআপ আপলোড', 'Upload Backup')}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>
        </div>

        {/* Reset / Sample data */}
        <div className="pt-4 border-t border-purple-500/20 space-y-3">
          <div className="text-sm font-semibold text-white">
            {t('ডেটা রিসেট', 'Reset Data')}
          </div>
          {confirmReset ? (
            <div className="rounded-xl bg-amber-950/30 border border-amber-400/35 p-3.5 space-y-3">
              <p className="text-xs text-amber-100">
                {confirmReset === 'sample'
                  ? t(
                      'বর্তমান ডেটা বদলে নমুনা টুর্নামেন্ট লোড করতে চান?',
                      'Replace current data with sample tournament?'
                    )
                  : t(
                      'সব নাম, দল, গ্রুপ ও ম্যাচ স্কোর মুছে নতুন টুর্নামেন্ট শুরু করতে চান?',
                      'Clear all teams, groups, and match scores to start fresh?'
                    )}
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(null)}
                  className="px-3 py-1.5 rounded-lg border border-purple-500/30 text-xs text-purple-100 cursor-pointer"
                >
                  {t('বাতিল', 'Cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmReset === 'sample') {
                      onLoadSample();
                      setNotice({
                        kind: 'ok',
                        text: t('নমুনা টুর্নামেন্ট লোড হয়েছে।', 'Sample tournament loaded.'),
                      });
                    } else {
                      onResetEmpty();
                      setNotice({
                        kind: 'ok',
                        text: t('নতুন খালি টুর্নামেন্ট শুরু হয়েছে।', 'Started a fresh empty tournament.'),
                      });
                    }
                    setConfirmReset(null);
                  }}
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white cursor-pointer"
                >
                  {t('নিশ্চিত করুন', 'Confirm')}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmReset('sample')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/30 hover:bg-purple-500/10 px-4 py-2.5 text-sm text-purple-200 cursor-pointer min-h-[42px]"
              >
                <Sparkles className="w-4 h-4" />
                {t('নমুনা ডেটা লোড', 'Load Sample Data')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset('empty')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/30 hover:bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200 cursor-pointer min-h-[42px]"
              >
                <RotateCcw className="w-4 h-4" />
                {t('নতুন করে শুরু করুন', 'Start Fresh')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
