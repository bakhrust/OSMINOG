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
  accentClass: string;
  address: string;
}

const CRYPTO_WALLETS: CryptoWallet[] = [
  {
    id: 'tron',
    network: 'Tron',
    ticker: 'TRX / USDT (TRC-20)',
    badge: 'TRC-20',
    accentClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900/60',
    address: 'TVm6o58KP3HxJu3RRjjjJqmUXrkBt35B9o',
  },
  {
    id: 'solana',
    network: 'Solana',
    ticker: 'SOL / USDC',
    badge: 'SOL',
    accentClass: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-900/60',
    address: 'Q2xsDXD2jXd8FCtUXk67RCqp2iTX8wQ9PdovJdVjLay',
  },
  {
    id: 'ethereum',
    network: 'Ethereum',
    ticker: 'ETH / ERC-20',
    badge: 'ERC-20',
    accentClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-900/60',
    address: '0x409b6636A131Dd8c8A8403761cE1986660aEaf50',
  },
  {
    id: 'bitcoin',
    network: 'Bitcoin',
    ticker: 'BTC',
    badge: 'BTC',
    accentClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/60',
    address: 'bc1qhfh02rjr2akxaeht06vc0twhr7qvltycsws240',
  },
  {
    id: 'bsc',
    network: 'BSC',
    ticker: 'BNB Smart Chain (BEP-20)',
    badge: 'BEP-20',
    accentClass: 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-950/50 dark:text-yellow-300 dark:border-yellow-900/60',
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
      color: { dark: '#18181B', light: '#FFFFFF' },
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-zinc-950/40 dark:bg-black/70 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="donate-modal-title"
    >
      <div
        className="w-full sm:max-w-lg bg-white dark:bg-[#18181B] border-t sm:border border-zinc-200 dark:border-zinc-800 rounded-t-2xl sm:rounded-xl shadow-xl overflow-hidden pb-safe max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mt-3 mb-1 sm:hidden shrink-0" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-orange-50 text-[#EA580C] dark:bg-orange-950/60 dark:text-orange-400">
              <Heart className="w-4 h-4 fill-current" />
            </span>
            <div className="min-w-0">
              <h2
                id="donate-modal-title"
                className="text-base font-semibold text-zinc-950 dark:text-zinc-50 leading-snug"
              >
                {t('donateModalTitle')}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                {t('donateModalDesc')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Wallets List */}
        <div className="p-4 sm:p-5 space-y-2.5 overflow-y-auto">
          {CRYPTO_WALLETS.map((wallet) => {
            const isCopied = copiedId === wallet.id;
            const isQrOpen = qrWalletId === wallet.id;

            return (
              <div
                key={wallet.id}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3 space-y-2.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      {wallet.network}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-mono font-medium rounded border ${wallet.accentClass}`}
                    >
                      {wallet.badge}
                    </span>
                    <span className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate hidden sm:inline">
                      {wallet.ticker}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQrWalletId((prev) => (prev === wallet.id ? null : wallet.id))}
                      aria-label={`${t('donateQrShow')} ${wallet.network}`}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded border transition-colors ${
                        isQrOpen
                          ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100'
                          : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500'
                      }`}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{t('donateQrShow')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(wallet)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                        isCopied
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                          : 'bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 border-zinc-200 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500'
                      }`}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? t('donateCopied') : t('donateCopy')}</span>
                    </button>
                  </div>
                </div>

                <div className="font-mono text-xs text-zinc-700 dark:text-zinc-300 bg-white dark:bg-[#111113] border border-zinc-200/80 dark:border-zinc-800 rounded px-2.5 py-2 break-all select-all">
                  {wallet.address}
                </div>

                {isQrOpen && qrDataUrl && (
                  <div className="pt-1 flex flex-col items-center gap-2 border-t border-zinc-200/70 dark:border-zinc-800/70">
                    <div className="mt-2 p-2 bg-white rounded-lg border border-zinc-200">
                      <img
                        src={qrDataUrl}
                        alt={`${wallet.network} QR`}
                        className="w-36 h-36 object-contain"
                      />
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 text-center">
                      {t('donateQrHint')} {wallet.network} ({wallet.badge})
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 flex items-center justify-between gap-3 text-[11px] text-zinc-500 dark:text-zinc-400 shrink-0">
          <span>{t('donateThanks')}</span>
          <span className="hidden sm:inline font-mono shrink-0">{t('paletteEscHint')}</span>
        </div>
      </div>
    </div>
  );
};
