import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Eye,
  EyeOff,
  Globe,
  Laptop,
  Lock,
  RefreshCw,
  Search,
  Smartphone,
  Tablet,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  fetchProtectedStats,
  fetchStatsAuthMode,
  PublicStatsData,
  setupStatsPasscode,
  StatsAuthMode,
  unlockStatsPasscode,
} from '../utils/analyticsClient';
import { getToolText, ToolCategory, ToolId, TOOLS } from '../types/tools';
import { useLang } from '../utils/langContext';

interface StatsPageProps {
  onBackHome: () => void;
  onOpenTool: (id: ToolId) => void;
  toolIcons: Record<ToolId, React.FC<{ className?: string }>>;
}

type SeriesPeriod = 'day' | 'month' | 'year';

const CATEGORY_TEXT_CLASS: Record<ToolCategory, string> = {
  images: 'text-[#3A3A44] dark:text-[#9A9AA4]',
  video: 'text-[#4A6E16] dark:text-[#B8F25C]',
  audio: 'text-[#3A3A44] dark:text-[#9A9AA4]',
  pdf: 'text-[#3A3A44] dark:text-[#9A9AA4]',
  office: 'text-[#3A3A44] dark:text-[#9A9AA4]',
  business: 'text-[#3A3A44] dark:text-[#9A9AA4]',
  text: 'text-[#3A3A44] dark:text-[#9A9AA4]',
  security: 'text-[#4A6E16] dark:text-[#B8F25C]',
  dev: 'text-[#4A6E16] dark:text-[#B8F25C]',
  design: 'text-[#3A3A44] dark:text-[#9A9AA4]',
};

const CATEGORY_DOT_CLASS: Record<ToolCategory, string> = {
  images: 'bg-[#141813] dark:bg-[#B8F25C]',
  video: 'bg-[#141813] dark:bg-[#B8F25C]',
  audio: 'bg-[#141813] dark:bg-[#B8F25C]',
  pdf: 'bg-[#141813] dark:bg-[#B8F25C]',
  office: 'bg-[#141813] dark:bg-[#B8F25C]',
  business: 'bg-[#141813] dark:bg-[#B8F25C]',
  text: 'bg-[#141813] dark:bg-[#B8F25C]',
  security: 'bg-[#141813] dark:bg-[#B8F25C]',
  dev: 'bg-[#141813] dark:bg-[#B8F25C]',
  design: 'bg-[#141813] dark:bg-[#B8F25C]',
};

