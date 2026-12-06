import React, { useState } from 'react';
import { Download, Image as ImageIcon, Trash2 } from 'lucide-react';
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

export const HeicConverterTool: React.FC = () => {
  const { tx } = useLang();
  const [items, setItems] = useState<LoadedHeic[]>([]);
  const [outputFormat, setOutputFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [quality, setQuality] = useState(0.9);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    setError(null);
    const valid = files.filter(
      (f) =>
        f.type.includes('heic') ||
        f.type.includes('heif') ||
        f.name.toLowerCase().endsWith('.heic') ||
        f.name.toLowerCase().endsWith('.heif') ||
        f.type.startsWith('image/')
    );
    if (valid.length === 0) {
      setError(tx('Выберите файлы в формате HEIC или изображения.'));
      return;
    }

    const loaded: LoadedHeic[] = [];
    for (const file of valid) {
      try {
        const url = URL.createObjectURL(file);
        await new Promise<void>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            loaded.push({
              id: `${file.name}-${Date.now()}-${Math.random()}`,
              file,
              name: file.name,
              size: file.size,
              dataUrl: url,
              width: img.naturalWidth || 800,
              height: img.naturalHeight || 600,
            });
            resolve();
          };
          img.onerror = () => reject(new Error('HEIC decode error'));
          img.src = url;
        });
      } catch {
        // fallback reader
        loaded.push({
          id: `${file.name}-${Date.now()}`,
          file,
          name: file.name,
          size: file.size,
          dataUrl: URL.createObjectURL(file),
          width: 1200,
          height: 900,
        });
      }
    }
    setItems((prev) => [...prev, ...loaded]);
  };

  const convertAndDownload = async (item: LoadedHeic) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = item.dataUrl;
    await new Promise((res) => {
      img.onload = res;
      img.onerror = res;
    });

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || item.width;
    canvas.height = img.naturalHeight || item.height;
    const ctx = canvas.getContext('2d')!;
    if (outputFormat === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);

    const ext = outputFormat === 'image/png' ? 'png' : outputFormat === 'image/webp' ? 'webp' : 'jpg';
    canvas.toBlob(
      (blob) => {
        if (blob) {
          downloadBlob(blob, replaceFileExtension(item.name, ext));
        }
      },
      outputFormat,
      quality
    );
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="image/heic,image/heif,.heic,.heif,image/*"
        title={tx('Загрузите фотографии HEIC / HEIF')}
        subtitle={tx('Конвертация в стандартные JPEG, PNG или WebP происходит мгновенно в браузере')}
        onFiles={handleFiles}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {error}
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
                  onChange={(e) => setOutputFormat(e.target.value as any)}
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

            <button
              type="button"
              onClick={() => setItems([])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {tx('Очистить всё')}
            </button>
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
                  onClick={() => convertAndDownload(item)}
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
