import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';
import { useLang } from '../utils/langContext';

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({ open, onClose }) => {
  const { t, tx } = useLang();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const shortcuts: { keys: string[]; label: string }[] = [
    { keys: ['Ctrl / ⌘', 'K'], label: tx('Быстрый поиск инструментов и команд') },
    { keys: ['/'], label: tx('Фокус поиска или быстрый поиск') },
    { keys: ['Ctrl / ⌘', 'V'], label: tx('Вставить файл, фото, JSON или текст из буфера') },
    { keys: ['?'], label: tx('Открыть шпаргалку горячих клавиш') },
    { keys: ['Alt', '←'], label: tx('Вернуться к каталогу инструментов') },
    { keys: ['Alt', '['], label: tx('Предыдущий инструмент в категории') },
    { keys: ['Alt', ']'], label: tx('Следующий инструмент в категории') },
    { keys: ['↑', '↓'], label: tx('Навигация по списку в быстром поиске') },
    { keys: ['Enter'], label: tx('Открыть выбранный инструмент или команду') },
    { keys: ['ESC'], label: tx('Закрыть окно или панель') },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#131316]/40 dark:bg-[#080908]/78 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={tx('Горячие клавиши')}
    >
      <div
        className="animate-modal-in w-full sm:max-w-md bg-white dark:bg-[#161718] border-t sm:border border-[#131316]/12 dark:border-white/12 rounded-t-[22px] sm:rounded-[20px] shadow-[0_24px_64px_-16px_rgba(19,19,22,0.28)] overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#131316]/15 dark:bg-white/15 rounded-full mx-auto mt-2.5 sm:hidden" />

        <div className="px-5 py-4 border-b border-[#131316]/8 dark:border-white/8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C]" />
            <h2 className="font-display text-sm font-bold text-[#131316] dark:text-[#F5F5F7]">
              {tx('Горячие клавиши')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-8 h-8 flex items-center justify-center text-[#3A3A44] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] rounded-[10px] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-[#131316]/6 dark:divide-white/6">
          {shortcuts.map((row, idx) => (
            <div key={idx} className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="text-xs text-[#131316] dark:text-[#F5F5F7]">{row.label}</span>
              <div className="flex items-center gap-1 shrink-0">
                {row.keys.map((k) => (
                  <kbd key={k} className="luma-kbd">
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
