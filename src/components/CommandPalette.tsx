import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, History, Search, Sparkles, Star, Terminal, X } from 'lucide-react';
import { getToolFormats, getToolText, ToolDefinition, ToolId, TOOLS } from '../types/tools';
import { useLang } from '../utils/langContext';
import { matchesToolSearch } from '../utils/smartSearch';
import { preloadTool } from '../utils/toolLoaders';
import { PipelineConfig, PipelineId, PIPELINES } from './WorkflowPipelines';

export interface CommandPaletteAction {
  id: string;
  label: string;
  hint?: string;
  keywords: string[];
  icon: React.FC<{ className?: string }>;
  onRun: () => void;
}

type PaletteScope = 'all' | 'favorites' | 'pipelines' | 'actions';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelect: (id: ToolId) => void;
  onRunPipeline?: (id: PipelineId) => void;
  recentIds?: ToolId[];
  favoriteIds?: ToolId[];
  onToggleFavorite?: (id: ToolId, e?: React.MouseEvent) => void;
  actions?: CommandPaletteAction[];
}

const QUICK_SEARCH_SUGGESTIONS: string[] = [
  'Сжать фото',
  'Убрать фон',
  'Склеить PDF',
  'Снять пароль',
  'Достать звук',
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onSelect,
  onRunPipeline,
  recentIds = [],
  favoriteIds = [],
  onToggleFavorite,
  actions = [],
}) => {
  const { lang, t, tx } = useLang();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<PaletteScope>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedQuery = query.trim();
  const isCommandMode = scope === 'actions' || trimmedQuery.startsWith('>');
  const cleanActionQuery = (trimmedQuery.startsWith('>') ? trimmedQuery.slice(1) : trimmedQuery)
    .trim()
    .toLowerCase();

  const matchedActions = useMemo(() => {
    if (actions.length === 0 || scope === 'favorites' || scope === 'pipelines') return [];
    if (isCommandMode) {
      if (!cleanActionQuery) return actions;
      return actions.filter((act) => {
        const hay = `${act.label} ${act.hint || ''} ${act.keywords.join(' ')}`.toLowerCase();
        return hay.includes(cleanActionQuery);
      });
    }
    if (!cleanActionQuery) return [];
    return actions
      .filter((act) => {
        const hay = `${act.label} ${act.hint || ''} ${act.keywords.join(' ')}`.toLowerCase();
        return hay.includes(cleanActionQuery);
      })
      .slice(0, 4);
  }, [actions, scope, isCommandMode, cleanActionQuery]);

  const filteredPipelines = useMemo((): PipelineConfig[] => {
    if (isCommandMode || scope === 'favorites') return [];
    if (scope === 'pipelines') {
      if (!trimmedQuery) return PIPELINES;
      const qLower = trimmedQuery.toLowerCase();
      return PIPELINES.filter((p) => {
        const hay = `${tx(p.title)} ${tx(p.desc)} ${p.badge} ${p.steps.map(tx).join(' ')}`.toLowerCase();
        return hay.includes(qLower);
      });
    }
    if (!trimmedQuery) return [];
    const qLower = trimmedQuery.toLowerCase();
    return PIPELINES.filter((p) => {
      const hay = `${tx(p.title)} ${tx(p.desc)} ${p.badge}`.toLowerCase();
      return hay.includes(qLower);
    }).slice(0, 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCommandMode, scope, trimmedQuery, lang]);

  const filteredTools = useMemo(() => {
    if (isCommandMode || scope === 'pipelines') return [];
    const pool =
      scope === 'favorites'
        ? TOOLS.filter((item) => favoriteIds.includes(item.id))
        : TOOLS;

    if (!trimmedQuery) {
      if (scope === 'favorites') return pool;
      const seen = new Set<ToolId>();
      const prioritized: ToolDefinition[] = [];
      for (const id of [...recentIds, ...favoriteIds]) {
        const found = pool.find((item) => item.id === id);
        if (found && !seen.has(found.id)) {
          seen.add(found.id);
          prioritized.push(found);
        }
      }
      for (const item of pool) {
        if (!seen.has(item.id)) {
          prioritized.push(item);
        }
      }
      return prioritized;
    }
    return pool.filter((tool) => matchesToolSearch(tool, trimmedQuery, lang));
  }, [isCommandMode, scope, trimmedQuery, lang, recentIds, favoriteIds]);

  const prioritizedCount = useMemo(() => {
    if (trimmedQuery || scope !== 'all') return 0;
    const unique = new Set<ToolId>([...recentIds, ...favoriteIds]);
    return unique.size;
  }, [trimmedQuery, scope, recentIds, favoriteIds]);

  const totalCount = matchedActions.length + filteredPipelines.length + filteredTools.length;

  useEffect(() => {
    if (open) {
      setQuery('');
      setScope('all');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, scope]);

  useEffect(() => {
    const toolOffset = activeIndex - matchedActions.length - filteredPipelines.length;
    if (open && toolOffset >= 0 && filteredTools[toolOffset]) {
      preloadTool(filteredTools[toolOffset].id);
    }
  }, [open, activeIndex, matchedActions.length, filteredPipelines.length, filteredTools]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (totalCount > 0 ? (i + 1) % totalCount : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (totalCount > 0 ? (i - 1 + totalCount) % totalCount : 0));
    } else if (e.key === 'Enter' && totalCount > 0) {
      e.preventDefault();
      if (activeIndex < matchedActions.length) {
        const act = matchedActions[activeIndex];
        if (act) {
          act.onRun();
          onClose();
        }
      } else if (activeIndex < matchedActions.length + filteredPipelines.length) {
        const pipe = filteredPipelines[activeIndex - matchedActions.length];
        if (pipe && onRunPipeline) {
          onRunPipeline(pipe.id);
          onClose();
        }
      } else {
        const tool = filteredTools[activeIndex - matchedActions.length - filteredPipelines.length];
        if (tool) {
          onSelect(tool.id);
          onClose();
        }
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center sm:pt-[10vh] sm:px-4 bg-[#131316]/40 dark:bg-[#080908]/78 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('quickSearch')}
    >
      <div
        className="animate-modal-in w-full sm:max-w-xl bg-white dark:bg-[#161718] border-t sm:border border-[#131316]/12 dark:border-white/12 rounded-t-[22px] sm:rounded-[20px] shadow-[0_24px_64px_-16px_rgba(19,19,22,0.28)] overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="w-9 h-1 bg-[#131316]/15 dark:bg-white/15 rounded-full mx-auto mt-2.5 mb-0.5 sm:hidden" />

        <div className="flex items-center gap-2.5 px-4 h-13 border-b border-[#131316]/8 dark:border-white/8">
          <Search className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              scope === 'pipelines'
                ? tx('Найти сценарий в 1 клик...')
                : scope === 'actions'
                  ? tx('Найти команду или настройку...')
                  : t('quickSearchPlaceholder')
            }
            className="w-full bg-transparent text-sm text-[#131316] dark:text-[#F5F5F7] placeholder:text-[#52525E] dark:placeholder:text-[#71717A] focus:outline-none h-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-medium text-[#3A3A44] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] px-2 py-1 rounded-lg transition-colors duration-150"
            >
              {t('clear')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-8 h-8 flex items-center justify-center text-[#3A3A44] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] rounded-[10px] transition-colors duration-150 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Palette Scope Tabs */}
        <div className="px-4 py-2 border-b border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7]/65 dark:bg-[#121314] flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: t('all'), count: TOOLS.length },
              { id: 'favorites', label: t('favorites'), count: favoriteIds.length },
              ...(onRunPipeline
                ? [{ id: 'pipelines' as const, label: tx('Сценарии 1 клик'), count: PIPELINES.length }]
                : []),
              ...(actions.length > 0
                ? [{ id: 'actions' as const, label: tx('Команды'), count: actions.length }]
                : []),
            ] as { id: PaletteScope; label: string; count: number }[]
          ).map((tab) => {
            const active = scope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setScope(tab.id);
                  inputRef.current?.focus();
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 h-7 rounded-[8px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#141813] text-[#F5F5F7] dark:bg-[#B8F25C] dark:text-[#131316] font-semibold'
                    : 'bg-white/85 dark:bg-[#1F211F] text-[#3A3A44] dark:text-[#9A9AA4] border border-[#131316]/8 dark:border-white/10 hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[10px] opacity-75 tabular-nums">{tab.count}</span>
              </button>
            );
          })}
        </div>

        {/* Quick Conversational Prompt Chips when scope is 'all' & input is empty */}
        {!trimmedQuery && scope === 'all' && (
          <div className="px-4 py-2 border-b border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7]/40 dark:bg-[#121314]/60 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#4A6E16] dark:text-[#B8F25C] me-1">
              <Sparkles className="w-3 h-3" />
              <span>{tx('Частые задачи:')}</span>
            </span>
            {QUICK_SEARCH_SUGGESTIONS.map((phrase) => {
              const label = tx(phrase);
              return (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => {
                    setQuery(label);
                    inputRef.current?.focus();
                  }}
                  className="px-2.5 h-6.5 rounded-[8px] bg-white dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/50 text-[11px] font-medium text-[#131316] dark:text-[#F5F5F7] transition-colors"
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        <div className="max-h-[60vh] sm:max-h-[380px] overflow-y-auto thin-scrollbar divide-y divide-[#131316]/6 dark:divide-white/6">
          {totalCount === 0 ? (
            <div className="py-10 text-center text-xs text-[#3A3A44] dark:text-[#9A9AA4]">
              {scope === 'favorites' && !trimmedQuery
                ? tx('Нажмите на звёздочку в любом инструменте, чтобы добавить его в избранное.')
                : `${t('noResults')} ${query ? `«${query}»` : ''}`}
            </div>
          ) : (
            <>
              {matchedActions.length > 0 && (
                <>
                  <div className="px-4 py-1.5 bg-[#F5F5F7] dark:bg-[#121314] text-[10px] font-mono uppercase tracking-[0.06em] text-[#52525E] dark:text-[#9A9AA4] flex items-center gap-1.5">
                    <Terminal className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
                    <span>{tx('Быстрые действия')}</span>
                  </div>
                  {matchedActions.map((act, idx) => {
                    const isSelected = idx === activeIndex;
                    const ActIcon = act.icon;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => {
                          act.onRun();
                          onClose();
                        }}
                        className={`w-full px-4 py-2.5 text-start flex items-center justify-between gap-3 transition-colors duration-150 ${
                          isSelected
                            ? 'bg-[#B8F25C]/18 dark:bg-[#B8F25C]/10'
                            : 'hover:bg-[#F5F5F7]/80 dark:hover:bg-[#1C1E1C]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-[8px] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 flex items-center justify-center shrink-0">
                            <ActIcon className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[#131316] dark:text-[#F5F5F7] truncate">
                              {act.label}
                            </p>
                            {act.hint && (
                              <p className="text-[11px] text-[#52525E] dark:text-[#9A9AA4] truncate">
                                {act.hint}
                              </p>
                            )}
                          </div>
                        </div>
                        <ArrowRight
                          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                            isSelected
                              ? 'text-[#4A6E16] dark:text-[#B8F25C] translate-x-0.5'
                              : 'text-[#52525E] dark:text-[#71717A]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </>
              )}

              {filteredPipelines.length > 0 && onRunPipeline && (
                <>
                  <div className="px-4 py-1.5 bg-[#F5F5F7] dark:bg-[#121314] text-[10px] font-mono uppercase tracking-[0.06em] text-[#52525E] dark:text-[#9A9AA4] flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
                    <span>{tx('Готовые сценарии в 1 клик')}</span>
                  </div>
                  {filteredPipelines.map((pipe, pIdx) => {
                    const idx = matchedActions.length + pIdx;
                    const isSelected = idx === activeIndex;
                    const PipeIcon = pipe.icon;
                    return (
                      <button
                        key={pipe.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => {
                          onRunPipeline(pipe.id);
                          onClose();
                        }}
                        className={`w-full px-4 py-2.5 text-start flex items-center justify-between gap-3 transition-colors duration-150 ${
                          isSelected
                            ? 'bg-[#B8F25C]/18 dark:bg-[#B8F25C]/10'
                            : 'hover:bg-[#F5F5F7]/80 dark:hover:bg-[#1C1E1C]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-[8px] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 flex items-center justify-center shrink-0">
                            <PipeIcon className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-[10px] font-mono text-[#52525E] dark:text-[#9A9AA4]">
                              <span className="text-[#4A6E16] dark:text-[#B8F25C] font-semibold">
                                {pipe.badge}
                              </span>
                            </div>
                            <p className="text-[13px] font-semibold text-[#131316] dark:text-[#F5F5F7] truncate">
                              {tx(pipe.title)}
                            </p>
                          </div>
                        </div>
                        <ArrowRight
                          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                            isSelected
                              ? 'text-[#4A6E16] dark:text-[#B8F25C] translate-x-0.5'
                              : 'text-[#52525E] dark:text-[#71717A]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </>
              )}

              {filteredTools.map((tool: ToolDefinition, rawIdx: number) => {
                const idx = rawIdx + matchedActions.length + filteredPipelines.length;
                const isSelected = idx === activeIndex;
                const loc = getToolText(tool, lang);
                const isFav = favoriteIds.includes(tool.id);
                const isRecent = recentIds.includes(tool.id);
                const showGroupHeader =
                  !trimmedQuery &&
                  scope === 'all' &&
                  prioritizedCount > 0 &&
                  (rawIdx === 0 || rawIdx === prioritizedCount);

                return (
                  <React.Fragment key={tool.id}>
                    {showGroupHeader && (
                      <div className="px-4 py-1.5 bg-[#F5F5F7] dark:bg-[#121314] text-[10px] font-mono uppercase tracking-[0.06em] text-[#52525E] dark:text-[#9A9AA4] flex items-center gap-1.5">
                        {rawIdx === 0 ? (
                          <>
                            <History className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
                            <span>{tx('Недавние и избранное')}</span>
                          </>
                        ) : (
                          <span>{t('allTools')}</span>
                        )}
                      </div>
                    )}

                    <div
                      onMouseEnter={() => {
                        setActiveIndex(idx);
                        preloadTool(tool.id);
                      }}
                      className={`w-full px-4 py-2.5 flex items-center justify-between gap-2 transition-colors duration-150 ${
                        isSelected
                          ? 'bg-[#B8F25C]/18 dark:bg-[#B8F25C]/10'
                          : 'hover:bg-[#F5F5F7]/80 dark:hover:bg-[#1C1E1C]'
                      }`}
                    >
                      <button
                        type="button"
                        onFocus={() => preloadTool(tool.id)}
                        onClick={() => {
                          onSelect(tool.id);
                          onClose();
                        }}
                        className="min-w-0 flex-1 text-start flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-[11px] text-[#3A3A44] dark:text-[#9A9AA4]">
                            <span
                              className={
                                isSelected
                                  ? 'text-[#4A6E16] dark:text-[#B8F25C] font-semibold'
                                  : ''
                              }
                            >
                              {loc.categoryLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[10px] text-[#52525E] dark:text-[#71717A] truncate">
                              {getToolFormats(tool, lang)}
                            </span>
                            {!trimmedQuery && isRecent && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono text-[10px] text-[#4A6E16] dark:text-[#B8F25C]">
                                  {t('recent')}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="text-[13px] font-semibold mt-0.5 truncate text-[#131316] dark:text-[#F5F5F7]">
                            {loc.title}
                          </p>
                        </div>
                        <ArrowRight
                          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                            isSelected
                              ? 'text-[#4A6E16] dark:text-[#B8F25C] translate-x-0.5'
                              : 'text-[#52525E] dark:text-[#71717A]'
                          }`}
                        />
                      </button>

                      {onToggleFavorite && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(tool.id, e);
                          }}
                          aria-label={isFav ? t('removeFavorite') : t('addFavorite')}
                          title={isFav ? t('removeFavorite') : t('addFavorite')}
                          className={`p-1.5 rounded-[8px] transition-colors shrink-0 ${
                            isFav
                              ? 'text-[#4A6E16] dark:text-[#B8F25C]'
                              : 'text-[#9898A6] hover:text-[#4A6E16] dark:text-[#52525E] dark:hover:text-[#B8F25C]'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#B8F25C]' : ''}`} />
                        </button>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
            </>
          )}
        </div>

        <div className="hidden sm:flex px-4 py-2.5 border-t border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] items-center justify-between text-[11px] text-[#3A3A44] dark:text-[#9A9AA4]">
          <span>{t('paletteNavHint')} · &gt; {tx('Команды')}</span>
          <span className="font-mono tabular-nums flex items-center gap-2">
            <span>
              {totalCount} / {TOOLS.length}
            </span>
            <kbd className="luma-kbd">ESC</kbd>
          </span>
        </div>
      </div>
    </div>
  );
};

