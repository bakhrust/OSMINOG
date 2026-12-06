import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '../../utils/format';
import { amountInWordsRub, formatMoney } from '../../utils/rubWords';
import { useLang } from '../../utils/langContext';

type TabId = 'vat' | 'percent' | 'margin';

export const FinanceCalcTool: React.FC = () => {
  const { tx } = useLang();
  const [tab, setTab] = useState<TabId>('vat');
  const [copiedKey, setCopiedKey] = useState('');

  // VAT state
  const [vatSum, setVatSum] = useState('120000');
  const [vatRate, setVatRate] = useState(20);
  const [vatMode, setVatMode] = useState<'extract' | 'add'>('extract');

  // Percent state
  const [pctA, setPctA] = useState('15');
  const [pctBase, setPctBase] = useState('80000');
  const [pctPart, setPctPart] = useState('12000');

  // Margin state
  const [costPrice, setCostPrice] = useState('1200');
  const [sellPrice, setSellPrice] = useState('2100');

  const copyVal = async (key: string, val: string) => {
    if (await copyToClipboard(val)) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1400);
    }
  };

  const vatCalc = useMemo(() => {
    const raw = Math.max(0, Number(vatSum.replace(',', '.').replace(/\s+/g, '')) || 0);
    const r = Math.max(0, vatRate);
    if (vatMode === 'extract') {
      const vat = (raw * r) / (100 + r);
      const net = raw - vat;
      return { net, vat, total: raw };
    }
    const vat = (raw * r) / 100;
    const total = raw + vat;
    return { net: raw, vat, total };
  }, [vatSum, vatRate, vatMode]);

  const pctCalc = useMemo(() => {
    const p = Number(pctA.replace(',', '.')) || 0;
    const base = Number(pctBase.replace(',', '.')) || 0;
    const part = Number(pctPart.replace(',', '.')) || 0;
    return {
      ofBase: (base * p) / 100,
      added: base * (1 + p / 100),
      subtracted: base * (1 - p / 100),
      share: base !== 0 ? (part / base) * 100 : 0,
    };
  }, [pctA, pctBase, pctPart]);

  const marginCalc = useMemo(() => {
    const cost = Math.max(0, Number(costPrice.replace(',', '.')) || 0);
    const sell = Math.max(0, Number(sellPrice.replace(',', '.')) || 0);
    const profit = sell - cost;
    const markup = cost > 0 ? (profit / cost) * 100 : 0;
    const margin = sell > 0 ? (profit / sell) * 100 : 0;
    return { profit, markup, margin };
  }, [costPrice, sellPrice]);

  return (
    <div className="space-y-4">
      <div className="inline-flex flex-wrap gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg">
        {(
          [
            { id: 'vat', label: 'Калькулятор НДС' },
            { id: 'percent', label: 'Проценты и скидки' },
            { id: 'margin', label: 'Наценка и маржа' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 min-h-[38px] text-xs font-medium rounded-md transition-colors ${
              tab === item.id
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
            }`}
          >
            {item.label ? tx(item.label) : ''}
          </button>
        ))}
      </div>

      {tab === 'vat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">{tx('Сумма, ₽')}</span>
              <input
                type="text"
                inputMode="decimal"
                value={vatSum}
                onChange={(e) => setVatSum(e.target.value)}
                className="w-full min-h-[44px] px-3 font-mono text-base bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-300"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 block">
                {tx('Ставка НДС')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[5, 7, 10, 20, 22].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setVatRate(rate)}
                    className={`px-3 min-h-[36px] font-mono text-xs font-medium rounded-md border ${
                      vatRate === rate
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100'
                        : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={vatRate}
                  onChange={(e) => setVatRate(Number(e.target.value) || 0)}
                  className="w-16 min-h-[36px] px-2 text-center font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-md">
              <button
                type="button"
                onClick={() => setVatMode('extract')}
                className={`min-h-[36px] px-2 text-xs font-medium rounded ${
                  vatMode === 'extract'
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {tx('Выделить НДС')}
              </button>
              <button
                type="button"
                onClick={() => setVatMode('add')}
                className={`min-h-[36px] px-2 text-xs font-medium rounded ${
                  vatMode === 'add'
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {tx('Начислить сверху')}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-3">
            {[
              { id: 'total', label: tx('Сумма с НДС'), val: vatCalc.total, accent: true },
              { id: 'vat', label: `${tx('Сумма НДС')} (${vatRate}%)`, val: vatCalc.vat, accent: false },
              { id: 'net', label: tx('Сумма без НДС'), val: vatCalc.net, accent: false },
            ].map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-3 p-3 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800"
              >
                <span className="text-xs text-zinc-600 dark:text-zinc-400">{row.label}</span>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      row.accent ? 'text-lg text-emerald-600 dark:text-emerald-400' : 'text-base text-zinc-950 dark:text-zinc-50'
                    }`}
                  >
                    {formatMoney(row.val)} ₽
                  </span>
                  <button
                    type="button"
                    onClick={() => copyVal(row.id, row.val.toFixed(2))}
                    className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded border border-zinc-200 dark:border-zinc-700 hover:border-zinc-900 dark:hover:border-zinc-300"
                    title={tx('Копировать число')}
                  >
                    {copiedKey === row.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-zinc-500" />
                    )}
                  </button>
                </div>
              </div>
            ))}

            <div className="p-3 rounded-md border border-zinc-200 dark:border-zinc-800 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-500">{tx('Сумма прописью (с НДС):')}</span>
                <button
                  type="button"
                  onClick={() => copyVal('words', amountInWordsRub(vatCalc.total))}
                  className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:underline"
                >
                  {copiedKey === 'words' ? tx('Скопировано!') : tx('Копировать')}
                </button>
              </div>
              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 leading-relaxed">
                {amountInWordsRub(vatCalc.total)}
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'percent' && (
        <div className="p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">{tx('Процент (%)')}</span>
              <input
                type="number"
                value={pctA}
                onChange={(e) => setPctA(e.target.value)}
                className="w-full min-h-[42px] px-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">{tx('Базовое число')}</span>
              <input
                type="number"
                value={pctBase}
                onChange={(e) => setPctBase(e.target.value)}
                className="w-full min-h-[42px] px-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">{tx('Часть (для доли)')}</span>
              <input
                type="number"
                value={pctPart}
                onChange={(e) => setPctPart(e.target.value)}
                className="w-full min-h-[42px] px-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: `${pctA || 0}% ${tx('от числа')} ${pctBase || 0}`, val: formatMoney(pctCalc.ofBase) },
              { label: `${tx('Прибавить')} +${pctA || 0}%`, val: formatMoney(pctCalc.added) },
              { label: `${tx('Скидка')} −${pctA || 0}%`, val: formatMoney(pctCalc.subtracted) },
              { label: `${tx('Доля')} ${pctPart || 0} ${tx('от суммы')} ${pctBase || 0}`, val: `${pctCalc.share.toFixed(2)}%` },
            ].map((card) => (
              <div
                key={card.label}
                className="p-3.5 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-1"
              >
                <p className="text-[11px] text-zinc-500">{card.label}</p>
                <p className="font-mono text-base font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
                  {card.val}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'margin' && (
        <div className="p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                {tx('Себестоимость / закупка, ₽')}
              </span>
              <input
                type="number"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className="w-full min-h-[42px] px-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                {tx('Цена продажи, ₽')}
              </span>
              <input
                type="number"
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
                className="w-full min-h-[42px] px-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
              <p className="text-xs text-zinc-500">{tx('Чистая прибыль')}</p>
              <p
                className={`font-mono text-xl font-bold tabular-nums ${
                  marginCalc.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'
                }`}
              >
                {formatMoney(marginCalc.profit)} ₽
              </p>
            </div>
            <div className="p-4 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
              <p className="text-xs text-zinc-500">{tx('Наценка (к закупке)')}</p>
              <p className="font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
                {marginCalc.markup.toFixed(1)}%
              </p>
            </div>
            <div className="p-4 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-1">
              <p className="text-xs text-zinc-500">{tx('Маржинальность (от выручки)')}</p>
              <p className="font-mono text-xl font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
                {marginCalc.margin.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
