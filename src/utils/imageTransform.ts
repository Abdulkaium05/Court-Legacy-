import type React from 'react';
import type { ImageTransform } from '../types/legacy';

export const DEFAULT_IMAGE_TRANSFORM: ImageTransform = {
  x: 50,
  y: 50,
  zoom: 1,
};

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

export function normalizeImageTransform(raw: unknown): ImageTransform {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_IMAGE_TRANSFORM };
  }
  const obj = raw as Record<string, unknown>;
  const x = clamp(Number(obj.x ?? 50), 0, 100);
  const y = clamp(Number(obj.y ?? 50), 0, 100);
  const zoom = clamp(Number(obj.zoom ?? 1), 1, 2.5);
  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
    zoom: Math.round(zoom * 100) / 100,
  };
}

export function hasCustomImageTransform(tf?: ImageTransform | null): boolean {
  if (!tf) return false;
  return Math.abs(tf.x - 50) > 0.5 || Math.abs(tf.y - 50) > 0.5 || Math.abs(tf.zoom - 1) > 0.01;
}

export function getImageTransformStyle(tf?: ImageTransform | null): React.CSSProperties {
  const n = normalizeImageTransform(tf);
  return {
    objectPosition: `${n.x}% ${n.y}%`,
    transform: n.zoom > 1.001 ? `scale(${n.zoom})` : undefined,
    transformOrigin: `${n.x}% ${n.y}%`,
  };
}

/** Deterministic Firestore-safe prediction match key (max 60 chars, [a-zA-Z0-9_-]) */
export function toPredictionMatchKey(rawMatchId: string): string {
  const clean = String(rawMatchId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60);
  return clean || 'match';
}
