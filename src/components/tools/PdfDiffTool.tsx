import React, { useMemo, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { FileDiff, Upload } from 'lucide-react';
import { DropZone } from '../DropZone';
import { useLang } from '../../utils/langContext';

if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.mjs`;
}

async function extractPdfText(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  let text = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((item: any) => item.str).join(' ');
    text += `--- Page ${i} ---\n${pageText}\n\n`;
  }
  return text;
}

export const PdfDiffTool: React.FC = () => {
  const { tx } = useLang();
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [textA, setTextA] = useState('');
  const [textB, setTextB] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    setError(null);
    const pdfs = files.filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    if (pdfs.length === 0) {
      setError(tx('Выберите файлы в формате PDF.'));
      return;
    }

    if (!fileA) {
      setFileA(pdfs[0]);
      setLoading(true);
      try {
        const t = await extractPdfText(pdfs[0]);
        setTextA(t);
      } catch {
        setError(tx('Не удалось прочитать PDF A.'));
      }
      setLoading(false);
    } else {
      setFileB(pdfs[0]);
      setLoading(true);
      try {
        const t = await extractPdfText(pdfs[0]);
        setTextB(t);
      } catch {
        setError(tx('Не удалось прочитать PDF B.'));
      }
      setLoading(false);
    }
  };

  const linesA = useMemo(() => textA.split('\n'), [textA]);
  const linesB = useMemo(() => textB.split('\n'), [textB]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            {fileA ? `${tx('Исходный документ:')} ${fileA.name}` : tx('Загрузите первый PDF (Документ А)')}
          </p>
          <DropZone
            accept="application/pdf,.pdf"
            compact={Boolean(fileA)}
            title={tx('Первый PDF')}
            subtitle={tx('Перетащите файл сюда')}
            onFiles={handleFiles}
          />
        </div>

        <div className="space-y-3">
          <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            {fileB ? `${tx('Изменённый документ:')} ${fileB.name}` : tx('Загрузите второй PDF (Документ Б)')}
          </p>
          <DropZone
            accept="application/pdf,.pdf"
            compact={Boolean(fileB)}
            title={tx('Второй PDF')}
            subtitle={tx('Перетащите файл сюда')}
            onFiles={handleFiles}
          />
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl">{error}</div>
      )}

      {(fileA || fileB) && (
        <div className="flex items-center justify-between gap-3 p-4 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px]">
          <span className="text-xs text-zinc-500">
            {loading ? tx('Извлечение текста...') : tx('Сравнение текстов двух PDF завершено')}
          </span>
          <button
            type="button"
            onClick={() => {
              setFileA(null);
              setFileB(null);
              setTextA('');
              setTextB('');
            }}
            className="px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
          >
            {tx('Сбросить')}
          </button>
        </div>
      )}

      {textA && textB && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-600">
              {fileA?.name}
            </div>
            <pre className="p-4 h-96 overflow-y-auto font-mono text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
              {textA}
            </pre>
          </div>

          <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-600">
              {fileB?.name}
            </div>
            <pre className="p-4 h-96 overflow-y-auto font-mono text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
              {textB}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
