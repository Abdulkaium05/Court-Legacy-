import React, { useRef, useState } from 'react';
import { Move, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { ImageTransform } from '../types/legacy';
import {
  DEFAULT_IMAGE_TRANSFORM,
  getImageTransformStyle,
  normalizeImageTransform,
} from '../utils/imageTransform';

interface ImagePositionEditorProps {
  src: string;
  alt: string;
  value: ImageTransform;
  onChange: (next: ImageTransform) => void;
  /** Aspect ratio utility class, e.g. "aspect-[16/7]", "aspect-[4/3]", "aspect-square" */
  aspectClass?: string;
  /** Optional rounded frame class */
  roundedClass?: string;
  /** Compact mode for tighter forms (like player avatars) */
  compact?: boolean;
  /** Show quick portrait presets (Top / Center / Bottom) */
  showPresets?: boolean;
  /** Optional overlay badge label */
  badgeLabel?: string;
}

export const ImagePositionEditor: React.FC<ImagePositionEditorProps> = ({
  src,
  alt,
  value,
  onChange,
  aspectClass = 'aspect-[16/7]',
  roundedClass = 'rounded-xl',
  compact = false,
  showPresets = true,
  badgeLabel,
}) => {
  const { t } = useLanguage();
  const frameRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const current = normalizeImageTransform(value);
  const isDefault =
    Math.abs(current.x - 50) <= 0.5 &&
    Math.abs(current.y - 50) <= 0.5 &&
    Math.abs(current.zoom - 1) <= 0.01;

  const update = (patch: Partial<ImageTransform>) => {
    onChange(normalizeImageTransform({ ...current, ...patch }));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: current.x,
      origY: current.y,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const frame = frameRef.current;
    if (!d || !frame) return;
    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    // Sensitivity adapts naturally with zoom level so dragging feels anchored to the finger/cursor
    const sensitivity = 100 / (Math.min(rect.width, rect.height) * 0.9 * Math.sqrt(current.zoom));
    const dx = (e.clientX - d.startX) * sensitivity;
    const dy = (e.clientY - d.startY) * sensitivity;
    update({
      x: d.origX - dx,
      y: d.origY - dy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      setDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    }
  };

  return (
    <div className="space-y-2.5">
      <div
        ref={frameRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative overflow-hidden border border-purple-500/30 bg-[#07050D] select-none touch-none ${aspectClass} ${roundedClass} ${
          dragging ? 'cursor-grabbing ring-2 ring-purple-400/70' : 'cursor-grab'
        }`}
        aria-label={t('ছবি ড্র্যাগ করে পজিশন ঠিক করুন', 'Drag image to reposition')}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          referrerPolicy="no-referrer"
          style={getImageTransformStyle(current)}
          className="w-full h-full object-cover pointer-events-none select-none will-change-transform"
        />

        {/* Subtle rule-of-thirds guide while dragging */}
        {dragging && (
          <div className="pointer-events-none absolute inset-0 border border-white/40">
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/30" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-white/30" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/30" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-white/30" />
          </div>
        )}

        <div className="photo-scrim-text pointer-events-none absolute top-2 left-2 inline-flex items-center gap-1 rounded-lg bg-black/60 backdrop-blur-sm px-2 py-1 text-[10px] font-semibold text-white">
          <Move className="w-3 h-3 shrink-0" />
          <span>{t('ড্র্যাগ করে সরান', 'Drag to position')}</span>
        </div>

        {badgeLabel && (
          <div className="photo-scrim-text pointer-events-none absolute bottom-2 right-2 text-[10px] font-medium text-purple-100 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded-lg">
            {badgeLabel}
          </div>
        )}
      </div>

      {/* Controls: Zoom slider + quick focal presets + reset */}
      <div className={`flex flex-col gap-2 rounded-xl border border-purple-500/20 bg-[#0B0714]/80 ${compact ? 'p-2.5' : 'p-3'}`}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => update({ zoom: current.zoom - 0.1 })}
            aria-label={t('জুম কমান', 'Zoom out')}
            className="p-1.5 rounded-lg border border-purple-500/25 text-purple-200 hover:bg-purple-500/20 cursor-pointer shrink-0"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <input
            type="range"
            min={1}
            max={2.5}
            step={0.05}
            value={current.zoom}
            onChange={(e) => update({ zoom: Number(e.target.value) })}
            aria-label={t('ছবির জুম / সাইজ', 'Image zoom / size')}
            className="flex-1 accent-purple-500 cursor-pointer h-1.5"
          />
          <button
            type="button"
            onClick={() => update({ zoom: current.zoom + 0.1 })}
            aria-label={t('জুম বাড়ান', 'Zoom in')}
            className="p-1.5 rounded-lg border border-purple-500/25 text-purple-200 hover:bg-purple-500/20 cursor-pointer shrink-0"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono-tabular text-[11px] font-semibold text-purple-200 w-10 text-right shrink-0">
            {current.zoom.toFixed(1)}×
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
          {showPresets ? (
            <div className="flex flex-wrap items-center gap-1">
              {[
                { label: t('উপরে', 'Top'), x: 50, y: 15 },
                { label: t('মাঝে', 'Center'), x: 50, y: 50 },
                { label: t('নিচে', 'Bottom'), x: 50, y: 85 },
                { label: t('বামে', 'Left'), x: 18, y: 50 },
                { label: t('ডানে', 'Right'), x: 82, y: 50 },
              ].map((p) => {
                const active = Math.abs(current.x - p.x) < 3 && Math.abs(current.y - p.y) < 3;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => update({ x: p.x, y: p.y })}
                    className={`px-2 py-0.5 rounded-md border font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'bg-purple-600 border-purple-400 text-white'
                        : 'border-purple-500/25 text-purple-200/80 hover:bg-purple-500/15'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="text-purple-300/70 font-mono-tabular">
              X {Math.round(current.x)}% · Y {Math.round(current.y)}%
            </span>
          )}

          {!isDefault && (
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_IMAGE_TRANSFORM })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-purple-500/25 text-purple-200 hover:text-white hover:bg-purple-500/20 cursor-pointer font-semibold"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t('রিসেট', 'Reset')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
