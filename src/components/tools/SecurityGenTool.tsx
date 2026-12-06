import React, { useEffect, useState } from 'react';
import { Check, Copy, RefreshCw } from 'lucide-react';
import { copyToClipboard } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const SecurityGenTool: React.FC = () => {
  const { tx } = useLang();
  const [length, setLength] = useState(20);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [password, setPassword] = useState('');

  const [uuidCount, setUuidCount] = useState(5);
  const [uuids, setUuids] = useState<string[]>([]);

  const [hashInput, setHashInput] = useState('Octopus');
  const [hashes, setHashes] = useState<{ sha256: string; sha512: string }>({ sha256: '', sha512: '' });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const generatePassword = () => {
    let charset = '';
    if (upper) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (lower) charset += 'abcdefghijklmnopqrstuvwxyz';
    if (digits) charset += '0123456789';
    if (symbols) charset += '!@#$%^&*()-_=+[]{}|;:,.<>?';
    if (!charset) charset = 'abcdefghijklmnopqrstuvwxyz0123456789';

    const arr = new Uint32Array(length);
    crypto.getRandomValues(arr);
    const out = Array.from(arr, (x) => charset[x % charset.length]).join('');
    setPassword(out);
  };

  const generateUuids = (count = uuidCount) => {
    const list: string[] = [];
    for (let i = 0; i < count; i++) {
      if (typeof crypto.randomUUID === 'function') {
        list.push(crypto.randomUUID());
      } else {
        const b = new Uint8Array(16);
        crypto.getRandomValues(b);
        b[6] = (b[6] & 0x0f) | 0x40;
        b[8] = (b[8] & 0x3f) | 0x80;
        const hex = Array.from(b, (v) => v.toString(16).padStart(2, '0')).join('');
        list.push(`${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`);
      }
    }
    setUuids(list);
  };

  useEffect(() => {
    generatePassword();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [length, upper, lower, digits, symbols]);

  useEffect(() => {
    generateUuids(uuidCount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uuidCount]);

  useEffect(() => {
    let active = true;
    (async () => {
      const data = new TextEncoder().encode(hashInput);
      const [b256, b512] = await Promise.all([
        crypto.subtle.digest('SHA-256', data),
        crypto.subtle.digest('SHA-512', data),
      ]);
      const toHex = (buf: ArrayBuffer) =>
        Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
      if (active) {
        setHashes({ sha256: toHex(b256), sha512: toHex(b512) });
      }
    })();
    return () => {
      active = false;
    };
  }, [hashInput]);

  const copy = async (id: string, val: string) => {
    if (await copyToClipboard(val)) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    }
  };

  const poolSize =
    (upper ? 26 : 0) + (lower ? 26 : 0) + (digits ? 10 : 0) + (symbols ? 26 : 0) || 36;
  const entropy = Math.round(length * Math.log2(poolSize));

  return (
    <div className="space-y-6">
      {/* Password Generator */}
      <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">{tx('Генератор паролей')}</h3>
          <span className="text-xs font-mono tabular-nums text-stone-500 dark:text-zinc-400">
            {tx('Энтропия:')} {entropy} {tx('бит')}
          </span>
        </div>

        <div className="flex items-center gap-2 p-3 bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-lg">
          <code className="flex-1 text-sm md:text-base font-mono text-stone-900 dark:text-zinc-100 break-all">
            {password}
          </code>
          <button
            type="button"
            onClick={generatePassword}
            aria-label={tx('Сгенерировать новый пароль')}
            className="p-2 text-stone-500 hover:text-stone-900 dark:hover:text-zinc-100 rounded-md transition-colors shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => copy('pw', password)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-md hover:bg-[#1E40AF] transition-colors shrink-0"
          >
            {copiedId === 'pw' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedId === 'pw' ? tx('Готово') : tx('Копировать')}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div>
            <div className="flex justify-between text-xs text-stone-600 dark:text-zinc-400 mb-1.5">
              <span>{tx('Длина пароля')}</span>
              <span className="font-mono tabular-nums text-stone-900 dark:text-zinc-100">{length}</span>
            </div>
            <input
              type="range"
              min={8}
              max={64}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
              className="w-full accent-[#1D4ED8] cursor-pointer"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-stone-700 dark:text-zinc-300">
            {([
              ['A-Z', upper, setUpper],
              ['a-z', lower, setLower],
              ['0-9', digits, setDigits],
              ['!@#', symbols, setSymbols],
            ] as const).map(([label, checked, setter]) => (
              <label key={label} className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setter(e.target.checked)}
                  className="accent-[#1D4ED8] rounded"
                />
                <span className="font-mono">{label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* UUID + Hashing grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">UUID v4</h3>
            <div className="flex items-center gap-2">
              <select
                value={uuidCount}
                onChange={(e) => setUuidCount(Number(e.target.value))}
                className="px-2 py-1 text-xs bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-md"
              >
                <option value={1}>{tx('1 шт.')}</option>
                <option value={5}>{tx('5 шт.')}</option>
                <option value={10}>{tx('10 шт.')}</option>
                <option value={25}>{tx('25 шт.')}</option>
              </select>
              <button
                type="button"
                onClick={() => generateUuids()}
                className="p-1.5 border border-stone-200 dark:border-zinc-700 rounded-md hover:bg-stone-50 dark:hover:bg-zinc-800"
                title={tx('Обновить')}
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => copy('uuids', uuids.join('\n'))}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-stone-200 dark:border-zinc-700 rounded-md hover:bg-stone-50 dark:hover:bg-zinc-800"
              >
                {copiedId === 'uuids' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === 'uuids' ? tx('Готово') : tx('Всё')}
              </button>
            </div>
          </div>
          <div className="space-y-1.5 max-h-56 overflow-y-auto font-mono text-xs">
            {uuids.map((u) => (
              <div
                key={u}
                className="flex items-center justify-between px-3 py-2 bg-stone-50 dark:bg-zinc-900 rounded-md"
              >
                <span className="text-stone-800 dark:text-zinc-200">{u}</span>
                <button
                  type="button"
                  onClick={() => copy(u, u)}
                  className="text-stone-400 hover:text-stone-900 dark:hover:text-zinc-100"
                >
                  {copiedId === u ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">{tx('SHA-256 / SHA-512 Хеш')}</h3>
          <textarea
            value={hashInput}
            onChange={(e) => setHashInput(e.target.value)}
            placeholder={tx('Введите текст для расчёта хеша...')}
            className="w-full h-24 p-3 font-mono text-xs bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
          <div className="space-y-3">
            {([
              ['SHA-256', hashes.sha256],
              ['SHA-512', hashes.sha512],
            ] as const).map(([label, val]) => (
              <div key={label} className="space-y-1">
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
                  <span className="font-mono">{label}</span>
                  <button
                    type="button"
                    onClick={() => copy(label, val)}
                    className="inline-flex items-center gap-1 hover:text-stone-900 dark:hover:text-zinc-100"
                  >
                    {copiedId === label ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    {copiedId === label ? tx('Скопировано') : tx('Копировать')}
                  </button>
                </div>
                <p className="p-2.5 font-mono text-[11px] break-all bg-stone-50 dark:bg-zinc-900 rounded-md text-stone-800 dark:text-zinc-200">
                  {val}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
