import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock,
  Download,
  FolderArchive,
  Globe,
  Lightbulb,
  Loader2,
  MessageSquare,
  Moon,
  Share2,
  Star,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { getToolFormats, getToolText, ToolDefinition, ToolId, TOOLS } from '../types/tools';
import { ToolOutputRecord } from '../utils/fileHandoff';
import { Lang, LANGUAGES } from '../utils/i18n';
import { useLang } from '../utils/langContext';
import { LegalPageKind } from '../utils/seoMeta';
import { FeedbackMode, FounderSpotlightCard } from './FounderFeedback';
import { PWAInstallButton } from './PWAInstallButton';

interface MobileRecentSheetProps {
  open: boolean;
  onClose: () => void;
  recentTools: ToolDefinition[];
  favoriteTools?: ToolDefinition[];
  sessionOutputs?: ToolOutputRecord[];
  sessionZipBusy?: boolean;
  canShareFiles?: boolean;
  onDownloadAllSessionZip?: () => void;
  onShareSessionFile?: (file: File) => void;
  onClearSession?: () => void;
  onOpenToolWithFiles?: (id: ToolId, files: File[]) => void;
  onSelectTool: (id: ToolId) => void;
  onOpenServices: () => void;
  onClearHistory: () => void;
  toolIcons: Record<ToolId, React.FC<{ className?: string }>>;
}

type MobileHubTab = 'recent' | 'favorites' | 'session';

