import React, { useEffect, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { Archive, Download, FileText } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface PdfSplitToolProps {
  initialFiles?: File[];
}

export const PdfSplitTool: React.FC<PdfSplitToolProps> = ({ initialFiles }) => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<'range' | 'all'>('range');
  const [rangeText, setRangeText] = useState('1-1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPdf = async (files: File[]) => {
    setError(null);
    const f = files.find((item) => item.type === 'application/pdf' || item.name.toLowerCase().endsWith('.pdf'));
    if (!f) {
      setError('Выберите PDF-документ.');
      return;
    }
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      const count = doc.getPageCount();
      setFile(f);
      setPageCount(count);
      setRangeText(count > 1 ? `1-${Math.min(2, count)}` : '1');
    } catch {
      setError('Не удалось открыть PDF. Возможно, файл защищён паролем.');
    }
  };

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      loadPdf(initialFiles);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const parseRange = (input: string, max: number): number[] => {
    const indices = new Set<number>();
    const parts = input.split(',').map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
      if (part.includes('-')) {
        const [aStr, bStr] = part.split('-').map((s) => s.trim());
        const a = Math.max(1, parseInt(aStr, 10));
        const b = Math.min(max, parseInt(bStr, 10));
        if (!Number.isNaN(a) && !Number.isNaN(b) && a <= b) {
          for (let p = a; p <= b; p++) indices.add(p - 1);
        }
      } else {
        const single = parseInt(part, 10);
        if (!Number.isNaN(single) && single >= 1 && single <= max) {
          indices.add(single - 1);
        }
      }
    }
    return Array.from(indices).sort((a, b) => a - b);
  };

  const handleProcess = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const buf = await file.arrayBuffer();
      const src = await PDFDocument.load(buf);

      if (mode === 'range') {
        const pages = parseRange(rangeText, pageCount);
        if (pages.length === 0) {
          setError('Укажите корректный диапазон страниц, например: 1-3, 5');
          setBusy(false);
          return;
        }
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, pages);
        copied.forEach((p) => out.addPage(p));
        const bytes = await out.save();
        downloadBlob(
          new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
          replaceFileExtension(file.name, 'extracted.pdf')
        );
      } else {
        const zip = new JSZip();
        for (let i = 0; i < pageCount; i++) {
          const singleDoc = await PDFDocument.create();
          const [page] = await singleDoc.copyPages(src, [i]);
          singleDoc.addPage(page);
          const bytes = await singleDoc.save();
          zip.file(`page_${String(i + 1).padStart(3, '0')}.pdf`, bytes);
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(zipBlob, replaceFileExtension(file.name, 'pages.zip'));
      }
    } catch {
      setError('Не удалось разделить PDF-файл.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="application/pdf,.pdf"
        compact={Boolean(file)}
        title="Выберите PDF-файл для разделения"
        subtitle="Извлечение нужных страниц или нарезка всего документа в ZIP-архив"
        onFiles={loadPdf}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-lg">
          {tx(error)}
        </div>
      )}

      {file && (
        <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-200 dark:border-zinc-800">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-5 h-5 text-[#1D4ED8] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-stone-900 dark:text-zinc-100 truncate">{file.name}</p>
                <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                  {pageCount} {tx('стр.')} · {formatBytes(file.size)}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMode('range')}
              className={`p-4 text-left border rounded-xl transition-colors ${
                mode === 'range'
                  ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04] dark:bg-[#1D4ED8]/[0.08]'
                  : 'border-stone-200 dark:border-zinc-800 hover:bg-stone-50 dark:hover:bg-zinc-900/50'
              }`}
            >
              <p className="text-sm font-medium text-stone-900 dark:text-zinc-100">{tx('Извлечь страницы')}</p>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1">
                {tx('Собрать новый PDF только из выбранных страниц или диапазонов')}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setMode('all')}
              className={`p-4 text-left border rounded-xl transition-colors ${
                mode === 'all'
                  ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04] dark:bg-[#1D4ED8]/[0.08]'
                  : 'border-stone-200 dark:border-zinc-800 hover:bg-stone-50 dark:hover:bg-zinc-900/50'
              }`}
            >
              <p className="text-sm font-medium text-stone-900 dark:text-zinc-100">{tx('Разбить постранично')}</p>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1">
                {tx('Каждая страница станет отдельным PDF-файлом внутри ZIP-архива')}
              </p>
            </button>
          </div>

          {mode === 'range' && (
            <div>
              <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">
                {tx('Номера страниц (доступно от 1 до')} {pageCount})
              </label>
              <input
                type="text"
                value={rangeText}
                onChange={(e) => setRangeText(e.target.value)}
                placeholder={tx('Например: 1-3, 5, 8-10')}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={handleProcess}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {mode === 'range' ? <Download className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
              {busy
                ? tx('Обработка...')
                : mode === 'range'
                ? tx('Скачать выбранные страницы')
                : `${tx('Скачать')} ${pageCount} ${tx('PDF в ZIP')}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
