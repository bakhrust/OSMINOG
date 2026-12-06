import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Download, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { ParsedDocx, parseDocxFile } from '../../utils/docxParser';
import { downloadBlob, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const WordTablesToExcelTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedDocx | null>(null);
  const [tables, setTables] = useState<string[][][]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [exportMode, setExportMode] = useState<'sheets' | 'single'>('sheets');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setBusy(true);
    setError('');
    try {
      const res = await parseDocxFile(f);
      const extracted = res.blocks
        .filter((b): b is { type: 'table'; rows: string[][] } => b.type === 'table')
        .map((b) => b.rows);
      setFile(f);
      setParsed(res);
      setTables(extracted);
      setSelectedIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось прочитать файл Word.');
    } finally {
      setBusy(false);
    }
  };

  const exportExcel = () => {
    if (!file || tables.length === 0) return;
    const wb = XLSX.utils.book_new();
    if (exportMode === 'sheets') {
      tables.forEach((rows, idx) => {
        const ws = XLSX.utils.aoa_to_sheet(rows);
        XLSX.utils.book_append_sheet(wb, ws, `${tx('Таблица')} ${idx + 1}`.slice(0, 31));
      });
    } else {
      const combined: string[][] = [];
      tables.forEach((rows, idx) => {
        if (idx > 0) combined.push([]);
        combined.push([`${tx('Таблица')} ${idx + 1}`]);
        combined.push(...rows);
      });
      const ws = XLSX.utils.aoa_to_sheet(combined);
      XLSX.utils.book_append_sheet(wb, ws, tx('Все таблицы').slice(0, 31));
    }
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    downloadBlob(
      new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      replaceFileExtension(file.name, 'xlsx')
    );
  };

  const activeTable = tables[selectedIdx] ?? [];

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          title="Выберите файл Word (.docx)"
          subtitle="Извлечём все таблицы из документа и сохраним их в Excel (.xlsx)"
          onFiles={handleFile}
        />
      )}

      {busy && (
        <div className="p-4 text-sm text-zinc-500 border border-zinc-200 dark:border-zinc-800 rounded-lg bg-[#FCFCFD] dark:bg-[#16181E]">
          {tx('Читаем таблицы из документа...')}
        </div>
      )}

      {error && (
        <div className="p-4 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50 dark:bg-red-950/20">
          {tx(error)}
        </div>
      )}

      {file && parsed && (
        <>
          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileSpreadsheet className="w-5 h-5 text-zinc-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                  {file.name}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {tx('Найдено таблиц:')} {tables.length} · {tx('Всего абзацев:')} {parsed.stats.paragraphs}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {tables.length > 0 && (
                <>
                  <select
                    value={exportMode}
                    onChange={(e) => setExportMode(e.target.value as 'sheets' | 'single')}
                    className="min-h-[40px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                  >
                    <option value="sheets">{tx('На разные листы')}</option>
                    <option value="single">{tx('На один лист')}</option>
                  </select>
                  <button
                    type="button"
                    onClick={exportExcel}
                    className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    {tx('Скачать .xlsx')}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setParsed(null);
                  setTables([]);
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tx('Другой файл')}
              </button>
            </div>
          </div>

          {tables.length === 0 ? (
            <div className="p-8 text-center border border-zinc-200 dark:border-zinc-800 rounded-lg bg-[#FCFCFD] dark:bg-[#16181E]">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {tx('В этом документе Word не обнаружено таблиц.')}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {tables.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {tables.map((tbl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className={`px-3 min-h-[36px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                        idx === selectedIdx
                          ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                          : 'bg-zinc-100 dark:bg-[#16181E] text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800'
                      }`}
                    >
                      {tx('Таблица')} {idx + 1}{' '}
                      <span className="font-mono opacity-70 tabular-nums">({tbl.length}×{tbl[0]?.length ?? 0})</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg bg-[#FCFCFD] dark:bg-[#16181E] overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <tbody>
                    {activeTable.slice(0, 100).map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className={
                          rIdx === 0
                            ? 'bg-zinc-50 dark:bg-zinc-900 font-semibold border-b border-zinc-200 dark:border-zinc-800'
                            : 'border-b border-zinc-100 dark:border-zinc-800/70'
                        }
                      >
                        <td className="px-3 py-2 font-mono text-[11px] text-zinc-400 w-10 tabular-nums border-r border-zinc-100 dark:border-zinc-800">
                          {rIdx + 1}
                        </td>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-3 py-2 text-zinc-800 dark:text-zinc-200 border-r border-zinc-100 dark:border-zinc-800 last:border-r-0 max-w-[260px] truncate"
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
