import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { Download, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const ExcelSplitTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [wb, setWb] = useState<XLSX.WorkBook | null>(null);
  const [sheetName, setSheetName] = useState('');
  const [task, setTask] = useState<'split' | 'clean'>('split');
  const [colIndex, setColIndex] = useState(0);
  const [splitTarget, setSplitTarget] = useState<'sheets' | 'zip'>('sheets');

  // Clean options
  const [removeEmptyRows, setRemoveEmptyRows] = useState(true);
  const [trimSpaces, setTrimSpaces] = useState(true);
  const [deduplicate, setDeduplicate] = useState(false);
  const [transpose, setTranspose] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    try {
      const buf = await f.arrayBuffer();
      const book = XLSX.read(buf, { type: 'array' });
      setFile(f);
      setWb(book);
      setSheetName(book.SheetNames[0] ?? '');
      setColIndex(0);
    } catch {
      setError('Не удалось открыть таблицу. Проверьте формат файла.');
    }
  };

  const rows = useMemo<string[][]>(() => {
    if (!wb || !sheetName || !wb.Sheets[sheetName]) return [];
    const raw = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], {
      header: 1,
      defval: '',
    });
    return raw.map((r) => r.map((c) => (c === null || c === undefined ? '' : String(c))));
  }, [wb, sheetName]);

  const headers = rows[0] ?? [];

  const splitGroups = useMemo(() => {
    const map = new Map<string, string[][]>();
    if (rows.length <= 1) return map;
    for (let r = 1; r < rows.length; r += 1) {
      const val = (rows[r][colIndex] ?? '').trim() || tx('Без значения');
      const arr = map.get(val) ?? [];
      arr.push(rows[r]);
      map.set(val, arr);
    }
    return map;
  }, [rows, colIndex, tx]);

  const cleanedRows = useMemo(() => {
    let out = rows.map((r) =>
      r.map((cell) => (trimSpaces ? cell.replace(/\s+/g, ' ').trim() : cell))
    );
    if (removeEmptyRows) {
      out = out.filter((r) => r.some((cell) => cell.trim() !== ''));
    }
    if (deduplicate && out.length > 1) {
      const seen = new Set<string>();
      const [hdr, ...body] = out;
      const uniq = body.filter((r) => {
        const key = r.join('\u0001');
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      out = [hdr, ...uniq];
    }
    if (transpose && out.length > 0) {
      const maxCols = Math.max(...out.map((r) => r.length));
      const trans: string[][] = [];
      for (let c = 0; c < maxCols; c += 1) {
        trans.push(out.map((r) => r[c] ?? ''));
      }
      out = trans;
    }
    return out;
  }, [rows, removeEmptyRows, trimSpaces, deduplicate, transpose]);

  const executeSplit = async () => {
    if (!file || splitGroups.size === 0) return;
    setBusy(true);
    try {
      if (splitTarget === 'sheets') {
        const newWb = XLSX.utils.book_new();
        const usedNames = new Set<string>();
        splitGroups.forEach((groupRows, key) => {
          let name = key.replace(/[\\/?*[\]:]/g, '').slice(0, 28) || tx('Лист');
          let suffix = 1;
          while (usedNames.has(name)) {
            name = `${name.slice(0, 25)}_${suffix++}`;
          }
          usedNames.add(name);
          const ws = XLSX.utils.aoa_to_sheet([headers, ...groupRows]);
          XLSX.utils.book_append_sheet(newWb, ws, name);
        });
        const arr = XLSX.write(newWb, { bookType: 'xlsx', type: 'array' });
        downloadBlob(
          new Blob([arr], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
          `${replaceFileExtension(file.name, '')}-split.xlsx`
        );
      } else {
        const zip = new JSZip();
        splitGroups.forEach((groupRows, key) => {
          const newWb = XLSX.utils.book_new();
          const ws = XLSX.utils.aoa_to_sheet([headers, ...groupRows]);
          XLSX.utils.book_append_sheet(newWb, ws, tx('Лист 1'));
          const arr = XLSX.write(newWb, { bookType: 'xlsx', type: 'array' });
          const safeKey = key.replace(/[^a-zA-Zа-яА-ЯёЁ0-9_-]+/g, '_').slice(0, 40) || 'group';
          zip.file(`${safeKey}.xlsx`, arr);
        });
        const blob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(blob, `${replaceFileExtension(file.name, '')}-split.zip`);
      }
    } finally {
      setBusy(false);
    }
  };

  const executeClean = () => {
    if (!file || cleanedRows.length === 0) return;
    const newWb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(cleanedRows);
    XLSX.utils.book_append_sheet(newWb, ws, sheetName || tx('Лист 1'));
    const arr = XLSX.write(newWb, { bookType: 'xlsx', type: 'array' });
    downloadBlob(
      new Blob([arr], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `${replaceFileExtension(file.name, '')}-clean.xlsx`
    );
  };

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept=".xlsx,.xls,.csv"
          title="Выберите таблицу Excel (.xlsx / .csv)"
          subtitle="Разделите таблицу по значениям столбца, удалите пустые строки или транспонируйте лист"
          onFiles={handleFile}
        />
      )}

      {error && (
        <div className="p-3.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50 dark:bg-red-950/20">
          {tx(error)}
        </div>
      )}

      {file && wb && (
        <>
          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileSpreadsheet className="w-5 h-5 text-zinc-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                  {file.name}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {tx('Строк:')} {rows.length} · {tx('Колонок:')} {headers.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {wb.SheetNames.length > 1 && (
                <select
                  value={sheetName}
                  onChange={(e) => setSheetName(e.target.value)}
                  className="min-h-[38px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                >
                  {wb.SheetNames.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setWb(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tx('Другой файл')}
              </button>
            </div>
          </div>

          <div className="inline-flex p-1 bg-zinc-100 dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-md">
            <button
              type="button"
              onClick={() => setTask('split')}
              className={`px-3.5 min-h-[36px] text-xs font-medium rounded ${
                task === 'split'
                  ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {tx('Разбить по столбцу')}
            </button>
            <button
              type="button"
              onClick={() => setTask('clean')}
              className={`px-3.5 min-h-[36px] text-xs font-medium rounded ${
                task === 'clean'
                  ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {tx('Очистка и транспонирование')}
            </button>
          </div>

          {task === 'split' ? (
            <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="space-y-1 block">
                    <span className="block text-xs text-zinc-500">{tx('Разделить по столбцу')}</span>
                    <select
                      value={colIndex}
                      onChange={(e) => setColIndex(Number(e.target.value))}
                      className="min-h-[40px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                    >
                      {headers.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `${tx('Столбец')} ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 block">
                    <span className="block text-xs text-zinc-500">{tx('Формат выгрузки')}</span>
                    <select
                      value={splitTarget}
                      onChange={(e) => setSplitTarget(e.target.value as 'sheets' | 'zip')}
                      className="min-h-[40px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                    >
                      <option value="sheets">{tx('Один .xlsx (по листам)')}</option>
                      <option value="zip">{tx('ZIP с отдельными .xlsx')}</option>
                    </select>
                  </label>
                </div>

                <button
                  type="button"
                  disabled={busy || splitGroups.size === 0}
                  onClick={executeSplit}
                  className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 disabled:opacity-45 rounded-md"
                >
                  <Download className="w-4 h-4" />
                  {busy ? tx('Обработка...') : `${tx('Разбить')} (${splitGroups.size} ${tx('групп')})`}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                {Array.from(splitGroups.entries())
                  .slice(0, 16)
                  .map(([key, grp]) => (
                    <div
                      key={key}
                      className="px-3 py-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-zinc-800 dark:text-zinc-200">{key}</span>
                      <span className="font-mono text-zinc-400 tabular-nums">{grp.length}</span>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  ['Удалить полностью пустые строки', removeEmptyRows, setRemoveEmptyRows],
                  ['Убрать двойные пробелы по краям', trimSpaces, setTrimSpaces],
                  ['Удалить повторяющиеся строки', deduplicate, setDeduplicate],
                  ['Транспонировать (строки ↔ столбцы)', transpose, setTranspose],
                ].map(([label, checked, setter]) => (
                  <label
                    key={label as string}
                    className="flex items-center gap-2.5 text-xs text-zinc-800 dark:text-zinc-200 cursor-pointer min-h-[36px]"
                  >
                    <input
                      type="checkbox"
                      checked={checked as boolean}
                      onChange={(e) => (setter as (v: boolean) => void)(e.target.checked)}
                      className="w-4 h-4 accent-[#1D4ED8] dark:accent-[#3B82F6]"
                    />
                    <span>{tx(label as string)}</span>
                  </label>
                ))}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-zinc-200 dark:border-zinc-800">
                <span className="text-xs text-zinc-500 tabular-nums">
                  {tx('Итоговый размер:')} {cleanedRows.length} {tx('строк ×')} {cleanedRows[0]?.length ?? 0} {tx('колонок')}
                </span>
                <button
                  type="button"
                  disabled={cleanedRows.length === 0}
                  onClick={executeClean}
                  className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
                >
                  <Download className="w-4 h-4" />
                  {tx('Скачать очищенный .xlsx')}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
