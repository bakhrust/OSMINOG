import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Sparkles, Trash2 } from 'lucide-react';
import { copyToClipboard, downloadText } from '../../utils/format';
import { consumePendingHandoffText } from '../../utils/fileHandoff';
import { useLang } from '../../utils/langContext';

const SAMPLE_JSON = `{
  "service": "InTab",
  "localOnly": true,
  "version": 1,
  "tools": ["images", "pdf", "json", "qr"],
  "limits": {
    "maxUploads": 0,
    "privacy": "strict"
  }
}`;

function jsonToTypeScript(obj: unknown, rootName = 'RootObject'): string {
  const interfaces: string[] = [];
  const seen = new Map<string, string>();

  const toPascal = (s: string) =>
    s
      .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr: string) => chr.toUpperCase())
      .replace(/^[a-z]/, (c) => c.toUpperCase()) || 'Item';

  const infer = (val: unknown, name: string): string => {
    if (val === null) return 'null';
    if (Array.isArray(val)) {
      if (val.length === 0) return 'unknown[]';
      const types = Array.from(new Set(val.map((v) => infer(v, `${name}Item`))));
      return types.length === 1 ? `${types[0]}[]` : `(${types.join(' | ')})[]`;
    }
    if (typeof val === 'object') {
      const record = val as Record<string, unknown>;
      const entries = Object.entries(record);
      const sig = entries.map(([k, v]) => `${k}:${typeof v}`).join(',');
      if (seen.has(sig)) return seen.get(sig)!;

      const ifaceName = toPascal(name);
      seen.set(sig, ifaceName);
      const lines = entries.map(([k, v]) => {
        const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : `"${k}"`;
        return `  ${safeKey}: ${infer(v, toPascal(k))};`;
      });
      interfaces.push(`export interface ${ifaceName} {\n${lines.join('\n')}\n}`);
      return ifaceName;
    }
    return typeof val;
  };

  const rootType = infer(obj, rootName);
  if (interfaces.length === 0) {
    return `export type ${rootName} = ${rootType};`;
  }
  return interfaces.reverse().join('\n\n');
}

function sortKeysDeep(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortKeysDeep);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    Object.keys(val as Record<string, unknown>)
      .sort()
      .forEach((k) => {
        out[k] = sortKeysDeep((val as Record<string, unknown>)[k]);
      });
    return out;
  }
  return val;
}

export const JsonTool: React.FC = () => {
  const { tx } = useLang();
  const [input, setInput] = useState(() => consumePendingHandoffText() ?? SAMPLE_JSON);
  const [indent, setIndent] = useState<2 | 4>(2);
  const [mode, setMode] = useState<'formatted' | 'minified' | 'typescript'>('formatted');
  const [copied, setCopied] = useState(false);

  const parsed = useMemo(() => {
    if (!input.trim()) return { ok: true as const, value: null, empty: true };
    try {
      return { ok: true as const, value: JSON.parse(input), empty: false };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : tx('Синтаксическая ошибка JSON'),
      };
    }
  }, [input, tx]);

  const output = useMemo(() => {
    if (!parsed.ok || parsed.empty) return '';
    if (mode === 'minified') return JSON.stringify(parsed.value);
    if (mode === 'typescript') return jsonToTypeScript(parsed.value);
    return JSON.stringify(parsed.value, null, indent);
  }, [parsed, mode, indent]);

  const handleFormatInPlace = (sort = false) => {
    if (!parsed.ok || parsed.empty) return;
    const data = sort ? sortKeysDeep(parsed.value) : parsed.value;
    setInput(JSON.stringify(data, null, indent));
  };

  const handleCopy = async () => {
    if (!output) return;
    const ok = await copyToClipboard(output);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleFormatInPlace(false)}
            disabled={!parsed.ok}
            className="px-3 py-1.5 text-xs font-medium bg-stone-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-lg hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            {tx('Форматировать')}
          </button>
          <button
            type="button"
            onClick={() => handleFormatInPlace(true)}
            disabled={!parsed.ok}
            className="px-3 py-1.5 text-xs font-medium border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 rounded-lg disabled:opacity-40 transition-colors"
          >
            {tx('Сортировать ключи')}
          </button>
          <select
            value={indent}
            onChange={(e) => setIndent(Number(e.target.value) as 2 | 4)}
            aria-label={tx('Отступ')}
            className="px-2.5 py-1.5 text-xs bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg"
          >
            <option value={2}>{tx('2 пробела')}</option>
            <option value={4}>{tx('4 пробела')}</option>
          </select>
          <button
            type="button"
            onClick={() => setInput(SAMPLE_JSON)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            title={tx('Загрузить пример')}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
            <span>{tx('Загрузить пример')}</span>
          </button>
          <button
            type="button"
            onClick={() => setInput('')}
            className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg transition-colors"
            title={tx('Очистить')}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-zinc-900 rounded-lg">
          {([
            ['formatted', 'JSON'],
            ['minified', 'Minify'],
            ['typescript', 'TypeScript'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setMode(val)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                mode === val
                  ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between text-xs">
            <span className="font-medium text-stone-700 dark:text-zinc-300">{tx('Исходный JSON')}</span>
            {parsed.ok ? (
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">{tx('Валидный JSON')}</span>
            ) : (
              <span className="text-red-600 dark:text-red-400 font-medium">{tx('Ошибка синтаксиса')}</span>
            )}
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            placeholder={tx('Вставьте JSON сюда...')}
            className="w-full h-[240px] sm:h-[380px] p-4 font-mono text-sm sm:text-xs leading-relaxed bg-transparent text-stone-900 dark:text-zinc-100 resize-none focus:outline-none"
          />
          {!parsed.ok && (
            <div className="px-4 py-2.5 border-t border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-xs font-mono text-red-700 dark:text-red-400">
              {parsed.error}
            </div>
          )}
        </div>

        <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-2 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between">
            <span className="text-xs font-medium text-stone-700 dark:text-zinc-300">
              {mode === 'typescript' ? tx('TypeScript интерфейсы') : mode === 'minified' ? tx('Сжатый JSON') : tx('Форматированный вывод')}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!output}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-stone-200 dark:border-zinc-700 rounded-md hover:bg-stone-50 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? tx('Скопировано') : tx('Копировать')}
              </button>
              <button
                type="button"
                onClick={() => downloadText(output, mode === 'typescript' ? 'types.ts' : 'data.json')}
                disabled={!output}
                className="p-2 border border-stone-200 dark:border-zinc-700 rounded-md hover:bg-stone-50 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors"
                title={tx('Скачать файл')}
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <pre className="w-full h-[240px] sm:h-[380px] p-4 font-mono text-xs leading-relaxed text-stone-800 dark:text-zinc-200 overflow-auto whitespace-pre">
            {output || (parsed.ok ? tx('Введите JSON слева для просмотра результата') : '')}
          </pre>
        </div>
      </div>
    </div>
  );
};
