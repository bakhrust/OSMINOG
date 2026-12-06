import React, { useMemo, useState } from 'react';
import { useLang } from '../../utils/langContext';
import type { Lang } from '../../utils/i18n';

const LOCALE_MAP: Record<Lang, string> = {
  ru: 'ru-RU',
  en: 'en-US',
  ja: 'ja-JP',
  ko: 'ko-KR',
  ar: 'ar-EG',
  zh: 'zh-CN',
  fr: 'fr-FR',
};

function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  return dt.toISOString().slice(0, 10);
}

function parseUtcDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

const ZONES = [
  { id: 'Europe/Kaliningrad', label: 'Калининград (UTC+2)' },
  { id: 'Europe/Moscow', label: 'Москва / Санкт-Петербург (UTC+3)' },
  { id: 'Europe/Samara', label: 'Самара (UTC+4)' },
  { id: 'Asia/Yekaterinburg', label: 'Екатеринбург (UTC+5)' },
  { id: 'Asia/Almaty', label: 'Астана / Алматы (UTC+5)' },
  { id: 'Asia/Novosibirsk', label: 'Новосибирск (UTC+7)' },
  { id: 'Asia/Vladivostok', label: 'Владивосток (UTC+10)' },
  { id: 'Asia/Dubai', label: 'Дубай (UTC+4)' },
  { id: 'Europe/London', label: 'Лондон (UTC+0/+1)' },
  { id: 'America/New_York', label: 'Нью-Йорк (UTC−5/−4)' },
];

