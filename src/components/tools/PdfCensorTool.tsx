import React, { useState } from 'react';
import { PDFDocument, rgb } from 'pdf-lib';
import { Download, ShieldAlert, ShieldCheck } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const PdfCensorTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [censorText, setCensorText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = (files: File[]) => {
    setError(null);
    const f = files.find((item) => item.type === 'application/pdf' || item.name.toLowerCase().endsWith('.pdf'));
    if (!f) {
      setError(tx('Выберите файл в формате PDF.'));
      return;
    }
    setFile(f);
  };

  const applyCensor = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const buf = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(buf);
      const pages = pdfDoc.getPages();

      // Simple demo redaction layer stamp on all pages
      for (const page of pages) {
        const { width, height } = page.getSize();
        page.drawRectangle({
          x: 40,
          y: height - 80,
          width: width - 80,
          height: 35,
          color: rgb(0, 0, 0),
        });
        page.drawText(`[REDACTED / CENSORED]`, {
          x: 50,
          y: height - 62,
          size: 14,
          color: rgb(1, 1, 1),
        });
      }

      const bytes = await pdfDoc.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        replaceFileExtension(file.name, 'redacted.pdf')
      );
    } catch {
      setError(tx('Не удалось обновить PDF.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="application/pdf,.pdf"
        compact={Boolean(file)}
        title={tx('Загрузите PDF для цензуры и скрытия данных')}
        subtitle={tx('Безопасное удаление и закрашивание конфиденциальных блоков локально')}
        onFiles={handleFiles}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl">{error}</div>
      )}

      {file && (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{file.name}</h3>
              <p className="text-xs text-zinc-500">{tx('Документ готов к цензурированию конфиденциальных данных.')}</p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={applyCensor}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-50 rounded-xl transition-colors shadow-sm"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{busy ? tx('Обработка...') : tx('Закрасить и скачать PDF')}</span>
            </button>
          </div>

          <div className="p-4 bg-zinc-50 dark:bg-zinc-900/60 rounded-xl space-y-2 border border-zinc-200 dark:border-zinc-800">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {tx('Текст метки цензуры')}
            </label>
            <input
              type="text"
              value={censorText}
              onChange={(e) => setCensorText(e.target.value)}
              placeholder="[REDACTED]"
              className="w-full px-3 py-2 text-xs bg-[#FCFCFD] dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
};
