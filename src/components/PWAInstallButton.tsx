import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Download, Monitor, Smartphone, WifiOff, X } from 'lucide-react';
import { useLang } from '../utils/langContext';
import { useOnlineStatus, usePWAInstall } from '../utils/usePWAInstall';

const PWA_BANNER_DISMISSED_KEY = 'intab_pwa_banner_dismissed_v1';
const PWA_BANNER_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

interface InstallGuideModalProps {
  open: boolean;
  isIOS: boolean;
  onClose: () => void;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({ open, isIOS, onClose }) => {
  const { tx } = useLang();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center sm:p-4 bg-[#131316]/45 dark:bg-[#080908]/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="animate-modal-in w-full sm:max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-t-[22px] sm:rounded-[20px] bg-white dark:bg-[#161718] border-t sm:border border-[#131316]/12 dark:border-white/12 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-[10px] bg-[#B8F25C]/25 dark:bg-[#B8F25C]/15 text-[#4A6E16] dark:text-[#B8F25C] flex items-center justify-center shrink-0">
              {isIOS ? <Smartphone className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
            </span>
            <h3 className="font-display text-base font-bold text-[#131316] dark:text-[#F5F5F7] truncate">
              {isIOS ? tx('Установить на iPhone / iPad') : tx('Установить как приложение')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tx('Закрыть')}
            className="p-1.5 text-[#52525E] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-white rounded-lg shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#3A3A44] dark:text-[#D4D4D8] leading-relaxed">
          {tx('После установки все 111 инструментов будут открываться в отдельном окне и работать прямо на устройстве.')}
        </p>

        {isIOS ? (
          <ol className="space-y-2 text-xs text-[#131316] dark:text-[#F5F5F7] list-decimal ps-4 leading-relaxed">
            <li>{tx('Нажмите кнопку «Поделиться» в нижней панели Safari.')}</li>
            <li>{tx('Прокрутите вниз и выберите «На экран «Домой»».')}</li>
          </ol>
        ) : (
          <ul className="space-y-2 text-xs text-[#131316] dark:text-[#F5F5F7] leading-relaxed">
            <li className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C] shrink-0 mt-0.5" />
              <span>{tx('В Chrome / Edge / Яндекс Браузере нажмите значок установки в правой части адресной строки (или меню ⋮ → «Установить приложение»).')}</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C] shrink-0 mt-0.5" />
              <span>{tx('В Safari на Mac откройте меню «Файл» → «Добавить в Dock».')}</span>
            </li>
          </ul>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-[11px] luma-btn-dark text-xs font-semibold"
        >
          {tx('Понятно')}
        </button>
      </div>
    </div>,
    document.body
  );
};

export const PWAInstallButton: React.FC<{ variant?: 'header' | 'menu' }> = ({
  variant = 'header',
}) => {
  const { tx } = useLang();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title={tx('Установить как приложение')}
        className={
          variant === 'menu'
            ? 'w-full inline-flex items-center justify-center gap-2 px-3 h-9 text-xs font-medium text-[#131316] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/12 dark:border-white/14 rounded-[11px] hover:border-[#4A6E16]/50 dark:hover:border-[#B8F25C]/50 transition-colors'
            : 'hidden sm:inline-flex items-center gap-1.5 px-2.5 h-8.5 text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] bg-[#F5F5F7] dark:bg-[#161718] hover:border-[#131316]/20 dark:hover:border-white/20 hover:text-[#131316] dark:hover:text-[#F5F5F7] border border-[#131316]/8 dark:border-white/10 rounded-[10px] transition-colors duration-150 whitespace-nowrap shrink-0'
        }
      >
        {isIOS ? (
          <Smartphone className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
        )}
        <span className={variant === 'menu' ? '' : 'hidden xl:inline'}>{tx('Установить')}</span>
      </button>

      <InstallGuideModal open={showGuide} isIOS={isIOS} onClose={() => setShowGuide(false)} />
    </>
  );
};

export const PWAInstallNotification: React.FC = () => {
  const { tx } = useLang();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [showGuide, setShowGuide] = useState(false);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      const raw = localStorage.getItem(PWA_BANNER_DISMISSED_KEY);
      if (!raw) return false;
      const ts = Number(raw);
      return Number.isFinite(ts) && Date.now() - ts < PWA_BANNER_COOLDOWN_MS;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (isInstalled || dismissed) return;
    const timer = window.setTimeout(() => setVisible(true), 2400);
    return () => window.clearTimeout(timer);
  }, [isInstalled, dismissed]);

  const dismiss = () => {
    setDismissed(true);
    setVisible(false);
    try {
      localStorage.setItem(PWA_BANNER_DISMISSED_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  };

  const handleInstall = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        dismiss();
      }
      return;
    }
    setShowGuide(true);
  };

  if (isInstalled || dismissed || !visible || !isOnline) {
    return (
      <InstallGuideModal open={showGuide} isIOS={isIOS} onClose={() => setShowGuide(false)} />
    );
  }

  return (
    <>
      <aside
        role="region"
        aria-label={tx('Установите InTab как приложение')}
        className="animate-modal-in fixed bottom-[68px] md:bottom-5 start-4 z-40 w-[calc(100vw-2rem)] max-w-[350px] rounded-[18px] bg-[#131316] dark:bg-[#161718] text-[#F5F5F7] border border-[#B8F25C]/30 p-4 shadow-[0_20px_50px_-14px_rgba(19,19,22,0.5)] space-y-3"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8.5 h-8.5 rounded-[10px] bg-[#B8F25C] text-[#131316] flex items-center justify-center shrink-0 mt-0.5">
              <Download className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B8F25C]">
                  {tx('Быстрый запуск')}
                </span>
              </div>
              <h3 className="font-display text-[13px] font-bold text-white leading-snug">
                {tx('Установите InTab как приложение')}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={dismiss}
            aria-label={tx('Закрыть')}
            className="p-1 text-[#9A9AA4] hover:text-white rounded-lg transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[11px] text-[#D4D4D8] leading-relaxed">
          {tx('Открывается в отдельном окне без вкладок браузера и обрабатывает файлы прямо на устройстве.')}
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="flex-1 h-8.5 px-3 rounded-[10px] bg-[#B8F25C] hover:bg-[#C6F676] text-[#131316] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{tx('Установить')}</span>
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="h-8.5 px-3 rounded-[10px] bg-white/[0.07] hover:bg-white/[0.12] text-[#D4D4D8] hover:text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            {tx('Позже')}
          </button>
        </div>
      </aside>

      <InstallGuideModal open={showGuide} isIOS={isIOS} onClose={() => setShowGuide(false)} />
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const { tx } = useLang();
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[68px] md:bottom-4 start-4 z-50 flex items-center gap-2 rounded-[12px] bg-[#131316] text-[#F5F5F7] border border-[#B8F25C]/40 px-3 py-2 text-xs font-medium shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#B8F25C] shrink-0" />
      <span>{tx('Нет подключения к интернету')}</span>
    </div>
  );
};
