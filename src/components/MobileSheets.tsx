import React, { useEffect } from 'react';
import { ChevronRight, Clock, Globe, Moon, Sun, Trash2, X } from 'lucide-react';
import { getToolFormats, getToolText, ToolDefinition, ToolId, TOOLS } from '../types/tools';
import { Lang, LANGUAGES } from '../utils/i18n';
import { useLang } from '../utils/langContext';

interface MobileRecentSheetProps {
  open: boolean;
  onClose: () => void;
  recentTools: ToolDefinition[];
  onSelectTool: (id: ToolId) => void;
  onOpenServices: () => void;
  onClearHistory: () => void;
  toolIcons: Record<ToolId, React.FC<{ className?: string }>>;
}

export const MobileRecentSheet: React.FC<MobileRecentSheetProps> = ({
  open,
  onClose,
  recentTools,
  onSelectTool,
  onOpenServices,
  onClearHistory,
  toolIcons,
}) => {
  const { lang, t } = useLang();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 md:hidden flex items-end bg-zinc-950/40 dark:bg-black/65"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('recentTitle')}
    >
      <div
        className="w-full bg-white dark:bg-[#18181B] border-t border-zinc-200 dark:border-zinc-800 rounded-t-2xl pb-safe max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mt-3 mb-1 shrink-0" />

        <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {t('recentTitle')}
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {recentTools.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 px-2.5 min-h-[40px] text-xs font-medium text-zinc-500 hover:text-red-600 rounded-md"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('clear')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-md"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-4 space-y-2 pb-6">
          {recentTools.length === 0 ? (
            <div className="py-8 text-center space-y-4">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {t('recentEmpty')}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenServices();
                }}
                className="px-5 min-h-[44px] text-xs font-medium text-white bg-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
              >
                {t('openServices')} ({TOOLS.length})
              </button>
            </div>
          ) : (
            recentTools.map((tool) => {
              const ToolIcon = toolIcons[tool.id];
              const loc = getToolText(tool, lang);
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    onSelectTool(tool.id);
                    onClose();
                  }}
                  className="w-full p-3.5 min-h-[54px] bg-zinc-50 dark:bg-[#111113] hover:bg-zinc-100 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg flex items-center justify-between gap-3 text-left transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ToolIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                        {loc.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {loc.categoryLabel} · <span className="font-mono">{getToolFormats(tool, lang)}</span>
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

interface MobileSettingsSheetProps {
  open: boolean;
  onClose: () => void;
  dark: boolean;
  onToggleDark: (val: boolean) => void;
  showRecentBar: boolean;
  onToggleShowRecentBar: (val: boolean) => void;
  recentCount: number;
  onClearHistory: () => void;
  lang: Lang;
  onSelectLang: (lang: Lang) => void;
}

export const MobileSettingsSheet: React.FC<MobileSettingsSheetProps> = ({
  open,
  onClose,
  dark,
  onToggleDark,
  showRecentBar,
  onToggleShowRecentBar,
  recentCount,
  onClearHistory,
  lang,
  onSelectLang,
}) => {
  const { t } = useLang();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 md:hidden flex items-end bg-zinc-950/40 dark:bg-black/65"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${t('brand')} — ${t('settings')}`}
    >
      <div
        className="w-full bg-white dark:bg-[#18181B] border-t border-zinc-200 dark:border-zinc-800 rounded-t-2xl pb-safe max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mt-3 mb-1" />

        <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
            {t('settings')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 pb-8">
          {/* Language Selection */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              {t('languageLabel')}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onSelectLang(l.code)}
                  className={`min-h-[40px] px-2.5 flex items-center justify-center gap-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    lang === l.code
                      ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 border-transparent font-semibold'
                      : 'bg-zinc-50 dark:bg-[#111113] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                  }`}
                >
                  <span>{l.flag}</span>
                  <span className="truncate">{l.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <span className="block text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {t('themeLabel')}
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-100 dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-lg">
              <button
                type="button"
                onClick={() => onToggleDark(false)}
                className={`min-h-[40px] flex items-center justify-center gap-2 text-xs font-medium rounded-md transition-colors ${
                  !dark
                    ? 'bg-white text-zinc-950 border border-zinc-200'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <Sun className="w-4 h-4" />
                {t('lightTheme')}
              </button>
              <button
                type="button"
                onClick={() => onToggleDark(true)}
                className={`min-h-[40px] flex items-center justify-center gap-2 text-xs font-medium rounded-md transition-colors ${
                  dark
                    ? 'bg-zinc-800 text-zinc-50 border border-zinc-700'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <Moon className="w-4 h-4" />
                {t('darkTheme')}
              </button>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
              <span className="text-sm text-zinc-800 dark:text-zinc-200">
                {t('showRecentBarLabel')}
              </span>
              <input
                type="checkbox"
                checked={showRecentBar}
                onChange={(e) => onToggleShowRecentBar(e.target.checked)}
                className="w-5 h-5 accent-[#EA580C] rounded"
              />
            </label>

            <button
              type="button"
              disabled={recentCount === 0}
              onClick={onClearHistory}
              className="w-full min-h-[44px] px-4 flex items-center justify-between text-xs font-medium bg-zinc-50 dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 rounded-lg disabled:opacity-45"
            >
              <span>{t('clearHistoryLabel')}</span>
              <span className="font-mono text-zinc-500 tabular-nums">{recentCount}</span>
            </button>
          </div>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 pt-1">
            {t('brand')} · {TOOLS.length} {t('toolsCount')} · {t('footerNotice')}
          </p>
        </div>
      </div>
    </div>
  );
};
