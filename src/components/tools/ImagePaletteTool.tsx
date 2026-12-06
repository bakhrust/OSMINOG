import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { DropZone } from '../DropZone';
import { copyToClipboard } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface Swatch {
  hex: string;
  rgb: string;
  pct: number;
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function extractPalette(img: HTMLImageElement, count: number): Swatch[] {
  const maxDim = 96;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, w, h);

  const data = ctx.getImageData(0, 0, w, h).data;
  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
  let total = 0;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    // Quantize to 24-step buckets so visually similar pixels merge cleanly
    const qr = Math.round(data[i] / 24) * 24;
    const qg = Math.round(data[i + 1] / 24) * 24;
    const qb = Math.round(data[i + 2] / 24) * 24;
    const key = `${qr},${qg},${qb}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.r += data[i];
      existing.g += data[i + 1];
      existing.b += data[i + 2];
      existing.count += 1;
    } else {
      buckets.set(key, { r: data[i], g: data[i + 1], b: data[i + 2], count: 1 });
    }
    total += 1;
  }

  const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
  const picked: { r: number; g: number; b: number; count: number }[] = [];

  for (const item of sorted) {
    const r = Math.round(item.r / item.count);
    const g = Math.round(item.g / item.count);
    const b = Math.round(item.b / item.count);
    const tooClose = picked.some(
      (p) => Math.hypot(p.r - r, p.g - g, p.b - b) < 42
    );
    if (!tooClose) {
      picked.push({ r, g, b, count: item.count });
      if (picked.length >= count) break;
    }
  }

  if (picked.length < count) {
    for (const item of sorted) {
      if (picked.length >= count) break;
      const r = Math.round(item.r / item.count);
      const g = Math.round(item.g / item.count);
      const b = Math.round(item.b / item.count);
      if (!picked.some((p) => p.r === r && p.g === g && p.b === b)) {
        picked.push({ r, g, b, count: item.count });
      }
    }
  }

  return picked.map((p) => ({
    hex: rgbToHex(p.r, p.g, p.b),
    rgb: `rgb(${p.r}, ${p.g}, ${p.b})`,
    pct: total > 0 ? Math.max(1, Math.round((p.count / total) * 100)) : 0,
  }));
}

export const ImagePaletteTool: React.FC = () => {
  const { tx } = useLang();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [swatches, setSwatches] = useState<Swatch[]>([]);
  const [count, setCount] = useState(6);
  const [imgRef, setImgRef] = useState<HTMLImageElement | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadFile = (files: File[]) => {
    setError(null);
    const f = files.find((item) => item.type.startsWith('image/'));
    if (!f) {
      setError('Выберите файл изображения.');
      return;
    }
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(url);
      setFileName(f.name);
      setImgRef(img);
      setSwatches(extractPalette(img, count));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('Не удалось декодировать изображение.');
    };
    img.src = url;
  };

  const changeCount = (next: number) => {
    setCount(next);
    if (imgRef) {
      setSwatches(extractPalette(imgRef, next));
    }
  };

  const copyText = async (val: string) => {
    if (await copyToClipboard(val)) {
      setCopied(val);
      setTimeout(() => setCopied(null), 1400);
    }
  };

  const cssVars = swatches.map((s, i) => `  --color-${i + 1}: ${s.hex};`).join('\n');
  const cssBlock = `:root {\n${cssVars}\n}`;

  return (
    <div className="space-y-6">
      <DropZone
        accept="image/*"
        compact={Boolean(previewUrl)}
        title="Загрузите фото для извлечения цветовой палитры"
        subtitle="Автоматический подбор доминирующих оттенков и экспорт в CSS"
        onFiles={loadFile}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {previewUrl && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4 space-y-3">
            <img
              src={previewUrl}
              alt={fileName}
              className="w-full max-h-[340px] object-contain rounded-xl bg-zinc-100 dark:bg-zinc-900"
            />
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-zinc-500 truncate">{fileName}</span>
              <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg shrink-0">
                {[5, 6, 8].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => changeCount(n)}
                    className={`px-2.5 min-h-[32px] text-xs font-mono rounded-md transition-colors ${
                      count === n
                        ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                        : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
              <div className="flex h-12 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800">
                {swatches.map((s) => (
                  <button
                    key={s.hex}
                    type="button"
                    onClick={() => copyText(s.hex)}
                    title={`${tx('Скопировать')} ${s.hex}`}
                    className="flex-1 h-full transition-opacity hover:opacity-90"
                    style={{ backgroundColor: s.hex }}
                  />
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {swatches.map((s) => (
                  <button
                    key={s.hex}
                    type="button"
                    onClick={() => copyText(s.hex)}
                    className="flex items-center justify-between gap-3 p-2.5 min-h-[48px] bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-800 rounded-xl text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-8 h-8 rounded-lg border border-black/10 dark:border-white/10 shrink-0"
                        style={{ backgroundColor: s.hex }}
                      />
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {s.hex}
                        </p>
                        <p className="font-mono text-[11px] text-zinc-500 truncate">
                          {s.rgb} · ~{s.pct}%
                        </p>
                      </div>
                    </div>
                    {copied === s.hex ? (
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{tx('CSS-переменные')}</span>
                <button
                  type="button"
                  onClick={() => copyText(cssBlock)}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors"
                >
                  {copied === cssBlock ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied === cssBlock ? tx('Скопировано') : tx('Копировать CSS')}
                </button>
              </div>
              <pre className="p-3 bg-zinc-50 dark:bg-zinc-900 rounded-xl font-mono text-xs text-zinc-700 dark:text-zinc-300 overflow-x-auto">
                {cssBlock}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
