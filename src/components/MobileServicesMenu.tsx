import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { getToolFormats, getToolText, ToolCategory, ToolDefinition, ToolId, TOOLS } from '../types/tools';
import { useLang } from '../utils/langContext';

interface CategoryConfig {
  id: ToolCategory;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
  iconBox: string;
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
  const { lang, t } = useLang();
  const [catTab, setCatTab] = useState<'all' | ToolCategory>('all');
  const [localQuery, setLocalQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    setLocalQuery('');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  const filterLabels: Record<'all' | ToolCategory, string> = {
    all: t('shortAll'),
    images: t('shortImages'),
    pdf: t('shortPdf'),
    office: t('shortOffice'),
    dev: t('shortDev'),
    design: t('shortDesign'),
  };

  const q = localQuery.trim().toLowerCase();
  const visibleCategories =
    catTab === 'all' ? categories : categories.filter((c) => c.id === catTab);

  return (
    <div
      className="fixed inset-x-0 top-0 bottom-[calc(3.25rem+env(safe-area-inset-bottom,0px))] z-[35] lg:hidden flex flex-col bg-[#F5F3EE] dark:bg-[#0D0E12]"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('brand')} — ${t('services')}`}
    >
      {/* Top Bar */}
      <div className="h-12 px-4 border-b border-[#E1DDD4] dark:border-[#242731] bg-white dark:bg-[#14161D] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-baseline gap-2 min-w-0">
          <p className="font-display text-sm font-bold text-[#111215] dark:text-[#EDEDEF] leading-none">
            {t('services')}
          </p>
          <span className="font-mono text-xs text-[#8C887F] dark:text-[#787E8C] tabular-nums">
            {TOOLS.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="w-10 h-10 flex items-center justify-center text-[#5E5B55] dark:text-[#8E95A4] hover:text-[#111215] dark:hover:text-[#EDEDEF] rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Inline Filter + Category Strip */}
      <div className="px-4 py-2.5 border-b border-[#E1DDD4] dark:border-[#242731] bg-white dark:bg-[#14161D] space-y-2 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#8C887F] dark:text-[#787E8C] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full h-9 ps-8 pe-8 text-xs bg-[#F5F3EE] dark:bg-[#0D0E12] border border-[#E1DDD4] dark:border-[#242731] text-[#111215] dark:text-[#EDEDEF] placeholder:text-[#8C887F] rounded-md focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
          />
          {localQuery && (
            <button
              type="button"
              onClick={() => setLocalQuery('')}
              aria-label={t('clear')}
              className="absolute end-2 top-1/2 -translate-y-1/2 p-1 text-[#8C887F] hover:text-[#111215] dark:hover:text-[#EDEDEF]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(['all', 'images', 'pdf', 'office', 'dev', 'design'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setCatTab(id)}
              className={`px-2.5 h-7 text-xs font-medium rounded border whitespace-nowrap shrink-0 transition-colors ${
                catTab === id
                  ? 'bg-[#111215] dark:bg-[#EDEDEF] text-white dark:text-[#111215] border-transparent'
                  : 'bg-[#F5F3EE] dark:bg-[#191C24] text-[#5E5B55] dark:text-[#8E95A4] border-[#E1DDD4] dark:border-[#242731]'
              }`}
            >
              {filterLabels[id]}
            </button>
          ))}
        </div>
      </div>

      {/* Hairlined Matrix Grouped by Category */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {visibleCategories.map((cat, idx) => {
          const CatIcon = cat.icon;
          const items = TOOLS.filter((tool) => {
            if (tool.category !== cat.id) return false;
            if (!q) return true;
            const loc = getToolText(tool, lang);
            return (
              tool.title.toLowerCase().includes(q) ||
              loc.title.toLowerCase().includes(q) ||
              loc.description.toLowerCase().includes(q) ||
              tool.formats.toLowerCase().includes(q)
            );
          });

          if (items.length === 0) return null;

          return (
            <section key={cat.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2 pb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${cat.iconBox}`}>
                    <CatIcon className="w-3 h-3" />
                  </span>
                  <h2 className="text-xs font-semibold text-[#111215] dark:text-[#EDEDEF] truncate">
                    <span className="font-mono text-[#8C887F] me-1.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    {cat.title}
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-[#8C887F] tabular-nums shrink-0">
                  {items.length}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-[#E1DDD4] dark:bg-[#242731] border border-[#E1DDD4] dark:border-[#242731] rounded-md overflow-hidden">
                {items.map((tool: ToolDefinition) => {
                  const ToolIcon = toolIcons[tool.id];
                  const isCurrent = activeTool === tool.id;
                  const loc = getToolText(tool, lang);
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        onSelectTool(tool.id);
                        onClose();
                      }}
                      className={`p-3 min-h-[84px] text-start flex flex-col justify-between gap-2 transition-colors ${
                        isCurrent
                          ? 'bg-[#EEF3FE] dark:bg-[#131F36]'
                          : 'bg-white dark:bg-[#14161D] active:bg-[#FAF8F4] dark:active:bg-[#191C24]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${cat.iconBox}`}>
                          <ToolIcon className="w-3.5 h-3.5" />
                        </span>
                        <ArrowUpRight className="w-3 h-3 text-[#8C887F]" />
                      </div>
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-semibold leading-snug line-clamp-2 ${
                            isCurrent
                              ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                              : 'text-[#111215] dark:text-[#EDEDEF]'
                          }`}
                        >
                          {loc.shortTitle}
                        </p>
                        <p className="font-mono text-[10px] text-[#8C887F] dark:text-[#787E8C] truncate mt-0.5">
                          {getToolFormats(tool, lang)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
