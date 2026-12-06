import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '../../utils/format';
import type { Lang } from '../../utils/i18n';
import { useLang } from '../../utils/langContext';

const LOCALE_MAP: Record<Lang, string> = {
  ru: 'ru-RU',
  en: 'en-US',
  ja: 'ja-JP',
  ko: 'ko-KR',
  ar: 'ar-SA',
  zh: 'zh-CN',
  fr: 'fr-FR',
};

const CRON_I18N: Record<
  Lang,
  {
    needFive: string;
    everyMin: string;
    everyNMin: (n: string) => string;
    everyNHour: (n: string) => string;
    daily: string;
    weekdays: string;
    weekends: string;
    domDow: (dom: string, dow: string) => string;
    atTime: (hh: string, mm: string) => string;
    minHour: (min: string, hour: string) => string;
    month: (mon: string) => string;
    runSummary: (day: string, time: string, mon: string) => string;
  }
> = {
  ru: {
    needFive: 'Введите 5 частей Cron-выражения',
    everyMin: 'Каждую минуту',
    everyNMin: (n) => `Каждые ${n} минут`,
    everyNHour: (n) => `Каждые ${n} часа(ов) в 00 минут`,
    daily: 'ежедневно',
    weekdays: 'по будням (Пн–Пт)',
    weekends: 'по выходным (Сб–Вс)',
    domDow: (dom, dow) => `день месяца «${dom}», день недели «${dow}»`,
    atTime: (hh, mm) => `в ${hh}:${mm}`,
    minHour: (min, hour) => `минута «${min}», час «${hour}»`,
    month: (mon) => `, месяц «${mon}»`,
    runSummary: (day, time, mon) => `Запуск ${day} ${time}${mon}`,
  },
  en: {
    needFive: 'Enter a 5-field Cron expression',
    everyMin: 'Every minute',
    everyNMin: (n) => `Every ${n} minutes`,
    everyNHour: (n) => `Every ${n} hour(s) at minute 00`,
    daily: 'daily',
    weekdays: 'weekdays (Mon–Fri)',
    weekends: 'weekends (Sat–Sun)',
    domDow: (dom, dow) => `day of month "${dom}", day of week "${dow}"`,
    atTime: (hh, mm) => `at ${hh}:${mm}`,
    minHour: (min, hour) => `minute "${min}", hour "${hour}"`,
    month: (mon) => `, month "${mon}"`,
    runSummary: (day, time, mon) => `Runs ${day} ${time}${mon}`,
  },
  ja: {
    needFive: '5つのCronフィールドを入力してください',
    everyMin: '毎分実行',
    everyNMin: (n) => `${n}分ごとに実行`,
    everyNHour: (n) => `${n}時間ごとの00分に実行`,
    daily: '毎日',
    weekdays: '平日（月〜金）',
    weekends: '週末（土日）',
    domDow: (dom, dow) => `日「${dom}」、曜日「${dow}」`,
    atTime: (hh, mm) => `${hh}:${mm}`,
    minHour: (min, hour) => `分「${min}」・時「${hour}」`,
    month: (mon) => `、月「${mon}」`,
    runSummary: (day, time, mon) => `実行スケジュール: ${day}${mon} ${time}`,
  },
  ko: {
    needFive: '5개 필드로 구성된 Cron 표현식을 입력하세요',
    everyMin: '매분 실행',
    everyNMin: (n) => `${n}분마다 실행`,
    everyNHour: (n) => `${n}시간마다 정각(00분)에 실행`,
    daily: '매일',
    weekdays: '평일 (월–금)',
    weekends: '주말 (토–일)',
    domDow: (dom, dow) => `일 "${dom}", 요일 "${dow}"`,
    atTime: (hh, mm) => `${hh}:${mm}`,
    minHour: (min, hour) => `분 "${min}", 시 "${hour}"`,
    month: (mon) => `, 월 "${mon}"`,
    runSummary: (day, time, mon) => `실행: ${day} ${time}${mon}`,
  },
  ar: {
    needFive: 'أدخل تعبير Cron من 5 حقول',
    everyMin: 'كل دقيقة',
    everyNMin: (n) => `كل ${n} دقائق`,
    everyNHour: (n) => `كل ${n} ساعة عند الدقيقة 00`,
    daily: 'يومياً',
    weekdays: 'أيام العمل (الإثنين–الجمعة)',
    weekends: 'عطلة نهاية الأسبوع (السبت–الأحد)',
    domDow: (dom, dow) => `يوم الشهر "${dom}"، يوم الأسبوع "${dow}"`,
    atTime: (hh, mm) => `الساعة ${hh}:${mm}`,
    minHour: (min, hour) => `الدقيقة "${min}"، الساعة "${hour}"`,
    month: (mon) => `، الشهر "${mon}"`,
    runSummary: (day, time, mon) => `التشغيل: ${day} ${time}${mon}`,
  },
  zh: {
    needFive: '请输入包含 5 个字段的 Cron 表达式',
    everyMin: '每分钟执行',
    everyNMin: (n) => `每 ${n} 分钟执行`,
    everyNHour: (n) => `每 ${n} 小时整点（00 分）执行`,
    daily: '每天',
    weekdays: '工作日（周一至周五）',
    weekends: '周末（周六、周日）',
    domDow: (dom, dow) => `日期“${dom}”、星期“${dow}”`,
    atTime: (hh, mm) => `在 ${hh}:${mm}`,
    minHour: (min, hour) => `分钟“${min}”、小时“${hour}”`,
    month: (mon) => `，月份“${mon}”`,
    runSummary: (day, time, mon) => `运行计划：${day} ${time}${mon}`,
  },
  fr: {
    needFive: 'Saisissez une expression Cron à 5 champs',
    everyMin: 'Chaque minute',
    everyNMin: (n) => `Toutes les ${n} minutes`,
    everyNHour: (n) => `Toutes les ${n} heure(s) à 00 min`,
    daily: 'tous les jours',
    weekdays: 'en semaine (Lun–Ven)',
    weekends: 'le week-end (Sam–Dim)',
    domDow: (dom, dow) => `jour du mois « ${dom} », jour « ${dow} »`,
    atTime: (hh, mm) => `à ${hh}:${mm}`,
    minHour: (min, hour) => `minute « ${min} », heure « ${hour} »`,
    month: (mon) => `, mois « ${mon} »`,
    runSummary: (day, time, mon) => `Exécution ${day} ${time}${mon}`,
  },
};

