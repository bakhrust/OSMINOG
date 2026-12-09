import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Heart, QrCode, X } from 'lucide-react';
import { copyToClipboard } from '../utils/format';
import { useLang } from '../utils/langContext';

interface DonateModalProps {
  open: boolean;
  onClose: () => void;
}

interface CryptoWallet {
  id: string;
  network: string;
  ticker: string;
  badge: string;
  address: string;
}

const CRYPTO_WALLETS: CryptoWallet[] = [
  {
    id: 'tron',
    network: 'Tron',
    ticker: 'TRX / USDT (TRC-20)',
    badge: 'TRC-20',
    address: 'TVm6o58KP3HxJu3RRjjjJqmUXrkBt35B9o',
  },
  {
    id: 'solana',
    network: 'Solana',
    ticker: 'SOL / USDC',
    badge: 'SOL',
    address: 'Q2xsDXD2jXd8FCtUXk67RCqp2iTX8wQ9PdovJdVjLay',
  },
  {
    id: 'ethereum',
    network: 'Ethereum',
    ticker: 'ETH / ERC-20',
    badge: 'ERC-20',
    address: '0x409b6636A131Dd8c8A8403761cE1986660aEaf50',
  },
  {
    id: 'bitcoin',
    network: 'Bitcoin',
    ticker: 'BTC',
    badge: 'BTC',
    address: 'bc1qhfh02rjr2akxaeht06vc0twhr7qvltycsws240',
  },
  {
    id: 'bsc',
    network: 'BSC',
    ticker: 'BNB Smart Chain (BEP-20)',
    badge: 'BEP-20',
    address: '0x409b6636A131Dd8c8A8403761cE1986660aEaf50',
  },
];

export const DonateModal: React.FC<DonateModalProps> = ({ open, onClose }) => {
  const { t } = useLang();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrWalletId, setQrWalletId] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!open) {
      setQrWalletId(null);
      setCopiedId(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!qrWalletId) {
      setQrDataUrl('');
      return;
    }
    const wallet = CRYPTO_WALLETS.find((w) => w.id === qrWalletId);
    if (!wallet) return;
    let cancelled = false;
    QRCode.toDataURL(wallet.address, {
      width: 240,
      margin: 2,
      color: { dark: '#131316', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [qrWalletId]);

  if (!open) return null;

  const handleCopy = async (wallet: CryptoWallet) => {
    const ok = await copyToClipboard(wallet.address);
    if (ok) {
      setCopiedId(wallet.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === wallet.id ? null : prev));
      }, 1500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#131316]/35 dark:bg-[#080908]/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="donate-modal-title"
    >
      <div
        className="animate-modal-in w-full sm:max-w-lg bg-white dark:bg-[#161718] border-t sm:border border-[#131316]/12 dark:border-white/12 rounded-t-[22px] sm:rounded-[22px] shadow-[0_24px_64px_-16px_rgba(19,19,22,0.28)] overflow-hidden pb-safe max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#131316]/15 dark:bg-white/15 rounded-full mx-auto mt-2.5 mb-0.5 sm:hidden shrink-0" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#131316]/8 dark:border-white/8 shrink-0">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 flex items-center justify-center shrink-0">
              <Heart className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C]" />
            </span>
            <div className="min-w-0">
              <h2
                id="donate-modal-title"
                className="font-display text-base font-bold text-[#131316] dark:text-[#F5F5F7] leading-snug"
              >
                {t('donateModalTitle')}
              </h2>
              <p className="text-xs text-[#5F5F6A] dark:text-[#9A9AA4] mt-0.5 leading-relaxed">
                {t('donateModalDesc')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-8 h-8 flex items-center justify-center text-[#5F5F6A] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] rounded-[10px] transition-colors duration-150 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hairline-divided Wallets List */}
        <div className="divide-y divide-[#131316]/8 dark:divide-white/8 overflow-y-auto thin-scrollbar">
          {CRYPTO_WALLETS.map((wallet) => {
            const isCopied = copiedId === wallet.id;
            const isQrOpen = qrWalletId === wallet.id;

            return (
              <div key={wallet.id} className="px-5 py-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span className="text-[13px] font-semibold text-[#131316] dark:text-[#F5F5F7]">
                      {wallet.network}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-[#4A6E16] dark:text-[#B8F25C]">
                      {wallet.badge}
                    </span>
                    <span className="text-[11px] text-[#5F5F6A] dark:text-[#9A9AA4] truncate hidden sm:inline">
                      · {wallet.ticker}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQrWalletId((prev) => (prev === wallet.id ? null : wallet.id))}
                      aria-label={`${t('donateQrShow')} ${wallet.network}`}
                      className={`inline-flex items-center gap-1 px-2.5 h-7.5 text-xs font-medium rounded-[10px] border transition-colors duration-150 ${
                        isQrOpen
                          ? 'luma-btn-dark border-transparent'
                          : 'bg-[#F5F5F7] dark:bg-[#1F211F] text-[#5F5F6A] dark:text-[#9A9AA4] border-[#131316]/8 dark:border-white/10 hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                      }`}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{t('donateQrShow')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(wallet)}
                      className={`inline-flex items-center gap-1 px-2.5 h-7.5 text-xs font-medium rounded-[10px] border transition-colors duration-150 ${
                        isCopied
                          ? 'bg-[#B8F25C]/25 text-[#4A6E16] border-[#4A6E16]/30 dark:bg-[#B8F25C]/15 dark:text-[#B8F25C] dark:border-[#B8F25C]/30'
                          : 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] border-[#131316]/12 dark:border-white/12 hover:bg-[#F5F5F7] dark:hover:bg-[#272A27]'
                      }`}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? t('donateCopied') : t('donateCopy')}</span>
                    </button>
                  </div>
                </div>

                <div className="font-mono text-xs text-[#131316] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#0E0F0E] border border-[#131316]/8 dark:border-white/8 rounded-[12px] px-3 py-2 break-all select-all">
                  {wallet.address}
                </div>

                {isQrOpen && qrDataUrl && (
                  <div className="pt-2 flex flex-col items-center gap-1.5 animate-panel-in">
                    <div className="p-2.5 bg-white rounded-[14px] border border-[#131316]/10 shadow-sm">
                      <img
                        src={qrDataUrl}
                        alt={`${wallet.network} QR`}
                        className="w-32 h-32 object-contain"
                      />
                    </div>
                    <p className="text-[11px] font-mono text-[#5F5F6A] dark:text-[#9A9AA4] text-center">
                      {t('donateQrHint')} {wallet.network} ({wallet.badge})
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] flex items-center justify-between gap-3 text-[11px] text-[#5F5F6A] dark:text-[#9A9AA4] shrink-0">
          <span>{t('donateThanks')}</span>
          <kbd className="hidden sm:inline-flex luma-kbd">ESC</kbd>
        </div>
      </div>
    </div>
  );
};
