import React, { useState } from 'react';
import { Download, ShieldCheck } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface CleanImageResult {
  name: string;
  originalSize: number;
  cleanSize: number;
  width: number;
  height: number;
  mime: string;
  cleanBlob: Blob;
  previewUrl: string;
}

export const ImageExifCleanTool: React.FC = () => {
  const { tx } = useLang();
  const [results, setResults] = useState<CleanImageResult[]>([]);

  const processFiles = async (files: File[]) => {
    const valid = files.filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;

    const out: CleanImageResult[] = [];
    for (const file of valid) {
      const url = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const i = new Image();
          i.onload = () => resolve(i);
          i.onerror = reject;
          i.src = url;
        });
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        const targetMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed'))), targetMime, 0.95)
        );
        out.push({
          name: file.name,
          originalSize: file.size,
          cleanSize: blob.size,
          width: img.naturalWidth,
          height: img.naturalHeight,
          mime: targetMime,
          cleanBlob: blob,
          previewUrl: URL.createObjectURL(blob),
        });
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    setResults((prev) => [...prev, ...out]);
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="image/*"
        multiple
        compact={results.length > 0}
        title="Загрузите фото для удаления EXIF-метаданных"
        subtitle="Удаляет GPS-координаты, модель камеры, дату съёмки и скрытые профили"
        onFiles={processFiles}
      />

      {results.length > 0 && (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden divide-y divide-zinc-100 dark:divide-zinc-800">
          {results.map((item, idx) => (
            <div key={`${item.name}-${idx}`} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={item.previewUrl}
                  alt={item.name}
                  className="w-11 h-11 rounded-xl object-cover border border-zinc-200 dark:border-zinc-700 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{item.name}</p>
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums mt-0.5">
                    {item.width}×{item.height} px · {formatBytes(item.originalSize)} → {formatBytes(item.cleanSize)} ({tx('EXIF очищен')})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => downloadBlob(item.cleanBlob, `clean_${item.name}`)}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                {tx('Скачать чистое фото')}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
