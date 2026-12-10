import React, { useState } from 'react';
import JSZip from 'jszip';
import { Download, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { useToolPreset } from '../../utils/useToolPreset';

interface ResizePreset {
  id: string;
  label: string;
  w: number;
  h: number;
}

const PRESETS: ResizePreset[] = [
  { id: 'wb', label: 'WB / Ozon (900×1200)', w: 900, h: 1200 },
  { id: 'square', label: 'Квадрат 1:1 (1080×1080)', w: 1080, h: 1080 },
  { id: 'story', label: 'Stories 9:16 (1080×1920)', w: 1080, h: 1920 },
  { id: 'hd', label: 'YouTube 16:9 (1280×720)', w: 1280, h: 720 },
  { id: 'avatar', label: 'Аватар (512×512)', w: 512, h: 512 },
];

interface LoadedImg {
  id: string;
  file: File;
  url: string;
  width: number;
  height: number;
}

function loadImgMeta(file: File): Promise<LoadedImg> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () =>
      resolve({
        id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        url,
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    img.onerror = () => reject(new Error(`Не удалось загрузить ${file.name}`));
    img.src = url;
  });
}

async function renderResized(
  srcUrl: string,
  targetW: number,
  targetH: number,
  fit: 'cover' | 'contain' | 'width',
  bgColor: string,
  mime: 'image/jpeg' | 'image/png' | 'image/webp',
  quality: number
): Promise<Blob> {
  const img = new Image();
  img.src = srcUrl;
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error('Ошибка чтения изображения'));
  });

  const canvas = document.createElement('canvas');
  let outW = targetW;
  let outH = targetH;

  if (fit === 'width') {
    outW = targetW;
    outH = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * targetW));
  }

  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d')!;

  if (mime === 'image/jpeg' || fit === 'contain') {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, outW, outH);
  }

  if (fit === 'width') {
    ctx.drawImage(img, 0, 0, outW, outH);
  } else if (fit === 'cover') {
    const scale = Math.max(outW / img.naturalWidth, outH / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
  } else {
    const scale = Math.min(outW / img.naturalWidth, outH / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
  }

  return new Promise<Blob>((res) => {
    canvas.toBlob((blob) => res(blob!), mime, quality);
  });
}

export const ImageResizeTool: React.FC = () => {
  const { tx } = useLang();
  const [items, setItems] = useState<LoadedImg[]>([]);
  const [presetState, setPresetState] = useToolPreset<{
    presetId: string;
    width: number;
    height: number;
    fit: 'cover' | 'contain' | 'width';
    bgColor: string;
    mime: 'image/jpeg' | 'image/png' | 'image/webp';
  }>('image_resize', {
    presetId: 'wb',
    width: 900,
    height: 1200,
    fit: 'cover',
    bgColor: '#FFFFFF',
    mime: 'image/jpeg',
  });
  const { presetId, width, height, fit, bgColor, mime } = presetState;
  const setPresetId = (id: string) => setPresetState((prev) => ({ ...prev, presetId: id }));
  const setWidth = (w: number) => setPresetState((prev) => ({ ...prev, width: w }));
  const setHeight = (h: number) => setPresetState((prev) => ({ ...prev, height: h }));
  const setFit = (f: 'cover' | 'contain' | 'width') => setPresetState((prev) => ({ ...prev, fit: f }));
  const setBgColor = (c: string) => setPresetState((prev) => ({ ...prev, bgColor: c }));
  const setMime = (m: 'image/jpeg' | 'image/png' | 'image/webp') =>
    setPresetState((prev) => ({ ...prev, mime: m }));
  const [busy, setBusy] = useState(false);

  const addFiles = async (files: File[]) => {
    const loaded = await Promise.all(files.filter((f) => f.type.startsWith('image/')).map(loadImgMeta));
    setItems((prev) => [...prev, ...loaded]);
  };

  const applyPreset = (id: string) => {
    setPresetId(id);
    const found = PRESETS.find((p) => p.id === id);
    if (found) {
      setWidth(found.w);
      setHeight(found.h);
    }
  };

  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';

  const downloadOne = async (item: LoadedImg) => {
    const blob = await renderResized(item.url, width, height, fit, bgColor, mime, 0.92);
    downloadBlob(blob, replaceFileExtension(item.file.name, ext));
  };

  const downloadAllZip = async () => {
    if (items.length === 0) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      for (let i = 0; i < items.length; i += 1) {
        const blob = await renderResized(items[i].url, width, height, fit, bgColor, mime, 0.92);
        zip.file(replaceFileExtension(items[i].file.name, ext), blob);
      }
      const out = await zip.generateAsync({ type: 'blob' });
      downloadBlob(out, `resized-${width}x${height}.zip`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <DropZone
        accept="image/*"
        multiple
        compact={items.length > 0}
        title="Выберите фото для изменения размера"
        subtitle="Пакетный ресайз под WB, Ozon, соцсети и нужные пиксели"
        onFiles={addFiles}
      />

      {items.length > 0 && (
        <>
          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className={`px-3 min-h-[34px] text-xs font-medium rounded-md transition-colors ${
                    presetId === p.id
                      ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {tx(p.label)}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap items-end gap-3">
                <label className="space-y-1">
                  <span className="block text-xs text-zinc-500">{tx('Ширина (px)')}</span>
                  <input
                    type="number"
                    min={16}
                    max={8000}
                    value={width}
                    onChange={(e) => {
                      setPresetId('custom');
                      setWidth(Math.max(16, Number(e.target.value)));
                    }}
                    className="w-24 min-h-[38px] px-2.5 text-xs font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                  />
                </label>
                {fit !== 'width' && (
                  <label className="space-y-1">
                    <span className="block text-xs text-zinc-500">{tx('Высота (px)')}</span>
                    <input
                      type="number"
                      min={16}
                      max={8000}
                      value={height}
                      onChange={(e) => {
                        setPresetId('custom');
                        setHeight(Math.max(16, Number(e.target.value)));
                      }}
                      className="w-24 min-h-[38px] px-2.5 text-xs font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                    />
                  </label>
                )}
                <label className="space-y-1">
                  <span className="block text-xs text-zinc-500">{tx('Режим')}</span>
                  <select
                    value={fit}
                    onChange={(e) => setFit(e.target.value as 'cover' | 'contain' | 'width')}
                    className="min-h-[38px] px-2.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                  >
                    <option value="cover">{tx('Обрезать по центру (Cover)')}</option>
                    <option value="contain">{tx('Вписать с полями (Contain)')}</option>
                    <option value="width">{tx('По ширине (сохр. пропорции)')}</option>
                  </select>
                </label>
                {fit === 'contain' && (
                  <label className="space-y-1">
                    <span className="block text-xs text-zinc-500">{tx('Фон полей')}</span>
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="h-[38px] w-12 rounded-md border border-zinc-200 dark:border-zinc-700 cursor-pointer"
                    />
                  </label>
                )}
                <label className="space-y-1">
                  <span className="block text-xs text-zinc-500">{tx('Формат')}</span>
                  <select
                    value={mime}
                    onChange={(e) => setMime(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')}
                    className="min-h-[38px] px-2.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                  >
                    <option value="image/jpeg">JPEG</option>
                    <option value="image/png">PNG</option>
                    <option value="image/webp">WebP</option>
                  </select>
                </label>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={downloadAllZip}
                className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 disabled:opacity-45 rounded-md"
              >
                <Download className="w-4 h-4" />
                {busy ? tx('Обработка...') : `${tx('Скачать все')} (${items.length}) ${tx('в ZIP')}`}
              </button>
            </div>
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg bg-[#FCFCFD] dark:bg-[#16181E] divide-y divide-zinc-200 dark:divide-zinc-800">
            {items.map((item) => (
              <div key={item.id} className="p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.url}
                    alt={item.file.name}
                    className="w-11 h-11 object-cover rounded border border-zinc-200 dark:border-zinc-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50 truncate">
                      {item.file.name}
                    </p>
                    <p className="text-xs font-mono text-zinc-500 tabular-nums">
                      {item.width}×{item.height} → {width}×{fit === 'width' ? Math.round((item.height / item.width) * width) : height} · {formatBytes(item.file.size)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => downloadOne(item)}
                    className="px-3 min-h-[36px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:border-zinc-950 dark:hover:border-zinc-300 rounded-md"
                  >
                    {tx('Скачать')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                    aria-label={tx('Удалить')}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
