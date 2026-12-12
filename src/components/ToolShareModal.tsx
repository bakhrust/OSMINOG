import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, QrCode, Share2, X } from 'lucide-react';
import { copyToClipboard } from '../utils/format';
import { useLang } from '../utils/langContext';

interface ToolShareModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  url: string;
}

export const ToolShareModal: React.FC<ToolShareModalProps> = ({ open, onClose, title, url }) => {
  const { t, tx } = useLang();
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const canShareUrl = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!open || !url) return;
    let cancelled = false;
    void QRCode.toDataURL(url, {
      width: 320,
      margin: 2,
      color: { dark: '#131316', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((dataUrl) => {
        if (!cancelled) setQrUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [open, url]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#131316]/40 dark:bg-[#080908]/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={tx('Поделиться инструментом')}
    >
      <div
        className="animate-modal-in w-full sm:max-w-sm bg-white dark:bg-[#161718] border-t sm:border border-[#131316]/12 dark:border-white/12 rounded-t-[22px] sm:rounded-[22px] shadow-[0_24px_64px_-16px_rgba(19,19,22,0.28)] overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#131316]/15 dark:bg-white/15 rounded-full mx-auto mt-2.5 sm:hidden" />
        <div className="px-5 py-4 border-b border-[#131316]/8 dark:border-white/8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <QrCode className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
            <h2 className="font-display text-sm font-bold text-[#131316] dark:text-[#F5F5F7] truncate">
              {tx('Поделиться инструментом')}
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

        <div className="p-5 space-y-4">
          <div className="text-center space-y-1">
            <p className="text-xs font-semibold text-[#131316] dark:text-[#F5F5F7] truncate">{title}</p>
            <p className="text-[11px] text-[#52525E] dark:text-[#9A9AA4]">
              {tx('Наведите камеру телефона, чтобы открыть инструмент без ввода адреса.')}
            </p>
          </div>

          {qrUrl && (
            <div className="mx-auto w-44 h-44 p-2.5 rounded-[18px] bg-white border border-[#131316]/10 shadow-sm flex items-center justify-center">
              <img src={qrUrl} alt={title} className="w-full h-full object-contain rounded-[10px]" />
            </div>
          )}

          <div className="p-2 rounded-[12px] bg-[#F5F5F7] dark:bg-[#0E0F0E] border border-[#131316]/8 dark:border-white/8 flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={url}
              onClick={(e) => e.currentTarget.select()}
              className="flex-1 min-w-0 bg-transparent px-1.5 font-mono text-[11px] text-[#3A3A44] dark:text-[#D4D4D8] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                if (await copyToClipboard(url)) {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                }
              }}
              className="flex-1 h-10 px-4 text-xs font-semibold luma-btn-dark rounded-[11px] inline-flex items-center justify-center gap-1.5"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#B8F25C] dark:text-[#131316]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#B8F25C] dark:text-[#131316]" />
              )}
              <span>{copied ? tx('Ссылка скопирована') : tx('Копировать ссылку')}</span>
            </button>

            {canShareUrl && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.share({ title, url });
                  } catch {
                    // ignore share cancel
                  }
                }}
                aria-label={tx('Поделиться')}
                title={tx('Поделиться')}
                className="w-10 h-10 rounded-[11px] border border-[#131316]/10 dark:border-white/12 bg-[#F5F5F7] dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] hover:border-[#4A6E16]/50 dark:hover:border-[#B8F25C]/50 inline-flex items-center justify-center shrink-0"
              >
                <Share2 className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
