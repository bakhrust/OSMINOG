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
      className="fixed inset-0 z-50 md:hidden flex items-end bg-black/45 dark:bg-black/75"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('recentTitle')}
    >
      <div
        className="w-full bg-white dark:bg-[#121419] border-t border-[#E4E5E9] dark:border-[#22252E] rounded-t-lg pb-safe max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#E4E5E9] dark:bg-[#22252E] rounded-full mx-auto mt-2.5 mb-0.5 shrink-0" />

        <div className="px-4 py-2.5 border-b border-[#E4E5E9] dark:border-[#22252E] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <h2 className="text-sm font-semibold text-[#111215] dark:text-[#EDEDEF]">
              {t('recentTitle')}
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {recentTools.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 px-2.5 h-8 text-xs font-medium text-[#646975] hover:text-red-600 dark:text-[#8E95A4] dark:hover:text-red-400 rounded"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('clear')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="w-9 h-9 flex items-center justify-center text-[#646975] hover:text-[#111215] dark:text-[#8E95A4] dark:hover:text-[#EDEDEF] rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto pb-4">
          {recentTools.length === 0 ? (
            <div className="py-8 px-4 text-center space-y-4">
              <p className="text-xs text-[#646975] dark:text-[#8E95A4]">
                {t('recentEmpty')}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenServices();
                }}
                className="px-4 h-9 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] rounded-md transition-colors"
              >
                {t('openServices')} ({TOOLS.length})
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E4E5E9] dark:divide-[#22252E]">
              {recentTools.map((tool) => {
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
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-start hover:bg-[#F7F7F8] dark:hover:bg-[#171920] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ToolIcon className="w-4 h-4 text-[#646975] dark:text-[#8E95A4] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-[#111215] dark:text-[#EDEDEF] truncate">
                          {loc.title}
                        </p>
                        <p className="text-[11px] text-[#646975] dark:text-[#8E95A4] truncate">
                          {loc.categoryLabel} · <span className="font-mono">{getToolFormats(tool, lang)}</span>
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#9CA3AF] dark:text-[#4B5563] shrink-0" />
                  </button>
                );
              })}
            </div>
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
      className="fixed inset-0 z-50 md:hidden flex items-end bg-black/45 dark:bg-black/75"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${t('brand')} — ${t('settings')}`}
    >
      <div
        className="w-full bg-white dark:bg-[#121419] border-t border-[#E4E5E9] dark:border-[#22252E] rounded-t-lg pb-safe max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#E4E5E9] dark:bg-[#22252E] rounded-full mx-auto mt-2.5 mb-0.5" />

        <div className="px-4 py-2.5 border-b border-[#E4E5E9] dark:border-[#22252E] flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#111215] dark:text-[#EDEDEF]">
            {t('settings')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-9 h-9 flex items-center justify-center text-[#646975] hover:text-[#111215] dark:text-[#8E95A4] dark:hover:text-[#EDEDEF] rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 pb-6">
          <div className="space-y-2">
            <span className="text-[11px] font-medium text-[#646975] dark:text-[#8E95A4] flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              {t('languageLabel')}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onSelectLang(l.code)}
                  className={`h-9 px-2 flex items-center justify-center gap-1.5 text-xs font-medium rounded-md border transition-colors ${
                    lang === l.code
                      ? 'bg-[#1D4ED8] dark:bg-[#2563EB] text-white border-[#1D4ED8] dark:border-[#2563EB]'
                      : 'bg-[#F7F7F8] dark:bg-[#171920] text-[#111215] dark:text-[#EDEDEF] border-[#E4E5E9] dark:border-[#22252E]'
                  }`}
                >
                  <span>{l.flag}</span>
                  <span className="truncate">{l.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#E4E5E9] dark:border-[#22252E]">
            <span className="block text-[11px] font-medium text-[#646975] dark:text-[#8E95A4]">
              {t('themeLabel')}
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFEFF2] dark:bg-[#171920] border border-[#E4E5E9] dark:border-[#22252E] rounded-md">
              <button
                type="button"
                onClick={() => onToggleDark(false)}
                className={`h-8 flex items-center justify-center gap-2 text-xs font-medium rounded transition-colors ${
                  !dark
                    ? 'bg-white text-[#111215] border border-[#E4E5E9]'
                    : 'text-[#646975] dark:text-[#8E95A4]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                {t('lightTheme')}
              </button>
              <button
                type="button"
                onClick={() => onToggleDark(true)}
                className={`h-8 flex items-center justify-center gap-2 text-xs font-medium rounded transition-colors ${
                  dark
                    ? 'bg-[#121419] text-[#EDEDEF] border border-[#22252E]'
                    : 'text-[#646975] dark:text-[#8E95A4]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                {t('darkTheme')}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#E4E5E9] dark:border-[#22252E]">
            <label className="flex items-center justify-between gap-3 h-10 cursor-pointer">
              <span className="text-xs font-medium text-[#111215] dark:text-[#EDEDEF]">
                {t('showRecentBarLabel')}
              </span>
              <input
                type="checkbox"
                checked={showRecentBar}
                onChange={(e) => onToggleShowRecentBar(e.target.checked)}
                className="w-4 h-4 accent-[#1D4ED8] rounded"
              />
            </label>

            <button
              type="button"
              disabled={recentCount === 0}
              onClick={onClearHistory}
              className="w-full h-10 px-3 flex items-center justify-between text-xs font-medium text-[#111215] dark:text-[#EDEDEF] bg-[#F7F7F8] dark:bg-[#171920] border border-[#E4E5E9] dark:border-[#22252E] rounded-md disabled:opacity-45"
            >
              <span>{t('clearHistoryLabel')}</span>
              <span className="font-mono text-[#646975] dark:text-[#8E95A4] tabular-nums">{recentCount}</span>
            </button>
          </div>

          <p className="text-[11px] font-mono text-[#646975] dark:text-[#8E95A4] pt-1">
            {t('brand')} · {TOOLS.length} {t('toolsCount')} · {t('footerNotice')}
          </p>
        </div>
      </div>
    </div>
  );
};
