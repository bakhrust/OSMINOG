import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { getToolFormats, getToolText, ToolDefinition, ToolId, TOOLS } from '../types/tools';
import { useLang } from '../utils/langContext';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelect: (id: ToolId) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose, onSelect }) => {
  const { lang, t } = useLang();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TOOLS;
    return TOOLS.filter((tool) => {
      const loc = getToolText(tool, lang);
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        loc.title.toLowerCase().includes(q) ||
        loc.description.toLowerCase().includes(q) ||
        loc.categoryLabel.toLowerCase().includes(q) ||
        tool.formats.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [query, lang]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      onSelect(filtered[activeIndex].id);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center sm:pt-[12vh] sm:px-4 bg-black/45 dark:bg-black/75"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('quickSearch')}
    >
      <div
        className="w-full sm:max-w-xl bg-white dark:bg-[#121419] border-t sm:border border-[#E4E5E9] dark:border-[#22252E] rounded-t-lg sm:rounded-md overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="w-9 h-1 bg-[#E4E5E9] dark:bg-[#22252E] rounded-full mx-auto mt-2.5 mb-0.5 sm:hidden" />

        <div className="flex items-center gap-2.5 px-3.5 sm:px-4 h-12 border-b border-[#E4E5E9] dark:border-[#22252E]">
          <Search className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('quickSearchPlaceholder')}
            className="w-full bg-transparent text-sm text-[#111215] dark:text-[#EDEDEF] placeholder:text-[#646975] dark:placeholder:text-[#8E95A4] focus:outline-none h-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-medium text-[#646975] hover:text-[#111215] dark:text-[#8E95A4] dark:hover:text-[#EDEDEF] px-2 py-1 rounded"
            >
              {t('clear')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-8 h-8 flex items-center justify-center text-[#646975] hover:text-[#111215] dark:text-[#8E95A4] dark:hover:text-[#EDEDEF] hover:bg-[#F7F7F8] dark:hover:bg-[#171920] rounded transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[62vh] sm:max-h-[380px] overflow-y-auto thin-scrollbar divide-y divide-[#E4E5E9] dark:divide-[#22252E]">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#646975] dark:text-[#8E95A4]">
              {t('noResults')} «{query}»
            </div>
          ) : (
            filtered.map((tool: ToolDefinition, idx: number) => {
              const isSelected = idx === activeIndex;
              const loc = getToolText(tool, lang);
              return (
                <button
                  key={tool.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelect(tool.id);
                    onClose();
                  }}
                  className={`w-full px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-4 text-start transition-colors ${
                    isSelected
                      ? 'bg-[#EFF4FF] dark:bg-[#182238]'
                      : 'hover:bg-[#F7F7F8] dark:hover:bg-[#171920]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] text-[#646975] dark:text-[#8E95A4]">
                      <span
                        className={
                          isSelected
                            ? 'text-[#1D4ED8] dark:text-[#60A5FA] font-medium'
                            : ''
                        }
                      >
                        {loc.categoryLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[10px]">{getToolFormats(tool, lang)}</span>
                    </div>
                    <p
                      className={`text-[13px] font-medium mt-0.5 truncate ${
                        isSelected
                          ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'text-[#111215] dark:text-[#EDEDEF]'
                      }`}
                    >
                      {loc.title}
                    </p>
                  </div>
                  <ArrowRight
                    className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                      isSelected
                        ? 'text-[#1D4ED8] dark:text-[#60A5FA] translate-x-0.5'
                        : 'text-[#9CA3AF] dark:text-[#4B5563]'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="hidden sm:flex px-4 py-2 border-t border-[#E4E5E9] dark:border-[#22252E] bg-[#F7F7F8] dark:bg-[#171920] items-center justify-between text-[11px] text-[#646975] dark:text-[#8E95A4]">
          <span>{t('paletteNavHint')}</span>
          <span className="font-mono tabular-nums">
            {filtered.length} / {TOOLS.length} · {t('paletteEscHint')}
          </span>
        </div>
      </div>
    </div>
  );
};