export const StatsPage: React.FC<StatsPageProps> = ({
  onBackHome,
  onOpenTool,
  toolIcons,
}) => {
  const { lang, tx } = useLang();
  const [authMode, setAuthMode] = useState<StatsAuthMode | null>(null);
  const [token, setToken] = useState<string>('');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [stats, setStats] = useState<PublicStatsData | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [period, setPeriod] = useState<SeriesPeriod>('day');
  const [toolFilter, setToolFilter] = useState('');

  const locale = useMemo(() => {
    switch (lang) {
      case 'en':
        return 'en-US';
      case 'ja':
        return 'ja-JP';
      case 'ko':
        return 'ko-KR';
      case 'ar':
        return 'ar-EG';
      case 'zh':
        return 'zh-CN';
      case 'fr':
        return 'fr-FR';
      default:
        return 'ru-RU';
    }
  }, [lang]);

  const fmt = (n: number | undefined | null) =>
    typeof n === 'number' ? new Intl.NumberFormat(locale).format(n) : '—';

  const loadMode = async () => {
    const mode = await fetchStatsAuthMode();
    if (!mode) {
      setAuthError(tx('Сервер аналитики недоступен.'));
      return;
    }
    setAuthMode(mode);
  };

  useEffect(() => {
    void loadMode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadProtectedStats = async (sessionToken: string) => {
    setLoadingStats(true);
    try {
      const res = await fetchProtectedStats(sessionToken);
      if (res.status === 401) {
        setToken('');
        setStats(null);
        setAuthError(tx('Сессия истекла. Введите пароль снова.'));
        return;
      }
      if (res.data) {
        setStats(res.data);
      }
    } finally {
      setLoadingStats(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (authMode === 'setup-required') {
      if (passcode.trim().length < 4) {
        setAuthError(tx('Минимум 4 символа для пароля.'));
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError(tx('Пароли не совпадают.'));
        return;
      }
      setSubmitting(true);
      try {
        const res = await setupStatsPasscode(passcode.trim());
        if (!res.ok || !res.token) {
          setAuthError(tx('Не удалось сохранить пароль.'));
          await loadMode();
          return;
        }
        setToken(res.token);
        setPasscode('');
        setConfirmPasscode('');
        setAuthMode('claimed-passcode');
        await loadProtectedStats(res.token);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!passcode.trim()) {
      setAuthError(tx('Введите пароль.'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await unlockStatsPasscode(passcode.trim());
      if (!res.ok || !res.token) {
        if (res.status === 409) {
          await loadMode();
        }
        setAuthError(tx('Неверный пароль доступа.'));
        return;
      }
      setToken(res.token);
      setPasscode('');
      await loadProtectedStats(res.token);
    } finally {
      setSubmitting(false);
    }
  };

  const seriesItems = useMemo(() => {
    if (!stats) return [];
    if (period === 'day') {
      return stats.dailySeries.slice(-14).map((item) => ({
        key: item.date,
        label: item.date.slice(5),
        visitors: item.visitors,
        views: item.views,
      }));
    }
    if (period === 'month') {
      return stats.monthlySeries.slice(-12).map((item) => ({
        key: item.month,
        label: item.month.slice(2),
        visitors: item.visitors,
        views: item.views,
      }));
    }
    return stats.yearlySeries.map((item) => ({
      key: item.year,
      label: item.year,
      visitors: item.visitors,
      views: item.views,
    }));
  }, [stats, period]);

  const maxVisitorsInSeries = useMemo(() => {
    const maxVal = seriesItems.reduce((acc, item) => Math.max(acc, item.visitors), 0);
    return maxVal > 0 ? maxVal : 1;
  }, [seriesItems]);

  const rankedTools = useMemo(() => {
    if (!stats) return [];
    const q = toolFilter.trim().toLowerCase();
    return stats.topTools
      .map((entry) => {
        const def = TOOLS.find((t) => t.id === entry.toolId);
        if (!def) return null;
        const loc = getToolText(def, lang);
        if (
          q &&
          !loc.title.toLowerCase().includes(q) &&
          !loc.shortTitle.toLowerCase().includes(q) &&
          !def.id.toLowerCase().includes(q)
        ) {
          return null;
        }
        return { def, loc, ...entry };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [stats, toolFilter, lang]);

  const maxToolTotal = useMemo(() => {
    const maxVal = rankedTools.reduce((acc, item) => Math.max(acc, item.total), 0);
    return maxVal > 0 ? maxVal : 1;
  }, [rankedTools]);

  const langEntries = useMemo(() => {
    if (!stats) return [];
    const total = Object.values(stats.languages).reduce((sum, n) => sum + n, 0) || 1;
    return Object.entries(stats.languages)
      .sort((a, b) => b[1] - a[1])
      .map(([code, count]) => ({
        code: code.toUpperCase(),
        count,
        percent: Math.round((count / total) * 100),
      }));
  }, [stats]);

  if (!token) {
    return (
      <div className="max-w-md mx-auto py-8 sm:py-12 space-y-4 animate-panel-in">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] transition-colors duration-150"
        >
          <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
          <span>{tx('Вернуться на сайт')}</span>
        </button>

        <div className="border border-[#131316]/10 dark:border-white/10 rounded-[22px] bg-[#F5F5F7] dark:bg-[#161718] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#131316]/8 dark:border-white/8 bg-white dark:bg-[#1F211F] flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-[#B8F25C]/25 dark:bg-[#B8F25C]/15 text-[#4A6E16] dark:text-[#B8F25C] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </span>
            <div>
              <h1 className="font-display text-sm font-bold text-[#131316] dark:text-[#F5F5F7]">
                {authMode === 'setup-required'
                  ? tx('Установка пароля статистики')
                  : tx('Закрытая статистика сайта')}
              </h1>
              <p className="text-[11px] text-[#3A3A44] dark:text-[#9A9AA4]">
                {authMode === 'setup-required'
                  ? tx('Задайте пароль для открытия статистики')
                  : tx('Введите пароль для просмотра аналитики')}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="stats-passcode-input"
                className="block text-xs font-medium text-[#131316] dark:text-[#F5F5F7]"
              >
                {tx('Пароль доступа')}
              </label>
              <div className="relative">
                <input
                  id="stats-passcode-input"
                  type={showPasscode ? 'text' : 'password'}
                  autoFocus
                  autoComplete="current-password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 ps-3 pe-10 text-sm bg-white dark:bg-[#0E0F0E] border border-[#131316]/10 dark:border-white/12 rounded-[12px] focus:outline-none focus:border-[#131316]/40 dark:focus:border-[#B8F25C] text-[#131316] dark:text-[#F5F5F7]"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((v) => !v)}
                  aria-label={showPasscode ? tx('Скрыть пароль') : tx('Показать пароль')}
                  className="absolute end-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7]"
                >
                  {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authMode === 'setup-required' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="stats-passcode-confirm"
                  className="block text-xs font-medium text-[#131316] dark:text-[#F5F5F7]"
                >
                  {tx('Повторите пароль')}
                </label>
                <input
                  id="stats-passcode-confirm"
                  type={showPasscode ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 px-3 text-sm bg-white dark:bg-[#0E0F0E] border border-[#131316]/10 dark:border-white/12 rounded-[12px] focus:outline-none focus:border-[#131316]/40 dark:focus:border-[#B8F25C] text-[#131316] dark:text-[#F5F5F7]"
                />
              </div>
            )}

            {authError && (
              <p className="text-xs text-[#C81E3A] dark:text-[#F43F5E] bg-[#FDF0F2] dark:bg-[#2B1218] border border-[#C81E3A]/20 rounded-[12px] px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || authMode === null}
              className="w-full h-10 text-xs font-semibold luma-btn-dark rounded-[12px] disabled:opacity-50"
            >
              {submitting
                ? tx('Проверка...')
                : authMode === 'setup-required'
                ? tx('Сохранить и открыть статистику')
                : tx('Открыть статистику')}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-panel-in">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-3 h-8.5 text-xs font-medium rounded-[10px] border border-[#131316]/10 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] transition-colors duration-150"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            <span>{tx('Вернуться на сайт')}</span>
          </button>

          <div className="min-w-0">
            <h1 className="font-display text-base sm:text-lg font-bold text-[#131316] dark:text-[#F5F5F7] truncate">
              {tx('Статистика посещаемости')}
            </h1>
            <p className="text-[11px] text-[#3A3A44] dark:text-[#9A9AA4] truncate">
              {tx('Аналитика посещаемости, устройств и популярных инструментов')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadProtectedStats(token)}
            disabled={loadingStats}
            className="inline-flex items-center gap-1.5 px-3 h-8.5 text-xs font-medium rounded-[10px] border border-[#131316]/10 dark:border-white/10 bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#272A27] transition-colors duration-150 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingStats ? 'animate-spin' : ''}`} />
            <span>{tx('Обновить')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setToken('');
              setStats(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 h-8.5 text-xs font-medium rounded-[10px] border border-[#131316]/10 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#C81E3A] dark:hover:text-[#F43F5E] transition-colors duration-150"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{tx('Заблокировать')}</span>
          </button>
        </div>
      </div>

      {stats?.storageMode === 'ephemeral-tmp' && (
        <p className="text-xs text-[#92400E] dark:text-[#FBBF24] bg-[#FEF9EC] dark:bg-[#231C0D] border border-[#F5E0A8] dark:border-[#423415] rounded-[16px] px-4 py-3">
          {tx(
            'На Vercel без базы данных статистика сбрасывается при перезапуске функций. Добавьте Upstash Redis / Vercel KV (переменные KV_REST_API_URL и KV_REST_API_TOKEN) в настройках проекта Vercel.'
          )}
        </p>
      )}

      {/* 5 Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-[#131316]/8 dark:border-white/8 rounded-[20px] bg-[#F5F5F7] dark:bg-[#161718] divide-y sm:divide-y-0 sm:divide-x divide-[#131316]/8 dark:divide-white/8 overflow-hidden">
        <div className="p-4 space-y-1 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-[11px] text-[#3A3A44] dark:text-[#9A9AA4]">
            <span>{tx('Сейчас на сайте')}</span>
            <Activity className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#4A6E16] dark:text-[#B8F25C] tabular-nums">
            {stats ? fmt(stats.onlineNow) : '—'}
          </p>
        </div>

        <div className="p-4 space-y-1">
          <span className="block text-[11px] text-[#3A3A44] dark:text-[#9A9AA4]">
            {tx('Посетители сегодня')}
          </span>
          <p className="font-mono text-2xl font-bold text-[#131316] dark:text-[#F5F5F7] tabular-nums">
            {stats ? fmt(stats.summary.todayVisitors) : '—'}
          </p>
          <p className="font-mono text-[10px] text-[#52525E] tabular-nums">
            {stats ? `${fmt(stats.summary.todayViews)} ${tx('просмотров')}` : ''}
          </p>
        </div>

        <div className="p-4 space-y-1">
          <span className="block text-[11px] text-[#3A3A44] dark:text-[#9A9AA4]">
            {tx('За этот месяц')}
          </span>
          <p className="font-mono text-2xl font-bold text-[#131316] dark:text-[#F5F5F7] tabular-nums">
            {stats ? fmt(stats.summary.monthVisitors) : '—'}
          </p>
          <p className="font-mono text-[10px] text-[#52525E] tabular-nums">
            {stats ? `${fmt(stats.summary.monthViews)} ${tx('просмотров')}` : ''}
          </p>
        </div>

        <div className="p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[#3A3A44] dark:text-[#9A9AA4]">
            <span>{tx('Всего людей')}</span>
            <Users className="w-3.5 h-3.5 text-[#52525E]" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#131316] dark:text-[#F5F5F7] tabular-nums">
            {stats ? fmt(stats.summary.totalVisitors) : '—'}
          </p>
          <p className="font-mono text-[10px] text-[#52525E] tabular-nums">
            {stats ? `${fmt(stats.summary.yearVisitors)} / ${tx('Год').toLowerCase()}` : ''}
          </p>
        </div>

        <div className="p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[#3A3A44] dark:text-[#9A9AA4]">
            <span>{tx('Запусков')}</span>
            <TrendingUp className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
          </div>
          <p className="font-mono text-2xl font-bold text-[#131316] dark:text-[#F5F5F7] tabular-nums">
            {stats ? fmt(stats.summary.totalToolUses) : '—'}
          </p>
          <p className="font-mono text-[10px] text-[#52525E] truncate">
            {tx('запусков инструментов')}
          </p>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Chart & Languages (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="border border-[#131316]/8 dark:border-white/8 rounded-[20px] bg-[#F5F5F7] dark:bg-[#161718] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-semibold text-[#131316] dark:text-[#F5F5F7]">
                    {tx('Динамика посещаемости')}
                  </h2>
                  <p className="text-[11px] text-[#3A3A44] dark:text-[#9A9AA4]">
                    {tx('Уникальные посетители и просмотры по выбранному периоду')}
                  </p>
                </div>

                <div className="inline-flex p-0.5 bg-[#ECECEF] dark:bg-[#0E0F0E] border border-[#131316]/8 dark:border-white/8 rounded-[10px]">
                  {(
                    [
                      { id: 'day', label: tx('День') },
                      { id: 'month', label: tx('Месяц') },
                      { id: 'year', label: tx('Год') },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPeriod(tab.id)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-[8px] transition-colors duration-150 ${
                        period === tab.id
                          ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                          : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border border-[#131316]/8 dark:border-white/8 rounded-[14px] bg-white dark:bg-[#0E0F0E] p-3">
                <div className="h-44 flex items-end gap-1.5 sm:gap-2">
                  {seriesItems.map((item) => {
                    const heightPct =
                      item.visitors > 0
                        ? Math.max(8, Math.round((item.visitors / maxVisitorsInSeries) * 100))
                        : 4;
                    return (
                      <div
                        key={item.key}
                        className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1 group"
                        title={`${item.key}: ${fmt(item.visitors)} / ${fmt(item.views)} ${tx('просмотров')}`}
                      >
                        <span className="font-mono text-[9px] text-[#3A3A44] dark:text-[#9A9AA4] tabular-nums opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                          {item.visitors}
                        </span>
                        <div className="w-full flex-1 flex items-end">
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full rounded-t-md transition-colors duration-150 ${
                              item.visitors > 0
                                ? 'bg-[#141813] dark:bg-[#B8F25C] group-hover:bg-[#4A6E16] dark:group-hover:bg-[#CAFA7A]'
                                : 'bg-[#ECECEF] dark:bg-[#1F211F]'
                            }`}
                          />
                        </div>
                        <span className="font-mono text-[9px] text-[#52525E] dark:text-[#71717A] truncate max-w-full">
                          {item.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Devices + Languages */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-[#131316]/8 dark:border-white/8 rounded-[20px] bg-[#F5F5F7] dark:bg-[#161718] p-4 sm:p-5 space-y-3">
                <h2 className="text-xs font-semibold text-[#131316] dark:text-[#F5F5F7]">
                  {tx('Устройства посетителей')}
                </h2>

                <div className="h-2 w-full rounded-full overflow-hidden flex bg-[#ECECEF] dark:bg-[#222422]">
                  <div
                    style={{ width: `${stats.devices.desktop.percent}%` }}
                    className="bg-[#141813] dark:bg-[#B8F25C]"
                  />
                  <div
                    style={{ width: `${stats.devices.mobile.percent}%` }}
                    className="bg-[#5F5F6A] dark:bg-[#71717A]"
                  />
                  <div
                    style={{ width: `${stats.devices.tablet.percent}%` }}
                    className="bg-[#C4C4CC] dark:bg-[#3A3D3A]"
                  />
                </div>

                <div className="space-y-2">
                  {(
                    [
                      {
                        key: 'desktop',
                        label: tx('ПК / Ноутбук'),
                        icon: Laptop,
                        dot: 'bg-[#141813] dark:bg-[#B8F25C]',
                        data: stats.devices.desktop,
                      },
                      {
                        key: 'mobile',
                        label: tx('Смартфон'),
                        icon: Smartphone,
                        dot: 'bg-[#5F5F6A] dark:bg-[#71717A]',
                        data: stats.devices.mobile,
                      },
                      {
                        key: 'tablet',
                        label: tx('Планшет'),
                        icon: Tablet,
                        dot: 'bg-[#C4C4CC] dark:bg-[#3A3D3A]',
                        data: stats.devices.tablet,
                      },
                    ] as const
                  ).map((d) => {
                    const DIcon = d.icon;
                    return (
                      <div key={d.key} className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-2 min-w-0 text-[#3A3A44] dark:text-[#9A9AA4]">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${d.dot}`} />
                          <DIcon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{d.label}</span>
                        </span>
                        <span className="font-mono font-semibold text-[#131316] dark:text-[#F5F5F7] tabular-nums shrink-0">
                          {d.data.percent}% ({fmt(d.data.visitors)})
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border border-[#131316]/8 dark:border-white/8 rounded-[20px] bg-[#F5F5F7] dark:bg-[#161718] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold text-[#131316] dark:text-[#F5F5F7]">
                    {tx('Языки аудитории')}
                  </h2>
                  <Globe className="w-3.5 h-3.5 text-[#52525E]" />
                </div>

                {langEntries.length === 0 ? (
                  <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4]">—</p>
                ) : (
                  <div className="space-y-2">
                    {langEntries.map((item) => (
                      <div key={item.code} className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#131316] dark:text-[#F5F5F7]">
                          {item.code}
                        </span>
                        <span className="font-mono text-[#3A3A44] dark:text-[#9A9AA4] tabular-nums">
                          {item.percent}% ({fmt(item.count)})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Popular Tools (5 cols) */}
          <div className="lg:col-span-5 border border-[#131316]/8 dark:border-white/8 rounded-[20px] bg-[#F5F5F7] dark:bg-[#161718] p-4 sm:p-5 space-y-3">
            <div className="space-y-2">
              <h2 className="text-xs font-semibold text-[#131316] dark:text-[#F5F5F7]">
                {tx('Самые популярные инструменты')}
              </h2>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#52525E] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={toolFilter}
                  onChange={(e) => setToolFilter(e.target.value)}
                  placeholder={tx('Поиск по инструментам...')}
                  className="w-full h-8.5 ps-8 pe-3 text-xs bg-white dark:bg-[#0E0F0E] border border-[#131316]/10 dark:border-white/10 rounded-[10px] focus:outline-none focus:border-[#131316]/40 dark:focus:border-[#B8F25C]"
                />
              </div>
            </div>

            {rankedTools.length === 0 ? (
              <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] py-4">
                {tx(
                  'Пока нет данных об открытиях инструментов. Откройте любой сервис на сайте — он сразу появится в рейтинге.'
                )}
              </p>
            ) : (
              <div className="divide-y divide-[#131316]/8 dark:divide-white/8 border border-[#131316]/8 dark:border-white/8 rounded-[14px] overflow-hidden">
                {rankedTools.map((entry, idx) => {
                  const ToolIcon = toolIcons[entry.def.id];
                  const barWidth = Math.max(8, Math.round((entry.total / maxToolTotal) * 100));
                  return (
                    <button
                      key={entry.def.id}
                      type="button"
                      onClick={() => onOpenTool(entry.def.id)}
                      className="group w-full px-3 py-2.5 bg-white dark:bg-[#0E0F0E] hover:bg-[#ECECEF] dark:hover:bg-[#1F211F] flex items-center justify-between gap-2 text-start transition-colors duration-150"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="font-mono text-[10px] text-[#52525E] w-5 shrink-0 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <ToolIcon
                          className={`w-3.5 h-3.5 shrink-0 ${CATEGORY_TEXT_CLASS[entry.def.category]}`}
                        />
                        <div className="min-w-0 flex-1">
                          <span className="block text-xs font-medium text-[#131316] dark:text-[#F5F5F7] truncate">
                            {entry.loc.shortTitle}
                          </span>
                          <div className="mt-1 h-1 w-full bg-[#ECECEF] dark:bg-[#1F211F] rounded-full overflow-hidden">
                            <div
                              style={{ width: `${barWidth}%` }}
                              className={`h-full ${CATEGORY_DOT_CLASS[entry.def.category]}`}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 text-end">
                        <div>
                          <span className="block font-mono text-xs font-semibold text-[#131316] dark:text-[#F5F5F7] tabular-nums">
                            {fmt(entry.total)}
                          </span>
                          <span className="block font-mono text-[9px] text-[#52525E] tabular-nums">
                            +{fmt(entry.today)} {tx('сегодня')}
                          </span>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#52525E] group-hover:text-[#131316] dark:group-hover:text-[#F5F5F7] transition-colors duration-150" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
