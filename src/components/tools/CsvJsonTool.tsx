import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Sparkles } from 'lucide-react';
import { copyToClipboard, downloadText } from '../../utils/format';
import { consumePendingHandoffText } from '../../utils/fileHandoff';
import type { Lang } from '../../utils/i18n';
import { useLang } from '../../utils/langContext';

const SAMPLE_CSV_BY_LANG: Record<Lang, string> = {
  ru: `name,role,city,active
Анна,Дизайнер,Москва,true
Максим,Разработчик,Казань,true
Елена,Проджект,Санкт-Петербург,false`,
  en: `name,role,city,active
Anna,Designer,London,true
Max,Developer,Berlin,true
Elena,Manager,New York,false`,
  ja: `name,role,city,active
Anna,Designer,Tokyo,true
Max,Developer,Osaka,true
Elena,Manager,Kyoto,false`,
  ko: `name,role,city,active
Anna,Designer,Seoul,true
Max,Developer,Busan,true
Elena,Manager,Incheon,false`,
  ar: `name,role,city,active
Anna,Designer,Dubai,true
Max,Developer,Riyadh,true
Elena,Manager,Cairo,false`,
  zh: `name,role,city,active
Anna,Designer,Shanghai,true
Max,Developer,Beijing,true
Elena,Manager,Shenzhen,false`,
  fr: `name,role,city,active
Anna,Designer,Paris,true
Max,Developer,Lyon,true
Elena,Manager,Marseille,false`,
};

function parseCsvLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delim && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export const CsvJsonTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [initialHandoff] = useState(() => consumePendingHandoffText());
  const [direction, setDirection] = useState<'csv2json' | 'json2csv'>(() =>
    initialHandoff && (initialHandoff.trim().startsWith('[') || initialHandoff.trim().startsWith('{'))
      ? 'json2csv'
      : 'csv2json'
  );
  const [delimiter, setDelimiter] = useState<',' | ';' | '\t'>(',');
  const [input, setInput] = useState(() => initialHandoff ?? SAMPLE_CSV_BY_LANG[lang]);
  const [edited, setEdited] = useState(() => initialHandoff !== null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!edited && direction === 'csv2json') {
      setInput(SAMPLE_CSV_BY_LANG[lang]);
    }
  }, [lang, edited, direction]);

  const result = useMemo(() => {
    if (!input.trim()) return { ok: true as const, output: '', rows: [] as Record<string, string>[] };
    try {
      if (direction === 'csv2json') {
        const lines = input.trim().split(/\r?\n/).filter(Boolean);
        if (lines.length === 0) return { ok: true as const, output: '[]', rows: [] };
        const headers = parseCsvLine(lines[0], delimiter).map((h) => h.trim());
        const rows = lines.slice(1).map((line) => {
          const cols = parseCsvLine(line, delimiter);
          const obj: Record<string, string> = {};
          headers.forEach((h, i) => {
            obj[h || `col_${i + 1}`] = (cols[i] ?? '').trim();
          });
          return obj;
        });
        return { ok: true as const, output: JSON.stringify(rows, null, 2), rows };
      } else {
        const parsed = JSON.parse(input);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          return { ok: false as const, error: tx('Ожидается непустой массив JSON-объектов') };
        }
        const headers = Array.from(
          new Set(parsed.flatMap((item) => (item && typeof item === 'object' ? Object.keys(item) : [])))
        );
        const escapeCell = (val: unknown) => {
          const s = val === null || val === undefined ? '' : String(val);
          return s.includes(delimiter) || s.includes('"') || s.includes('\n')
            ? `"${s.replace(/"/g, '""')}"`
            : s;
        };
        const lines = [
          headers.map(escapeCell).join(delimiter),
          ...parsed.map((row) =>
            headers.map((h) => escapeCell((row as Record<string, unknown>)?.[h])).join(delimiter)
          ),
        ];
        return {
          ok: true as const,
          output: lines.join('\n'),
          rows: parsed.slice(0, 20) as Record<string, string>[],
        };
      }
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : tx('Ошибка разбора данных'),
      };
    }
  }, [input, direction, delimiter, tx]);

  const switchDirection = (next: 'csv2json' | 'json2csv') => {
    if (next === direction) return;
    if (result.ok && result.output) {
      setInput(result.output);
      setEdited(true);
    }
    setDirection(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px]">
        <div className="inline-flex p-1 bg-zinc-100 dark:bg-zinc-900 rounded-xl">
          <button
            type="button"
            onClick={() => switchDirection('csv2json')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              direction === 'csv2json'
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            CSV → JSON
          </button>
          <button
            type="button"
            onClick={() => switchDirection('json2csv')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              direction === 'json2csv'
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            JSON → CSV
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-zinc-500">{tx('Разделитель:')}</span>
          <select
            value={delimiter}
            onChange={(e) => setDelimiter(e.target.value as ',' | ';' | '\t')}
            className="px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
          >
            <option value=",">{tx('Запятая (,)')}</option>
            <option value=";">{tx('Точка с запятой (;)')}</option>
            <option value={'\t'}>{tx('Табуляция (TSV)')}</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setDirection('csv2json');
              setDelimiter(',');
              setEdited(false);
              setInput(SAMPLE_CSV_BY_LANG[lang]);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-medium border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
            <span>{tx('Загрузить пример')}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {direction === 'csv2json' ? tx('Входной CSV') : tx('Входной JSON массив')}
          </div>
          <textarea
            value={input}
            onChange={(e) => {
              setEdited(true);
              setInput(e.target.value);
            }}
            className="w-full h-60 sm:h-72 p-4 font-mono text-sm sm:text-xs bg-transparent resize-none focus:outline-none"
          />
        </div>

        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
          <div className="px-4 py-2 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {direction === 'csv2json' ? tx('Результат JSON') : tx('Результат CSV')}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!result.ok || !result.output}
                onClick={async () => {
                  if (result.ok && (await copyToClipboard(result.output))) {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1400);
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-zinc-200 dark:border-zinc-700 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? tx('Готово') : tx('Копировать')}
              </button>
              <button
                type="button"
                disabled={!result.ok || !result.output}
                onClick={() =>
                  result.ok &&
                  downloadText(result.output, direction === 'csv2json' ? 'data.json' : 'data.csv')
                }
                className="p-2 border border-zinc-200 dark:border-zinc-700 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40"
                title={tx('Скачать')}
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          {result.ok ? (
            <pre className="w-full h-60 sm:h-72 p-4 font-mono text-xs overflow-auto whitespace-pre">
              {result.output}
            </pre>
          ) : (
            <div className="p-4 text-xs text-red-600 dark:text-red-400 font-mono">{result.error}</div>
          )}
        </div>
      </div>

      {result.ok && result.rows.length > 0 && (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60">
                {Object.keys(result.rows[0]).map((col) => (
                  <th key={col} className="px-4 py-2.5 font-semibold text-zinc-700 dark:text-zinc-300">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {result.rows.slice(0, 10).map((row, idx) => (
                <tr key={idx}>
                  {Object.keys(result.rows[0]).map((col) => (
                    <td key={col} className="px-4 py-2 font-mono text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                      {String(row[col] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
