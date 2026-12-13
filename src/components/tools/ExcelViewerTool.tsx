import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { Download, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type CellVal = string | number | boolean | null;

const LOCALE_MAP = {
  ru: 'ru-RU',
  en: 'en-US',
  ja: 'ja-JP',
  ko: 'ko-KR',
  ar: 'ar-EG',
  zh: 'zh-CN',
  fr: 'fr-FR',
} as const;

export const ExcelViewerTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [sheets, setSheets] = useState<Record<string, CellVal[][]>>({});
  const [activeSheet, setActiveSheet] = useState('');
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState<{ row: number; col: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadWorkbook = async (files: File[]) => {
    setError(null);
    const f = files[0];
    if (!f) return;
    try {
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      if (wb.SheetNames.length === 0) {
        setError('В книге нет ни одного листа.');
        return;
      }
      const nextSheets: Record<string, CellVal[][]> = {};
      for (const name of wb.SheetNames) {
        const ws = wb.Sheets[name];
        const rows = XLSX.utils.sheet_to_json<CellVal[]>(ws, { header: 1, defval: '' });
        nextSheets[name] = rows.length > 0 ? rows : [['']];
      }
      setFileName(f.name);
      setFileSize(f.size);
      setSheetNames(wb.SheetNames);
      setSheets(nextSheets);
      setActiveSheet(wb.SheetNames[0]);
      setFilter('');
      setEditing(null);
    } catch {
      setError('Не удалось открыть файл. Поддерживаются .xlsx, .xls, .ods и .csv.');
    }
  };

  const currentRows = sheets[activeSheet] ?? [];
  const colCount = useMemo(
    () => Math.max(1, ...currentRows.map((r) => r.length)),
    [currentRows]
  );

  const indexedRows = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return currentRows
      .map((row, idx) => ({ row, idx }))
      .filter(({ row, idx }) => {
        if (!q || idx === 0) return true;
        return row.some((cell) => String(cell ?? '').toLowerCase().includes(q));
      });
  }, [currentRows, filter]);

  const numericStats = useMemo(() => {
    const body = currentRows.slice(1);
    let numericCount = 0;
    let sum = 0;
    for (const r of body) {
      for (const c of r) {
        if (typeof c === 'number' && !Number.isNaN(c)) {
          numericCount += 1;
          sum += c;
        } else if (typeof c === 'string' && c.trim() !== '') {
          const parsed = Number(c.replace(/\s+/g, '').replace(',', '.'));
          if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
            numericCount += 1;
            sum += parsed;
          }
        }
      }
    }
    return { numericCount, sum };
  }, [currentRows]);

  const updateCell = (rowIdx: number, colIdx: number, val: string) => {
    setSheets((prev) => {
      const nextRows = (prev[activeSheet] ?? []).map((r) => [...r]);
      while (nextRows[rowIdx].length <= colIdx) nextRows[rowIdx].push('');
      const num = Number(val);
      nextRows[rowIdx][colIdx] = val.trim() !== '' && !Number.isNaN(num) && !/^0\d+/.test(val) ? num : val;
      return { ...prev, [activeSheet]: nextRows };
    });
  };

  const addRow = () => {
    setSheets((prev) => ({
      ...prev,
      [activeSheet]: [...(prev[activeSheet] ?? []), Array(colCount).fill('')],
    }));
  };

  const deleteRow = (rowIdx: number) => {
    setSheets((prev) => ({
      ...prev,
      [activeSheet]: (prev[activeSheet] ?? []).filter((_, i) => i !== rowIdx),
    }));
  };

  const exportXlsx = () => {
    const wb = XLSX.utils.book_new();
    for (const name of sheetNames) {
      const ws = XLSX.utils.aoa_to_sheet(sheets[name] ?? [[]]);
      XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
    }
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    downloadBlob(
      new Blob([out], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
      replaceFileExtension(fileName || 'table.xlsx', 'edited.xlsx')
    );
  };

  const exportCsv = () => {
    const ws = XLSX.utils.aoa_to_sheet(currentRows);
    const csv = '\uFEFF' + XLSX.utils.sheet_to_csv(ws, { FS: ';' });
    downloadBlob(
      new Blob([csv], { type: 'text/csv;charset=utf-8' }),
      replaceFileExtension(fileName || 'table.csv', `${activeSheet || 'sheet'}.csv`)
    );
  };

  const loadSampleWorkbook = async () => {
    const isRu = lang === 'ru';
    const wb = XLSX.utils.book_new();
    const sheet1 = XLSX.utils.aoa_to_sheet(
      isRu
        ? [
            ['Статья бюджета', 'Отдел', 'План (₽)', 'Факт (₽)', 'Статус'],
            ['Дизайн-система', 'Продукт', 120000, 115000, 'Готово'],
            ['Инфраструктура CDN', 'Разработка', 85000, 79000, 'Готово'],
            ['ProductHunt запуск', 'Маркетинг', 60000, 48000, 'В работе'],
            ['Локализация (7 языков)', 'Контент', 45000, 45000, 'Готово'],
          ]
        : [
            ['Budget Item', 'Team', 'Plan ($)', 'Actual ($)', 'Status'],
            ['Design System', 'Product', 4500, 4200, 'Done'],
            ['Edge CDN & Hosting', 'Engineering', 1800, 1650, 'Done'],
            ['ProductHunt Launch', 'Marketing', 2400, 1950, 'Active'],
            ['7-Language Localization', 'Content', 1200, 1200, 'Done'],
          ]
    );
    const sheet2 = XLSX.utils.aoa_to_sheet(
      isRu
        ? [
            ['Метрика', 'Неделя 1', 'Неделя 2', 'Неделя 3'],
            ['Визиты', 1420, 2890, 5410],
            ['Обработано файлов', 3180, 6720, 12950],
          ]
        : [
            ['Metric', 'Week 1', 'Week 2', 'Week 3'],
            ['Visits', 1420, 2890, 5410],
            ['Files processed', 3180, 6720, 12950],
          ]
    );
    XLSX.utils.book_append_sheet(wb, sheet1, isRu ? 'Бюджет' : 'Budget');
    XLSX.utils.book_append_sheet(wb, sheet2, isRu ? 'Рост' : 'Growth');
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const file = new File([out], 'sample-launch-report.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    await loadWorkbook([file]);
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept=".xlsx,.xls,.csv,.ods,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
        compact={sheetNames.length > 0}
        title="Откройте Excel или CSV таблицу (.xlsx, .xls, .csv)"
        subtitle="Просмотр всех листов, поиск, редактирование ячеек и экспорт"
        onFiles={loadWorkbook}
      />

      {sheetNames.length === 0 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void loadSampleWorkbook()}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[34px] text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/10 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45 rounded-[10px] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
            <span>{tx('Попробовать с примером')}</span>
          </button>
        </div>
      )}

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {sheetNames.length > 0 && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{fileName}</p>
                <p className="text-xs text-zinc-500 tabular-nums">
                  {formatBytes(fileSize)} · {currentRows.length} {tx('строк')} · {colCount} {tx('столбцов')}
                  {numericStats.numericCount > 0 && (
                    <> · {tx('Сумма чисел:')} {numericStats.sum.toLocaleString(LOCALE_MAP[lang])}</>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                {tx('Строка')}
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={exportXlsx}
                className="inline-flex items-center gap-1.5 px-4 min-h-[40px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                {tx('Скачать .xlsx')}
              </button>
            </div>
          </div>

          {/* Sheet tabs & search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-zinc-200/70 dark:bg-zinc-900 rounded-xl overflow-x-auto no-scrollbar">
              {sheetNames.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setActiveSheet(name);
                    setEditing(null);
                  }}
                  className={`px-3.5 min-h-[38px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                    activeSheet === name
                      ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>

            <div className="relative sm:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder={tx('Фильтр по таблице...')}
                className="w-full min-h-[40px] pl-9 pr-3 text-xs bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          {/* Interactive grid */}
          <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
            <div className="overflow-auto max-h-[500px]">
              <table className="w-full text-xs border-collapse">
                <tbody>
                  {indexedRows.slice(0, 250).map(({ row, idx }) => (
                    <tr
                      key={idx}
                      className={`border-b border-zinc-100 dark:border-zinc-800/80 ${
                        idx === 0
                          ? 'bg-zinc-50 dark:bg-zinc-900/80 font-semibold'
                          : 'hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40'
                      }`}
                    >
                      <td className="px-2.5 py-2 font-mono text-[11px] text-zinc-400 border-r border-zinc-100 dark:border-zinc-800/80 w-10 text-center tabular-nums">
                        {idx + 1}
                      </td>
                      {Array.from({ length: colCount }, (_, cIdx) => {
                        const cellVal = row[cIdx] ?? '';
                        const isEdit = editing?.row === idx && editing?.col === cIdx;
                        return (
                          <td
                            key={cIdx}
                            onClick={() => setEditing({ row: idx, col: cIdx })}
                            className="px-3 py-2 border-r border-zinc-100 dark:border-zinc-800/80 min-w-[110px] max-w-[260px] cursor-text"
                          >
                            {isEdit ? (
                              <input
                                autoFocus
                                type="text"
                                defaultValue={String(cellVal)}
                                onBlur={(e) => {
                                  updateCell(idx, cIdx, e.target.value);
                                  setEditing(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    updateCell(idx, cIdx, e.currentTarget.value);
                                    setEditing(null);
                                  } else if (e.key === 'Escape') {
                                    setEditing(null);
                                  }
                                }}
                                className="w-full px-1.5 py-0.5 bg-[#FCFCFD] dark:bg-zinc-950 border border-[#2563EB] rounded text-xs focus:outline-none"
                              />
                            ) : (
                              <span className="block truncate tabular-nums">
                                {String(cellVal) || <span className="text-zinc-300 dark:text-zinc-700">—</span>}
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-2 py-1 text-right w-10">
                        {currentRows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deleteRow(idx)}
                            aria-label={tx('Удалить строку')}
                            className="p-1.5 text-zinc-400 hover:text-red-500 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {indexedRows.length > 250 && (
              <p className="px-4 py-2 text-[11px] text-zinc-500 border-t border-zinc-200 dark:border-zinc-800">
                {tx('Показаны первые 250 из')} {indexedRows.length} {tx('строк. При экспорте сохраняются все строки.')}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
