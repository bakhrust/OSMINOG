import React, { useMemo, useState } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import { copyToClipboard } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface ParamRow {
  id: string;
  key: string;
  value: string;
}

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

function parseRawUrl(raw: string) {
  try {
    const u = new URL(raw.trim());
    const params: ParamRow[] = [];
    let idx = 0;
    u.searchParams.forEach((value, key) => {
      params.push({ id: `${key}-${idx++}`, key, value });
    });
    return {
      valid: true,
      base: `${u.origin}${u.pathname}`,
      hash: u.hash,
      protocol: u.protocol,
      host: u.host,
      pathname: u.pathname,
      params,
    };
  } catch {
    return null;
  }
}

export const UrlUtmTool: React.FC = () => {
  const { tx } = useLang();
  const [rawInput, setRawInput] = useState(
    'https://octopus.app/tools?utm_source=telegram&utm_medium=post&utm_campaign=launch'
  );
  const [copied, setCopied] = useState(false);

  const parsed = useMemo(() => parseRawUrl(rawInput), [rawInput]);

  const updateFromParts = (base: string, params: ParamRow[], hash: string) => {
    const sp = new URLSearchParams();
    params.forEach((p) => {
      if (p.key.trim()) sp.append(p.key.trim(), p.value);
    });
    const qs = sp.toString();
    setRawInput(`${base}${qs ? `?${qs}` : ''}${hash}`);
  };

  const updateParam = (id: string, field: 'key' | 'value', val: string) => {
    if (!parsed) return;
    const next = parsed.params.map((p) => (p.id === id ? { ...p, [field]: val } : p));
    updateFromParts(parsed.base, next, parsed.hash);
  };

  const removeParam = (id: string) => {
    if (!parsed) return;
    const next = parsed.params.filter((p) => p.id !== id);
    updateFromParts(parsed.base, next, parsed.hash);
  };

  const addParam = (key = 'param', value = '') => {
    if (!parsed) return;
    const next = [...parsed.params, { id: `new-${Date.now()}-${Math.random()}`, key, value }];
    updateFromParts(parsed.base, next, parsed.hash);
  };

  const addUtmTemplate = () => {
    if (!parsed) return;
    const existingKeys = new Set(parsed.params.map((p) => p.key));
    const additions = UTM_KEYS.filter((k) => !existingKeys.has(k)).map((k, idx) => ({
      id: `utm-${Date.now()}-${idx}`,
      key: k,
      value: k === 'utm_source' ? 'google' : k === 'utm_medium' ? 'cpc' : '',
    }));
    updateFromParts(parsed.base, [...parsed.params, ...additions], parsed.hash);
  };

  const handleCopy = async () => {
    if (await copyToClipboard(rawInput.trim())) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {tx('Полный URL (редактируется в обе стороны)')}
          </label>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? tx('Скопировано') : tx('Копировать URL')}
          </button>
        </div>

        <textarea
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          rows={3}
          placeholder="https://example.com/page?utm_source=..."
          className="w-full p-3.5 font-mono text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        />

        {!parsed && (
          <p className="text-xs text-red-600 dark:text-red-400">
            {tx('Введите корректный URL вместе с протоколом (например, https://...).')}
          </p>
        )}
      </div>

      {parsed && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-3">
            <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{tx('Компоненты адреса')}</h3>
            <div className="space-y-2.5">
              {[
                [tx('Протокол'), parsed.protocol],
                [tx('Хост (Host)'), parsed.host],
                [tx('Путь (Pathname)'), parsed.pathname],
                [tx('Якорь (Hash)'), parsed.hash || '—'],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 bg-zinc-50 dark:bg-zinc-900 rounded-xl"
                >
                  <span className="text-xs text-zinc-500">{label}</span>
                  <span className="font-mono text-xs text-zinc-900 dark:text-zinc-100 truncate">
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {tx('Query-параметры и UTM')} ({parsed.params.length})
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={addUtmTemplate}
                  className="px-3 min-h-[38px] text-xs font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors"
                >
                  {tx('+ UTM-шаблон')}
                </button>
                <button
                  type="button"
                  onClick={() => addParam('key', 'value')}
                  className="inline-flex items-center gap-1 px-3 min-h-[38px] text-xs font-medium text-[#2563EB] bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {tx('Параметр')}
                </button>
              </div>
            </div>

            {parsed.params.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4 text-center">
                {tx('Параметры запроса отсутствуют. Нажмите «+ UTM-шаблон» или «Параметр».')}
              </p>
            ) : (
              <div className="space-y-2">
                {parsed.params.map((p) => (
                  <div key={p.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={p.key}
                      onChange={(e) => updateParam(p.id, 'key', e.target.value)}
                      placeholder={tx('Ключ')}
                      className="w-2/5 min-h-[42px] px-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl"
                    />
                    <input
                      type="text"
                      value={p.value}
                      onChange={(e) => updateParam(p.id, 'value', e.target.value)}
                      placeholder={tx('Значение')}
                      className="flex-1 min-h-[42px] px-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => removeParam(p.id)}
                      aria-label={tx('Удалить параметр')}
                      className="min-w-[42px] min-h-[42px] flex items-center justify-center text-zinc-400 hover:text-red-500 rounded-xl transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
