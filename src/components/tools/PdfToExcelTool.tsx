import React, { useMemo, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import * as XLSX from 'xlsx';
import { Download, FileSpreadsheet, Loader2, RotateCcw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { CopyButton } from '../CopyButton';
import { downloadBlob, downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface RawPdfItem {
  str: string;
  x: number;
  y: number;
  w: number;
}

interface ExtractedPageTable {
  pageNum: number;
  rows: string[][];
}

function clusterRows(items: RawPdfItem[], yTol: number, colGap: number): string[][] {
  if (items.length === 0) return [];
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const rowGroups: RawPdfItem[][] = [];

  for (const item of sorted) {
    const lastGroup = rowGroups[rowGroups.length - 1];
    if (lastGroup && Math.abs(lastGroup[0].y - item.y) <= yTol) {
      lastGroup.push(item);
    } else {
      rowGroups.push([item]);
    }
  }

  // Build cells within each row based on x-gaps, and collect x-starts to align columns
  const rowCellSegments = rowGroups.map((group) => {
    const byX = [...group].sort((a, b) => a.x - b.x);
    const cells: { x: number; text: string }[] = [];
    for (const item of byX) {
      const prev = cells[cells.length - 1];
      if (!prev) {
        cells.push({ x: item.x, text: item.str.trim() });
      } else {
        const gap = item.x - (prev.x + Math.max(4, prev.text.length * 4));
        if (gap > colGap) {
          cells.push({ x: item.x, text: item.str.trim() });
        } else {
          prev.text = `${prev.text} ${item.str.trim()}`.trim();
        }
      }
    }
    return cells;
  });

  // Cluster column anchor X positions across the page
  const allXs = rowCellSegments
    .flat()
    .map((c) => c.x)
    .sort((a, b) => a - b);
  const colAnchors: number[] = [];
  for (const x of allXs) {
    if (colAnchors.length === 0 || x - colAnchors[colAnchors.length - 1] > Math.max(18, colGap * 1.3)) {
      colAnchors.push(x);
    }
  }
  if (colAnchors.length === 0) return [];

  return rowCellSegments.map((cells) => {
    const row = new Array<string>(colAnchors.length).fill('');
    for (const cell of cells) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < colAnchors.length; i++) {
        const d = Math.abs(cell.x - colAnchors[i]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      row[bestIdx] = row[bestIdx] ? `${row[bestIdx]} ${cell.text}` : cell.text;
    }
    return row;
  });
}

export const PdfToExcelTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [rawPages, setRawPages] = useState<{ pageNum: number; items: RawPdfItem[] }[]>([]);
  const [yTolerance, setYTolerance] = useState(4);
  const [colGap, setColGap] = useState(14);
  const [mergePages, setMergePages] = useState(true);
  const [activePage, setActivePage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setBusy(true);
    setError('');
    setRawPages([]);
    try {
      const data = new Uint8Array(await f.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data }).promise;
      const pages: { pageNum: number; items: RawPdfItem[] }[] = [];

      for (let p = 1; p <= doc.numPages; p++) {
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        const items: RawPdfItem[] = [];
        for (const it of content.items) {
          if (!('str' in it) || !it.str.trim()) continue;
          const x = Array.isArray(it.transform) ? it.transform[4] : 0;
          const y = Array.isArray(it.transform) ? it.transform[5] : 0;
          items.push({ str: it.str, x, y, w: it.width || 0 });
        }
        pages.push({ pageNum: p, items });
      }

      setFile(f);
      setRawPages(pages);
      setActivePage(1);
    } catch {
      setError('Не удалось извлечь таблицы из PDF. Возможно, документ является сканом без текстового слоя.');
    } finally {
      setBusy(false);
    }
  };

  const tables: ExtractedPageTable[] = useMemo(() => {
    return rawPages.map((p) => ({
      pageNum: p.pageNum,
      rows: clusterRows(p.items, yTolerance, colGap).filter((r) => r.some((c) => c.trim() !== '')),
    }));
  }, [rawPages, yTolerance, colGap]);

  const previewRows = useMemo(() => {
    if (tables.length === 0) return [];
    if (mergePages) {
      return tables.flatMap((t) => t.rows);
    }
    return tables.find((t) => t.pageNum === activePage)?.rows || [];
  }, [tables, mergePages, activePage]);

  const maxCols = useMemo(
    () => previewRows.reduce((max, row) => Math.max(max, row.length), 0),
    [previewRows]
  );

  const exportXlsx = () => {
    if (!file || tables.length === 0) return;
    const wb = XLSX.utils.book_new();
    if (mergePages) {
      const merged = tables.flatMap((t) => t.rows);
      const ws = XLSX.utils.aoa_to_sheet(merged);
      XLSX.utils.book_append_sheet(wb, ws, 'All Pages');
    } else {
      tables.forEach((t) => {
        const ws = XLSX.utils.aoa_to_sheet(t.rows.length > 0 ? t.rows : [['']]);
        XLSX.utils.book_append_sheet(wb, ws, `Page ${t.pageNum}`);
      });
    }
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const base = file.name.replace(/\.[^.]+$/, '');
    downloadBlob(
      new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `${base}.xlsx`
    );
  };

  const csvText = useMemo(() => {
    return previewRows
      .map((row) =>
        row
          .map((cell) => {
            const escaped = cell.replace(/"/g, '""');
            return /[",;\n]/.test(escaped) ? `"${escaped}"` : escaped;
          })
          .join(',')
      )
      .join('\n');
  }, [previewRows]);

  const tsvText = useMemo(
    () => previewRows.map((row) => row.join('\t')).join('\n'),
    [previewRows]
  );

  const exportCsv = () => {
    if (!file) return;
    const base = file.name.replace(/\.[^.]+$/, '');
    downloadText(`\uFEFF${csvText}`, `${base}.csv`, 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept=".pdf,application/pdf"
          title="Загрузите PDF для извлечения таблиц в Excel"
          subtitle="Распознаём строки и столбцы по координатам PDF и сохраняем в .xlsx или .csv локально"
          onFiles={handleFiles}
        />
      )}

      {busy && (
        <div className="p-6 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#F5F5F7] dark:bg-[#161718] flex items-center justify-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{tx('Анализируем таблицы на страницах PDF...')}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-[14px] border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
          {tx(error)}
        </div>
      )}

      {file && tables.length > 0 && (
        <div className="space-y-4">
          <div className="p-4 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileSpreadsheet className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">{file.name}</p>
                  <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                    {tables.length} {tx('стр.')} · {previewRows.length} {tx('строк')} · {maxCols} {tx('столбцов')}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={exportXlsx}
                  className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-semibold rounded-[11px] luma-btn-dark"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tx('Скачать Excel (.xlsx)')}</span>
                </button>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium rounded-[11px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
                <CopyButton text={tsvText} label={tx('Копировать таблицу')} />
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setRawPages([]);
                  }}
                  className="inline-flex items-center gap-1 px-3 h-9 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{tx('Другой файл')}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
              <label className="flex flex-col gap-1 text-xs">
                <span className="text-zinc-500 dark:text-zinc-400">
                  {tx('Допуск по строке (px)')}: <strong className="font-mono text-zinc-900 dark:text-zinc-100">{yTolerance}</strong>
                </span>
                <input
                  type="range"
                  min={2}
                  max={14}
                  value={yTolerance}
                  onChange={(e) => setYTolerance(Number(e.target.value))}
                  className="accent-[#4A6E16] dark:accent-[#B8F25C]"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="text-zinc-500 dark:text-zinc-400">
                  {tx('Разделитель столбцов (px)')}: <strong className="font-mono text-zinc-900 dark:text-zinc-100">{colGap}</strong>
                </span>
                <input
                  type="range"
                  min={6}
                  max={40}
                  value={colGap}
                  onChange={(e) => setColGap(Number(e.target.value))}
                  className="accent-[#4A6E16] dark:accent-[#B8F25C]"
                />
              </label>

              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mergePages}
                    onChange={(e) => setMergePages(e.target.checked)}
                    className="accent-[#4A6E16] dark:accent-[#B8F25C]"
                  />
                  <span>{tx('Объединить страницы')}</span>
                </label>

                {!mergePages && tables.length > 1 && (
                  <select
                    value={activePage}
                    onChange={(e) => setActivePage(Number(e.target.value))}
                    className="h-8 px-2 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F]"
                  >
                    {tables.map((t) => (
                      <option key={t.pageNum} value={t.pageNum}>
                        {tx('Страница')} {t.pageNum}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121316] overflow-x-auto max-h-[460px]">
            <table className="w-full text-xs border-collapse">
              <tbody>
                {previewRows.slice(0, 200).map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={`border-b border-zinc-100 dark:border-zinc-800/80 ${
                      rIdx === 0 ? 'bg-[#F5F5F7] dark:bg-[#1A1C1A] font-semibold' : ''
                    }`}
                  >
                    <td className="px-2.5 py-2 font-mono text-[11px] text-zinc-400 border-e border-zinc-100 dark:border-zinc-800 w-10 text-center tabular-nums">
                      {rIdx + 1}
                    </td>
                    {Array.from({ length: maxCols }).map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-2 border-e border-zinc-100 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 whitespace-nowrap max-w-[260px] truncate"
                        title={row[cIdx] || ''}
                      >
                        {row[cIdx] || ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