function parseCronField(field: string, min: number, max: number): Set<number> | null {
  const result = new Set<number>();
  const parts = field.split(',');

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) return null;

    if (trimmed === '*') {
      for (let i = min; i <= max; i++) result.add(i);
      continue;
    }

    const stepMatch = trimmed.match(/^(\*|(\d+)-(\d+))\/(\d+)$/);
    if (stepMatch) {
      const step = Number(stepMatch[4]);
      if (step <= 0) return null;
      const start = stepMatch[1] === '*' ? min : Number(stepMatch[2]);
      const end = stepMatch[1] === '*' ? max : Number(stepMatch[3]);
      if (start < min || end > max || start > end) return null;
      for (let i = start; i <= end; i += step) result.add(i);
      continue;
    }

    const rangeMatch = trimmed.match(/^(\d+)-(\d+)$/);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start < min || end > max || start > end) return null;
      for (let i = start; i <= end; i++) result.add(i);
      continue;
    }

    if (/^\d+$/.test(trimmed)) {
      const val = Number(trimmed);
      if (val < min || val > max) return null;
      result.add(val);
      continue;
    }

    return null;
  }

  return result.size > 0 ? result : null;
}

function getNextRuns(expr: string, count = 5): { runs: Date[]; error: string | null } {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return { runs: [], error: 'Ожидается 5 полей: минута, час, день месяца, месяц, день недели.' };
  }

  const mins = parseCronField(parts[0], 0, 59);
  const hours = parseCronField(parts[1], 0, 23);
  const doms = parseCronField(parts[2], 1, 31);
  const months = parseCronField(parts[3], 1, 12);
  const dows = parseCronField(parts[4], 0, 6);

  if (!mins || !hours || !doms || !months || !dows) {
    return { runs: [], error: 'Некорректный синтаксис одного из полей (проверьте диапазоны).' };
  }

  const domWild = parts[2] === '*';
  const dowWild = parts[4] === '*';

  const runs: Date[] = [];
  const cursor = new Date();
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);

  const maxIterations = 60 * 24 * 366; // up to 1 year forward
  for (let i = 0; i < maxIterations && runs.length < count; i++) {
    const m = cursor.getMonth() + 1;
    const d = cursor.getDate();
    const w = cursor.getDay();
    const h = cursor.getHours();
    const min = cursor.getMinutes();

    const dayMatch =
      domWild && dowWild
        ? true
        : domWild
          ? dows.has(w)
          : dowWild
            ? doms.has(d)
            : doms.has(d) || dows.has(w);

    if (months.has(m) && dayMatch && hours.has(h) && mins.has(min)) {
      runs.push(new Date(cursor.getTime()));
    }
    cursor.setMinutes(cursor.getMinutes() + 1);
  }

  return { runs, error: null };
}

