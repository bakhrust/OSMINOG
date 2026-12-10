import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { useToolPreset } from '../../utils/useToolPreset';

type TargetFormat = 'image/webp' | 'image/png' | 'image/jpeg';

interface ConvertItem {
  id: string;
  file: File;
  srcUrl: string;
  outBlob: Blob | null;
  width: number;
  height: number;
}

interface ImageConvertToolProps {
  initialFiles?: File[];
}

export const ImageConvertTool: React.FC<ImageConvertToolProps> = ({ initialFiles }) => {
  const { tx } = useLang();
  const [items, setItems] = useState<ConvertItem[]>([]);
  const [preset, setPreset] = useToolPreset<{ targetFormat: TargetFormat; jpegQuality: number }>(
    'image_convert',
    { targetFormat: 'image/png', jpegQuality: 92 }
  );
  const { targetFormat, jpegQuality } = preset;
  const setTargetFormat = (f: TargetFormat) => setPreset((prev) => ({ ...prev, targetFormat: f }));
  const setJpegQuality = (q: number) => setPreset((prev) => ({ ...prev, jpegQuality: q }));
  const itemsRef = useRef<ConvertItem[]>([]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((i) => URL.revokeObjectURL(i.srcUrl));
    };
  }, []);

  const convertOne = (
    srcUrl: string,
    fmt: TargetFormat,
    q: number
  ): Promise<{ blob: Blob; width: number; height: number }> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No canvas context'));
          return;
        }
        if (fmt === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);
        canvas.toBlob(
          (blob) => {
            if (!blob) reject(new Error('Convert failed'));
            else resolve({ blob, width: img.naturalWidth, height: img.naturalHeight });
          },
          fmt,
          fmt === 'image/png' ? undefined : q / 100
        );
      };
      img.onerror = () => reject(new Error('Load error'));
      img.src = srcUrl;
    });
  };

  const addFiles = async (files: File[]) => {
    const valid = files.filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;

    const added: ConvertItem[] = valid.map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      srcUrl: URL.createObjectURL(file),
      outBlob: null,
      width: 0,
      height: 0,
    }));

    setItems((prev) => [...prev, ...added]);

    for (const item of added) {
      try {
        const res = await convertOne(item.srcUrl, targetFormat, jpegQuality);
        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id ? { ...it, outBlob: res.blob, width: res.width, height: res.height } : it
          )
        );
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      addFiles(initialFiles);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (items.length === 0) return;
    let cancelled = false;
    (async () => {
      for (const item of itemsRef.current) {
        try {
          const res = await convertOne(item.srcUrl, targetFormat, jpegQuality);
          if (!cancelled) {
            setItems((prev) =>
              prev.map((it) =>
                it.id === item.id ? { ...it, outBlob: res.blob, width: res.width, height: res.height } : it
              )
            );
          }
        } catch {
          // ignore
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetFormat, jpegQuality]);

  const ext = targetFormat === 'image/png' ? 'png' : targetFormat === 'image/webp' ? 'webp' : 'jpg';

  const downloadAll = async () => {
    const zip = new JSZip();
    items.forEach((item, idx) => {
      if (item.outBlob) {
        zip.file(`${idx + 1}_${replaceFileExtension(item.file.name, ext)}`, item.outBlob);
      }
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `intab-converted-${ext}.zip`);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl">
        <div>
          <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">
            {tx('Конвертировать в формат')}
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-stone-100 dark:bg-zinc-900 rounded-lg">
            {([
              ['image/png', 'PNG'],
              ['image/webp', 'WebP'],
              ['image/jpeg', 'JPEG'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTargetFormat(val)}
                className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  targetFormat === val
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">
            <span>{tx('Качество')} ({targetFormat === 'image/png' ? tx('Без потерь') : `${jpegQuality}%`})</span>
            <span className="font-mono text-stone-500 dark:text-zinc-400">{ext.toUpperCase()}</span>
          </div>
          <input
            type="range"
            min={50}
            max={100}
            value={jpegQuality}
            disabled={targetFormat === 'image/png'}
            onChange={(e) => setJpegQuality(Number(e.target.value))}
            className="w-full accent-[#1D4ED8] cursor-pointer disabled:opacity-40 mt-1"
          />
        </div>
      </div>

      <DropZone
        accept="image/*"
        multiple
        compact={items.length > 0}
        title="Выберите или перетащите изображения"
        subtitle="Пакетная конвертация PNG, JPEG, WebP, GIF, SVG и AVIF"
        onFiles={addFiles}
      />

      {items.length > 0 && (
        <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-stone-700 dark:text-zinc-300 tabular-nums">
              {tx('Готово к выгрузке:')} {items.filter((i) => i.outBlob).length} {tx('из')} {items.length}
            </span>
            {items.length > 1 && (
              <button
                type="button"
                onClick={downloadAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap"
              >
                <Archive className="w-3.5 h-3.5" />
                {tx('Скачать ZIP')}
              </button>
            )}
          </div>

          <div className="divide-y divide-stone-100 dark:divide-zinc-800/80">
            {items.map((item) => (
              <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.srcUrl}
                    alt={item.file.name}
                    className="w-10 h-10 rounded-md object-cover border border-stone-200 dark:border-zinc-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-900 dark:text-zinc-100 truncate">
                      {replaceFileExtension(item.file.name, ext)}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                      {item.width > 0 ? `${item.width} × ${item.height} px · ` : ''}
                      {formatBytes(item.file.size)} → {item.outBlob ? formatBytes(item.outBlob.size) : '...'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.outBlob && (
                    <button
                      type="button"
                      onClick={() => downloadBlob(item.outBlob!, replaceFileExtension(item.file.name, ext))}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-stone-200 dark:border-zinc-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] rounded-lg transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {tx('Скачать')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(item.srcUrl);
                      setItems((prev) => prev.filter((i) => i.id !== item.id));
                    }}
                    aria-label={tx('Удалить файл')}
                    className="p-2 text-stone-400 hover:text-red-600 rounded-md transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