export const MobileRecentSheet: React.FC<MobileRecentSheetProps> = ({
  open,
  onClose,
  recentTools,
  favoriteTools = [],
  sessionOutputs = [],
  sessionZipBusy = false,
  canShareFiles = false,
  onDownloadAllSessionZip,
  onShareSessionFile,
  onClearSession,
  onOpenToolWithFiles,
  onSelectTool,
  onOpenServices,
  onClearHistory,
  toolIcons,
}) => {
  const { lang, t, tx } = useLang();
  const [tab, setTab] = useState<MobileHubTab>('recent');

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const renderToolList = (items: ToolDefinition[], emptyText: string) => {
    if (items.length === 0) {
      return (
        <div className="py-8 px-4 text-center space-y-4">
          <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4]">{emptyText}</p>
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
      );
    }
    return (
      <div className="divide-y divide-[#131316]/6 dark:divide-white/6">
        {items.map((tool) => {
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
                <ToolIcon className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#131316] dark:text-[#F5F5F7] truncate">
                    {loc.title}
                  </p>
                  <p className="text-[11px] text-[#52525E] dark:text-[#71717A] truncate">
                    {loc.categoryLabel} · <span className="font-mono">{getToolFormats(tool, lang)}</span>
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#52525E] dark:text-[#71717A] shrink-0 rtl:rotate-180" />
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 md:hidden flex items-end bg-[#131316]/35 dark:bg-[#080908]/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('recentTitle')}
    >
      <div
        className="animate-modal-in w-full bg-white dark:bg-[#161718] border-t border-[#131316]/12 dark:border-white/12 rounded-t-[22px] pb-safe max-h-[82vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#131316]/15 dark:bg-white/15 rounded-full mx-auto mt-2.5 mb-0.5 shrink-0" />

        <div className="px-4 py-3 border-b border-[#131316]/8 dark:border-white/8 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {tab === 'recent' ? (
              <Clock className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
            ) : tab === 'favorites' ? (
              <Star className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
            ) : (
              <FolderArchive className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
            )}
            <h2 className="font-display text-sm font-bold text-[#131316] dark:text-[#F5F5F7] truncate">
              {tab === 'recent'
                ? t('recentTitle')
                : tab === 'favorites'
                  ? t('favorites')
                  : tx('Файлы сессии')}
            </h2>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {tab === 'recent' && recentTools.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 px-2.5 h-8 text-xs font-medium text-[#3A3A44] hover:text-red-600 dark:text-[#9A9AA4] dark:hover:text-red-400 rounded-[10px] transition-colors duration-150"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('clear')}
              </button>
            )}
            {tab === 'session' && sessionOutputs.length > 1 && onDownloadAllSessionZip && (
              <button
                type="button"
                disabled={sessionZipBusy}
                onClick={onDownloadAllSessionZip}
                className="inline-flex items-center gap-1 px-2.5 h-8 text-[11px] font-semibold luma-btn-dark rounded-[9px] disabled:opacity-60"
              >
                {sessionZipBusy ? (
                  <Loader2 className="w-3 h-3 animate-spin text-[#B8F25C] dark:text-[#131316]" />
                ) : (
                  <Archive className="w-3 h-3 text-[#B8F25C] dark:text-[#131316]" />
                )}
                <span>{tx('Всё в ZIP')}</span>
              </button>
            )}
            {tab === 'session' && sessionOutputs.length > 0 && onClearSession && (
              <button
                type="button"
                onClick={onClearSession}
                aria-label={t('clear')}
                className="w-8 h-8 inline-flex items-center justify-center text-[#3A3A44] hover:text-red-600 dark:text-[#9A9AA4] dark:hover:text-red-400 rounded-[10px] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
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

        {/* Segmented 3-Tab Switcher */}
        <div className="px-4 py-2.5 border-b border-[#131316]/8 dark:border-white/8 shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-[12px] bg-[#F5F5F7] dark:bg-[#0E0F0E] border border-[#131316]/8 dark:border-white/8">
            {(
              [
                { id: 'recent', label: t('recent'), count: recentTools.length },
                { id: 'favorites', label: t('favorites'), count: favoriteTools.length },
                { id: 'session', label: tx('Файлы'), count: sessionOutputs.length },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`h-8 px-2 rounded-[9px] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#B8F25C] border border-[#131316]/8 dark:border-white/12 shadow-[0_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                      : 'text-[#3A3A44] dark:text-[#9A9AA4]'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {item.count > 0 && (
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        active ? 'text-[#4A6E16] dark:text-[#B8F25C]' : 'opacity-70'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-y-auto pb-4 thin-scrollbar">
          {tab === 'recent' && renderToolList(recentTools, t('recentEmpty'))}
          {tab === 'favorites' &&
            renderToolList(
              favoriteTools,
              tx('Нажмите на звёздочку в любом инструменте, чтобы добавить его в избранное.')
            )}
          {tab === 'session' &&
            (sessionOutputs.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs text-[#3A3A44] dark:text-[#9A9AA4]">
                {tx('Скачанные за текущую сессию файлы появятся здесь для быстрого доступа.')}
              </div>
            ) : (
              <div className="divide-y divide-[#131316]/6 dark:divide-white/6">
                {sessionOutputs.map((rec) => {
                  let canShareThis = false;
                  if (canShareFiles) {
                    try {
                      canShareThis = navigator.canShare({ files: [rec.file] });
                    } catch {
                      canShareThis = false;
                    }
                  }
                  return (
                    <div key={rec.id} className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#141813] text-[#B8F25C] dark:bg-[#B8F25C] dark:text-[#131316] shrink-0">
                            {rec.ext}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#131316] dark:text-[#F5F5F7] truncate">
                              {rec.name}
                            </p>
                            <p className="font-mono text-[11px] text-[#52525E] dark:text-[#9A9AA4] tabular-nums">
                              {rec.sizeLabel}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {canShareThis && onShareSessionFile && (
                            <button
                              type="button"
                              onClick={() => onShareSessionFile(rec.file)}
                              aria-label={tx('Поделиться')}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-[9px] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/12 text-[#131316] dark:text-[#F5F5F7]"
                            >
                              <Share2 className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const url = URL.createObjectURL(rec.file);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = rec.name;
                              document.body.appendChild(a);
                              a.click();
                              document.body.removeChild(a);
                              setTimeout(() => URL.revokeObjectURL(url), 1000);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-semibold luma-btn-dark rounded-[9px] shrink-0"
                          >
                            <Download className="w-3.5 h-3.5 text-[#B8F25C] dark:text-[#131316]" />
                            <span>{tx('Скачать')}</span>
                          </button>
                        </div>
                      </div>

                      {rec.matchedIds.length > 0 && onOpenToolWithFiles && (
                        <div className="flex flex-wrap gap-1.5">
                          {rec.matchedIds.slice(0, 4).map((mId) => {
                            const def = TOOLS.find((item) => item.id === mId);
                            if (!def) return null;
                            const MIcon = toolIcons[def.id];
                            return (
                              <button
                                key={def.id}
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenToolWithFiles(def.id, [rec.file]);
                                }}
                                className="px-2.5 h-7 rounded-[8px] border border-[#131316]/10 dark:border-white/12 bg-[#F5F5F7] dark:bg-[#1F211F] inline-flex items-center gap-1.5 text-[11px] font-medium text-[#131316] dark:text-[#F5F5F7]"
                              >
                                <MIcon className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
                                <span>{getToolText(def, lang).shortTitle}</span>
                                <ArrowUpRight className="w-3 h-3 text-[#52525E]" />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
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
  onResetAllData?: () => void;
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
  onResetAllData,
}) => {
  const { t, tx } = useLang();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      setResetDone(false);
      return;
    }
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

            {onResetAllData && (
              !confirmReset ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(true);
                    setResetDone(false);
                  }}
                  className="w-full h-10 px-3 flex items-center justify-between text-xs font-medium text-[#3A3A44] hover:text-red-600 dark:text-[#9A9AA4] dark:hover:text-red-400 bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 rounded-[12px] transition-colors duration-150"
                >
                  <span>{resetDone ? tx('Настройки и пресеты сброшены') : tx('Сбросить настройки и пресеты')}</span>
                  {resetDone && <Check className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />}
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllData();
                      setConfirmReset(false);
                      setResetDone(true);
                    }}
                    className="flex-1 h-10 px-3 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-[12px] transition-colors"
                  >
                    {tx('Подтвердить сброс')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="h-10 px-3 text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/10 rounded-[12px]"
                  >
                    {tx('Отмена')}
                  </button>
                </div>
              )
            )}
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