export const DateCalcTool: React.FC = () => {
  const { lang, tx } = useLang();
  const locale = LOCALE_MAP[lang];
  const [tab, setTab] = useState<'diff' | 'shift' | 'zones'>('diff');

  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState(() => addDaysIso(todayIso(), 14));
  const [inclusive, setInclusive] = useState(true);

  const [baseDate, setBaseDate] = useState(todayIso);
  const [deltaDays, setDeltaDays] = useState(14);
  const [deltaMode, setDeltaMode] = useState<'calendar' | 'work'>('work');

  const [sourceTime, setSourceTime] = useState('12:00');
  const [sourceOffset, setSourceOffset] = useState(3);

  const diffStats = useMemo(() => {
    const d1 = parseUtcDate(startDate);
    const d2 = parseUtcDate(endDate);
    const from = d1 <= d2 ? d1 : d2;
    const to = d1 <= d2 ? d2 : d1;

    const rawDays = Math.round((to.getTime() - from.getTime()) / 86400000);
    const totalDays = inclusive ? rawDays + 1 : rawDays;

    let workDays = 0;
    let weekendDays = 0;
    const limit = inclusive ? rawDays : rawDays - 1;
    for (let i = 0; i <= limit && i < 20000; i += 1) {
      const day = new Date(from.getTime() + i * 86400000).getUTCDay();
      if (day === 0 || day === 6) weekendDays += 1;
      else workDays += 1;
    }

    return {
      totalDays,
      workDays,
      weekendDays,
      weeks: (totalDays / 7).toFixed(1),
    };
  }, [startDate, endDate, inclusive]);

  const shiftedResult = useMemo(() => {
    const start = parseUtcDate(baseDate);
    const count = Math.trunc(deltaDays) || 0;

    if (deltaMode === 'calendar') {
      const target = new Date(start.getTime() + count * 86400000);
      return {
        iso: target.toISOString().slice(0, 10),
        formatted: target.toLocaleDateString(locale, {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        }),
        weekday: new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(target),
      };
    }

    const step = count >= 0 ? 1 : -1;
    let remaining = Math.abs(count);
    let cursor = new Date(start.getTime());
    let guard = 0;
    while (remaining > 0 && guard < 20000) {
      cursor = new Date(cursor.getTime() + step * 86400000);
      const day = cursor.getUTCDay();
      if (day !== 0 && day !== 6) remaining -= 1;
      guard += 1;
    }

    return {
      iso: cursor.toISOString().slice(0, 10),
      formatted: cursor.toLocaleDateString(locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(cursor),
    };
  }, [baseDate, deltaDays, deltaMode, locale]);

  const convertedZones = useMemo(() => {
    const [hh, mm] = sourceTime.split(':').map(Number);
    const now = new Date();
    const utcMs =
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hh || 0, mm || 0) -
      sourceOffset * 3600000;
    const baseInstant = new Date(utcMs);
    return ZONES.map((z) => {
      const time = new Intl.DateTimeFormat(locale, {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: 'short',
        timeZone: z.id,
      }).format(baseInstant);
      return { ...z, formatted: time };
    });
  }, [sourceTime, sourceOffset, locale]);

  return (
    <div className="space-y-4">
      <div className="inline-flex flex-wrap gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg">
        {(
          [
            { id: 'diff', label: 'Дни между датами' },
            { id: 'shift', label: 'Прибавить / вычесть дни' },
            { id: 'zones', label: 'Часовые пояса' },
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
            {tx(item.label)}
          </button>
        ))}
      </div>

      {tab === 'diff' && (
        <div className="p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-5">
          <div className="flex flex-wrap items-end gap-4">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 block">{tx('Начальная дата')}</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="min-h-[42px] px-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 block">{tx('Конечная дата')}</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="min-h-[42px] px-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>
            <label className="inline-flex items-center gap-2 min-h-[42px] text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={inclusive}
                onChange={(e) => setInclusive(e.target.checked)}
                className="accent-[#1D4ED8] dark:accent-[#3B82F6]"
              />
              <span>{tx('Включая конечный день')}</span>
            </label>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Календарных дней', val: diffStats.totalDays },
              { label: 'Рабочих дней (Пн–Пт)', val: diffStats.workDays },
              { label: 'Выходных (Сб–Вс)', val: diffStats.weekendDays },
              { label: 'Недель', val: diffStats.weeks },
            ].map((item) => (
              <div
                key={item.label}
                className="p-4 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 space-y-1"
              >
                <p className="text-xs text-zinc-500">{tx(item.label)}</p>
                <p className="font-mono text-2xl font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
                  {item.val}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'shift' && (
        <div className="p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-5">
          <div className="flex flex-wrap items-end gap-3">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 block">{tx('От даты')}</span>
              <input
                type="date"
                value={baseDate}
                onChange={(e) => setBaseDate(e.target.value)}
                className="min-h-[42px] px-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 block">
                {tx('Сдвиг в днях (+ или −)')}
              </span>
              <input
                type="number"
                value={deltaDays}
                onChange={(e) => setDeltaDays(Number(e.target.value))}
                className="w-32 min-h-[42px] px-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>

            <div className="inline-flex p-1 bg-zinc-100 dark:bg-zinc-900 rounded-md min-h-[42px]">
              <button
                type="button"
                onClick={() => setDeltaMode('work')}
                className={`px-3 text-xs font-medium rounded ${
                  deltaMode === 'work'
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {tx('Рабочие дни')}
              </button>
              <button
                type="button"
                onClick={() => setDeltaMode('calendar')}
                className={`px-3 text-xs font-medium rounded ${
                  deltaMode === 'calendar'
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {tx('Календарные')}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-zinc-500">{tx('Итоговая дата')}</p>
              <p className="text-xl font-bold text-zinc-950 dark:text-zinc-50">{shiftedResult.formatted}</p>
            </div>
            <div className="text-right space-y-1">
              <p className="text-xs text-zinc-500 capitalize">{shiftedResult.weekday}</p>
              <p className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {shiftedResult.iso}
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'zones' && (
        <div className="p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 block">{tx('Время')}</span>
              <input
                type="time"
                value={sourceTime}
                onChange={(e) => setSourceTime(e.target.value)}
                className="min-h-[42px] px-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 block">{tx('Исходный пояс')}</span>
              <select
                value={sourceOffset}
                onChange={(e) => setSourceOffset(Number(e.target.value))}
                className="min-h-[42px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <option value={3}>{tx('Москва (UTC+3)')}</option>
                <option value={0}>{tx('Лондон / UTC (UTC+0)')}</option>
                <option value={4}>{tx('Дубай / Самара (UTC+4)')}</option>
                <option value={5}>{tx('Екатеринбург / Астана (UTC+5)')}</option>
                <option value={7}>{tx('Новосибирск (UTC+7)')}</option>
                <option value={10}>{tx('Владивосток (UTC+10)')}</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {convertedZones.map((z) => (
              <div
                key={z.id}
                className="p-3 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-2"
              >
                <span className="text-xs text-zinc-600 dark:text-zinc-300 truncate">{tx(z.label)}</span>
                <span className="font-mono text-xs font-bold text-zinc-950 dark:text-zinc-50 tabular-nums shrink-0">
                  {z.formatted}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
