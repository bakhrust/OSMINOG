import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { getToolFormats, getToolText, ToolDefinition, ToolId, TOOLS } from '../types/tools';
import { useLang } from '../utils/langContext';
import { preloadTool } from '../utils/toolLoaders';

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

  useEffect(() => {
    if (open && filtered[activeIndex]) {
      preloadTool(filtered[activeIndex].id);
    }
  }, [open, activeIndex, filtered]);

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
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center sm:pt-[12vh] sm:px-4 bg-[#131316]/35 dark:bg-[#080908]/75 backdrop-blur-sm"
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
            placeholder={t('quickSearchPlaceholder')}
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

        <div className="max-h-[62vh] sm:max-h-[380px] overflow-y-auto thin-scrollbar divide-y divide-[#131316]/6 dark:divide-white/6">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#3A3A44] dark:text-[#9A9AA4]">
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
                  onMouseEnter={() => {
                    setActiveIndex(idx);
                    preloadTool(tool.id);
                  }}
                  onFocus={() => preloadTool(tool.id)}
                  onClick={() => {
                    onSelect(tool.id);
                    onClose();
                  }}
                  className={`w-full px-4 py-2.5 flex items-center justify-between gap-4 text-start transition-colors duration-150 ${
                    isSelected
                      ? 'bg-[#F5F5F7] dark:bg-[#1F211F]'
                      : 'hover:bg-[#F5F5F7]/70 dark:hover:bg-[#1C1E1C]'
                  }`}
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
                      <span className="font-mono text-[10px] text-[#52525E] dark:text-[#71717A]">
                        {getToolFormats(tool, lang)}
                      </span>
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
              );
            })
          )}
        </div>

        <div className="hidden sm:flex px-4 py-2.5 border-t border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] items-center justify-between text-[11px] text-[#3A3A44] dark:text-[#9A9AA4]">
          <span>{t('paletteNavHint')}</span>
          <span className="font-mono tabular-nums flex items-center gap-2">
            <span>
              {filtered.length} / {TOOLS.length}
            </span>
            <kbd className="luma-kbd">ESC</kbd>
          </span>
        </div>
      </div>
    </div>
  );
};
