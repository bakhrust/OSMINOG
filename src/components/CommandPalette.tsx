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
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center sm:pt-[12vh] sm:px-4 bg-zinc-950/45 dark:bg-black/75 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('quickSearch')}
    >
      <div
        className="w-full sm:max-w-2xl bg-white dark:bg-[#13151A] border-t sm:border border-zinc-200 dark:border-zinc-800 rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="w-9 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mt-3 mb-1 sm:hidden" />

        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
          <Search className="w-4 h-4 text-[#EA580C] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('quickSearchPlaceholder')}
            className="w-full bg-transparent text-base sm:text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none min-h-[40px]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-medium text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 px-2 py-1 rounded"
            >
              {t('clear')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 sm:w-4 sm:h-4" />
          </button>
        </div>

        <div className="max-h-[62vh] sm:max-h-[400px] overflow-y-auto thin-scrollbar divide-y divide-zinc-100 dark:divide-zinc-800/80">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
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
                  className={`w-full px-4 sm:px-5 py-3 min-h-[56px] flex items-center justify-between gap-4 text-start transition-colors ${
                    isSelected
                      ? 'bg-orange-50/70 dark:bg-orange-950/20'
                      : 'hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className={isSelected ? 'text-[#EA580C] dark:text-orange-400 font-medium' : ''}>
                        {loc.categoryLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[11px]">{getToolFormats(tool, lang)}</span>
                    </div>
                    <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 mt-0.5 truncate">
                      {loc.title}
                    </p>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isSelected ? 'text-[#EA580C] dark:text-orange-400 translate-x-0.5' : 'text-zinc-300 dark:text-zinc-600'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        <div className="hidden sm:flex px-5 py-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#0B0C0F] items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>{t('paletteNavHint')}</span>
          <span className="font-mono text-[11px] tabular-nums">
            {filtered.length} / {TOOLS.length} · {t('paletteEscHint')}
          </span>
        </div>
      </div>
    </div>
  );
};
