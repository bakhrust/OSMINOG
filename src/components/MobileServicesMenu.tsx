import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Search, X } from 'lucide-react';
import { getToolFormats, getToolText, ToolCategory, ToolId, TOOLS } from '../types/tools';
import { useLang } from '../utils/langContext';
import { matchesToolSearch } from '../utils/smartSearch';

interface CategoryConfig {
  id: ToolCategory;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}

interface MobileServicesMenuProps {
  open: boolean;
  onClose: () => void;
  activeTool: ToolId | null;
  onSelectTool: (id: ToolId) => void;
  onSelectCategory: (cat: 'all' | ToolCategory) => void;
  categories: CategoryConfig[];
  toolIcons: Record<ToolId, React.FC<{ className?: string }>>;
}

export const MobileServicesMenu: React.FC<MobileServicesMenuProps> = ({
  open,
  onClose,
  activeTool,
  onSelectTool,
  categories,
  toolIcons,
}) => {
  const { lang, t, tx } = useLang();
  const [selectedCat, setSelectedCat] = useState<ToolCategory | null>(null);
  const [localQuery, setLocalQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    setLocalQuery('');
    setSelectedCat(null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const countsByCat = useMemo(() => {
    const map: Partial<Record<ToolCategory, number>> = {};
    for (const tool of TOOLS) {
      map[tool.category] = (map[tool.category] || 0) + 1;
    }
    return map;
  }, []);

  const activeCategoryObj = useMemo(
    () => (selectedCat ? categories.find((c) => c.id === selectedCat) ?? null : null),
    [categories, selectedCat]
  );

  const activeToolCategory = useMemo(
    () => (activeTool ? TOOLS.find((item) => item.id === activeTool)?.category ?? null : null),
    [activeTool]
  );

  const q = localQuery.trim();

  const filteredTools = useMemo(() => {
    if (q) {
      return TOOLS.filter((tool) => {
        if (selectedCat && tool.category !== selectedCat) return false;
        return matchesToolSearch(tool, q, lang);
      });
    }
    if (selectedCat) {
      return TOOLS.filter((tool) => tool.category === selectedCat);
    }
    return [];
  }, [q, selectedCat, lang]);

  if (!open) return null;

  const isToolListMode = Boolean(q || selectedCat);

  return (
    <div
      className="fixed inset-x-0 top-0 bottom-[calc(3.25rem+env(safe-area-inset-bottom,0px))] z-[35] lg:hidden flex flex-col bg-white dark:bg-[#0E0F0E] animate-panel-in"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('brand')} — ${t('services')}`}
    >
      {/* Minimal Single-Row Header */}
      <div className="h-12 px-4 border-b border-[#131316]/8 dark:border-white/8 bg-white/90 dark:bg-[#0E0F0E]/90 backdrop-blur-lg flex items-center justify-between gap-2 shrink-0">
        {selectedCat ? (
          <button
            type="button"
            onClick={() => {
              setSelectedCat(null);
              setLocalQuery('');
            }}
            className="inline-flex items-center gap-2 min-w-0 min-h-[44px] -ms-2 px-2 rounded-[10px] text-[#131316] dark:text-[#F5F5F7] active:bg-[#F5F5F7] dark:active:bg-[#161718] transition-colors duration-150"
          >
            <ArrowLeft className="w-4 h-4 shrink-0 rtl:rotate-180 text-[#3A3A44] dark:text-[#9A9AA4]" />
            <span className="font-display text-sm font-bold truncate">
              {activeCategoryObj?.title}
            </span>
            <span className="font-mono text-xs text-[#52525E] dark:text-[#71717A] tabular-nums shrink-0">
              {countsByCat[selectedCat] || 0}
            </span>
          </button>
        ) : (
          <div className="flex items-baseline gap-2 min-w-0">
            <p className="font-display text-sm font-bold text-[#131316] dark:text-[#F5F5F7] leading-none">
              {t('services')}
            </p>
            <span className="font-mono text-xs text-[#52525E] dark:text-[#71717A] tabular-nums">
              {TOOLS.length}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="w-11 h-11 -me-2 flex items-center justify-center text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] rounded-[10px] transition-colors duration-150 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Single Clean Search Input */}
      <div className="px-4 py-2.5 border-b border-[#131316]/8 dark:border-white/8 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#52525E] dark:text-[#71717A] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full h-9.5 ps-9 pe-9 text-[13px] bg-[#F5F5F7] dark:bg-[#161718] border border-transparent focus:border-[#131316]/25 dark:focus:border-[#B8F25C]/50 focus:bg-white dark:focus:bg-[#0E0F0E] text-[#131316] dark:text-[#F5F5F7] placeholder:text-[#52525E] rounded-[11px] focus:outline-none transition-colors duration-150"
          />
          {localQuery && (
            <button
              type="button"
              onClick={() => setLocalQuery('')}
              aria-label={t('clear')}
              className="absolute end-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#52525E] hover:text-[#131316] dark:hover:text-[#F5F5F7]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {!localQuery.trim() && !selectedCat && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2">
            {['Сжать фото', 'Убрать фон', 'Склеить PDF', 'Снять пароль', 'Достать звук'].map((phrase) => {
              const label = tx(phrase);
              return (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => setLocalQuery(label)}
                  className="px-2.5 h-7 rounded-[8px] bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/8 dark:border-white/10 text-[11px] font-medium text-[#131316] dark:text-[#F5F5F7] whitespace-nowrap shrink-0 active:bg-[#B8F25C]/25"
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Content: Either Clean 10-Row Category List OR Clean Tool Tap List */}
      <div className="flex-1 overflow-y-auto thin-scrollbar">
        {!isToolListMode ? (
          <div className="divide-y divide-[#131316]/6 dark:divide-white/6">
            {categories.map((cat) => {
              const CatIcon = cat.icon;
              const isCurrentCat = activeToolCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.id)}
                  className="w-full min-h-[60px] px-4 py-3 text-start flex items-center justify-between gap-3 active:bg-[#F5F5F7] dark:active:bg-[#161718] transition-colors duration-150"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        isCurrentCat
                          ? 'bg-[#B8F25C]/25 text-[#4A6E16] dark:bg-[#B8F25C]/15 dark:text-[#B8F25C]'
                          : 'bg-[#F5F5F7] dark:bg-[#161718] text-[#131316] dark:text-[#F5F5F7]'
                      }`}
                    >
                      <CatIcon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#131316] dark:text-[#F5F5F7] truncate">
                        {cat.title}
                      </p>
                      <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] truncate mt-0.5">
                        {cat.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-xs text-[#52525E] dark:text-[#71717A] tabular-nums">
                      {countsByCat[cat.id] || 0}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#52525E] rtl:rotate-180" />
                  </div>
                </button>
              );
            })}
          </div>
        ) : filteredTools.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-3">
            <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4]">
              {t('noResults')} «{localQuery}».
            </p>
            <button
              type="button"
              onClick={() => {
                setLocalQuery('');
                setSelectedCat(null);
              }}
              className="px-4 h-9 text-xs font-medium luma-btn-dark rounded-[11px]"
            >
              {t('showAllCategories')}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#131316]/6 dark:divide-white/6">
            {filteredTools.map((tool) => {
              const ToolIcon = toolIcons[tool.id];
              const loc = getToolText(tool, lang);
              const isCurrent = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    onSelectTool(tool.id);
                    onClose();
                  }}
                  className={`w-full min-h-[56px] px-4 py-3 text-start flex items-center justify-between gap-3 transition-colors duration-150 ${
                    isCurrent
                      ? 'bg-[#B8F25C]/12 dark:bg-[#B8F25C]/10'
                      : 'active:bg-[#F5F5F7] dark:active:bg-[#161718]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ToolIcon
                      className={`w-4 h-4 shrink-0 ${
                        isCurrent
                          ? 'text-[#4A6E16] dark:text-[#B8F25C]'
                          : 'text-[#3A3A44] dark:text-[#9A9AA4]'
                      }`}
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-[13px] font-semibold truncate ${
                          isCurrent
                            ? 'text-[#4A6E16] dark:text-[#B8F25C]'
                            : 'text-[#131316] dark:text-[#F5F5F7]'
                        }`}
                      >
                        {loc.title}
                      </p>
                      <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] truncate mt-0.5">
                        {loc.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[10px] text-[#52525E] dark:text-[#71717A]">
                      {getToolFormats(tool, lang).split('·')[0].trim()}
                    </span>
                    {isCurrent ? (
                      <Check className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C]" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#52525E] rtl:rotate-180" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
