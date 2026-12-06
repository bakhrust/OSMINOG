import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { Download, RotateCcw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { parseDocxFile } from '../../utils/docxParser';
import { downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface ExcelCellDiff {
  sheet: string;
  cell: string;
  oldVal: string;
  newVal: string;
  kind: 'changed' | 'added' | 'removed';
}

interface WordLineDiff {
  kind: 'same' | 'added' | 'removed';
  text: string;
}

function diffLinesLcs(a: string[], b: string[]): WordLineDiff[] {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const res: WordLineDiff[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      res.push({ kind: 'same', text: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      res.push({ kind: 'removed', text: a[i] });
      i += 1;
    } else {
      res.push({ kind: 'added', text: b[j] });
      j += 1;
    }
  }
  while (i < m) res.push({ kind: 'removed', text: a[i++] });
  while (j < n) res.push({ kind: 'added', text: b[j++] });
  return res;
}

export const OfficeDiffTool: React.FC = () => {
  const { tx } = useLang();
  const [mode, setMode] = useState<'excel' | 'word'>('excel');

  // Excel state
  const [xlA, setXlA] = useState<{ name: string; wb: XLSX.WorkBook } | null>(null);
  const [xlB, setXlB] = useState<{ name: string; wb: XLSX.WorkBook } | null>(null);

  // Word state
  const [docA, setDocA] = useState<{ name: string; lines: string[] } | null>(null);
  const [docB, setDocB] = useState<{ name: string; lines: string[] } | null>(null);
  const [error, setError] = useState('');

  const loadExcel = async (files: File[], side: 'a' | 'b') => {
    const f = files[0];
    if (!f) return;
    setError('');
    try {
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      if (side === 'a') setXlA({ name: f.name, wb });
      else setXlB({ name: f.name, wb });
    } catch {
      setError('Не удалось прочитать таблицу Excel/CSV.');
    }
  };

  const loadWord = async (files: File[], side: 'a' | 'b') => {
    const f = files[0];
    if (!f) return;
    setError('');
    try {
      const parsed = await parseDocxFile(f);
      const lines = parsed.plainText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (side === 'a') setDocA({ name: f.name, lines });
      else setDocB({ name: f.name, lines });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось прочитать файл Word.');
    }
  };

  const excelDiffs = useMemo<ExcelCellDiff[]>(() => {
    if (!xlA || !xlB) return [];
    const sheetNames = Array.from(new Set([...xlA.wb.SheetNames, ...xlB.wb.SheetNames]));
    const diffs: ExcelCellDiff[] = [];

    for (const sName of sheetNames) {
      const sA = xlA.wb.Sheets[sName];
      const sB = xlB.wb.Sheets[sName];
      const rowsA: string[][] = sA ? XLSX.utils.sheet_to_json(sA, { header: 1, defval: '' }) : [];
      const rowsB: string[][] = sB ? XLSX.utils.sheet_to_json(sB, { header: 1, defval: '' }) : [];
      const maxR = Math.max(rowsA.length, rowsB.length);

      for (let r = 0; r < maxR; r += 1) {
        const rowA = rowsA[r] ?? [];
        const rowB = rowsB[r] ?? [];
        const maxC = Math.max(rowA.length, rowB.length);
        for (let c = 0; c < maxC; c += 1) {
          const valA = rowA[c] !== undefined ? String(rowA[c]) : '';
          const valB = rowB[c] !== undefined ? String(rowB[c]) : '';
          if (valA !== valB) {
            const cellRef = XLSX.utils.encode_cell({ r, c });
            const kind: ExcelCellDiff['kind'] =
              valA === '' ? 'added' : valB === '' ? 'removed' : 'changed';
            diffs.push({ sheet: sName, cell: cellRef, oldVal: valA, newVal: valB, kind });
            if (diffs.length >= 1500) return diffs;
          }
        }
      }
    }
    return diffs;
  }, [xlA, xlB]);

  const wordDiffs = useMemo<WordLineDiff[]>(() => {
    if (!docA || !docB) return [];
    return diffLinesLcs(docA.lines.slice(0, 600), docB.lines.slice(0, 600));
  }, [docA, docB]);

  const exportExcelDiffCsv = () => {
    if (excelDiffs.length === 0) return;
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [
      ['Лист', 'Ячейка', 'Статус', 'Было', 'Стало'].map((h) => escape(tx(h))).join(','),
      ...excelDiffs.map((d) => [d.sheet, d.cell, d.kind, d.oldVal, d.newVal].map(escape).join(',')),
    ].join('\n');
    downloadText('\uFEFF' + csv, 'excel-diff.csv', 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex p-1 bg-zinc-100 dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-md">
          <button
            type="button"
            onClick={() => {
              setMode('excel');
              setError('');
            }}
            className={`px-3.5 min-h-[36px] text-xs font-medium rounded ${
              mode === 'excel'
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Excel (.xlsx / .csv)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('word');
              setError('');
            }}
            className={`px-3.5 min-h-[36px] text-xs font-medium rounded ${
              mode === 'word'
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Word (.docx)
          </button>
        </div>

        {(xlA || xlB || docA || docB) && (
          <button
            type="button"
            onClick={() => {
              setXlA(null);
              setXlB(null);
              setDocA(null);
              setDocB(null);
              setError('');
            }}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {tx('Сбросить файлы')}
          </button>
        )}
      </div>

      {error && (
        <div className="p-3.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50 dark:bg-red-950/20">
          {tx(error)}
        </div>
      )}

      {mode === 'excel' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <DropZone
                compact={Boolean(xlA)}
                accept=".xlsx,.xls,.csv"
                title={xlA ? `${tx('Было:')} ${xlA.name}` : 'Файл A (исходная таблица)'}
                subtitle="XLSX, XLS или CSV"
                onFiles={(f) => loadExcel(f, 'a')}
              />
            </div>
            <div>
              <DropZone
                compact={Boolean(xlB)}
                accept=".xlsx,.xls,.csv"
                title={xlB ? `${tx('Стало:')} ${xlB.name}` : 'Файл B (новая версия)'}
                subtitle="XLSX, XLS или CSV"
                onFiles={(f) => loadExcel(f, 'b')}
              />
            </div>
          </div>

          {xlA && xlB && (
            <div className="space-y-3">
              <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                  {tx('Найдено различий по ячейкам:')}{' '}
                  <span className="font-semibold text-zinc-950 dark:text-zinc-50">
                    {excelDiffs.length}
                  </span>
                </p>
                {excelDiffs.length > 0 && (
                  <button
                    type="button"
                    onClick={exportExcelDiffCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] text-xs font-medium text-white bg-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {tx('Скачать отчёт CSV')}
                  </button>
                )}
              </div>

              {excelDiffs.length === 0 ? (
                <div className="p-8 text-center border border-zinc-200 dark:border-zinc-800 rounded-lg bg-[#FCFCFD] dark:bg-[#16181E] text-sm text-zinc-500">
                  {tx('Таблицы полностью совпадают.')}
                </div>
              ) : (
                <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg bg-[#FCFCFD] dark:bg-[#16181E] overflow-x-auto max-h-[460px] overflow-y-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 font-medium text-zinc-500">{tx('Лист')}</th>
                        <th className="px-3 py-2 font-medium text-zinc-500">{tx('Ячейка')}</th>
                        <th className="px-3 py-2 font-medium text-zinc-500">{tx('Было')}</th>
                        <th className="px-3 py-2 font-medium text-zinc-500">{tx('Стало')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {excelDiffs.map((d, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 text-zinc-500 whitespace-nowrap">{d.sheet}</td>
                          <td className="px-3 py-2 font-mono font-semibold whitespace-nowrap">{d.cell}</td>
                          <td className="px-3 py-2 text-red-700 dark:text-red-400 bg-red-50/40 dark:bg-red-950/15 max-w-[240px] truncate">
                            {d.oldVal || '—'}
                          </td>
                          <td className="px-3 py-2 text-emerald-700 dark:text-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/15 max-w-[240px] truncate">
                            {d.newVal || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <DropZone
              compact={Boolean(docA)}
              accept=".docx"
              title={docA ? `${tx('Было:')} ${docA.name}` : 'Word A (исходный документ)'}
              subtitle="Формат .docx"
              onFiles={(f) => loadWord(f, 'a')}
            />
            <DropZone
              compact={Boolean(docB)}
              accept=".docx"
              title={docB ? `${tx('Стало:')} ${docB.name}` : 'Word B (новая редакция)'}
              subtitle="Формат .docx"
              onFiles={(f) => loadWord(f, 'b')}
            />
          </div>

          {docA && docB && (
            <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg bg-[#FCFCFD] dark:bg-[#16181E] divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[520px] overflow-y-auto">
              {wordDiffs.map((line, idx) => (
                <div
                  key={idx}
                  className={`px-4 py-2 text-xs leading-relaxed flex items-start gap-2.5 ${
                    line.kind === 'added'
                      ? 'bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200'
                      : line.kind === 'removed'
                        ? 'bg-red-50/60 dark:bg-red-950/20 text-red-900 dark:text-red-200'
                        : 'text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  <span className="font-mono font-bold w-3 shrink-0">
                    {line.kind === 'added' ? '+' : line.kind === 'removed' ? '−' : ' '}
                  </span>
                  <span>{line.text}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