function describeCron(expr: string, lang: Lang): string {
  const c = CRON_I18N[lang];
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return c.needFive;
  const [min, hour, dom, mon, dow] = parts;

  if (expr.trim() === '* * * * *') return c.everyMin;
  if (min.startsWith('*/') && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    return c.everyNMin(min.slice(2));
  }
  if (min === '0' && hour.startsWith('*/') && dom === '*' && mon === '*' && dow === '*') {
    return c.everyNHour(hour.slice(2));
  }

  const timeStr =
    /^\d+$/.test(hour) && /^\d+$/.test(min)
      ? c.atTime(hour.padStart(2, '0'), min.padStart(2, '0'))
      : c.minHour(min, hour);

  const dayDesc =
    dom === '*' && dow === '*'
      ? c.daily
      : dow === '1-5' && dom === '*'
        ? c.weekdays
        : dow === '0,6' && dom === '*'
          ? c.weekends
          : c.domDow(dom, dow);

  const monDesc = mon === '*' ? '' : c.month(mon);
  return c.runSummary(dayDesc, timeStr, monDesc);
}

const PRESETS: { label: string; expr: string }[] = [
  { label: 'Каждые 5 мин', expr: '*/5 * * * *' },
  { label: 'Каждый час', expr: '0 * * * *' },
  { label: 'Ежедневно 09:00', expr: '0 9 * * *' },
  { label: 'Будни 10:30', expr: '30 10 * * 1-5' },
  { label: '1-го числа в 00:00', expr: '0 0 1 * *' },
];

export const CronBuilderTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [expr, setExpr] = useState('*/15 9-18 * * 1-5');
  const [copied, setCopied] = useState(false);

  const fields = expr.trim().split(/\s+/);
  const { runs, error } = useMemo(() => getNextRuns(expr, 5), [expr]);
  const summary = useMemo(() => describeCron(expr, lang), [expr, lang]);

  const updateField = (idx: number, val: string) => {
    const next = [...fields];
    while (next.length < 5) next.push('*');
    next[idx] = val || '*';
    setExpr(next.slice(0, 5).join(' '));
  };

  const handleCopy = async () => {
    if (await copyToClipboard(expr.trim())) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  };

  const fieldLabels = [
    ['Минута', '0–59'],
    ['Час', '0–23'],
    ['День месяца', '1–31'],
    ['Месяц', '1–12'],
    ['День недели', '0–6 (Вс=0)'],
  ];

  return (
    <div className="space-y-6">
      <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.expr}
              type="button"
              onClick={() => setExpr(p.expr)}
              className={`px-3 min-h-[38px] text-xs font-medium rounded-lg border transition-colors ${
                expr.trim() === p.expr
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
              }`}
            >
              {tx(p.label)}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            className="flex-1 min-h-[48px] px-4 font-mono text-lg sm:text-xl font-semibold tracking-wider bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-2 px-5 min-h-[48px] text-xs font-medium text-white bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 rounded-xl hover:opacity-90 transition-opacity shrink-0"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            {copied ? tx('Скопировано') : tx('Копировать')}
          </button>
        </div>

        <p className="text-sm font-medium text-[#2563EB] dark:text-[#60A5FA]">{summary}</p>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {fieldLabels.map(([name, range], idx) => (
            <div key={name} className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {tx(name)}
              </label>
              <input
                type="text"
                value={fields[idx] ?? '*'}
                onChange={(e) => updateField(idx, e.target.value)}
                className="w-full min-h-[42px] px-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
              <span className="block text-[11px] font-mono text-zinc-400">{tx(range)}</span>
            </div>
          ))}
        </div>
      </div>

      {error ? (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      ) : (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-3">
          <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {tx('Ближайшие 5 запусков (локальное время)')}
          </h3>
          {runs.length === 0 ? (
            <p className="text-xs text-zinc-500">{tx('Запусков в ближайший год не найдено.')}</p>
          ) : (
            <div className="divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
              {runs.map((d, i) => (
                <div
                  key={d.getTime()}
                  className="py-2.5 flex items-center justify-between gap-4 text-xs"
                >
                  <span className="font-mono text-zinc-400 tabular-nums">#{i + 1}</span>
                  <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">
                    {d.toLocaleString(LOCALE_MAP[lang], {
                      weekday: 'short',
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
