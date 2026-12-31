import React, { useEffect, useState } from 'react';
import { Check, Download, Share2, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { GeneratedPoster } from '../utils/exportImage';

interface ImagePreviewModalProps {
  poster: GeneratedPoster;
  onClose: () => void;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({ poster, onClose }) => {
  const { t } = useLanguage();
  const [downloaded, setDownloaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    try {
      const file = new File([dataUrlToBlob(poster.dataUrl)], poster.filename, { type: 'image/png' });
      setCanShare(
        typeof navigator !== 'undefined' &&
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [file] })
      );
    } catch {
      setCanShare(false);
    }
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, poster]);

  const handleDownload = () => {
    try {
      const blob = dataUrlToBlob(poster.dataUrl);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = poster.filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setDownloaded(true);
      setHint(
        t(
          'ডাউনলোড শুরু হয়েছে। ব্রাউজার ব্লক করলে ছবির উপর রাইট-ক্লিক বা লং-প্রেস করে "Save image" দিন।',
          'Download started. If blocked by your browser, right-click or long-press the image and choose "Save image".'
        )
      );
    } catch {
      setHint(
        t(
          'সরাসরি ছবির উপর লং-প্রেস (ফোন) অথবা রাইট-ক্লিক (কম্পিউটার) করে "Save image as..." দিন।',
          'Long-press (mobile) or right-click (desktop) the image and select "Save image as...".'
        )
      );
    }
  };

  const handleShare = async () => {
    try {
      const file = new File([dataUrlToBlob(poster.dataUrl)], poster.filename, { type: 'image/png' });
      await navigator.share({
        title: poster.title,
        files: [file],
      });
    } catch {
      // User cancelled share or unsupported
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/82 backdrop-blur-md p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={poster.title}
    >
      <div
        className="court-panel w-full max-w-4xl max-h-[92dvh] rounded-2xl p-4 sm:p-6 flex flex-col gap-4 border-purple-400/45 animate-modal-spring"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-white">{poster.title}</h3>
            <p className="text-xs text-purple-300/80 mt-0.5">
              {t(
                'ডাউনলোড বাটনে চাপ দিন অথবা ছবির উপর রাইট-ক্লিক / লং-প্রেস করে সংরক্ষণ করুন।',
                'Tap Download below, or right-click / long-press the image to save it.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('বন্ধ করুন', 'Close')}
            className="p-2 rounded-xl text-purple-200/70 hover:text-white hover:bg-purple-500/20 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live crisp PNG preview */}
        <div className="flex-1 overflow-auto rounded-xl bg-[#07050D] border border-purple-500/25 p-2 flex items-start justify-center">
          <img
            src={poster.dataUrl}
            alt={poster.title}
            className="max-w-full h-auto rounded-lg shadow-xl select-auto"
          />
        </div>

        {hint && (
          <div className="text-xs text-purple-200/90 bg-purple-500/12 border border-purple-400/25 rounded-xl px-3.5 py-2 shrink-0">
            {hint}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-purple-500/30 text-sm text-purple-100 hover:bg-purple-500/10 cursor-pointer min-h-[42px]"
          >
            {t('বন্ধ করুন', 'Close')}
          </button>
          {canShare && (
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-purple-500/40 bg-[#140D24] hover:bg-purple-900/40 text-sm font-medium text-purple-100 cursor-pointer min-h-[42px]"
            >
              <Share2 className="w-4 h-4 text-purple-300" />
              {t('শেয়ার / সেভ', 'Share / Save')}
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-700 to-fuchsia-600 hover:from-purple-600 hover:to-fuchsia-500 text-sm font-semibold text-white cursor-pointer min-h-[42px]"
          >
            {downloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            {downloaded
              ? t('আবার ডাউনলোড', 'Download Again')
              : t('PNG ডাউনলোড করুন', 'Download PNG')}
          </button>
        </div>
      </div>
    </div>
  );
};
