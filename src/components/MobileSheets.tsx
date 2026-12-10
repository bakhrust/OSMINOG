import React, { useEffect } from 'react';
import { ChevronRight, Clock, Globe, Lightbulb, MessageSquare, Moon, Sun, Trash2, X } from 'lucide-react';
import { getToolFormats, getToolText, ToolDefinition, ToolId, TOOLS } from '../types/tools';
import { Lang, LANGUAGES } from '../utils/i18n';
import { useLang } from '../utils/langContext';
import { LegalPageKind } from '../utils/seoMeta';
import { FeedbackMode, FounderSpotlightCard } from './FounderFeedback';
import { PWAInstallButton } from './PWAInstallButton';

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
      className="fixed inset-0 z-50 md:hidden flex items-end bg-[#131316]/35 dark:bg-[#080908]/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('recentTitle')}
    >
      <div
        className="animate-modal-in w-full bg-white dark:bg-[#161718] border-t border-[#131316]/12 dark:border-white/12 rounded-t-[22px] pb-safe max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#131316]/15 dark:bg-white/15 rounded-full mx-auto mt-2.5 mb-0.5 shrink-0" />

        <div className="px-4 py-3 border-b border-[#131316]/8 dark:border-white/8 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C]" />
            <h2 className="font-display text-sm font-bold text-[#131316] dark:text-[#F5F5F7]">
              {t('recentTitle')}
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {recentTools.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 px-2.5 h-8 text-xs font-medium text-[#3A3A44] hover:text-red-600 dark:text-[#9A9AA4] dark:hover:text-red-400 rounded-[10px] transition-colors duration-150"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('clear')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="w-9 h-9 flex items-center justify-center text-[#3A3A44] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] rounded-[10px] transition-colors duration-150"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto pb-4 thin-scrollbar">
          {recentTools.length === 0 ? (
            <div className="py-8 px-4 text-center space-y-4">
              <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4]">
                {t('recentEmpty')}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenServices();
                }}
                className="px-4 h-9 text-xs font-medium luma-btn-dark rounded-[12px]"
              >
                {t('openServices')} ({TOOLS.length})
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#131316]/6 dark:divide-white/6">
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
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-start hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] transition-colors duration-150"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ToolIcon className="w-4 h-4 text-[#3A3A44] dark:text-[#9A9AA4] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#131316] dark:text-[#F5F5F7] truncate">
                          {loc.title}
                        </p>
                        <p className="text-[11px] text-[#52525E] dark:text-[#71717A] truncate">
                          {loc.categoryLabel} · <span className="font-mono">{getToolFormats(tool, lang)}</span>
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#52525E] dark:text-[#71717A] shrink-0" />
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
  onOpenFeedback: (mode: FeedbackMode) => void;
  onOpenLegal: (kind: LegalPageKind) => void;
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
  onOpenFeedback,
  onOpenLegal,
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
      className="fixed inset-0 z-50 md:hidden flex items-end bg-[#131316]/35 dark:bg-[#080908]/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${t('brand')} — ${t('settings')}`}
    >
      <div
        className="animate-modal-in w-full bg-white dark:bg-[#161718] border-t border-[#131316]/12 dark:border-white/12 rounded-t-[22px] pb-safe max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#131316]/15 dark:bg-white/15 rounded-full mx-auto mt-2.5 mb-0.5" />

        <div className="px-4 py-3 border-b border-[#131316]/8 dark:border-white/8 flex items-center justify-between gap-3">
          <h2 className="font-display text-sm font-bold text-[#131316] dark:text-[#F5F5F7]">
            {t('settings')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-9 h-9 flex items-center justify-center text-[#3A3A44] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] rounded-[10px] transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 pb-6">
          <div className="space-y-2">
            <span className="text-[11px] font-medium text-[#3A3A44] dark:text-[#9A9AA4] flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              {t('languageLabel')}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onSelectLang(l.code)}
                  className={`h-9 px-2 flex items-center justify-center gap-1.5 text-xs font-medium rounded-[10px] border transition-colors duration-150 ${
                    lang === l.code
                      ? 'luma-btn-dark border-transparent'
                      : 'bg-[#F5F5F7] dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] border-[#131316]/8 dark:border-white/10'
                  }`}
                >
                  <span>{l.flag}</span>
                  <span className="truncate">{l.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#131316]/8 dark:border-white/8">
            <span className="block text-[11px] font-medium text-[#3A3A44] dark:text-[#9A9AA4]">
              {t('themeLabel')}
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5F5F7] dark:bg-[#0E0F0E] border border-[#131316]/8 dark:border-white/8 rounded-[12px]">
              <button
                type="button"
                onClick={() => onToggleDark(false)}
                className={`h-8 flex items-center justify-center gap-2 text-xs font-medium rounded-[9px] transition-colors duration-150 ${
                  !dark
                    ? 'bg-white text-[#131316] shadow-[0_1px_2px_rgba(0,0,0,0.06)] border border-[#131316]/8'
                    : 'text-[#3A3A44] dark:text-[#9A9AA4]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                {t('lightTheme')}
              </button>
              <button
                type="button"
                onClick={() => onToggleDark(true)}
                className={`h-8 flex items-center justify-center gap-2 text-xs font-medium rounded-[9px] transition-colors duration-150 ${
                  dark
                    ? 'bg-[#1F211F] text-[#F5F5F7] border border-white/12'
                    : 'text-[#3A3A44] dark:text-[#9A9AA4]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                {t('darkTheme')}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#131316]/8 dark:border-white/8">
            <label className="flex items-center justify-between gap-3 h-10 cursor-pointer">
              <span className="text-xs font-medium text-[#131316] dark:text-[#F5F5F7]">
                {t('showRecentBarLabel')}
              </span>
              <input
                type="checkbox"
                checked={showRecentBar}
                onChange={(e) => onToggleShowRecentBar(e.target.checked)}
                className="w-4 h-4 accent-[#141813] dark:accent-[#B8F25C] rounded"
              />
            </label>

            <button
              type="button"
              disabled={recentCount === 0}
              onClick={onClearHistory}
              className="w-full h-10 px-3 flex items-center justify-between text-xs font-medium text-[#131316] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 rounded-[12px] disabled:opacity-45 transition-colors duration-150"
            >
              <span>{t('clearHistoryLabel')}</span>
              <span className="font-mono text-[#3A3A44] dark:text-[#9A9AA4] tabular-nums">{recentCount}</span>
            </button>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#131316]/8 dark:border-white/8">
            <span className="block text-[11px] font-medium text-[#3A3A44] dark:text-[#9A9AA4]">
              {t('settingsFeedbackLabel')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFeedback('suggest');
                }}
                className="min-h-[44px] px-3 flex items-center justify-center gap-1.5 text-xs font-semibold luma-btn-dark rounded-[12px] whitespace-nowrap"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#B8F25C] dark:text-[#131316] shrink-0" />
                <span className="truncate">{t('suggestToolBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFeedback('feedback');
                }}
                className="min-h-[44px] px-3 flex items-center justify-center gap-1.5 text-xs font-medium text-[#131316] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/10 rounded-[12px] whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t('feedbackBtn')}</span>
              </button>
            </div>
            <PWAInstallButton variant="menu" />
          </div>

          <FounderSpotlightCard compact={true} />

          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#131316]/8 dark:border-white/8">
            <a
              href="/privacy"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onClose();
                  onOpenLegal('privacy');
                }
              }}
              className="min-h-[40px] px-3 flex items-center justify-center text-center text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 rounded-[12px] transition-colors truncate"
            >
              {t('privacyPolicy')}
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onClose();
                  onOpenLegal('terms');
                }
              }}
              className="min-h-[40px] px-3 flex items-center justify-center text-center text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 rounded-[12px] transition-colors truncate"
            >
              {t('termsOfUse')}
            </a>
          </div>

          <p className="text-[11px] font-mono text-center text-[#52525E] dark:text-[#71717A] pt-1">
            {t('brand')} · {TOOLS.length} {t('toolsCount')} · {t('localFirst')}
          </p>
        </div>
      </div>
    </div>
  );
};
