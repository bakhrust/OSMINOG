import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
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

  useEffect(() => {
    if (!open) return;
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

  const visibleCategories =
    catTab === 'all' ? categories : categories.filter((c) => c.id === catTab);

  return (
    <div
      className="fixed inset-x-0 top-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px))] z-[35] md:hidden flex flex-col bg-white dark:bg-[#111113]"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('brand')} — ${t('services')}`}
    >
      {/* Top Bar */}
      <div className="h-14 px-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <p className="text-base font-semibold text-zinc-950 dark:text-zinc-50 leading-none">
            {t('services')}
          </p>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            {TOOLS.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 rounded-md"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Category Filter Strip */}
      <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#161619] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        {(['all', 'images', 'pdf', 'office', 'dev', 'design'] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setCatTab(id)}
            className={`px-3 min-h-[36px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
              catTab === id
                ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                : 'bg-white dark:bg-[#111113] text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800'
            }`}
          >
            {filterLabels[id]}
          </button>
        ))}
      </div>

      {/* Tile Grid Grouped by Category */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {visibleCategories.map((cat, idx) => {
          const CatIcon = cat.icon;
          const items = TOOLS.filter((t) => t.category === cat.id);

          return (
            <section key={cat.id} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${cat.iconBox}`}
                  >
                    <CatIcon className="w-3.5 h-3.5" />
                  </span>
                  <h2 className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                    <span className="font-mono text-zinc-400 mr-1.5 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {cat.title}
                  </h2>
                </div>
                <span className="font-mono text-xs text-zinc-400 tabular-nums shrink-0">
                  {items.length}
                </span>
              </div>

              {/* 2-Column Clean Flat Tile Grid */}
              <div className="grid grid-cols-2 gap-2">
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
                      className={`p-3.5 min-h-[94px] rounded-lg border text-left flex flex-col justify-between gap-2.5 transition-colors ${
                        isCurrent
                          ? 'bg-orange-50/70 dark:bg-orange-950/20 border-[#EA580C] dark:border-[#FB923C]'
                          : 'bg-white dark:bg-[#18181B] border-zinc-200 dark:border-zinc-800 active:bg-zinc-50 dark:active:bg-zinc-900'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${cat.iconBox}`}
                      >
                        <ToolIcon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-[13px] font-semibold leading-snug line-clamp-2 ${
                            isCurrent
                              ? 'text-[#EA580C] dark:text-[#FB923C]'
                              : 'text-zinc-950 dark:text-zinc-50'
                          }`}
                        >
                          {loc.shortTitle}
                        </p>
                        <p className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5">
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
