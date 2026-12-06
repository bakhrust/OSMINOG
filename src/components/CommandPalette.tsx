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
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center sm:pt-[12vh] sm:px-4 bg-[#14161B]/40 dark:bg-[#08090B]/70 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('quickSearch')}
    >
      <div
        className="animate-modal-in w-full sm:max-w-xl bg-[#FCFCFD] dark:bg-[#16181E] border-t sm:border border-[#E3E6EC] dark:border-[#262934] rounded-t-[12px] sm:rounded-[10px] overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="w-9 h-1 bg-[#E3E6EC] dark:bg-[#262934] rounded-full mx-auto mt-2.5 mb-0.5 sm:hidden" />

        <div className="flex items-center gap-2.5 px-3.5 sm:px-4 h-12 border-b border-[#E3E6EC] dark:border-[#262934]">
          <Search className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('quickSearchPlaceholder')}
            className="w-full bg-transparent text-sm text-[#14161B] dark:text-[#ECEEF2] placeholder:text-[#767E8C] dark:placeholder:text-[#6C7484] focus:outline-none h-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-medium text-[#575E6B] hover:text-[#14161B] dark:text-[#98A0AF] dark:hover:text-[#ECEEF2] px-2 py-1 rounded transition-colors duration-150"
            >
              {t('clear')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-8 h-8 flex items-center justify-center text-[#575E6B] hover:text-[#14161B] dark:text-[#98A0AF] dark:hover:text-[#ECEEF2] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028] rounded-lg transition-colors duration-150 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[62vh] sm:max-h-[380px] overflow-y-auto thin-scrollbar divide-y divide-[#E3E6EC] dark:divide-[#262934]">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#575E6B] dark:text-[#98A0AF]">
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
                  className={`w-full px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-4 text-start transition-colors duration-150 ${
                    isSelected
                      ? 'bg-[#EEF3FE] dark:bg-[#17223B]'
                      : 'hover:bg-[#F2F4F7] dark:hover:bg-[#1C1F27]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[11px] text-[#767E8C] dark:text-[#6C7484]">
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
                          : 'text-[#14161B] dark:text-[#ECEEF2]'
                      }`}
                    >
                      {loc.title}
                    </p>
                  </div>
                  <ArrowRight
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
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

        <div className="hidden sm:flex px-4 py-2 border-t border-[#E3E6EC] dark:border-[#262934] bg-[#EFF1F5] dark:bg-[#1D2028] items-center justify-between text-[11px] text-[#575E6B] dark:text-[#98A0AF]">
          <span>{t('paletteNavHint')}</span>
          <span className="font-mono tabular-nums">
            {filtered.length} / {TOOLS.length} · {t('paletteEscHint')}
          </span>
        </div>
      </div>
    </div>
  );
};
