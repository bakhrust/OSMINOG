import React, { useMemo, useState } from 'react';
import { format as formatSql, SqlLanguage } from 'sql-formatter';
import { Check, Copy, Download, Minimize2, Sparkles } from 'lucide-react';
import { copyToClipboard, downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

const SAMPLE_SQL = `with active_orders as (select o.id, o.user_id, sum(i.price * i.qty) as total_sum from orders o join order_items i on i.order_id = o.id where o.status = 'paid' and o.created_at >= '2026-01-01' group by o.id, o.user_id) select u.email, count(a.id) as orders_count, sum(a.total_sum) as revenue from users u left join active_orders a on a.user_id = u.id group by u.email order by revenue desc limit 50;`;

export const SqlFormatterTool: React.FC = () => {
  const { tx } = useLang();
  const [dialect, setDialect] = useState<SqlLanguage>('postgresql');
  const [keywordCase, setKeywordCase] = useState<'upper' | 'lower' | 'preserve'>('upper');
  const [tabWidth, setTabWidth] = useState(2);
  const [minified, setMinified] = useState(false);
  const [input, setInput] = useState(SAMPLE_SQL);
  const [copied, setCopied] = useState(false);

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' };
    if (minified) {
      return {
        output: input.replace(/\s+/g, ' ').replace(/\s*([(),;])\s*/g, '$1 ').trim(),
        error: '',
      };
    }
    try {
      const formatted = formatSql(input, {
        language: dialect,
        keywordCase,
        tabWidth,
      });
      return { output: formatted, error: '' };
    } catch (e) {
      return {
        output: '',
        error: e instanceof Error ? e.message : tx('Не удалось отформатировать SQL-запрос'),
      };
    }
  }, [input, dialect, keywordCase, tabWidth, minified, tx]);

  const handleCopy = async () => {
    if (output && (await copyToClipboard(output))) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dialect}
            onChange={(e) => setDialect(e.target.value as SqlLanguage)}
            className="min-h-[38px] px-3 text-xs font-medium bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
          >
            <option value="postgresql">PostgreSQL</option>
            <option value="mysql">MySQL</option>
            <option value="sqlite">SQLite</option>
            <option value="tsql">MS SQL (T-SQL)</option>
            <option value="sql">{tx('Стандартный SQL')}</option>
          </select>

          <select
            value={keywordCase}
            onChange={(e) => setKeywordCase(e.target.value as 'upper' | 'lower' | 'preserve')}
            className="min-h-[38px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
          >
            <option value="upper">{tx('SELECT (верхний регистр)')}</option>
            <option value="lower">{tx('select (нижний регистр)')}</option>
            <option value="preserve">{tx('Как в оригинале')}</option>
          </select>

          <select
            value={tabWidth}
            onChange={(e) => setTabWidth(Number(e.target.value))}
            className="min-h-[38px] px-2.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
          >
            <option value={2}>{tx('Отступ: 2')}</option>
            <option value={4}>{tx('Отступ: 4')}</option>
          </select>

          <button
            type="button"
            onClick={() => setMinified((m) => !m)}
            className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium rounded-md border transition-colors ${
              minified
                ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-zinc-100 dark:text-zinc-950'
                : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            <Minimize2 className="w-3.5 h-3.5" />
            {tx('В 1 строку')}
          </button>

          <button
            type="button"
            onClick={() => {
              setMinified(false);
              setInput(SAMPLE_SQL);
            }}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium rounded-md border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
            <span>{tx('Загрузить пример')}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!output}
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md disabled:opacity-40"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? tx('Скопировано') : tx('Копировать')}
          </button>
          <button
            type="button"
            disabled={!output}
            onClick={() => downloadText(output, 'query.sql')}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:border-zinc-900 dark:hover:border-zinc-300 rounded-md disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            .SQL
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 text-xs font-mono text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 rounded-lg bg-rose-50 dark:bg-rose-950/20">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={16}
          spellCheck={false}
          placeholder={tx('Вставьте SQL-запрос...')}
          className="w-full p-4 font-mono text-xs leading-relaxed rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-300"
        />
        <textarea
          readOnly
          value={output}
          rows={16}
          spellCheck={false}
          className="w-full p-4 font-mono text-xs leading-relaxed rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
        />
      </div>
    </div>
  );
};
