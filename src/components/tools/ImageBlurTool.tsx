import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Undo2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
  mode: 'blur' | 'pixel' | 'black';
}

export const ImageBlurTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [regions, setRegions] = useState<Region[]>([]);
  const [activeMode, setActiveMode] = useState<'blur' | 'pixel' | 'black'>('pixel');
  const [strength, setStrength] = useState(16);
  const [draft, setDraft] = useState<Region | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFile = (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      setFile(f);
      setImgEl(img);
      setRegions([]);
      setDraft(null);
    };
    img.src = URL.createObjectURL(f);
  };

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = imgEl.naturalWidth;
    canvas.height = imgEl.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(imgEl, 0, 0);

    const applyRegion = (reg: Region, isDraft: boolean) => {
      const rx = Math.round(Math.min(reg.x, reg.x + reg.w));
      const ry = Math.round(Math.min(reg.y, reg.y + reg.h));
      const rw = Math.round(Math.abs(reg.w));
      const rh = Math.round(Math.abs(reg.h));
      if (rw < 4 || rh < 4) return;

      ctx.save();
      ctx.beginPath();
      ctx.rect(rx, ry, rw, rh);
      ctx.clip();

      if (reg.mode === 'black') {
        ctx.fillStyle = '#09090B';
        ctx.fillRect(rx, ry, rw, rh);
      } else if (reg.mode === 'blur') {
        ctx.filter = `blur(${Math.max(4, strength)}px)`;
        ctx.drawImage(imgEl, 0, 0);
      } else {
        const block = Math.max(6, Math.round(strength * 1.1));
        const off = document.createElement('canvas');
        const sw = Math.max(1, Math.ceil(rw / block));
        const sh = Math.max(1, Math.ceil(rh / block));
        off.width = sw;
        off.height = sh;
        const oCtx = off.getContext('2d')!;
        oCtx.drawImage(imgEl, rx, ry, rw, rh, 0, 0, sw, sh);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(off, 0, 0, sw, sh, rx, ry, rw, rh);
      }
      ctx.restore();

      if (isDraft) {
        ctx.save();
        ctx.strokeStyle = '#EA580C';
        ctx.lineWidth = Math.max(2, Math.round(canvas.width / 400));
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.restore();
      }
    };

    regions.forEach((r) => applyRegion(r, false));
    if (draft) applyRegion(draft, true);
  }, [imgEl, regions, draft, strength]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toCanvasCoords(e);
    dragStartRef.current = pt;
    setDraft({ x: pt.x, y: pt.y, w: 0, h: 0, mode: activeMode });
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStartRef.current) return;
    const pt = toCanvasCoords(e);
    setDraft({
      x: dragStartRef.current.x,
      y: dragStartRef.current.y,
      w: pt.x - dragStartRef.current.x,
      h: pt.y - dragStartRef.current.y,
      mode: activeMode,
    });
  };

  const onPointerUp = () => {
    if (draft && Math.abs(draft.w) >= 8 && Math.abs(draft.h) >= 8) {
      setRegions((prev) => [...prev, draft]);
    }
    dragStartRef.current = null;
    setDraft(null);
  };

  const downloadResult = () => {
    if (!canvasRef.current || !file) return;
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${replaceFileExtension(file.name, '')}-censored.png`);
    }, 'image/png');
  };

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept="image/*"
          title="Загрузите скриншот или фотографию"
          subtitle="Выделите мышкой или пальцем область с номером карты, телефона или лицом для скрытия"
          onFiles={handleFile}
        />
      )}

      {file && imgEl && (
        <>
          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md">
                {(
                  [
                    ['pixel', 'Пиксели'],
                    ['blur', 'Размытие'],
                    ['black', 'Чёрный блок'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setActiveMode(m)}
                    className={`px-3 min-h-[34px] text-xs font-medium rounded ${
                      activeMode === m
                        ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {tx(label)}
                  </button>
                ))}
              </div>

              {activeMode !== 'black' && (
                <label className="flex items-center gap-2 text-xs text-zinc-500">
                  <span>{tx('Интенсивность')}</span>
                  <input
                    type="range"
                    min={6}
                    max={40}
                    value={strength}
                    onChange={(e) => setStrength(Number(e.target.value))}
                    className="w-28 accent-[#1D4ED8] dark:accent-[#3B82F6]"
                  />
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={regions.length === 0}
                onClick={() => setRegions((prev) => prev.slice(0, -1))}
                className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs border border-zinc-200 dark:border-zinc-700 rounded-md disabled:opacity-40"
              >
                <Undo2 className="w-3.5 h-3.5" />
                {tx('Отменить')}
              </button>
              <button
                type="button"
                onClick={downloadResult}
                className="inline-flex items-center gap-2 px-4 min-h-[38px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
              >
                <Download className="w-4 h-4" />
                {tx('Скачать PNG')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setImgEl(null);
                  setRegions([]);
                }}
                className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tx('Новое фото')}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex flex-col items-center gap-2">
            <p className="text-[11px] text-zinc-500">
              {tx('Проведите прямоугольник по области, которую нужно скрыть')} ({tx('добавлено зон:')} {regions.length})
            </p>
            <canvas
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              className="max-w-full max-h-[540px] object-contain cursor-crosshair touch-none rounded border border-zinc-200 dark:border-zinc-800"
            />
          </div>
        </>
      )}
    </div>
  );
};
