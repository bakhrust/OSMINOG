import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, Pipette, RotateCcw, Sparkles, SplitSquareHorizontal } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function renderBgRemovedCanvas(
  imgEl: HTMLImageElement,
  canvas: HTMLCanvasElement,
  targetHex: string,
  tolerance: number,
  softness: number,
  darkenInk: boolean
): void {
  canvas.width = imgEl.naturalWidth;
  canvas.height = imgEl.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  ctx.drawImage(imgEl, 0, 0);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  const [tr, tg, tb] = hexToRgb(targetHex);
  const maxDist = tolerance * 1.732;
  const featherRange = Math.max(1, softness * 1.732);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const dist = Math.sqrt((r - tr) ** 2 + (g - tg) ** 2 + (b - tb) ** 2);

    if (dist <= maxDist) {
      data[i + 3] = 0;
    } else if (dist < maxDist + featherRange) {
      const factor = (dist - maxDist) / featherRange;
      data[i + 3] = Math.round(data[i + 3] * factor);
    } else if (darkenInk) {
      data[i] = Math.max(0, Math.round(r * 0.72));
      data[i + 1] = Math.max(0, Math.round(g * 0.72));
      data[i + 2] = Math.max(0, Math.round(b * 0.72));
    }
  }
  ctx.putImageData(imageData, 0, 0);
}

interface BgEntry {
  id: string;
  file: File;
  url: string;
  img: HTMLImageElement;
}

