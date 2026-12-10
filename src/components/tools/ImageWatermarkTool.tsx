import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { useToolPreset } from '../../utils/useToolPreset';

type Position = 'center' | 'bottom-right' | 'bottom-left' | 'top-right' | 'tile';
type OutFormat = 'image/png' | 'image/jpeg' | 'image/webp';

interface WatermarkPreset {
  text: string;
  position: Position;
  sizePct: number;
  opacity: number;
  color: string;
  format: OutFormat;
}

interface WatermarkItem {
  id: string;
  file: File;
  imgEl: HTMLImageElement;
}

const DEFAULT_PRESET: WatermarkPreset = {
  text: '© InTab Studio',
  position: 'bottom-right',
  sizePct: 5,
  opacity: 55,
  color: '#FFFFFF',
  format: 'image/png',
};

function drawWatermarkedCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  opts: WatermarkPreset
): void {
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  const label = opts.text.trim();
  if (!label) return;

  const minSide = Math.min(canvas.width, canvas.height);
  const px = Math.max(14, Math.round((minSide * opts.sizePct) / 100));
  const pad = Math.round(px * 0.9);

  ctx.save();
  ctx.globalAlpha = opts.opacity / 100;
  ctx.fillStyle = opts.color;
  ctx.font = `700 ${px}px Manrope, system-ui, sans-serif`;
  ctx.shadowColor =
    opts.color.toLowerCase() === '#000000' ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = Math.max(2, Math.round(px * 0.14));

  if (opts.position === 'tile') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const stepX = Math.max(px * 4.5, ctx.measureText(label).width + px * 2);
    const stepY = px * 3.5;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((-28 * Math.PI) / 180);
    const span = Math.hypot(canvas.width, canvas.height);
    for (let y = -span; y <= span; y += stepY) {
      for (let x = -span; x <= span; x += stepX) {
        ctx.fillText(label, x, y);
      }
    }
  } else if (opts.position === 'center') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, canvas.width / 2, canvas.height / 2);
  } else if (opts.position === 'bottom-right') {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, canvas.width - pad, canvas.height - pad);
  } else if (opts.position === 'bottom-left') {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, pad, canvas.height - pad);
  } else if (opts.position === 'top-right') {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(label, canvas.width - pad, pad);
  }
  ctx.restore();
}

function renderWatermarkBlob(img: HTMLImageElement, opts: WatermarkPreset): Promise<Blob | null> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    drawWatermarkedCanvas(canvas, img, opts);
    canvas.toBlob((blob) => resolve(blob), opts.format, 0.92);
  });
}

