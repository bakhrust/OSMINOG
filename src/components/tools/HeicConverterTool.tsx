import React, { useEffect, useRef, useState } from 'react';
import heic2any from 'heic2any';
import JSZip from 'jszip';
import { Archive, Download, Loader2, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface LoadedHeic {
  id: string;
  file: File;
  name: string;
  size: number;
  dataUrl: string;
  width: number;
  height: number;
}

function loadImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      } else {
        reject(new Error('Invalid image dimensions'));
      }
    };
    img.onerror = () => reject(new Error('Image decode failed'));
    img.src = url;
  });
}

export const HeicConverterTool: React.FC = () => {
  const { tx } = useLang();
  const [items, setItems] = useState<LoadedHeic[]>([]);
  const [outputFormat, setOutputFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [quality, setQuality] = useState(0.9);
  const [decoding, setDecoding] = useState(false);
  const [busyZip, setBusyZip] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const itemsRef = useRef<LoadedHeic[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((it) => URL.revokeObjectURL(it.dataUrl));
    };
  }, []);

  const handleFiles = async (files: File[]) => {
    setError(null);
    const valid = files.filter(
      (f) =>
        f.type.includes('heic') ||
        f.type.includes('heif') ||
        /\.heic$|\.heif$/i.test(f.name) ||
        f.type.startsWith('image/')
    );
    if (valid.length === 0) {
      setError('Выберите файлы в формате HEIC или изображения.');
      return;
    }

    setDecoding(true);
    const loaded: LoadedHeic[] = [];
    let failedCount = 0;

    try {
      for (const file of valid) {
        const isHeic =
          file.type.includes('heic') ||
          file.type.includes('heif') ||
          /\.heic$|\.heif$/i.test(file.name);

        let objectUrl = URL.createObjectURL(file);
        try {
          const dims = await loadImageDimensions(objectUrl);
          loaded.push({
            id: `${file.name}-${Date.now()}-${Math.random()}`,
            file,
            name: file.name,
            size: file.size,
            dataUrl: objectUrl,
            width: dims.width,
            height: dims.height,
          });
        } catch {
          URL.revokeObjectURL(objectUrl);
          if (!isHeic) {
            failedCount += 1;
            continue;
          }
          try {
            const converted = await heic2any({
              blob: file,
              toType: 'image/png',
            });
            const decodedBlob = Array.isArray(converted) ? converted[0] : converted;
            if (!decodedBlob) {
              failedCount += 1;
              continue;
            }
            objectUrl = URL.createObjectURL(decodedBlob);
            const dims = await loadImageDimensions(objectUrl);
            loaded.push({
              id: `${file.name}-${Date.now()}-${Math.random()}`,
              file,
              name: file.name,
              size: file.size,
              dataUrl: objectUrl,
              width: dims.width,
              height: dims.height,
            });
          } catch {
            failedCount += 1;
          }
        }
      }

      if (loaded.length > 0) {
        setItems((prev) => [...prev, ...loaded]);
      }
      if (failedCount > 0) {
        setError('Не удалось декодировать HEIC-файл. Проверьте целостность изображения.');
      }
    } finally {
      setDecoding(false);
    }
  };

  const renderItemBlob = async (item: LoadedHeic): Promise<{ blob: Blob; ext: string } | null> => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const loadedOk = await new Promise<boolean>((resolve) => {
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = item.dataUrl;
    });
    if (!loadedOk || img.naturalWidth === 0) return null;

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || item.width;
    canvas.height = img.naturalHeight || item.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (outputFormat === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);

    const ext = outputFormat === 'image/png' ? 'png' : outputFormat === 'image/webp' ? 'webp' : 'jpg';
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), outputFormat, quality)
    );
    return blob ? { blob, ext } : null;
  };

  const convertAndDownload = async (item: LoadedHeic) => {
    const out = await renderItemBlob(item);
    if (out) {
      downloadBlob(out.blob, replaceFileExtension(item.name, out.ext));
    } else {
      setError('Не удалось декодировать HEIC-файл. Проверьте целостность изображения.');
    }
  };

  const downloadAllZip = async () => {
    if (items.length === 0 || busyZip) return;
    setBusyZip(true);
    try {
      const zip = new JSZip();
      for (let i = 0; i < items.length; i++) {
        const out = await renderItemBlob(items[i]);
        if (out) {
          zip.file(`${i + 1}_${replaceFileExtension(items[i].name, out.ext)}`, out.blob);
        }
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, 'intab-heic-converted.zip');
    } finally {
      setBusyZip(false);
    }
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="image/heic,image/heif,.heic,.heif,image/*"
        multiple
        compact={items.length > 0}
        title={tx('Загрузите фотографии HEIC / HEIF')}
        subtitle={tx('Конвертация в стандартные JPEG, PNG или WebP происходит мгновенно в браузере')}
        onFiles={handleFiles}
      />

      {decoding && (
        <div className="px-4 py-3 text-xs text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8] dark:text-[#60A5FA]" />
          <span>{tx('Декодирование HEIC в браузере...')}</span>
        </div>
      )}

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {items.length > 0 && (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">{tx('Формат результата')}</label>
                <select
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')}
                  className="px-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                >
                  <option value="image/jpeg">JPEG (.jpg)</option>
                  <option value="image/png">PNG (.png)</option>
                  <option value="image/webp">WebP (.webp)</option>
                </select>
              </div>
              {outputFormat !== 'image/png' && (
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">{tx('Качество:')} {Math.round(quality * 100)}%</label>
                  <input
                    type="range"
                    min={0.5}
                    max={1}
                    step={0.05}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="accent-[#1D4ED8] dark:accent-[#3B82F6] mt-1"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {items.length > 1 && (
                <button
                  type="button"
                  disabled={busyZip}
                  onClick={() => void downloadAllZip()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>{busyZip ? tx('Обработка...') : tx('Скачать всё (ZIP)')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  items.forEach((it) => URL.revokeObjectURL(it.dataUrl));
                  setItems([]);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {tx('Очистить всё')}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="p-3 bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-3"
              >
                <div className="h-36 rounded-lg bg-zinc-200 dark:bg-zinc-800 overflow-hidden flex items-center justify-center relative">
                  <img src={item.dataUrl} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">{item.name}</p>
                  <p className="text-[11px] font-mono text-zinc-500">
                    {formatBytes(item.size)} · {item.width}×{item.height}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void convertAndDownload(item)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  {tx('Скачать')}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
