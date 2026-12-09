import React, { useEffect } from 'react';
import { ArrowUpRight, Heart, X } from 'lucide-react';
import { useLang } from '../utils/langContext';

interface SupportPopupModalProps {
  open: boolean;
  onClose: () => void;
  onSupport: () => void;
}

export const SupportPopupModal: React.FC<SupportPopupModalProps> = ({
  open,
  onClose,
  onSupport,
}) => {
  const { t } = useLang();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#131316]/35 dark:bg-[#080908]/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-popup-title"
    >
      <div
        className="animate-modal-in w-full sm:max-w-md bg-white dark:bg-[#161718] border-t sm:border border-[#131316]/12 dark:border-white/12 rounded-t-[22px] sm:rounded-[22px] shadow-[0_24px_64px_-16px_rgba(19,19,22,0.28)] overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#131316]/15 dark:bg-white/15 rounded-full mx-auto mt-2.5 mb-0.5 sm:hidden" />

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-full bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/10 flex items-center justify-center shrink-0">
                <Heart className="w-4.5 h-4.5 text-[#4A6E16] dark:text-[#B8F25C]" />
              </span>
              <p className="font-mono text-[11px] font-medium text-[#4A6E16] dark:text-[#B8F25C] leading-snug">
                {t('supportPopupKicker')}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t('close')}
              className="w-9 h-9 -mt-1 -me-1 flex items-center justify-center text-[#5F5F6A] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] rounded-[11px] transition-colors duration-150 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2.5">
            <h2
              id="support-popup-title"
              className="font-display text-xl sm:text-[22px] font-bold tracking-[-0.03em] text-[#131316] dark:text-[#F5F5F7] leading-[1.2] text-balance"
            >
              {t('supportPopupTitle')}
            </h2>
            <p className="text-sm text-[#5F5F6A] dark:text-[#9A9AA4] leading-relaxed">
              {t('supportPopupDesc')}
            </p>
          </div>

          <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={onSupport}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-xs font-semibold luma-btn-dark rounded-[12px] whitespace-nowrap"
            >
              <Heart className="w-3.5 h-3.5 text-[#B8F25C] dark:text-[#131316]" />
              <span>{t('supportPopupAction')}</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-80" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center px-4 min-h-[44px] text-xs font-medium text-[#5F5F6A] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] hover:bg-[#ECECEF] dark:hover:bg-[#272A27] border border-[#131316]/8 dark:border-white/10 rounded-[12px] transition-colors duration-150 whitespace-nowrap"
            >
              {t('supportPopupDismiss')}
            </button>
          </div>
        </div>

        <div className="px-6 py-3 border-t border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] flex items-center justify-between gap-3 text-[11px] text-[#5F5F6A] dark:text-[#9A9AA4]">
          <span>{t('supportPopupNote')}</span>
          <kbd className="hidden sm:inline-flex luma-kbd">ESC</kbd>
        </div>
      </div>
    </div>
  );
};
