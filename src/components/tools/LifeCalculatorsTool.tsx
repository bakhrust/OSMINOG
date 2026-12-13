import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, Globe, TrendingUp } from 'lucide-react';
import type { Lang } from '../../utils/i18n';
import { useLang } from '../../utils/langContext';

const LOCALE_MAP: Record<Lang, string> = {
  ru: 'ru-RU',
  en: 'en-US',
  ja: 'ja-JP',
  ko: 'ko-KR',
  ar: 'ar-EG',
  zh: 'zh-CN',
  fr: 'fr-FR',
};

const WORLD_ZONES = [
  { id: 'UTC', label: 'UTC' },
  { id: 'Europe/Moscow', label: 'Москва (MSK)' },
  { id: 'Europe/London', label: 'London (GMT/BST)' },
  { id: 'Europe/Paris', label: 'Paris (CET)' },
  { id: 'Asia/Dubai', label: 'Dubai (GST)' },
  { id: 'Asia/Almaty', label: 'Алматы / Астана' },
  { id: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { id: 'Asia/Seoul', label: 'Seoul (KST)' },
  { id: 'Asia/Shanghai', label: 'Shanghai (CST)' },
  { id: 'America/New_York', label: 'New York (EST)' },
];

export const LifeCalculatorsTool: React.FC = () => {
  const { lang, tx } = useLang();
  const isRu = lang === 'ru';
  const [tab, setTab] = useState<'loan' | 'compound' | 'timezone'>('loan');
  const [edited, setEdited] = useState(false);

  // Loan / Mortgage
  const [loanAmount, setLoanAmount] = useState(() => (isRu ? 5000000 : 250000));
  const [loanRate, setLoanRate] = useState(() => (isRu ? 14 : 6.5));
  const [loanYears, setLoanYears] = useState(15);

  const loanStats = useMemo(() => {
    const months = Math.max(1, loanYears * 12);
    const monthlyRate = loanRate / 100 / 12;
    const monthly =
      monthlyRate === 0
        ? loanAmount / months
        : (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, months)) /
          (Math.pow(1 + monthlyRate, months) - 1);
    const total = monthly * months;
    const overpayment = total - loanAmount;
    return {
      monthly: Math.round(monthly),
      total: Math.round(total),
      overpayment: Math.round(overpayment),
    };
  }, [loanAmount, loanRate, loanYears]);

  // Compound Interest
  const [principal, setPrincipal] = useState(() => (isRu ? 100000 : 10000));
  const [monthlyAdd, setMonthlyAdd] = useState(() => (isRu ? 15000 : 500));
  const [annualYield, setAnnualYield] = useState(() => (isRu ? 12 : 8));
  const [investYears, setInvestYears] = useState(10);

  const compoundStats = useMemo(() => {
    const months = Math.max(1, investYears * 12);
    const r = annualYield / 100 / 12;
    let balance = principal;
    let contributed = principal;
    for (let i = 0; i < months; i++) {
      balance = balance * (1 + r) + monthlyAdd;
      contributed += monthlyAdd;
    }
    return {
      finalBalance: Math.round(balance),
      contributed: Math.round(contributed),
      profit: Math.round(balance - contributed),
    };
  }, [principal, monthlyAdd, annualYield, investYears]);

  // Timezones
  const [baseTime, setBaseTime] = useState('14:00');
  const [baseZone, setBaseZone] = useState(() => (isRu ? 'Europe/Moscow' : 'America/New_York'));

  useEffect(() => {
    if (!edited) {
      setLoanAmount(isRu ? 5000000 : 250000);
      setLoanRate(isRu ? 14 : 6.5);
      setPrincipal(isRu ? 100000 : 10000);
      setMonthlyAdd(isRu ? 15000 : 500);
      setAnnualYield(isRu ? 12 : 8);
      setBaseZone(isRu ? 'Europe/Moscow' : 'America/New_York');
    }
  }, [isRu, edited]);

  const convertedZones = useMemo(() => {
    const [hh, mm] = baseTime.split(':').map((n) => Number(n) || 0);
    const now = new Date();
    // Create reference UTC timestamp adjusted by zone offset difference
    const refUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hh, mm));
    const getOffsetMinutes = (tz: string) => {
      const d = new Date(refUtc.toLocaleString('en-US', { timeZone: tz }));
      const u = new Date(refUtc.toLocaleString('en-US', { timeZone: 'UTC' }));
      return (d.getTime() - u.getTime()) / 60000;
    };
    const baseOffset = getOffsetMinutes(baseZone);
    const targetUtc = new Date(refUtc.getTime() - baseOffset * 60000);

    return WORLD_ZONES.map((z) => ({
      ...z,
      formatted: new Intl.DateTimeFormat(LOCALE_MAP[lang], {
        timeZone: z.id,
        hour: '2-digit',
        minute: '2-digit',
        weekday: 'short',
      }).format(targetUtc),
    }));
  }, [baseTime, baseZone, lang]);

  return (
    <div className="space-y-5">
      <div className="inline-flex flex-wrap p-1 rounded-xl bg-zinc-100 dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 gap-1">
        {(
          [
            ['loan', 'Кредит и ипотека', Calculator],
            ['compound', 'Сложный процент', TrendingUp],
            ['timezone', 'Часовые пояса', Globe],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors ${
              tab === id
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{tx(label)}</span>
          </button>
        ))}
      </div>

      {tab === 'loan' && (
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1.5">
              <span className="text-zinc-500 block">{tx('Сумма кредита')}</span>
              <input
                type="number"
                min={1000}
                step={50000}
                value={loanAmount}
                onChange={(e) => {
                  setEdited(true);
                  setLoanAmount(Number(e.target.value) || 0);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono text-sm"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-zinc-500 block">{tx('Ставка (% годовых)')}</span>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={loanRate}
                onChange={(e) => {
                  setEdited(true);
                  setLoanRate(Number(e.target.value) || 0);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono text-sm"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-zinc-500 block">{tx('Срок (лет)')}</span>
              <input
                type="number"
                min={1}
                max={40}
                value={loanYears}
                onChange={(e) => {
                  setEdited(true);
                  setLoanYears(Number(e.target.value) || 1);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="p-4 rounded-xl bg-[#EEF3FE] dark:bg-[#17223B] border border-[#1D4ED8]/25 dark:border-[#3B82F6]/30">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{tx('Ежемесячный платёж')}</p>
              <p className="text-xl font-mono font-bold text-[#1D4ED8] dark:text-[#60A5FA] mt-1 tabular-nums">
                {loanStats.monthly.toLocaleString(LOCALE_MAP[lang])}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#101114] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{tx('Переплата по процентам')}</p>
              <p className="text-xl font-mono font-bold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                {loanStats.overpayment.toLocaleString(LOCALE_MAP[lang])}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#101114] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{tx('Общая сумма выплат')}</p>
              <p className="text-xl font-mono font-bold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                {loanStats.total.toLocaleString(LOCALE_MAP[lang])}
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'compound' && (
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <label className="space-y-1.5">
              <span className="text-zinc-500 block">{tx('Начальный капитал')}</span>
              <input
                type="number"
                min={0}
                step={10000}
                value={principal}
                onChange={(e) => {
                  setEdited(true);
                  setPrincipal(Number(e.target.value) || 0);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono text-sm"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-zinc-500 block">{tx('Пополнение в месяц')}</span>
              <input
                type="number"
                min={0}
                step={1000}
                value={monthlyAdd}
                onChange={(e) => {
                  setEdited(true);
                  setMonthlyAdd(Number(e.target.value) || 0);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono text-sm"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-zinc-500 block">{tx('Доходность (% годовых)')}</span>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={annualYield}
                onChange={(e) => {
                  setEdited(true);
                  setAnnualYield(Number(e.target.value) || 0);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono text-sm"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-zinc-500 block">{tx('Срок (лет)')}</span>
              <input
                type="number"
                min={1}
                max={50}
                value={investYears}
                onChange={(e) => {
                  setEdited(true);
                  setInvestYears(Number(e.target.value) || 1);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono text-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{tx('Итоговый капитал')}</p>
              <p className="text-xl font-mono font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                {compoundStats.finalBalance.toLocaleString(LOCALE_MAP[lang])}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#101114] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{tx('Вложено собственных средств')}</p>
              <p className="text-xl font-mono font-bold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                {compoundStats.contributed.toLocaleString(LOCALE_MAP[lang])}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#101114] border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{tx('Начисленные проценты')}</p>
              <p className="text-xl font-mono font-bold text-[#1D4ED8] dark:text-[#60A5FA] mt-1 tabular-nums">
                +{compoundStats.profit.toLocaleString(LOCALE_MAP[lang])}
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'timezone' && (
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-5">
          <div className="flex flex-wrap items-end gap-4 text-xs">
            <label className="space-y-1.5">
              <span className="text-zinc-500 block">{tx('Время')}</span>
              <input
                type="time"
                value={baseTime}
                onChange={(e) => setBaseTime(e.target.value)}
                className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono text-sm"
              />
            </label>
            <label className="space-y-1.5 flex-1 min-w-[200px] max-w-xs">
              <span className="text-zinc-500 block">{tx('Исходный город / пояс')}</span>
              <select
                value={baseZone}
                onChange={(e) => {
                  setEdited(true);
                  setBaseZone(e.target.value);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] text-xs"
              >
                {WORLD_ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {tx(z.label)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            {convertedZones.map((z) => (
              <div
                key={z.id}
                className={`p-3 rounded-xl border ${
                  z.id === baseZone
                    ? 'bg-[#EEF3FE] border-[#1D4ED8] dark:bg-[#17223B] dark:border-[#3B82F6]'
                    : 'bg-zinc-50 dark:bg-[#101114] border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">{tx(z.label)}</p>
                <p className="font-mono text-base font-bold text-zinc-950 dark:text-zinc-50 mt-1 tabular-nums">
                  {z.formatted}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
