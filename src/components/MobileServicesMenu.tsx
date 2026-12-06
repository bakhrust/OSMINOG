import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { getToolFormats, getToolText, ToolCategory, ToolDefinition, ToolId, TOOLS } from '../types/tools';
import { useLang } from '../utils/langContext';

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
    video: t('shortVideo'),
    audio: t('shortAudio'),
    pdf: t('shortPdf'),
    office: t('shortOffice'),
    business: t('shortBusiness'),
    text: t('shortText'),
    security: t('shortSecurity'),
    dev: t('shortDev'),
    design: t('shortDesign'),
  };

  const q = localQuery.trim().toLowerCase();
  const visibleCategories =
    catTab === 'all' ? categories : categories.filter((c) => c.id === catTab);

  return (
    <div
      className="fixed inset-x-0 top-0 bottom-[calc(3.25rem+env(safe-area-inset-bottom,0px))] z-[35] lg:hidden flex flex-col bg-[#F6F7F9] dark:bg-[#101114] animate-panel-in"
      role="dialog"
      aria-modal="true"
      aria-label={`${t('brand')} — ${t('services')}`}
    >
      {/* Top Bar */}
      <div className="h-12 px-4 border-b border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-baseline gap-2 min-w-0">
          <p className="font-display text-sm font-bold text-[#14161B] dark:text-[#ECEEF2] leading-none">
            {t('services')}
          </p>
          <span className="font-mono text-xs text-[#767E8C] dark:text-[#6C7484] tabular-nums">
            {TOOLS.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="w-10 h-10 flex items-center justify-center text-[#575E6B] dark:text-[#98A0AF] hover:text-[#14161B] dark:hover:text-[#ECEEF2] rounded-lg transition-colors duration-150"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Inline Filter + Category Strip */}
      <div className="px-4 py-2.5 border-b border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E] space-y-2 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#767E8C] dark:text-[#6C7484] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full h-9 ps-8 pe-8 text-xs bg-[#F6F7F9] dark:bg-[#101114] border border-[#E3E6EC] dark:border-[#262934] text-[#14161B] dark:text-[#ECEEF2] placeholder:text-[#767E8C] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
          />
          {localQuery && (
            <button
              type="button"
              onClick={() => setLocalQuery('')}
              aria-label={t('clear')}
              className="absolute end-2 top-1/2 -translate-y-1/2 p-1 text-[#767E8C] hover:text-[#14161B] dark:hover:text-[#ECEEF2]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(['all', 'images', 'video', 'audio', 'pdf', 'office', 'business', 'text', 'security', 'dev', 'design'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setCatTab(id)}
              className={`px-2.5 h-7 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors duration-150 ${
                catTab === id
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-[#FCFCFD] border-transparent'
                  : 'bg-[#EFF1F5] dark:bg-[#1D2028] text-[#575E6B] dark:text-[#98A0AF] border-[#E3E6EC] dark:border-[#262934]'
              }`}
            >
              {filterLabels[id]}
            </button>
          ))}
        </div>
      </div>

      {/* Compact Clean Tool Cards Grouped by Category (no colored icon squares) */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 thin-scrollbar">
        {visibleCategories.map((cat) => {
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
                <h2 className="text-xs font-semibold text-[#14161B] dark:text-[#ECEEF2] truncate">
                  {cat.title}
                </h2>
                <span className="font-mono text-[11px] text-[#767E8C] dark:text-[#6C7484] tabular-nums shrink-0">
                  {items.length}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {items.map((tool: ToolDefinition) => {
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
                      className={`p-3 min-h-[76px] text-start flex flex-col justify-between gap-2 rounded-[10px] border transition-colors duration-150 ${
                        isCurrent
                          ? 'bg-[#EEF3FE] dark:bg-[#17223B] border-[#1D4ED8]/40 dark:border-[#3B82F6]/40'
                          : 'bg-[#FCFCFD] dark:bg-[#16181E] border-[#E3E6EC] dark:border-[#262934] active:bg-[#F2F4F7] dark:active:bg-[#1C1F27]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="font-mono text-[10px] text-[#767E8C] dark:text-[#6C7484] truncate">
                          {getToolFormats(tool, lang).split('·')[0].trim()}
                        </span>
                        <ArrowUpRight className="w-3 h-3 text-[#767E8C] shrink-0" />
                      </div>
                      <p
                        className={`text-xs font-semibold leading-snug line-clamp-2 ${
                          isCurrent
                            ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                            : 'text-[#14161B] dark:text-[#ECEEF2]'
                        }`}
                      >
                        {loc.shortTitle}
                      </p>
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
