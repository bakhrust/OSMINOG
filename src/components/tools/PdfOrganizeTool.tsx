import React, { useState } from 'react';
import { PDFDocument, degrees } from 'pdf-lib';
import { ArrowDown, ArrowUp, Download, RotateCw, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface PageEntry {
  originalIndex: number;
  rotation: number;
  width: number;
  height: number;
}

export const PdfOrganizeTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageEntry[]>([]);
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
      const list = doc.getPages().map((p, idx) => {
        const { width, height } = p.getSize();
        return {
          originalIndex: idx,
          rotation: p.getRotation().angle % 360,
          width: Math.round(width),
          height: Math.round(height),
        };
      });
      setFile(f);
      setPages(list);
    } catch {
      setError('Не удалось открыть PDF. Возможно, файл защищён паролем.');
    }
  };

  const rotatePage = (idx: number) => {
    setPages((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, rotation: (p.rotation + 90) % 360 } : p))
    );
  };

  const rotateAll = () => {
    setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + 90) % 360 })));
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    setPages((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removePage = (idx: number) => {
    if (pages.length <= 1) return;
    setPages((prev) => prev.filter((_, i) => i !== idx));
  };

  const savePdf = async () => {
    if (!file || pages.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const buf = await file.arrayBuffer();
      const src = await PDFDocument.load(buf);
      const out = await PDFDocument.create();
      const indices = pages.map((p) => p.originalIndex);
      const copied = await out.copyPages(src, indices);
      copied.forEach((page, i) => {
        page.setRotation(degrees(pages[i].rotation));
        out.addPage(page);
      });
      const bytes = await out.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        replaceFileExtension(file.name, 'organized.pdf')
      );
    } catch {
      setError('Ошибка при сохранении изменённого PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="application/pdf,.pdf"
        compact={Boolean(file)}
        title="Загрузите PDF для управления страницами"
        subtitle="Поворачивайте, меняйте порядок или удаляйте лишние страницы локально"
        onFiles={loadPdf}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {file && pages.length > 0 && (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
              {file.name} · {tx('Страниц:')} <strong className="text-zinc-900 dark:text-zinc-100">{pages.length}</strong>
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={rotateAll}
                className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
                {tx('Повернуть все +90°')}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={savePdf}
                className="inline-flex items-center gap-1.5 px-4 min-h-[38px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-xl transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                {busy ? tx('Сохранение...') : tx('Скачать PDF')}
              </button>
            </div>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 max-h-[440px] overflow-y-auto">
            {pages.map((p, idx) => (
              <div key={`${p.originalIndex}-${idx}`} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 text-xs font-mono text-zinc-400 tabular-nums shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {tx('Исходная страница')} {p.originalIndex + 1}
                    </p>
                    <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {p.width}×{p.height} pt · {tx('Поворот')} {p.rotation}°
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => rotatePage(idx)}
                    title={tx('Повернуть на 90°')}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:text-[#2563EB] rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => movePage(idx, -1)}
                    title={tx('Выше')}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-500 disabled:opacity-30 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === pages.length - 1}
                    onClick={() => movePage(idx, 1)}
                    title={tx('Ниже')}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-500 disabled:opacity-30 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={pages.length <= 1}
                    onClick={() => removePage(idx)}
                    title={tx('Удалить страницу')}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-400 hover:text-red-600 disabled:opacity-30 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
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
