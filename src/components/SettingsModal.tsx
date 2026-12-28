import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Sparkles, Upload, X } from 'lucide-react';
import type { TournamentSettings } from '../types';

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
  const [title, setTitle] = useState(settings.title);
  const [subtitle, setSubtitle] = useState(settings.subtitle);
  const [tagline, setTagline] = useState(settings.tagline);
  const [defaultDeuceRule, setDefaultDeuceRule] = useState(settings.defaultDeuceRule);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState<'sample' | 'empty' | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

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
      title: title.trim() || 'Badminton Tournament',
      subtitle: subtitle.trim() || 'Play • Compete • Win',
      tagline: tagline.trim() || 'Small Court... Big Passion!',
      defaultDeuceRule,
    });
    setNotice({ kind: 'ok', text: 'টুর্নামেন্টের তথ্য সংরক্ষিত হয়েছে।' });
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
    setNotice({ kind: 'ok', text: 'ব্যাকআপ ফাইল ডাউনলোড হয়েছে।' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = onImportJson(text);
      if (result.ok) {
        setNotice({ kind: 'ok', text: 'ব্যাকআপ থেকে সব ডেটা পুনরুদ্ধার হয়েছে।' });
      } else {
        setNotice({ kind: 'err', text: result.error || 'ফাইল ইমপোর্ট করা যায়নি।' });
      }
    } catch {
      setNotice({ kind: 'err', text: 'ফাইল পড়তে সমস্যা হয়েছে।' });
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
              টুর্নামেন্ট সেটিংস ও ব্যাকআপ
            </h3>
            <p className="text-xs text-purple-300/75 mt-0.5">
              সব ডেটা আপনার ডিভাইসের লোকাল স্টোরেজে অফলাইনে সংরক্ষিত থাকে।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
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
            <span>টুর্নামেন্টের শিরোনাম</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1 text-xs text-purple-200">
              <span>সাবটাইটেল</span>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
              />
            </label>
            <label className="block space-y-1 text-xs text-purple-200">
              <span>ট্যাগলাইন</span>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full rounded-xl bg-[#0B0714] border border-purple-500/30 px-3.5 py-2 text-sm text-white"
              />
            </label>
          </div>
          <label className="flex items-center gap-2.5 text-xs text-purple-200 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={defaultDeuceRule}
              onChange={(e) => setDefaultDeuceRule(e.target.checked)}
              className="accent-purple-600 w-4 h-4"
            />
            <span>ডিফল্ট স্কোরিংয়ে ডিউস নিয়ম চালু রাখুন (২১+, ২ পয়েন্ট লিড)</span>
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-sm font-semibold text-white cursor-pointer"
            >
              সেটিংস সেভ
            </button>
          </div>
        </form>

        {/* Offline JSON Backup */}
        <div className="pt-4 border-t border-purple-500/20 space-y-3">
          <div className="text-sm font-semibold text-white">অফলাইন ব্যাকআপ ও রিস্টোর</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2.5 text-sm text-purple-100 cursor-pointer min-h-[42px]"
            >
              <Download className="w-4 h-4 text-purple-300" />
              ব্যাকআপ ডাউনলোড
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/35 bg-[#140D24] hover:bg-purple-900/40 px-4 py-2.5 text-sm text-purple-100 cursor-pointer min-h-[42px]"
            >
              <Upload className="w-4 h-4 text-purple-300" />
              ব্যাকআপ আপলোড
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
          <div className="text-sm font-semibold text-white">ডেটা রিসেট</div>
          {confirmReset ? (
            <div className="rounded-xl bg-amber-950/30 border border-amber-400/35 p-3.5 space-y-3">
              <p className="text-xs text-amber-100">
                {confirmReset === 'sample'
                  ? 'বর্তমান ডেটা বদলে পোস্টারের নমুনা টুর্নামেন্ট লোড করতে চান?'
                  : 'সব নাম, দল, গ্রুপ ও ম্যাচ স্কোর মুছে নতুন টুর্নামেন্ট শুরু করতে চান?'}
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(null)}
                  className="px-3 py-1.5 rounded-lg border border-purple-500/30 text-xs text-purple-100 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmReset === 'sample') {
                      onLoadSample();
                      setNotice({ kind: 'ok', text: 'নমুনা টুর্নামেন্ট লোড হয়েছে।' });
                    } else {
                      onResetEmpty();
                      setNotice({ kind: 'ok', text: 'নতুন খালি টুর্নামেন্ট শুরু হয়েছে।' });
                    }
                    setConfirmReset(null);
                  }}
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white cursor-pointer"
                >
                  নিশ্চিত করুন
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
                নমুনা ডেটা লোড
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset('empty')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/30 hover:bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200 cursor-pointer min-h-[42px]"
              >
                <RotateCcw className="w-4 h-4" />
                নতুন করে শুরু করুন
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
