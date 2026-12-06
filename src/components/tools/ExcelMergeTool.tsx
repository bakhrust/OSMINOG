import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Download, FileSpreadsheet, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface QueuedBook {
  id: string;
  file: File;
  sheetCount: number;
  rowCount: number;
}

export const ExcelMergeTool: React.FC = () => {
  const { tx } = useLang();
  const [books, setBooks] = useState<QueuedBook[]>([]);
  const [mergeMode, setMergeMode] = useState<'sheets' | 'append'>('sheets');
  const [deduplicate, setDeduplicate] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addFiles = async (files: File[]) => {
    setError(null);
    const added: QueuedBook[] = [];
    for (const f of files) {
      try {
        const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
        const firstRows = wb.SheetNames[0]
          ? XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 }).length
          : 0;
        added.push({
          id: `${f.name}-${Date.now()}-${Math.random()}`,
          file: f,
          sheetCount: wb.SheetNames.length,
          rowCount: firstRows,
        });
      } catch {
        setError('Не удалось прочитать один из файлов.');
      }
    }
    setBooks((prev) => [...prev, ...added]);
  };

  const removeBook = (id: string) => {
    setBooks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleMerge = async () => {
    if (books.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const outWb = XLSX.utils.book_new();

      if (mergeMode === 'sheets') {
        const usedNames = new Set<string>();
        for (const item of books) {
          const wb = XLSX.read(await item.file.arrayBuffer(), { type: 'array' });
          for (const sName of wb.SheetNames) {
            let rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sName], { header: 1, defval: '' });
            if (deduplicate) {
              const seen = new Set<string>();
              rows = rows.filter((r) => {
                const key = JSON.stringify(r);
                if (seen.has(key)) return false;
                seen.add(key);
                return r.some((cell) => String(cell ?? '').trim() !== '');
              });
            }
            const base = (books.length > 1 ? `${item.file.name.replace(/\.[^.]+$/, '')}_${sName}` : sName).slice(0, 28);
            let finalName = base;
            let suffix = 2;
            while (usedNames.has(finalName)) {
              finalName = `${base.slice(0, 25)}_${suffix++}`;
            }
            usedNames.add(finalName);
            XLSX.utils.book_append_sheet(outWb, XLSX.utils.aoa_to_sheet(rows), finalName);
          }
        }
      } else {
        let combined: unknown[][] = [];
        let headerSaved = false;
        const seen = new Set<string>();

        for (const item of books) {
          const wb = XLSX.read(await item.file.arrayBuffer(), { type: 'array' });
          for (const sName of wb.SheetNames) {
            const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sName], { header: 1, defval: '' });
            if (rows.length === 0) continue;
            const startIdx = headerSaved ? 1 : 0;
            headerSaved = true;

            for (let i = startIdx; i < rows.length; i++) {
              const r = rows[i];
              if (!r.some((cell) => String(cell ?? '').trim() !== '')) continue;
              if (deduplicate) {
                const key = JSON.stringify(r);
                if (seen.has(key)) continue;
                seen.add(key);
              }
              combined.push(r);
            }
          }
        }
        XLSX.utils.book_append_sheet(outWb, XLSX.utils.aoa_to_sheet(combined), 'Merged');
      }

      const out = XLSX.write(outWb, { bookType: 'xlsx', type: 'array' });
      downloadBlob(
        new Blob([out], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
        'merged-octopus.xlsx'
      );
    } catch {
      setError('Ошибка при склейке таблиц.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept=".xlsx,.xls,.csv,.ods"
        multiple
        compact={books.length > 0}
        title="Добавьте один или несколько Excel / CSV файлов"
        subtitle="Соберите таблицы на отдельные листы или в один общий список без дубликатов"
        onFiles={addFiles}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {books.length > 0 && (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-5">
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {books.map((b) => (
              <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{b.file.name}</p>
                    <p className="text-xs text-zinc-500 tabular-nums">
                      {b.sheetCount} {tx('лист(ов)')} · ~{b.rowCount} {tx('строк')} · {formatBytes(b.file.size)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeBook(b.id)}
                  aria-label={tx('Удалить файл')}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 hover:text-red-500 rounded-xl"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-xl">
                {(
                  [
                    ['sheets', 'На разные листы'],
                    ['append', 'В одну таблицу'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMergeMode(m)}
                    className={`px-3 min-h-[36px] text-xs font-medium rounded-lg transition-colors ${
                      mergeMode === m
                        ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                        : 'text-zinc-500'
                    }`}
                  >
                    {tx(label)}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={deduplicate}
                  onChange={(e) => setDeduplicate(e.target.checked)}
                  className="w-4 h-4 accent-[#2563EB] rounded"
                />
                {tx('Удалить дубли и пустые строки')}
              </label>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleMerge}
              className="inline-flex items-center gap-2 px-5 min-h-[44px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-xl transition-colors"
            >
              <Download className="w-4 h-4" />
              {busy ? tx('Сборка...') : tx('Объединить и скачать .xlsx')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
