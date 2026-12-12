import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { ArrowDown, ArrowUp, Download, GripVertical, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface ImgEntry {
  id: string;
  file: File;
  previewUrl: string;
}

type PagePreset = 'fit' | 'a4' | 'letter';

interface ImagesToPdfToolProps {
  initialFiles?: File[];
}

export const ImagesToPdfTool: React.FC<ImagesToPdfToolProps> = ({ initialFiles }) => {
  const { tx } = useLang();
  const [images, setImages] = useState<ImgEntry[]>([]);
  const [pagePreset, setPagePreset] = useState<PagePreset>('a4');
  const [margin, setMargin] = useState<number>(24);
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const imagesRef = useRef<ImgEntry[]>([]);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
  }, []);

  const addFiles = (files: File[]) => {
    setError(null);
    const valid = files.filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;
    const entries = valid.map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...entries]);
  };

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      addFiles(initialFiles);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const move = (idx: number, dir: -1 | 1) => {
    setImages((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const moveTo = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    setImages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, item);
      return copy;
    });
  };

  const fileToPngOrJpgBytes = async (
    file: File
  ): Promise<{ bytes: ArrayBuffer; isPng: boolean }> => {
    if (file.type === 'image/png') {
      return { bytes: await file.arrayBuffer(), isPng: true };
    }
    if (file.type === 'image/jpeg') {
      return { bytes: await file.arrayBuffer(), isPng: false };
    }
    // Convert WebP/other formats to PNG via canvas so pdf-lib can embed them seamlessly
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
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob failed'))), 'image/png')
      );
      return { bytes: await blob.arrayBuffer(), isPng: true };
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const generatePdf = async () => {
    if (images.length === 0) return;
    setBuilding(true);
    setError(null);
    try {
      const pdfDoc = await PDFDocument.create();
      for (const entry of images) {
        const { bytes, isPng } = await fileToPngOrJpgBytes(entry.file);
        const embedded = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
        const { width, height } = embedded.scale(1);

        if (pagePreset === 'fit') {
          const page = pdfDoc.addPage([width + margin * 2, height + margin * 2]);
          page.drawImage(embedded, { x: margin, y: margin, width, height });
        } else {
          const [pw, ph] = pagePreset === 'a4' ? [595.28, 841.89] : [612, 792];
          const isLandscape = width > height;
          const pageW = isLandscape ? ph : pw;
          const pageH = isLandscape ? pw : ph;
          const page = pdfDoc.addPage([pageW, pageH]);

          const availW = pageW - margin * 2;
          const availH = pageH - margin * 2;
          const ratio = Math.min(availW / width, availH / height);
          const drawW = width * ratio;
          const drawH = height * ratio;

          page.drawImage(embedded, {
            x: (pageW - drawW) / 2,
            y: (pageH - drawH) / 2,
            width: drawW,
            height: drawH,
          });
        }
      }
      const outBytes = await pdfDoc.save();
      downloadBlob(new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }), 'intab-images.pdf');
    } catch {
      setError('Не удалось создать PDF из выбранных изображений.');
    } finally {
      setBuilding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl">
        <div>
          <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">
            {tx('Формат страницы')}
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-stone-100 dark:bg-zinc-900 rounded-lg">
            {([
              ['a4', 'A4'],
              ['letter', 'Letter'],
              ['fit', 'По фото'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setPagePreset(val)}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  pagePreset === val
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                {tx(label)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">
            {tx('Поля вокруг фото')}
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-stone-100 dark:bg-zinc-900 rounded-lg">
            {([
              [0, 'Нет'],
              [24, 'Узкие'],
              [48, 'Широкие'],
            ] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setMargin(val)}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  margin === val
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                {tx(label)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <DropZone
        accept="image/*"
        multiple
        compact={images.length > 0}
        title="Добавьте изображения или сканы"
        subtitle="PNG, JPEG и WebP · Автоматическая подгонка ориентации"
        onFiles={addFiles}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-lg">
          {tx(error)}
        </div>
      )}

      {images.length > 0 && (
        <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between gap-4">
            <span className="text-xs text-stone-600 dark:text-zinc-400 tabular-nums">
              {tx('Страниц в будущем PDF:')} <span className="font-medium text-stone-900 dark:text-zinc-100">{images.length}</span>
            </span>
            <button
              type="button"
              disabled={building}
              onClick={generatePdf}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {building ? tx('Собираем PDF...') : tx('Создать PDF')}
            </button>
          </div>

          <div className="divide-y divide-stone-100 dark:divide-zinc-800/80">
            {images.map((item, idx) => (
              <div
                key={item.id}
                draggable={images.length > 1}
                onDragStart={(e) => {
                  setDragIdx(idx);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('application/x-intab-reorder', String(idx));
                }}
                onDragOver={(e) => {
                  if (dragIdx === null) return;
                  e.preventDefault();
                  e.stopPropagation();
                  setOverIdx(idx);
                }}
                onDrop={(e) => {
                  if (dragIdx === null) return;
                  e.preventDefault();
                  e.stopPropagation();
                  moveTo(dragIdx, idx);
                  setDragIdx(null);
                  setOverIdx(null);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setOverIdx(null);
                }}
                className={`px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                  dragIdx === idx ? 'opacity-50' : ''
                } ${
                  overIdx === idx && dragIdx !== idx
                    ? 'bg-[#B8F25C]/15 dark:bg-[#B8F25C]/10 border-t-2 border-t-[#4A6E16] dark:border-t-[#B8F25C]'
                    : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {images.length > 1 && (
                    <GripVertical className="w-4 h-4 text-stone-400 cursor-grab active:cursor-grabbing shrink-0" />
                  )}
                  <span className="w-6 text-xs font-mono text-stone-400 tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="w-10 h-10 rounded object-cover border border-stone-200 dark:border-zinc-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-900 dark:text-zinc-100 truncate">
                      {item.file.name}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                      {formatBytes(item.file.size)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, -1)}
                    aria-label={tx('Вверх')}
                    className="p-1.5 text-stone-500 hover:text-stone-900 disabled:opacity-30 rounded"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === images.length - 1}
                    onClick={() => move(idx, 1)}
                    aria-label={tx('Вниз')}
                    className="p-1.5 text-stone-500 hover:text-stone-900 disabled:opacity-30 rounded"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(item.previewUrl);
                      setImages((prev) => prev.filter((i) => i.id !== item.id));
                    }}
                    aria-label={tx('Удалить')}
                    className="p-1.5 text-stone-400 hover:text-red-600 rounded"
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
