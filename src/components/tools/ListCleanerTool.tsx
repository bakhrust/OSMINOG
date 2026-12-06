import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { downloadBlob } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type SortMode = 'none' | 'az' | 'za' | 'num-asc' | 'num-desc' | 'len-asc' | 'reverse' | 'shuffle';
type QuoteMode = 'none' | 'single' | 'double';
type DelimiterMode = 'newline' | 'comma' | 'semicolon' | 'space' | 'json';

export const ListCleanerTool: React.FC = () => {
  const { tx } = useLang();
  const [input, setInput] = useState(
    'Apple\nbanana\nApple\n  Orange  \n\nPear\n10\n2\nBanana'
  );
  const [dedupe, setDedupe] = useState(true);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [trimSpaces, setTrimSpaces] = useState(true);
  const [removeEmpty, setRemoveEmpty] = useState(true);
  const [sortMode, setSortMode] = useState<SortMode>('az');
  const [prefix, setPrefix] = useState('');
  const [suffix, setSuffix] = useState('');
  const [quoteMode, setQuoteMode] = useState<QuoteMode>('none');
  const [delimiter, setDelimiter] = useState<DelimiterMode>('newline');
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const { output, sourceCount, resultCount, removedDupes } = useMemo(() => {
    const rawLines = input.split(/\r?\n/);
    let items = rawLines.map((line) => (trimSpaces ? line.trim().replace(/\s+/g, ' ') : line));
    if (removeEmpty) {
      items = items.filter((line) => line.length > 0);
    }

    let dupes = 0;
    if (dedupe) {
      const seen = new Set<string>();
      const unique: string[] = [];
      for (const item of items) {
        const key = caseSensitive ? item : item.toLowerCase();
        if (seen.has(key)) {
          dupes++;
        } else {
          seen.add(key);
          unique.push(item);
        }
      }
      items = unique;
    }

    if (sortMode === 'az') {
      items = [...items].sort((a, b) => a.localeCompare(b));
    } else if (sortMode === 'za') {
      items = [...items].sort((a, b) => b.localeCompare(a));
    } else if (sortMode === 'num-asc') {
      items = [...items].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    } else if (sortMode === 'num-desc') {
      items = [...items].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    } else if (sortMode === 'len-asc') {
      items = [...items].sort((a, b) => a.length - b.length);
    } else if (sortMode === 'reverse') {
      items = [...items].reverse();
    } else if (sortMode === 'shuffle') {
      items = [...items];
      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.abs((i * 31 + shuffleSeed * 17) % (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
    }

    const formatted = items.map((item) => {
      const q = quoteMode === 'single' ? `'${item}'` : quoteMode === 'double' ? `"${item}"` : item;
      return `${prefix}${q}${suffix}`;
    });

    let joined = '';
    if (delimiter === 'newline') joined = formatted.join('\n');
    else if (delimiter === 'comma') joined = formatted.join(', ');
    else if (delimiter === 'semicolon') joined = formatted.join('; ');
    else if (delimiter === 'space') joined = formatted.join(' ');
    else joined = JSON.stringify(formatted, null, 2);

    return {
      output: joined,
      sourceCount: rawLines.length,
      resultCount: items.length,
      removedDupes: dupes,
    };
  }, [input, dedupe, caseSensitive, trimSpaces, removeEmpty, sortMode, prefix, suffix, quoteMode, delimiter, shuffleSeed]);

  return (
    <div className="space-y-4">
      <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-4">
        <div className="flex flex-wrap gap-4 text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={dedupe}
              onChange={(e) => setDedupe(e.target.checked)}
              className="rounded border-zinc-300 text-blue-600"
            />
            <span>{tx('Удалить дубликаты')}</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={caseSensitive}
              onChange={(e) => setCaseSensitive(e.target.checked)}
              className="rounded border-zinc-300 text-blue-600"
            />
            <span>{tx('Учитывать регистр')}</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={trimSpaces}
              onChange={(e) => setTrimSpaces(e.target.checked)}
              className="rounded border-zinc-300 text-blue-600"
            />
            <span>{tx('Убрать лишние пробелы')}</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={removeEmpty}
              onChange={(e) => setRemoveEmpty(e.target.checked)}
              className="rounded border-zinc-300 text-blue-600"
            />
            <span>{tx('Удалить пустые строки')}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-zinc-500 dark:text-zinc-400 mb-1">{tx('Сортировка')}</label>
            <select
              value={sortMode}
              onChange={(e) => {
                const v = e.target.value as SortMode;
                setSortMode(v);
                if (v === 'shuffle') setShuffleSeed((s) => s + 1);
              }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5"
            >
              <option value="none">{tx('Без сортировки')}</option>
              <option value="az">{tx('А → Я (A–Z)')}</option>
              <option value="za">{tx('Я → А (Z–A)')}</option>
              <option value="num-asc">{tx('По числам (1 → 9)')}</option>
              <option value="num-desc">{tx('По числам (9 → 1)')}</option>
              <option value="len-asc">{tx('По длине строки')}</option>
              <option value="reverse">{tx('Обратный порядок')}</option>
              <option value="shuffle">{tx('Перемешать')}</option>
            </select>
          </div>
          <div>
            <label className="block text-zinc-500 dark:text-zinc-400 mb-1">{tx('Разделитель вывода')}</label>
            <select
              value={delimiter}
              onChange={(e) => setDelimiter(e.target.value as DelimiterMode)}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5"
            >
              <option value="newline">{tx('Новая строка')}</option>
              <option value="comma">{tx('Запятая (, )')}</option>
              <option value="semicolon">{tx('Точка с запятой (; )')}</option>
              <option value="space">{tx('Пробел')}</option>
              <option value="json">{tx('JSON массив')}</option>
            </select>
          </div>
          <div>
            <label className="block text-zinc-500 dark:text-zinc-400 mb-1">{tx('Кавычки')}</label>
            <select
              value={quoteMode}
              onChange={(e) => setQuoteMode(e.target.value as QuoteMode)}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5"
            >
              <option value="none">{tx('Без кавычек')}</option>
              <option value="single">{tx("Одинарные ('...')")}</option>
              <option value="double">{tx('Двойные ("...")')}</option>
            </select>
          </div>
          <div>
            <label className="block text-zinc-500 dark:text-zinc-400 mb-1">{tx('Префикс')}</label>
            <input
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              placeholder="- "
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
            />
          </div>
          <div>
            <label className="block text-zinc-500 dark:text-zinc-400 mb-1">{tx('Суффикс')}</label>
            <input
              type="text"
              value={suffix}
              onChange={(e) => setSuffix(e.target.value)}
              placeholder=""
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              {tx('Исходный список')} ·{' '}
              <span className="font-mono tabular-nums text-zinc-500">{sourceCount}</span>
            </span>
            <button
              type="button"
              onClick={() => setInput('')}
              className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              {tx('Очистить')}
            </button>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={11}
            placeholder={tx('Вставьте список строк (по одной на строке)...')}
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>

        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              {tx('Результат')} ·{' '}
              <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                {resultCount} ({tx('убрано дублей')}: {removedDupes})
              </span>
            </span>
            <div className="flex items-center gap-2">
              <CopyButton text={output} />
              <button
                type="button"
                onClick={() => downloadBlob(new Blob([output], { type: 'text/plain;charset=utf-8' }), 'cleaned-list.txt')}
                className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                TXT
              </button>
            </div>
          </div>
          <textarea
            readOnly
            value={output}
            rows={11}
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};