export const ImageBgRemoveTool: React.FC = () => {
  const { tx } = useLang();
  const [entries, setEntries] = useState<BgEntry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [targetHex, setTargetHex] = useState('#ffffff');
  const [tolerance, setTolerance] = useState(40);
  const [softness, setSoftness] = useState(14);
  const [darkenInk, setDarkenInk] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [splitPos, setSplitPos] = useState(50);
  const [busyZip, setBusyZip] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const activeEntry = entries.find((e) => e.id === activeId) ?? entries[0] ?? null;

  const handleFiles = async (files: File[]) => {
    const valid = files.filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;

    const loaded: BgEntry[] = [];
    for (const f of valid) {
      const url = URL.createObjectURL(f);
      const img = await new Promise<HTMLImageElement | null>((resolve) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => resolve(null);
        i.src = url;
      });
      if (img) {
        loaded.push({
          id: `${f.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          file: f,
          url,
          img,
        });
      } else {
        URL.revokeObjectURL(url);
      }
    }

    if (loaded.length === 0) return;

    if (entries.length === 0) {
      const tmp = document.createElement('canvas');
      tmp.width = 1;
      tmp.height = 1;
      const tCtx = tmp.getContext('2d');
      if (tCtx) {
        tCtx.drawImage(loaded[0].img, 0, 0, 1, 1);
        const d = tCtx.getImageData(0, 0, 1, 1).data;
        setTargetHex(rgbToHex(d[0], d[1], d[2]));
      }
    }

    setEntries((prev) => {
      const next = [...prev, ...loaded];
      if (!activeId && loaded[0]) {
        setActiveId(loaded[0].id);
      }
      return next;
    });
  };

  useEffect(() => {
    if (!activeEntry || !canvasRef.current) return;
    renderBgRemovedCanvas(activeEntry.img, canvasRef.current, targetHex, tolerance, softness, darkenInk);
  }, [activeEntry, targetHex, tolerance, softness, darkenInk]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!activeEntry || !canvasRef.current || compareMode) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * activeEntry.img.naturalWidth);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * activeEntry.img.naturalHeight);
    const tmp = document.createElement('canvas');
    tmp.width = activeEntry.img.naturalWidth;
    tmp.height = activeEntry.img.naturalHeight;
    const tCtx = tmp.getContext('2d')!;
    tCtx.drawImage(activeEntry.img, 0, 0);
    const px = tCtx.getImageData(x, y, 1, 1).data;
    setTargetHex(rgbToHex(px[0], px[1], px[2]));
  };

  const downloadPng = () => {
    if (!canvasRef.current || !activeEntry) return;
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${replaceFileExtension(activeEntry.file.name, '')}-nobg.png`);
    }, 'image/png');
  };

  const downloadAllZip = async () => {
    if (entries.length === 0 || busyZip) return;
    setBusyZip(true);
    try {
      const zip = new JSZip();
      const tmp = document.createElement('canvas');
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        renderBgRemovedCanvas(entry.img, tmp, targetHex, tolerance, softness, darkenInk);
        const blob = await new Promise<Blob | null>((resolve) => tmp.toBlob(resolve, 'image/png'));
        if (blob) {
          zip.file(`${i + 1}_${replaceFileExtension(entry.file.name, '')}-nobg.png`, blob);
        }
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, 'intab-nobg.zip');
    } finally {
      setBusyZip(false);
    }
  };

  const resetAll = () => {
    entries.forEach((e) => URL.revokeObjectURL(e.url));
    setEntries([]);
    setActiveId(null);
    setCompareMode(false);
  };

  const loadSampleImage = async () => {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 420;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, c.width, c.height);

    // Draw crisp dark stamp ring + signature wave for easy cutout preview
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(210, 210, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(210, 210, 92, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#1D4ED8';
    ctx.font = '700 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('APPROVED', 210, 206);
    ctx.font = '500 15px monospace';
    ctx.fillText('LOCAL · NO SERVER', 210, 234);

    // Handwritten signature stroke
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(360, 245);
    ctx.bezierCurveTo(385, 145, 425, 145, 440, 235);
    ctx.bezierCurveTo(455, 290, 490, 160, 520, 215);
    ctx.bezierCurveTo(545, 255, 575, 185, 625, 212);
    ctx.stroke();

    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
    if (!blob) return;
    const file = new File([blob], 'sample-stamp-signature.png', { type: 'image/png' });
    await handleFiles([file]);
  };

  return (
    <div className="space-y-4">
      <DropZone
        accept="image/*"
        multiple
        compact={entries.length > 0}
        title="Загрузите фото подписи, печати, логотипа или объекта на однотонном фоне"
        subtitle="Кликните по цвету фона на картинке — сделаем фон прозрачным в PNG"
        onFiles={(f) => void handleFiles(f)}
      />

      {entries.length === 0 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void loadSampleImage()}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[34px] text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/10 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45 rounded-[10px] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
            <span>{tx('Попробовать с примером')}</span>
          </button>
        </div>
      )}

      {activeEntry && (
        <>
          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <label className="space-y-1">
                <span className="flex items-center gap-1 text-xs text-zinc-500">
                  <Pipette className="w-3.5 h-3.5" />
                  {tx('Цвет фона')}
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={targetHex}
                    onChange={(e) => setTargetHex(e.target.value)}
                    className="h-[36px] w-11 rounded border border-zinc-200 dark:border-zinc-700 cursor-pointer"
                  />
                  <span className="font-mono text-xs uppercase text-zinc-700 dark:text-zinc-300">
                    {targetHex}
                  </span>
                </div>
              </label>

              <label className="space-y-1 w-36">
                <span className="flex justify-between text-xs text-zinc-500 tabular-nums">
                  <span>{tx('Допуск')}</span>
                  <span className="font-mono">{tolerance}</span>
                </span>
                <input
                  type="range"
                  min={5}
                  max={140}
                  value={tolerance}
                  onChange={(e) => setTolerance(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
              </label>

              <label className="space-y-1 w-32">
                <span className="flex justify-between text-xs text-zinc-500 tabular-nums">
                  <span>{tx('Мягкость края')}</span>
                  <span className="font-mono">{softness}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={60}
                  value={softness}
                  onChange={(e) => setSoftness(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
              </label>

              <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={darkenInk}
                  onChange={(e) => setDarkenInk(e.target.checked)}
                  className="w-4 h-4 accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
                <span>{tx('Усилить контраст (для подписей)')}</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-medium rounded-md border transition-colors ${
                  compareMode
                    ? 'border-[#4A6E16] bg-[#B8F25C]/25 text-[#131316] dark:border-[#B8F25C] dark:text-[#B8F25C]'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <SplitSquareHorizontal className="w-3.5 h-3.5" />
                <span>{tx('До / После')}</span>
              </button>

              <button
                type="button"
                onClick={downloadPng}
                className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
              >
                <Download className="w-4 h-4" />
                {tx('Скачать PNG')}
              </button>

              {entries.length > 1 && (
                <button
                  type="button"
                  disabled={busyZip}
                  onClick={() => void downloadAllZip()}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 rounded-md"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>{busyZip ? tx('Обработка...') : tx('Скачать всё (ZIP)')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tx('Сбросить')}
              </button>
            </div>
          </div>

          {entries.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {entries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setActiveId(entry.id)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs shrink-0 transition-colors ${
                    entry.id === activeEntry.id
                      ? 'border-[#131316] dark:border-[#B8F25C] bg-[#F5F5F7] dark:bg-[#1F211F] font-semibold'
                      : 'border-zinc-200 dark:border-zinc-800 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={entry.url} alt={entry.file.name} className="w-7 h-7 rounded object-cover" />
                  <span className="max-w-[120px] truncate">{entry.file.name}</span>
                </button>
              ))}
            </div>
          )}

          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 checker-bg flex flex-col items-center gap-3">
            <p className="text-[11px] text-zinc-500 bg-white/90 dark:bg-zinc-900/90 px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-800">
              {compareMode
                ? tx('Перетаскивайте ползунок, чтобы сравнить оригинал и прозрачный фон')
                : tx('Подсказка: кликните по любому участку изображения, чтобы выбрать цвет фона для удаления')}
            </p>

            <div className="relative inline-flex items-center justify-center max-w-full overflow-hidden rounded">
              <canvas
                ref={canvasRef}
                onClick={handleCanvasClick}
                className={`max-w-full max-h-[500px] object-contain rounded ${compareMode ? 'cursor-default' : 'cursor-crosshair'}`}
              />
              {compareMode && (
                <>
                  <img
                    src={activeEntry.url}
                    alt={tx('Оригинал')}
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                    style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-[#B8F25C] shadow pointer-events-none"
                    style={{ left: `${splitPos}%` }}
                  />
                </>
              )}
            </div>

            {compareMode && (
              <div className="w-full max-w-md flex items-center gap-3 bg-white/90 dark:bg-zinc-900/90 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
                <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">{tx('Оригинал')}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={splitPos}
                  onChange={(e) => setSplitPos(Number(e.target.value))}
                  aria-label={tx('Ползунок сравнения')}
                  className="flex-1 accent-[#1D4ED8] cursor-pointer"
                />
                <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">{tx('Результат')}</span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
