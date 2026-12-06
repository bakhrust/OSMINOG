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
      color: { dark: '#14161B', light: '#FCFCFD' },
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#14161B]/40 dark:bg-[#08090B]/70 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="donate-modal-title"
    >
      <div
        className="animate-modal-in w-full sm:max-w-lg bg-[#FCFCFD] dark:bg-[#16181E] border-t sm:border border-[#E3E6EC] dark:border-[#262934] rounded-t-[12px] sm:rounded-[10px] overflow-hidden pb-safe max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#E3E6EC] dark:bg-[#262934] rounded-full mx-auto mt-2.5 mb-0.5 sm:hidden shrink-0" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[#E3E6EC] dark:border-[#262934] shrink-0">
          <div className="flex items-start gap-2.5 min-w-0">
            <Heart className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 mt-1" />
            <div className="min-w-0">
              <h2
                id="donate-modal-title"
                className="text-sm font-semibold text-[#14161B] dark:text-[#ECEEF2] leading-snug"
              >
                {t('donateModalTitle')}
              </h2>
              <p className="text-xs text-[#575E6B] dark:text-[#98A0AF] mt-0.5 leading-relaxed">
                {t('donateModalDesc')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-8 h-8 flex items-center justify-center text-[#575E6B] hover:text-[#14161B] dark:text-[#98A0AF] dark:hover:text-[#ECEEF2] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028] rounded-lg transition-colors duration-150 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hairline-divided Wallets List */}
        <div className="divide-y divide-[#E3E6EC] dark:divide-[#262934] overflow-y-auto thin-scrollbar">
          {CRYPTO_WALLETS.map((wallet) => {
            const isCopied = copiedId === wallet.id;
            const isQrOpen = qrWalletId === wallet.id;

            return (
              <div key={wallet.id} className="px-4 sm:px-5 py-3 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span className="text-[13px] font-semibold text-[#14161B] dark:text-[#ECEEF2]">
                      {wallet.network}
                    </span>
                    <span className="font-mono text-[11px] text-[#1D4ED8] dark:text-[#60A5FA]">
                      {wallet.badge}
                    </span>
                    <span className="text-[11px] text-[#575E6B] dark:text-[#98A0AF] truncate hidden sm:inline">
                      · {wallet.ticker}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQrWalletId((prev) => (prev === wallet.id ? null : wallet.id))}
                      aria-label={`${t('donateQrShow')} ${wallet.network}`}
                      className={`inline-flex items-center gap-1 px-2.5 h-7 text-xs font-medium rounded-lg border transition-colors duration-150 ${
                        isQrOpen
                          ? 'bg-[#1D4ED8] text-[#FCFCFD] border-[#1D4ED8] dark:bg-[#3B82F6] dark:border-[#3B82F6]'
                          : 'bg-[#EFF1F5] dark:bg-[#1D2028] text-[#575E6B] dark:text-[#98A0AF] border-[#E3E6EC] dark:border-[#262934] hover:text-[#14161B] dark:hover:text-[#ECEEF2]'
                      }`}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{t('donateQrShow')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(wallet)}
                      className={`inline-flex items-center gap-1 px-2.5 h-7 text-xs font-medium rounded-lg border transition-colors duration-150 ${
                        isCopied
                          ? 'bg-emerald-50 text-[#15803D] border-emerald-300 dark:bg-emerald-950/40 dark:text-[#4ADE80] dark:border-emerald-900'
                          : 'bg-[#FCFCFD] dark:bg-[#16181E] text-[#14161B] dark:text-[#ECEEF2] border-[#E3E6EC] dark:border-[#262934] hover:border-[#CFD5DF] dark:hover:border-[#353A48]'
                      }`}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? t('donateCopied') : t('donateCopy')}</span>
                    </button>
                  </div>
                </div>

                <div className="font-mono text-xs text-[#14161B] dark:text-[#ECEEF2] bg-[#F6F7F9] dark:bg-[#101114] border border-[#E3E6EC] dark:border-[#262934] rounded-lg px-2.5 py-1.5 break-all select-all">
                  {wallet.address}
                </div>

                {isQrOpen && qrDataUrl && (
                  <div className="pt-2 flex flex-col items-center gap-1.5 animate-panel-in">
                    <div className="p-2 bg-[#FCFCFD] rounded-lg border border-[#E3E6EC]">
                      <img
                        src={qrDataUrl}
                        alt={`${wallet.network} QR`}
                        className="w-32 h-32 object-contain"
                      />
                    </div>
                    <p className="text-[11px] font-mono text-[#575E6B] dark:text-[#98A0AF] text-center">
                      {t('donateQrHint')} {wallet.network} ({wallet.badge})
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-2.5 border-t border-[#E3E6EC] dark:border-[#262934] bg-[#EFF1F5] dark:bg-[#1D2028] flex items-center justify-between gap-3 text-[11px] text-[#575E6B] dark:text-[#98A0AF] shrink-0">
          <span>{t('donateThanks')}</span>
          <span className="hidden sm:inline font-mono shrink-0">{t('paletteEscHint')}</span>
        </div>
      </div>
    </div>
  );
};
