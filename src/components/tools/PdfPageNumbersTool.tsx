import React, { useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Download, FileText } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { useToolPreset } from '../../utils/useToolPreset';

type NumPosition = 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right';
type NumFormat = 'n' | 'n-of-total' | 'page-n' | 'dash-n';

export const PdfPageNumbersTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [preset, setPreset] = useToolPreset<{
    position: NumPosition;
    format: NumFormat;
    startAt: number;
    fontSize: number;
    margin: number;
    skipFirst: boolean;
  }>('pdf_numbers', {
    position: 'bottom-center',
    format: 'n-of-total',
    startAt: 1,
    fontSize: 11,
    margin: 24,
    skipFirst: false,
  });
  const { position, format, startAt, fontSize, margin, skipFirst } = preset;
  const setPosition = (v: NumPosition) => setPreset((prev) => ({ ...prev, position: v }));
  const setFormat = (v: NumFormat) => setPreset((prev) => ({ ...prev, format: v }));
  const setStartAt = (v: number) => setPreset((prev) => ({ ...prev, startAt: v }));
  const setFontSize = (v: number) => setPreset((prev) => ({ ...prev, fontSize: v }));
  const setMargin = (v: number) => setPreset((prev) => ({ ...prev, margin: v }));
  const setSkipFirst = (v: boolean) => setPreset((prev) => ({ ...prev, skipFirst: v }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPdf = async (files: File[]) => {
    setError(null);
    const f = files.find((item) => item.type === 'application/pdf' || item.name.toLowerCase().endsWith('.pdf'));
    if (!f) {
      setError('Выберите файл в формате PDF.');
      return;
    }
    try {
      const doc = await PDFDocument.load(await f.arrayBuffer());
      setFile(f);
      setPageCount(doc.getPageCount());
    } catch {
      setError('Не удалось прочитать PDF-файл.');
    }
  };

  const formatLabel = (num: number, total: number): string => {
    switch (format) {
      case 'n':
        return `${num}`;
      case 'n-of-total':
        return `${num} / ${total}`;
      case 'page-n':
        return `Page ${num} of ${total}`;
      case 'dash-n':
        return `- ${num} -`;
    }
  };

  const handleApply = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const doc = await PDFDocument.load(await file.arrayBuffer());
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const totalDisplay = pages.length + startAt - 1;

      pages.forEach((page, idx) => {
        if (skipFirst && idx === 0) return;
        const { width, height } = page.getSize();
        const label = formatLabel(idx + startAt, totalDisplay);
        const textWidth = font.widthOfTextAtSize(label, fontSize);

        let x = (width - textWidth) / 2;
        if (position.endsWith('right')) x = Math.max(margin, width - textWidth - margin);
        if (position.endsWith('left')) x = margin;

        const y = position.startsWith('top') ? Math.max(margin, height - margin - fontSize) : margin;

        page.drawText(label, {
          x,
          y,
          size: fontSize,
          font,
          color: rgb(0.28, 0.3, 0.35),
        });
      });

      const bytes = await doc.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        replaceFileExtension(file.name, 'numbered.pdf')
      );
    } catch {
      setError('Не удалось пронумеровать PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="application/pdf,.pdf"
        compact={Boolean(file)}
        title="Выберите PDF для добавления номеров страниц"
        subtitle="Настройка расположения, формата нумерации и отступа"
        onFiles={loadPdf}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {file && (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <FileText className="w-5 h-5 text-[#2563EB] shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{file.name}</p>
              <p className="text-xs text-zinc-500 tabular-nums">
                {pageCount} {tx('стр.')} · {formatBytes(file.size)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                {tx('Позиция на странице')}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(
                  [
                    ['bottom-center', 'Низ · Центр'],
                    ['bottom-right', 'Низ · Право'],
                    ['bottom-left', 'Низ · Лево'],
                    ['top-center', 'Верх · Центр'],
                    ['top-right', 'Верх · Право'],
                  ] as const
                ).map(([pos, label]) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setPosition(pos)}
                    className={`px-2.5 min-h-[40px] text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      position === pos
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {tx(label)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                {tx('Формат номера')}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['n', '1, 2, 3'],
                    ['n-of-total', '1 / 12'],
                    ['page-n', 'Page 1 of 12'],
                    ['dash-n', '- 1 -'],
                  ] as const
                ).map(([fmt, label]) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`px-3 min-h-[40px] text-xs font-mono rounded-lg border transition-colors ${
                      format === fmt
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">{tx('Начать с №')}</label>
                <input
                  type="number"
                  min={1}
                  max={9999}
                  value={startAt}
                  onChange={(e) => setStartAt(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full min-h-[40px] px-2.5 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">{tx('Шрифт:')} {fontSize}pt</label>
                <input
                  type="range"
                  min={8}
                  max={20}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="w-full accent-[#2563EB] mt-2"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">{tx('Отступ:')} {margin}pt</label>
                <input
                  type="range"
                  min={12}
                  max={64}
                  value={margin}
                  onChange={(e) => setMargin(Number(e.target.value))}
                  className="w-full accent-[#2563EB] mt-2"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 min-h-[44px] text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={skipFirst}
                onChange={(e) => setSkipFirst(e.target.checked)}
                className="w-4 h-4 accent-[#2563EB] rounded"
              />
              {tx('Пропустить первую (титульную) страницу')}
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleApply}
              className="inline-flex items-center gap-2 px-5 min-h-[44px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-xl transition-colors"
            >
              <Download className="w-4 h-4" />
              {busy ? tx('Обработка...') : tx('Пронумеровать и скачать PDF')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
