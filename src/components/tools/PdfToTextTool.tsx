import React, { useMemo, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import { Check, Copy, Download, FileText, RotateCcw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { copyToClipboard, downloadBlob, downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface ExtractedPage {
  pageNum: number;
  text: string;
}

export const PdfToTextTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<ExtractedPage[]>([]);
  const [joinBrokenLines, setJoinBrokenLines] = useState(true);
  const [includeHeaders, setIncludeHeaders] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setBusy(true);
    setError('');
    setPages([]);
    try {
      const data = new Uint8Array(await f.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data }).promise;
      const list: ExtractedPage[] = [];

      for (let p = 1; p <= doc.numPages; p += 1) {
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        const lines: string[] = [];
        let currentLine = '';
        let lastY: number | null = null;

        for (const item of content.items) {
          if (!('str' in item)) continue;
          const y = Array.isArray(item.transform) ? item.transform[5] : null;
          if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
            if (currentLine.trim()) lines.push(currentLine.trim());
            currentLine = item.str;
          } else {
            currentLine += currentLine && item.str && !currentLine.endsWith(' ') && !item.str.startsWith(' ')
              ? ` ${item.str}`
              : item.str;
          }
          if (y !== null) lastY = y;
        }
        if (currentLine.trim()) lines.push(currentLine.trim());
        list.push({ pageNum: p, text: lines.join('\n') });
      }

      setFile(f);
      setPages(list);
    } catch {
      setError('Не удалось извлечь текст из PDF. Если это скан-картинка без текстового слоя, текста внутри файла нет.');
    } finally {
      setBusy(false);
    }
  };

  const combinedText = useMemo(() => {
    return pages
      .map((p) => {
        let body = p.text;
        if (joinBrokenLines) {
          body = body.replace(/([^\.\!\?\:\n])\n(?=[a-zа-яё])/g, '$1 ');
        }
        return includeHeaders ? `${tx('--- Страница')} ${p.pageNum} ---\n\n${body}` : body;
      })
      .filter((t) => t.trim().length > 0)
      .join('\n\n');
  }, [pages, joinBrokenLines, includeHeaders, tx]);

  const wordCount = useMemo(() => {
    const t = combinedText.trim();
    return t ? t.split(/\s+/).length : 0;
  }, [combinedText]);

  const handleCopy = async () => {
    if (await copyToClipboard(combinedText)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  const exportDocx = async () => {
    if (!file || !combinedText.trim()) return;
    const paragraphs = combinedText.split('\n').map(
      (line) =>
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: line, size: 22 })],
        })
    );
    const doc = new Document({ sections: [{ children: paragraphs }] });
    const blob = await Packer.toBlob(doc);
    const base = file.name.replace(/\.[^.]+$/, '');
    downloadBlob(blob, `${base}.docx`);
  };

  const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'extracted';

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept=".pdf,application/pdf"
          title="Загрузите PDF для извлечения текста"
          subtitle="Вытащим весь текстовый слой постранично и дадим сохранить в TXT, Markdown или Word (.docx)"
          onFiles={handleFile}
        />
      )}

      {busy && (
        <div className="p-6 text-center text-xs text-zinc-500 border border-zinc-200 dark:border-zinc-800 rounded-lg bg-[#FCFCFD] dark:bg-[#16181E]">
          {tx('Извлечение текста из PDF...')}
        </div>
      )}

      {error && (
        <div className="p-3.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50 dark:bg-red-950/20">
          {tx(error)}
        </div>
      )}

      {file && !busy && (
        <>
          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-5 h-5 text-rose-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                  {file.name}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {tx('Страниц:')} {pages.length} · {tx('Слов:')} {wordCount} · {tx('Символов:')} {combinedText.length}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!combinedText}
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:border-zinc-900 dark:hover:border-zinc-300 rounded-md disabled:opacity-40"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? tx('Скопировано') : tx('Копировать')}
              </button>
              <button
                type="button"
                disabled={!combinedText}
                onClick={() => downloadText(combinedText, `${baseName}.txt`)}
                className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:border-zinc-900 dark:hover:border-zinc-300 rounded-md disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" />
                .TXT
              </button>
              <button
                type="button"
                disabled={!combinedText}
                onClick={exportDocx}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" />
                Word (.docx)
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPages([]);
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tx('Другой PDF')}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-3">
            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-600 dark:text-zinc-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={joinBrokenLines}
                  onChange={(e) => setJoinBrokenLines(e.target.checked)}
                  className="accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
                <span>{tx('Склеивать разорванные строки')}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeHeaders}
                  onChange={(e) => setIncludeHeaders(e.target.checked)}
                  className="accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
                <span>{tx('Показывать номера страниц')}</span>
              </label>
            </div>

            {combinedText ? (
              <textarea
                readOnly
                value={combinedText}
                rows={16}
                className="w-full p-4 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm leading-relaxed focus:outline-none"
              />
            ) : (
              <div className="p-8 text-center text-xs text-zinc-500">
                {tx('В этом PDF не найден текстовый слой (скорее всего страницы сохранены как фотографии/сканы).')}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
