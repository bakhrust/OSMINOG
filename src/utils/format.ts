const BYTE_UNITS: Record<string, [string, string, string, string]> = {
  ru: ['Б', 'КБ', 'МБ', 'ГБ'],
  en: ['B', 'KB', 'MB', 'GB'],
  ja: ['B', 'KB', 'MB', 'GB'],
  ko: ['B', 'KB', 'MB', 'GB'],
  ar: ['بايت', 'ك.ب', 'م.ب', 'ج.ب'],
  zh: ['B', 'KB', 'MB', 'GB'],
  fr: ['o', 'Ko', 'Mo', 'Go'],
};

export function formatBytes(bytes: number, lang?: string): string {
  const activeLang =
    lang || (typeof document !== 'undefined' ? document.documentElement.lang : 'ru') || 'ru';
  const sizes = BYTE_UNITS[activeLang] || BYTE_UNITS.en;
  if (bytes === 0) return `0 ${sizes[0]}`;
  const k = 1024;
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  const val = bytes / Math.pow(k, i);
  return `${val >= 100 || i === 0 ? Math.round(val) : val.toFixed(1)} ${sizes[i]}`;
}

export function formatSavingPercent(original: number, compressed: number): string {
  if (original <= 0) return '0%';
  const diff = ((original - compressed) / original) * 100;
  if (diff >= 0) {
    return `−${diff.toFixed(1)}%`;
  }
  return `+${Math.abs(diff).toFixed(1)}%`;
}

import { recordToolOutput } from './fileHandoff';

export function downloadBlob(blob: Blob, filename: string): void {
  try {
    const outFile = new File([blob], filename, {
      type: blob.type || 'application/octet-stream',
      lastModified: Date.now(),
    });
    recordToolOutput(outFile);
  } catch {
    // ignore File constructor errors in restricted environments
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  downloadBlob(blob, filename);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function replaceFileExtension(filename: string, newExt: string): string {
  const idx = filename.lastIndexOf('.');
  const base = idx > 0 ? filename.slice(0, idx) : filename;
  return `${base}.${newExt}`;
}
