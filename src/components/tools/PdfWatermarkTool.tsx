import React, { useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { Download, FileText } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const PdfWatermarkTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL // Octopus');
  const [fontSize, setFontSize] = useState(42);
  const [opacity, setOpacity] = useState(25);
  const [angle, setAngle] = useState(45);
  const [docTitle, setDocTitle] = useState('');
  const [docAuthor, setDocAuthor] = useState('');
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
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setFile(f);
      setPageCount(doc.getPageCount());
      setDocTitle(doc.getTitle() ?? '');
      setDocAuthor(doc.getAuthor() ?? '');
    } catch {
      setError('Не удалось открыть PDF.');
    }
  };

  const applyAndDownload = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      if (docTitle.trim()) doc.setTitle(docTitle.trim());
      if (docAuthor.trim()) doc.setAuthor(docAuthor.trim());

      const text = watermarkText.trim();
      if (text) {
        // Standard Helvetica handles ASCII cleanly; fallback warning if non-Latin characters are present
        const asciiSafe = text.replace(/[^\x20-\x7E]/g, '?');
        const font = await doc.embedFont(StandardFonts.HelveticaBold);
        const pages = doc.getPages();
        for (const page of pages) {
          const { width, height } = page.getSize();
          const textWidth = font.widthOfTextAtSize(asciiSafe, fontSize);
          page.drawText(asciiSafe, {
            x: Math.max(20, (width - textWidth * Math.cos((angle * Math.PI) / 180)) / 2),
            y: height / 2 - (textWidth * Math.sin((angle * Math.PI) / 180)) / 2,
            size: fontSize,
            font,
            color: rgb(0.25, 0.28, 0.35),
            opacity: opacity / 100,
            rotate: degrees(angle),
          });
        }
      }

      const bytes = await doc.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        replaceFileExtension(file.name, 'watermarked.pdf')
      );
    } catch {
      setError('Не удалось обновить PDF. Попробуйте другой файл.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="application/pdf,.pdf"
        compact={Boolean(file)}
        title="Выберите PDF для водяного знака или правки метаданных"
        subtitle="Добавьте штамп на все страницы и обновите автора/название файла"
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
                {tx('Текст водяного знака (латиница/цифры)')}
              </label>
              <input
                type="text"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                placeholder="CONFIDENTIAL"
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-zinc-500 mb-1">{tx('Размер:')} {fontSize}</label>
                <input
                  type="range"
                  min={16}
                  max={72}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="w-full accent-[#2563EB] mt-2"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">{tx('Прозр.:')} {opacity}%</label>
                <input
                  type="range"
                  min={5}
                  max={80}
                  value={opacity}
                  onChange={(e) => setOpacity(Number(e.target.value))}
                  className="w-full accent-[#2563EB] mt-2"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1">{tx('Угол:')} {angle}°</label>
                <input
                  type="range"
                  min={-60}
                  max={60}
                  value={angle}
                  onChange={(e) => setAngle(Number(e.target.value))}
                  className="w-full accent-[#2563EB] mt-2"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                {tx('Метаданные: Название (Title)')}
              </label>
              <input
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder={tx('Договор № 12')}
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                {tx('Метаданные: Автор (Author)')}
              </label>
              <input
                type="text"
                value={docAuthor}
                onChange={(e) => setDocAuthor(e.target.value)}
                placeholder="Octopus Studio"
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={applyAndDownload}
              className="inline-flex items-center gap-2 px-5 min-h-[44px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-xl transition-colors"
            >
              <Download className="w-4 h-4" />
              {busy ? tx('Обработка...') : tx('Применить и скачать PDF')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
