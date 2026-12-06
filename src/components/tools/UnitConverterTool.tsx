import React, { useMemo, useState } from 'react';
import { useLang } from '../../utils/langContext';

type UnitCategory = 'css' | 'data' | 'length' | 'temp' | 'time';

interface UnitOption {
  id: string;
  label: string;
  factor?: number; // relative to base unit
}

const CATEGORIES: Record<UnitCategory, { label: string; units: UnitOption[] }> = {
  css: {
    label: 'CSS (16px база)',
    units: [
      { id: 'px', label: 'px', factor: 1 },
      { id: 'rem', label: 'rem', factor: 16 },
      { id: 'pt', label: 'pt', factor: 1.3333333 },
    ],
  },
  data: {
    label: 'Данные',
    units: [
      { id: 'b', label: 'Байт', factor: 1 },
      { id: 'kb', label: 'КБ', factor: 1024 },
      { id: 'mb', label: 'МБ', factor: 1024 ** 2 },
      { id: 'gb', label: 'ГБ', factor: 1024 ** 3 },
      { id: 'tb', label: 'ТБ', factor: 1024 ** 4 },
    ],
  },
  length: {
    label: 'Длина',
    units: [
      { id: 'mm', label: 'мм', factor: 0.001 },
      { id: 'cm', label: 'см', factor: 0.01 },
      { id: 'm', label: 'м', factor: 1 },
      { id: 'km', label: 'км', factor: 1000 },
      { id: 'in', label: 'дюйм', factor: 0.0254 },
      { id: 'mi', label: 'миля', factor: 1609.344 },
    ],
  },
  temp: {
    label: 'Температура',
    units: [
      { id: 'c', label: '°C (Цельсий)' },
      { id: 'f', label: '°F (Фаренгейт)' },
      { id: 'k', label: 'K (Кельвин)' },
    ],
  },
  time: {
    label: 'Время',
    units: [
      { id: 'ms', label: 'мс', factor: 0.001 },
      { id: 's', label: 'сек', factor: 1 },
      { id: 'min', label: 'мин', factor: 60 },
      { id: 'h', label: 'час', factor: 3600 },
      { id: 'd', label: 'сутки', factor: 86400 },
    ],
  },
};

function convertValue(cat: UnitCategory, val: number, fromId: string, toId: string): number {
  if (cat === 'temp') {
    let c = val;
    if (fromId === 'f') c = ((val - 32) * 5) / 9;
    if (fromId === 'k') c = val - 273.15;
    if (toId === 'c') return c;
    if (toId === 'f') return (c * 9) / 5 + 32;
    return c + 273.15;
  }
  const list = CATEGORIES[cat].units;
  const from = list.find((u) => u.id === fromId);
  const to = list.find((u) => u.id === toId);
  if (!from?.factor || !to?.factor) return val;
  return (val * from.factor) / to.factor;
}

export const UnitConverterTool: React.FC = () => {
  const { tx } = useLang();
  const [cat, setCat] = useState<UnitCategory>('css');
  const [amount, setAmount] = useState('24');
  const [fromUnit, setFromUnit] = useState('px');

  const units = CATEGORIES[cat].units;
  const num = Number(amount);

  const conversions = useMemo(() => {
    if (amount.trim() === '' || Number.isNaN(num)) return [];
    return units.map((u) => {
      const res = convertValue(cat, num, fromUnit, u.id);
      const formatted = Math.abs(res) >= 1000 ? res.toFixed(2) : Number(res.toPrecision(6)).toString();
      return { ...u, value: formatted };
    });
  }, [amount, num, cat, fromUnit, units]);

  const handleCatChange = (next: UnitCategory) => {
    setCat(next);
    setFromUnit(CATEGORIES[next].units[0].id);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5 p-1 bg-zinc-200/60 dark:bg-zinc-900 rounded-xl w-fit max-w-full overflow-x-auto no-scrollbar">
        {(Object.keys(CATEGORIES) as UnitCategory[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => handleCatChange(key)}
            className={`px-3.5 min-h-[38px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              cat === key
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
            }`}
          >
            {tx(CATEGORIES[key].label)}
          </button>
        ))}
      </div>

      <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              {tx('Значение')}
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 font-mono text-base sm:text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              {tx('Исходная единица')}
            </label>
            <select
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {cat === 'css' ? u.label : tx(u.label)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
          {conversions.map((item) => (
            <div
              key={item.id}
              className={`p-3.5 rounded-xl border ${
                item.id === fromUnit
                  ? 'border-[#2563EB]/40 bg-blue-500/[0.05]'
                  : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50'
              }`}
            >
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {cat === 'css' ? item.label : tx(item.label)}
              </p>
              <p className="text-lg font-mono font-semibold tabular-nums text-zinc-950 dark:text-zinc-50 mt-0.5 truncate">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
