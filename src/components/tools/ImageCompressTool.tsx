import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Download, Archive, Trash2, Eye } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes, formatSavingPercent, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { useToolPreset } from '../../utils/useToolPreset';

interface CompressedItem {
  id: string;
  originalFile: File;
  originalUrl: string;
  width: number;
  height: number;
  compressedBlob: Blob | null;
  compressedUrl: string | null;
  outWidth: number;
  outHeight: number;
  processing: boolean;
}

type OutputFormat = 'image/webp' | 'image/jpeg' | 'image/png';

interface ImageCompressToolProps {
  initialFiles?: File[];
}

export const ImageCompressTool: React.FC<ImageCompressToolProps> = ({ initialFiles }) => {
  const { tx } = useLang();
  const [items, setItems] = useState<CompressedItem[]>([]);
  const [preset, setPreset] = useToolPreset<{ quality: number; maxWidth: number; format: OutputFormat }>(
    'image_compress',
    { quality: 80, maxWidth: 0, format: 'image/webp' }
  );
  const { quality, maxWidth, format } = preset;
  const setQuality = (q: number) => setPreset((prev) => ({ ...prev, quality: q }));
  const setMaxWidth = (w: number) => setPreset((prev) => ({ ...prev, maxWidth: w }));
  const setFormat = (f: OutputFormat) => setPreset((prev) => ({ ...prev, format: f }));
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [splitPos, setSplitPos] = useState(50);
  const itemsRef = useRef<CompressedItem[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => {
        URL.revokeObjectURL(item.originalUrl);
        if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl);
      });
    };
  }, []);

  const processImage = (
    file: File,
    originalUrl: string,
    q: number,
    maxW: number,
    fmt: OutputFormat
  ): Promise<{
    width: number;
    height: number;
    outWidth: number;
    outHeight: number;
    blob: Blob;
    url: string;
  }> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        let targetW = w;
        let targetH = h;
        if (maxW > 0 && w > maxW) {
          targetW = maxW;
          targetH = Math.round((h * maxW) / w);
        }
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        if (fmt === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetW, targetH);
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Compression failed'));
              return;
            }
            const url = URL.createObjectURL(blob);
            resolve({ width: w, height: h, outWidth: targetW, outHeight: targetH, blob, url });
          },
          fmt,
          fmt === 'image/png' ? undefined : q / 100
        );
      };
      img.onerror = () => reject(new Error(tx('Не удалось прочитать изображение')));
      img.src = originalUrl;
    });
  };

  const addFiles = async (files: File[]) => {
    const valid = files.filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;

    const newEntries: CompressedItem[] = valid.map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      originalFile: file,
      originalUrl: URL.createObjectURL(file),
      width: 0,
      height: 0,
      compressedBlob: null,
      compressedUrl: null,
      outWidth: 0,
      outHeight: 0,
      processing: true,
    }));

    setItems((prev) => [...prev, ...newEntries]);
    if (!previewId && newEntries[0]) {
      setPreviewId(newEntries[0].id);
    }

    for (const entry of newEntries) {
      try {
        const res = await processImage(entry.originalFile, entry.originalUrl, quality, maxWidth, format);
        setItems((prev) =>
          prev.map((it) =>
            it.id === entry.id
              ? {
                  ...it,
                  width: res.width,
                  height: res.height,
                  outWidth: res.outWidth,
                  outHeight: res.outHeight,
                  compressedBlob: res.blob,
                  compressedUrl: res.url,
                  processing: false,
                }
              : it
          )
        );
      } catch {
        setItems((prev) => prev.map((it) => (it.id === entry.id ? { ...it, processing: false } : it)));
      }
    }
  };

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      addFiles(initialFiles);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-compress when parameters change
  useEffect(() => {
    if (items.length === 0) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      for (const item of itemsRef.current) {
        try {
          const res = await processImage(item.originalFile, item.originalUrl, quality, maxWidth, format);
          if (cancelled) {
            URL.revokeObjectURL(res.url);
            continue;
          }
          setItems((prev) =>
            prev.map((it) => {
              if (it.id !== item.id) return it;
              if (it.compressedUrl) URL.revokeObjectURL(it.compressedUrl);
              return {
                ...it,
                width: res.width,
                height: res.height,
                outWidth: res.outWidth,
                outHeight: res.outHeight,
                compressedBlob: res.blob,
                compressedUrl: res.url,
                processing: false,
              };
            })
          );
        } catch {
          // ignore
        }
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quality, maxWidth, format]);

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) {
        URL.revokeObjectURL(target.originalUrl);
        if (target.compressedUrl) URL.revokeObjectURL(target.compressedUrl);
      }
      const next = prev.filter((i) => i.id !== id);
      if (previewId === id) {
        setPreviewId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const extForFormat = (fmt: OutputFormat) => (fmt === 'image/webp' ? 'webp' : fmt === 'image/jpeg' ? 'jpg' : 'png');

  const downloadAllZip = async () => {
    const ready = items.filter((i) => i.compressedBlob);
    if (ready.length === 0) return;
    const zip = new JSZip();
    const ext = extForFormat(format);
    ready.forEach((item, index) => {
      if (item.compressedBlob) {
        const name = replaceFileExtension(item.originalFile.name, ext);
        zip.file(`${index + 1}_${name}`, item.compressedBlob);
      }
    });
    const content = await zip.generateAsync({ type: 'blob' });
    downloadBlob(content, 'intab-compressed.zip');
  };

  const totalOriginal = items.reduce((sum, i) => sum + i.originalFile.size, 0);
  const totalCompressed = items.reduce((sum, i) => sum + (i.compressedBlob?.size ?? 0), 0);
  const activePreview = items.find((i) => i.id === previewId) ?? items[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Controls bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">
            <span>{tx('Качество сжатия')}</span>
            <span className="font-mono tabular-nums text-[#1D4ED8]">{quality}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={100}
            value={quality}
            disabled={format === 'image/png'}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="w-full accent-[#1D4ED8] cursor-pointer disabled:opacity-40"
          />
          {format === 'image/png' && (
            <p className="text-[11px] text-stone-400 dark:text-zinc-500 mt-1">{tx('PNG сжимается без потерь')}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">
            {tx('Макс. ширина')}
          </label>
          <select
            value={maxWidth}
            onChange={(e) => setMaxWidth(Number(e.target.value))}
            className="w-full px-3 py-2 text-xs bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg text-stone-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          >
            <option value={0}>{tx('Оригинальный размер')}</option>
            <option value={2560}>{tx('До 2560 px (2K)')}</option>
            <option value={1920}>{tx('До 1920 px (Full HD)')}</option>
            <option value={1280}>{tx('До 1280 px (Web)')}</option>
            <option value={800}>{tx('До 800 px (Миниатюра)')}</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">
            {tx('Целевой формат')}
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-stone-100 dark:bg-zinc-900 rounded-lg">
            {([
              ['image/webp', 'WebP'],
              ['image/jpeg', 'JPEG'],
              ['image/png', 'PNG'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFormat(val)}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  format === val
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <DropZone
        accept="image/*"
        multiple
        compact={items.length > 0}
        title="Перетащите изображения сюда"
        subtitle="Поддержка PNG, JPEG, WebP, AVIF · Обработка идёт локально на вашем устройстве"
        onFiles={addFiles}
      />

      {items.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* File list */}
          <div className="lg:col-span-7 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-stone-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-stone-600 dark:text-zinc-400 tabular-nums">
                {tx('Файлов:')} <span className="font-medium text-stone-900 dark:text-zinc-100">{items.length}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>{formatBytes(totalOriginal)}</span>
                <span className="mx-1.5">→</span>
                <span className="font-medium text-stone-900 dark:text-zinc-100">{formatBytes(totalCompressed)}</span>
                <span className="ml-2 font-mono text-[#1D4ED8]">
                  ({formatSavingPercent(totalOriginal, totalCompressed)})
                </span>
              </div>
              <button
                type="button"
                onClick={downloadAllZip}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Archive className="w-3.5 h-3.5" />
                {tx('Скачать всё (ZIP)')}
              </button>
            </div>

            <div className="divide-y divide-stone-100 dark:divide-zinc-800/80 max-h-[420px] overflow-y-auto">
              {items.map((item) => (
                <div
                  key={item.id}
                  className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    activePreview?.id === item.id ? 'bg-stone-50/90 dark:bg-zinc-900/60' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.compressedUrl ?? item.originalUrl}
                      alt={item.originalFile.name}
                      className="w-10 h-10 rounded-md object-cover border border-stone-200 dark:border-zinc-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-stone-900 dark:text-zinc-100 truncate">
                        {item.originalFile.name}
                      </p>
                      <div className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums flex items-center gap-2">
                        <span>{formatBytes(item.originalFile.size)}</span>
                        <span>→</span>
                        <span className="font-medium text-stone-900 dark:text-zinc-100">
                          {item.compressedBlob ? formatBytes(item.compressedBlob.size) : '...'}
                        </span>
                        {item.compressedBlob && (
                          <span className="font-mono text-[#1D4ED8]">
                            {formatSavingPercent(item.originalFile.size, item.compressedBlob.size)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewId(item.id)}
                      title={tx('Сравнить до/после')}
                      className="p-2 text-stone-500 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-md hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {item.compressedBlob && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadBlob(
                            item.compressedBlob!,
                            replaceFileExtension(item.originalFile.name, extForFormat(format))
                          )
                        }
                        title={tx('Скачать')}
                        className="p-2 text-stone-600 hover:text-[#1D4ED8] dark:text-zinc-300 dark:hover:text-[#1D4ED8] rounded-md hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      title={tx('Удалить')}
                      className="p-2 text-stone-400 hover:text-red-600 rounded-md hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Before / After comparison */}
          <div className="lg:col-span-5 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-stone-900 dark:text-zinc-100">{tx('Сравнение До / После')}</span>
              {activePreview && (
                <span className="text-xs font-mono text-stone-500 dark:text-zinc-400 tabular-nums">
                  {activePreview.outWidth} × {activePreview.outHeight} px
                </span>
              )}
            </div>

            {activePreview && (
              <>
                <div className="relative w-full h-64 rounded-lg overflow-hidden border border-stone-200 dark:border-zinc-800 checker-bg select-none">
                  <img
                    src={activePreview.compressedUrl ?? activePreview.originalUrl}
                    alt={tx('После сжатия')}
                    className="absolute inset-0 w-full h-full object-contain"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                  >
                    <img
                      src={activePreview.originalUrl}
                      alt={tx('Оригинал')}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-[#1D4ED8]"
                    style={{ left: `${splitPos}%` }}
                  />
                  <div className="absolute bottom-2 left-2 px-2 py-0.5 text-[11px] font-medium bg-black/70 text-white rounded">
                    {tx('Оригинал')}
                  </div>
                  <div className="absolute bottom-2 right-2 px-2 py-0.5 text-[11px] font-medium bg-black/70 text-white rounded">
                    {tx('Сжато')}
                  </div>
                </div>

                <div className="mt-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={splitPos}
                    onChange={(e) => setSplitPos(Number(e.target.value))}
                    aria-label={tx('Ползунок сравнения')}
                    className="w-full accent-[#1D4ED8] cursor-pointer"
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