function loadImageElement(f: File): Promise<WatermarkItem> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({
        id: `${f.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file: f,
        imgEl: img,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Load failed'));
    };
    img.src = url;
  });
}

export const ImageWatermarkTool: React.FC = () => {
  const { tx } = useLang();
  const [preset, setPreset] = useToolPreset<WatermarkPreset>('image_watermark', DEFAULT_PRESET);
  const { text, position, sizePct, opacity, color, format } = preset;

  const [items, setItems] = useState<WatermarkItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeItem = items.find((item) => item.id === activeId) ?? items[0] ?? null;

  const updatePreset = <K extends keyof WatermarkPreset>(key: K, val: WatermarkPreset[K]) => {
    setPreset((prev) => ({ ...prev, [key]: val }));
  };

  const loadFiles = async (files: File[]) => {
    setError(null);
    const valid = files.filter((item) => item.type.startsWith('image/'));
    if (valid.length === 0) {
      setError('Выберите файл изображения (PNG, JPEG, WebP).');
      return;
    }
    const loaded: WatermarkItem[] = [];
    for (const f of valid) {
      try {
        loaded.push(await loadImageElement(f));
      } catch {
        // skip unreadable file
      }
    }
    if (loaded.length === 0) {
      setError('Не удалось загрузить изображение.');
      return;
    }
    setItems((prev) => [...prev, ...loaded]);
    setActiveId((prev) => prev || loaded[0].id);
  };

  useEffect(() => {
    if (!activeItem || !canvasRef.current) return;
    drawWatermarkedCanvas(canvasRef.current, activeItem.imgEl, preset);
  }, [activeItem, preset]);

  const ext = format === 'image/png' ? 'png' : format === 'image/jpeg' ? 'jpg' : 'webp';

  const handleDownloadOne = async (target: WatermarkItem) => {
    const blob = await renderWatermarkBlob(target.imgEl, preset);
    if (blob) {
      downloadBlob(blob, replaceFileExtension(target.file.name, `watermarked.${ext}`));
    }
  };

  const handleDownloadZip = async () => {
    if (items.length === 0) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      for (let i = 0; i < items.length; i += 1) {
        const blob = await renderWatermarkBlob(items[i].imgEl, preset);
        if (blob) {
          zip.file(
            `${i + 1}_${replaceFileExtension(items[i].file.name, `watermarked.${ext}`)}`,
            blob
          );
        }
      }
      const archive = await zip.generateAsync({ type: 'blob' });
      downloadBlob(archive, 'intab-watermarked.zip');
    } finally {
      setBusy(false);
    }
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (activeId === id) {
        setActiveId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="image/*"
        multiple
        compact={items.length > 0}
        title="Выберите фото для нанесения водяного знака"
        subtitle="Пакетная обработка · поддержка кириллицы, угловых подписей и сетки"
        onFiles={(files) => void loadFiles(files)}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {activeItem && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                {tx('Текст водяного знака')}
              </label>
              <input
                type="text"
                value={text}
                onChange={(e) => updatePreset('text', e.target.value)}
                placeholder={tx('© Ваше имя или бренд')}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                {tx('Расположение')}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(
                  [
                    ['bottom-right', 'Справа внизу'],
                    ['bottom-left', 'Слева внизу'],
                    ['top-right', 'Справа вверху'],
                    ['center', 'По центру'],
                    ['tile', 'Сетка'],
                  ] as const
                ).map(([pos, label]) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => updatePreset('position', pos)}
                    className={`px-2.5 min-h-[40px] text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      position === pos
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                    }`}
                  >
                    {tx(label)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-500 mb-1 tabular-nums">
                  {tx('Размер:')} {sizePct}%
                </label>
                <input
                  type="range"
                  min={2}
                  max={16}
                  value={sizePct}
                  onChange={(e) => updatePreset('sizePct', Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1 tabular-nums">
                  {tx('Прозрачность:')} {opacity}%
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={opacity}
                  onChange={(e) => updatePreset('opacity', Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500">{tx('Цвет:')}</span>
                {['#FFFFFF', '#000000', '#2563EB', '#F59E0B'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`${tx('Цвет')} ${c}`}
                    onClick={() => updatePreset('color', c)}
                    className={`w-8 h-8 rounded-lg border-2 transition-transform ${
                      color === c ? 'border-[#2563EB] scale-110' : 'border-zinc-300 dark:border-zinc-700'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>

              <select
                value={format}
                onChange={(e) => updatePreset('format', e.target.value as OutFormat)}
                className="min-h-[40px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/webp">WebP</option>
              </select>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => void handleDownloadOne(activeItem)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors"
              >
                <Download className="w-4 h-4" />
                {items.length > 1 ? tx('Скачать выбранное') : tx('Скачать изображение')}
              </button>

              {items.length > 1 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDownloadZip()}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 min-h-[42px] text-xs font-semibold text-zinc-900 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl transition-colors disabled:opacity-50"
                >
                  <Archive className="w-4 h-4" />
                  {busy ? tx('Обработка...') : `${tx('Скачать всё (ZIP)')} · ${items.length}`}
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4">
              <div className="checker-bg rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 flex items-center justify-center max-h-[520px]">
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-[500px] w-auto h-auto object-contain"
                />
              </div>
              <p className="mt-2.5 text-xs text-zinc-500 tabular-nums">
                {activeItem.imgEl.naturalWidth} × {activeItem.imgEl.naturalHeight} px · {activeItem.file.name}
              </p>
            </div>

            {items.length > 1 && (
              <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] divide-y divide-zinc-200 dark:divide-zinc-800 max-h-[260px] overflow-y-auto">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className={`px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                      item.id === activeItem.id ? 'bg-zinc-100/80 dark:bg-zinc-900/70' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveId(item.id)}
                      className="min-w-0 flex-1 text-start"
                    >
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {item.file.name}
                      </p>
                      <p className="text-[11px] font-mono text-zinc-500 tabular-nums">
                        {item.imgEl.naturalWidth}×{item.imgEl.naturalHeight} · {formatBytes(item.file.size)}
                      </p>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleDownloadOne(item)}
                        title={tx('Скачать')}
                        className="p-1.5 text-zinc-500 hover:text-[#2563EB] rounded-md"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        title={tx('Удалить')}
                        className="p-1.5 text-zinc-400 hover:text-red-600 rounded-md"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
