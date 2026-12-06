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
      className="fixed inset-0 z-50 md:hidden flex items-end bg-[#14161B]/40 dark:bg-[#08090B]/70 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('recentTitle')}
    >
      <div
        className="animate-modal-in w-full bg-[#FCFCFD] dark:bg-[#16181E] border-t border-[#E3E6EC] dark:border-[#262934] rounded-t-[12px] pb-safe max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#E3E6EC] dark:bg-[#262934] rounded-full mx-auto mt-2.5 mb-0.5 shrink-0" />

        <div className="px-4 py-2.5 border-b border-[#E3E6EC] dark:border-[#262934] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <h2 className="text-sm font-semibold text-[#14161B] dark:text-[#ECEEF2]">
              {t('recentTitle')}
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {recentTools.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 px-2.5 h-8 text-xs font-medium text-[#575E6B] hover:text-red-600 dark:text-[#98A0AF] dark:hover:text-red-400 rounded-lg transition-colors duration-150"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('clear')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="w-9 h-9 flex items-center justify-center text-[#575E6B] hover:text-[#14161B] dark:text-[#98A0AF] dark:hover:text-[#ECEEF2] rounded-lg transition-colors duration-150"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto pb-4 thin-scrollbar">
          {recentTools.length === 0 ? (
            <div className="py-8 px-4 text-center space-y-4">
              <p className="text-xs text-[#575E6B] dark:text-[#98A0AF]">
                {t('recentEmpty')}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenServices();
                }}
                className="px-4 h-9 text-xs font-medium text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors duration-150"
              >
                {t('openServices')} ({TOOLS.length})
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E3E6EC] dark:divide-[#262934]">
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
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-start hover:bg-[#F2F4F7] dark:hover:bg-[#1C1F27] transition-colors duration-150"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ToolIcon className="w-4 h-4 text-[#575E6B] dark:text-[#98A0AF] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-[#14161B] dark:text-[#ECEEF2] truncate">
                          {loc.title}
                        </p>
                        <p className="text-[11px] text-[#767E8C] dark:text-[#6C7484] truncate">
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
      className="fixed inset-0 z-50 md:hidden flex items-end bg-[#14161B]/40 dark:bg-[#08090B]/70 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${t('brand')} — ${t('settings')}`}
    >
      <div
        className="animate-modal-in w-full bg-[#FCFCFD] dark:bg-[#16181E] border-t border-[#E3E6EC] dark:border-[#262934] rounded-t-[12px] pb-safe max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#E3E6EC] dark:bg-[#262934] rounded-full mx-auto mt-2.5 mb-0.5" />

        <div className="px-4 py-2.5 border-b border-[#E3E6EC] dark:border-[#262934] flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#14161B] dark:text-[#ECEEF2]">
            {t('settings')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-9 h-9 flex items-center justify-center text-[#575E6B] hover:text-[#14161B] dark:text-[#98A0AF] dark:hover:text-[#ECEEF2] rounded-lg transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 pb-6">
          <div className="space-y-2">
            <span className="text-[11px] font-medium text-[#575E6B] dark:text-[#98A0AF] flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              {t('languageLabel')}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onSelectLang(l.code)}
                  className={`h-9 px-2 flex items-center justify-center gap-1.5 text-xs font-medium rounded-lg border transition-colors duration-150 ${
                    lang === l.code
                      ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-[#FCFCFD] border-[#1D4ED8] dark:border-[#3B82F6]'
                      : 'bg-[#EFF1F5] dark:bg-[#1D2028] text-[#14161B] dark:text-[#ECEEF2] border-[#E3E6EC] dark:border-[#262934]'
                  }`}
                >
                  <span>{l.flag}</span>
                  <span className="truncate">{l.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#E3E6EC] dark:border-[#262934]">
            <span className="block text-[11px] font-medium text-[#575E6B] dark:text-[#98A0AF]">
              {t('themeLabel')}
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFF1F5] dark:bg-[#1D2028] border border-[#E3E6EC] dark:border-[#262934] rounded-lg">
              <button
                type="button"
                onClick={() => onToggleDark(false)}
                className={`h-8 flex items-center justify-center gap-2 text-xs font-medium rounded-md transition-colors duration-150 ${
                  !dark
                    ? 'bg-[#FCFCFD] text-[#14161B] border border-[#E3E6EC]'
                    : 'text-[#575E6B] dark:text-[#98A0AF]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                {t('lightTheme')}
              </button>
              <button
                type="button"
                onClick={() => onToggleDark(true)}
                className={`h-8 flex items-center justify-center gap-2 text-xs font-medium rounded-md transition-colors duration-150 ${
                  dark
                    ? 'bg-[#16181E] text-[#ECEEF2] border border-[#262934]'
                    : 'text-[#575E6B] dark:text-[#98A0AF]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                {t('darkTheme')}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#E3E6EC] dark:border-[#262934]">
            <label className="flex items-center justify-between gap-3 h-10 cursor-pointer">
              <span className="text-xs font-medium text-[#14161B] dark:text-[#ECEEF2]">
                {t('showRecentBarLabel')}
              </span>
              <input
                type="checkbox"
                checked={showRecentBar}
                onChange={(e) => onToggleShowRecentBar(e.target.checked)}
                className="w-4 h-4 accent-[#1D4ED8] dark:accent-[#3B82F6] rounded"
              />
            </label>

            <button
              type="button"
              disabled={recentCount === 0}
              onClick={onClearHistory}
              className="w-full h-10 px-3 flex items-center justify-between text-xs font-medium text-[#14161B] dark:text-[#ECEEF2] bg-[#EFF1F5] dark:bg-[#1D2028] border border-[#E3E6EC] dark:border-[#262934] rounded-lg disabled:opacity-45 transition-colors duration-150"
            >
              <span>{t('clearHistoryLabel')}</span>
              <span className="font-mono text-[#575E6B] dark:text-[#98A0AF] tabular-nums">{recentCount}</span>
            </button>
          </div>

          <p className="text-[11px] font-mono text-[#767E8C] dark:text-[#6C7484] pt-1">
            {t('brand')} · {TOOLS.length} {t('toolsCount')} · {t('footerNotice')}
          </p>
        </div>
      </div>
    </div>
  );
};
