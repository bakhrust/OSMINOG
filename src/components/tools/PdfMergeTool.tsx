import React, { useEffect, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { ArrowDown, ArrowUp, Download, FileText, GripVertical, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface PdfItem {
  id: string;
  file: File;
  pageCount: number;
}

interface PdfMergeToolProps {
  initialFiles?: File[];
}

export const PdfMergeTool: React.FC<PdfMergeToolProps> = ({ initialFiles }) => {
  const { tx } = useLang();
  const [pdfs, setPdfs] = useState<PdfItem[]>([]);
  const [merging, setMerging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  const addFiles = async (files: File[]) => {
    setError(null);
    const valid = files.filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    if (valid.length === 0) {
      setError('Пожалуйста, выберите файлы в формате PDF.');
      return;
    }

    const loaded: PdfItem[] = [];
    for (const file of valid) {
      try {
        const buf = await file.arrayBuffer();
        const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
        loaded.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          file,
          pageCount: doc.getPageCount(),
        });
      } catch {
        setError('Не удалось прочитать PDF. Возможно, файл повреждён или защищён паролем.');
      }
    }
    if (loaded.length > 0) {
      setPdfs((prev) => [...prev, ...loaded]);
    }
  };

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      addFiles(initialFiles);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const move = (idx: number, dir: -1 | 1) => {
    setPdfs((prev) => {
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
    setPdfs((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, item);
      return copy;
    });
  };

  const handleMerge = async () => {
    if (pdfs.length < 2) return;
    setMerging(true);
    setError(null);
    try {
      const merged = await PDFDocument.create();
      for (const item of pdfs) {
        const bytes = await item.file.arrayBuffer();
        const src = await PDFDocument.load(bytes);
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const outBytes = await merged.save();
      const blob = new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' });
      downloadBlob(blob, 'intab-merged.pdf');
    } catch {
      setError('Ошибка при объединении PDF. Убедитесь, что файлы не зашифрованы.');
    } finally {
      setMerging(false);
    }
  };

  const totalPages = pdfs.reduce((sum, p) => sum + p.pageCount, 0);

  return (
    <div className="space-y-6">
      <DropZone
        accept="application/pdf,.pdf"
        multiple
        compact={pdfs.length > 0}
        title="Добавьте PDF-документы для объединения"
        subtitle="Перетащите несколько файлов · Порядок документов можно менять перетаскиванием или кнопками"
        onFiles={addFiles}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-lg">
          {tx(error)}
        </div>
      )}

      {pdfs.length > 0 && (
        <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-stone-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-stone-600 dark:text-zinc-400 tabular-nums">
              {tx('Документов:')} <span className="font-medium text-stone-900 dark:text-zinc-100">{pdfs.length}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              {tx('Всего страниц:')} <span className="font-medium text-stone-900 dark:text-zinc-100">{totalPages}</span>
            </div>
            <button
              type="button"
              disabled={pdfs.length < 2 || merging}
              onClick={handleMerge}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {merging ? tx('Объединяем...') : tx('Объединить и скачать PDF')}
            </button>
          </div>

          <div className="divide-y divide-stone-100 dark:divide-zinc-800/80">
            {pdfs.map((item, idx) => (
              <div
                key={item.id}
                draggable={pdfs.length > 1}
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
                className={`px-4 py-3 flex items-center justify-between gap-4 transition-colors ${
                  dragIdx === idx ? 'opacity-50' : ''
                } ${
                  overIdx === idx && dragIdx !== idx
                    ? 'bg-[#B8F25C]/15 dark:bg-[#B8F25C]/10 border-t-2 border-t-[#4A6E16] dark:border-t-[#B8F25C]'
                    : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {pdfs.length > 1 && (
                    <GripVertical className="w-4 h-4 text-stone-400 cursor-grab active:cursor-grabbing shrink-0" />
                  )}
                  <span className="w-6 text-xs font-mono text-stone-400 tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <FileText className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-900 dark:text-zinc-100 truncate">
                      {item.file.name}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                      {item.pageCount} {tx('стр.')} · {formatBytes(item.file.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, -1)}
                    aria-label={tx('Переместить выше')}
                    className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-zinc-100 disabled:opacity-30 rounded transition-colors"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === pdfs.length - 1}
                    onClick={() => move(idx, 1)}
                    aria-label={tx('Переместить ниже')}
                    className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-zinc-100 disabled:opacity-30 rounded transition-colors"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPdfs((prev) => prev.filter((p) => p.id !== item.id))}
                    aria-label={tx('Удалить')}
                    className="p-1.5 text-stone-400 hover:text-red-600 rounded transition-colors"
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
