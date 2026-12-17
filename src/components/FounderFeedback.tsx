import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Globe,
  Keyboard,
  Lightbulb,
  Mail,
  MessageSquare,
  Moon,
  Send,
  Sun,
  X,
} from 'lucide-react';
import { copyToClipboard } from '../utils/format';
import { PWAInstallButton } from './PWAInstallButton';
import { Lang, LANGUAGES } from '../utils/i18n';
import { useLang } from '../utils/langContext';
import { LegalPageKind } from '../utils/seoMeta';

export const FOUNDER_EMAIL = 'bakhrust@gmail.com';
export const FOUNDER_X_HANDLE = '@BakhRustamov';
export const FOUNDER_X_URL = 'https://x.com/BakhRustamov';
export const FOUNDER_TG_HANDLE = '@bakhrust';
export const FOUNDER_TG_URL = 'https://t.me/bakhrust';

export type FeedbackMode = 'suggest' | 'feedback';

export const XLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

export const TelegramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
  </svg>
);

export const FounderAvatar: React.FC<{ size?: 'md' | 'lg' }> = ({ size = 'lg' }) => {
  const dim = size === 'lg' ? 'w-14 h-14 text-base' : 'w-11 h-11 text-xs';
  return (
    <div
      className={`${dim} rounded-full p-[1.5px] bg-gradient-to-br from-[#B8F25C] via-[#4A6E16] to-white/25 shadow-[0_6px_20px_-8px_rgba(184,242,92,0.55)] shrink-0`}
      aria-hidden="true"
    >
      <div className="w-full h-full rounded-full bg-[#141813] flex items-center justify-center relative overflow-hidden">
        <span className="font-display font-bold tracking-tight text-[#B8F25C] select-none">
          BR
        </span>
      </div>
    </div>
  );
};

export const FounderSpotlightCard: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { t } = useLang();
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    const ok = await copyToClipboard(FOUNDER_EMAIL);
    if (ok) {
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1600);
    }
  };

  return (
    <div
      className={`rounded-[20px] border border-[#131316]/12 dark:border-white/10 bg-[#131316] dark:bg-[#0E0F0E] text-[#F5F5F7] relative overflow-hidden ${
        compact ? 'p-4 space-y-3.5' : 'p-6 sm:p-7 space-y-5'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -end-20 w-52 h-52 rounded-full bg-[#B8F25C]/12 blur-3xl"
      />

      {/* Founder Profile Header */}
      <div className="relative flex items-center gap-3.5">
        <FounderAvatar size={compact ? 'md' : 'lg'} />
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-medium text-[#B8F25C] truncate">
            {t('founderRole')}
          </p>
          <p
            className={`font-display font-bold tracking-[-0.02em] text-white truncate ${
              compact ? 'text-sm' : 'text-lg'
            }`}
          >
            {t('founderName')}
          </p>
        </div>
      </div>

      {/* Hairline Contact Rows */}
      <div className="relative divide-y divide-white/10 border-t border-white/10">
        {/* Featured X Account Link */}
        <a
          href={FOUNDER_X_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group py-2.5 flex items-center justify-between gap-3 transition-colors duration-150 hover:bg-white/[0.03] -mx-2 px-2 rounded-[10px]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-8 h-8 rounded-[10px] bg-white/[0.08] border border-white/12 flex items-center justify-center text-white group-hover:border-[#B8F25C]/50 group-hover:text-[#B8F25C] transition-colors duration-150 shrink-0">
              <XLogoIcon className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] text-[#9A9AA4] leading-none">X (Twitter)</p>
              <p className="font-mono text-xs sm:text-[13px] font-semibold text-white group-hover:text-[#B8F25C] truncate mt-1 transition-colors duration-150">
                {FOUNDER_X_HANDLE}
              </p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-[#71717A] group-hover:text-[#B8F25C] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-150 shrink-0" />
        </a>

        {/* Featured Telegram Link */}
        <a
          href={FOUNDER_TG_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group py-2.5 flex items-center justify-between gap-3 transition-colors duration-150 hover:bg-white/[0.03] -mx-2 px-2 rounded-[10px]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-8 h-8 rounded-[10px] bg-white/[0.08] border border-white/12 flex items-center justify-center text-white group-hover:border-[#B8F25C]/50 group-hover:text-[#B8F25C] transition-colors duration-150 shrink-0">
              <TelegramIcon className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] text-[#9A9AA4] leading-none">Telegram</p>
              <p className="font-mono text-xs sm:text-[13px] font-semibold text-white group-hover:text-[#B8F25C] truncate mt-1 transition-colors duration-150">
                {FOUNDER_TG_HANDLE}
              </p>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-[#71717A] group-hover:text-[#B8F25C] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-150 shrink-0" />
        </a>

        {/* Direct Developer Email */}
        <div className="pt-3 flex items-center justify-between gap-2">
          <a
            href={`mailto:${FOUNDER_EMAIL}`}
            className="flex items-center gap-3 min-w-0 group"
          >
            <span className="w-8 h-8 rounded-[10px] bg-white/[0.06] border border-white/10 flex items-center justify-center text-[#9A9AA4] group-hover:text-white shrink-0 transition-colors duration-150">
              <Mail className="w-3.5 h-3.5" />
            </span>
            <span className="font-mono text-xs text-[#D4D4D8] group-hover:text-white truncate transition-colors duration-150">
              {FOUNDER_EMAIL}
            </span>
          </a>

          <button
            type="button"
            onClick={handleCopyEmail}
            aria-label={copiedEmail ? t('donateCopied') : t('donateCopy')}
            className={`inline-flex items-center gap-1 px-2.5 h-7.5 text-[11px] font-medium rounded-[9px] border transition-colors duration-150 shrink-0 ${
              copiedEmail
                ? 'bg-[#B8F25C]/20 text-[#B8F25C] border-[#B8F25C]/35'
                : 'bg-white/[0.06] text-[#D4D4D8] border-white/12 hover:bg-white/[0.12] hover:text-white'
            }`}
          >
            {copiedEmail ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            <span>{copiedEmail ? t('donateCopied') : t('donateCopy')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface FeedbackModalProps {
  open: boolean;
  initialMode: FeedbackMode;
  onClose: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  open,
  initialMode,
  onClose,
}) => {
  const { t, tx } = useLang();
  const [mode, setMode] = useState<FeedbackMode>(initialMode);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sentNotice, setSentNotice] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setSentNotice(false);
    setCopiedText(false);
  }, [initialMode, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const buildMailFields = () => {
    const prefix = mode === 'suggest' ? '[InTab Tool Idea]' : '[InTab Feedback]';
    const mailSubject = `${prefix} ${subject.trim() || (mode === 'suggest' ? t('suggestToolBtn') : t('feedbackBtn'))}`;
    const mailBody = message.trim() || subject.trim() || '';
    const fullCopy = `${mailSubject}\n\n${mailBody}\n\nTo: ${FOUNDER_EMAIL}`;
    return { mailSubject, mailBody, fullCopy };
  };

  const handleCopyMessage = async () => {
    const { fullCopy } = buildMailFields();
    if (await copyToClipboard(fullCopy)) {
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 1800);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { mailSubject, mailBody, fullCopy } = buildMailFields();

    await copyToClipboard(fullCopy);
    setSentNotice(true);
    window.location.href = `mailto:${FOUNDER_EMAIL}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#131316]/35 dark:bg-[#080908]/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
    >
      <div
        className="animate-modal-in w-full sm:max-w-lg bg-white dark:bg-[#161718] border-t sm:border border-[#131316]/12 dark:border-white/12 rounded-t-[22px] sm:rounded-[22px] shadow-[0_24px_64px_-16px_rgba(19,19,22,0.28)] overflow-hidden pb-safe max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-9 h-1 bg-[#131316]/15 dark:bg-white/15 rounded-full mx-auto mt-2.5 mb-0.5 sm:hidden shrink-0" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#131316]/8 dark:border-white/8 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <FounderAvatar size="md" />
            <div className="min-w-0">
              <h2
                id="feedback-modal-title"
                className="font-display text-base font-bold text-[#131316] dark:text-[#F5F5F7] leading-snug"
              >
                {mode === 'suggest'
                  ? t('feedbackModalTitleSuggest')
                  : t('feedbackModalTitleFeedback')}
              </h2>
              <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] mt-0.5">
                {t('feedbackModalDesc')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-9 h-9 flex items-center justify-center text-[#3A3A44] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] rounded-[10px] transition-colors duration-150 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto thin-scrollbar">
          {/* Segmented Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5F5F7] dark:bg-[#0E0F0E] border border-[#131316]/8 dark:border-white/8 rounded-[12px]">
            <button
              type="button"
              onClick={() => {
                setMode('suggest');
                setSentNotice(false);
              }}
              className={`h-8.5 px-3 flex items-center justify-center gap-1.5 text-xs font-medium rounded-[9px] transition-colors duration-150 whitespace-nowrap ${
                mode === 'suggest'
                  ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#B8F25C] shadow-[0_1px_2px_rgba(0,0,0,0.06)] font-semibold'
                  : 'text-[#3A3A44] dark:text-[#9A9AA4]'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>{t('feedbackTabSuggest')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('feedback');
                setSentNotice(false);
              }}
              className={`h-8.5 px-3 flex items-center justify-center gap-1.5 text-xs font-medium rounded-[9px] transition-colors duration-150 whitespace-nowrap ${
                mode === 'feedback'
                  ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#B8F25C] shadow-[0_1px_2px_rgba(0,0,0,0.06)] font-semibold'
                  : 'text-[#3A3A44] dark:text-[#9A9AA4]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{t('feedbackTabFeedback')}</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="feedback-subject-input"
              className="block text-xs font-medium text-[#131316] dark:text-[#F5F5F7]"
            >
              {mode === 'suggest' ? t('feedbackSubjectSuggest') : t('feedbackSubjectFeedback')}
            </label>
            <input
              id="feedback-subject-input"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={
                mode === 'suggest'
                  ? t('feedbackSubjectPlaceholderSuggest')
                  : t('feedbackSubjectPlaceholderFeedback')
              }
              className="w-full h-10 px-3 text-sm sm:text-[13px] bg-[#F5F5F7] dark:bg-[#0E0F0E] border border-[#131316]/10 dark:border-white/10 rounded-[12px] text-[#131316] dark:text-[#F5F5F7] placeholder:text-[#52525E] focus:outline-none focus:border-[#131316]/40 dark:focus:border-[#B8F25C]/60"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="feedback-message-input"
              className="block text-xs font-medium text-[#131316] dark:text-[#F5F5F7]"
            >
              {t('feedbackMessageLabel')}
            </label>
            <textarea
              id="feedback-message-input"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t('feedbackMessagePlaceholder')}
              className="w-full p-3 text-sm sm:text-[13px] bg-[#F5F5F7] dark:bg-[#0E0F0E] border border-[#131316]/10 dark:border-white/10 rounded-[12px] text-[#131316] dark:text-[#F5F5F7] placeholder:text-[#52525E] resize-none focus:outline-none focus:border-[#131316]/40 dark:focus:border-[#B8F25C]/60"
            />
          </div>

          {sentNotice && (
            <div className="flex items-start gap-2 p-3 rounded-[12px] bg-[#B8F25C]/20 dark:bg-[#B8F25C]/12 border border-[#4A6E16]/25 dark:border-[#B8F25C]/25 text-xs text-[#131316] dark:text-[#F5F5F7]">
              <Check className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0 mt-0.5" />
              <span>{t('feedbackSentNote')}</span>
            </div>
          )}

          <div className="flex flex-wrap items-stretch sm:items-center gap-2 pt-1">
            <button
              type="submit"
              className="w-full sm:w-auto sm:flex-1 inline-flex items-center justify-center gap-2 px-4 min-h-[42px] text-xs font-semibold luma-btn-dark rounded-[12px] whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5 text-[#B8F25C] dark:text-[#131316]" />
              <span>{t('feedbackSendEmail')}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyMessage()}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[42px] text-xs font-medium border rounded-[12px] transition-colors duration-150 whitespace-nowrap ${
                copiedText
                  ? 'bg-[#B8F25C]/25 text-[#4A6E16] dark:text-[#B8F25C] border-[#4A6E16]/35 dark:border-[#B8F25C]/40'
                  : 'text-[#131316] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] hover:bg-[#ECECEF] dark:hover:bg-[#272A27] border-[#131316]/10 dark:border-white/10'
              }`}
            >
              {copiedText ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedText ? t('donateCopied') : tx('Копировать текст')}</span>
            </button>

            <a
              href={FOUNDER_X_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[42px] text-xs font-medium text-[#131316] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] hover:bg-[#ECECEF] dark:hover:bg-[#272A27] border border-[#131316]/10 dark:border-white/10 rounded-[12px] transition-colors duration-150 whitespace-nowrap"
            >
              <XLogoIcon className="w-3.5 h-3.5" />
              <span>{t('feedbackWriteX')}</span>
            </a>

            <a
              href={FOUNDER_TG_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[42px] text-xs font-medium text-[#131316] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] hover:bg-[#ECECEF] dark:hover:bg-[#272A27] border border-[#131316]/10 dark:border-white/10 rounded-[12px] transition-colors duration-150 whitespace-nowrap"
            >
              <TelegramIcon className="w-3.5 h-3.5" />
              <span>{t('feedbackWriteTg')}</span>
            </a>
          </div>
        </form>

        <div className="px-5 py-3 border-t border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] flex items-center justify-between gap-3 text-[11px] text-[#3A3A44] dark:text-[#9A9AA4] shrink-0">
          <span className="font-mono truncate">
            {t('founderRole')} · {FOUNDER_EMAIL}
          </span>
          <kbd className="hidden sm:inline-flex luma-kbd">ESC</kbd>
        </div>
      </div>
    </div>
  );
};

interface DesktopSettingsModalProps {
  open: boolean;
  onClose: () => void;
  dark: boolean;
  onToggleDark: (val: boolean) => void;
  showRecentBar: boolean;
  onToggleShowRecentBar: (val: boolean) => void;
  recentCount: number;
  onClearHistory: () => void;
  lang: Lang;
  onSelectLang: (lang: Lang) => void;
  onOpenFeedback: (mode: FeedbackMode) => void;
  onOpenLegal: (kind: LegalPageKind) => void;
  onOpenShortcuts?: () => void;
  onResetAllData?: () => void;
}

export const DesktopSettingsModal: React.FC<DesktopSettingsModalProps> = ({
  open,
  onClose,
  dark,
  onToggleDark,
  showRecentBar,
  onToggleShowRecentBar,
  recentCount,
  onClearHistory,
  lang,
  onSelectLang,
  onOpenFeedback,
  onOpenLegal,
  onOpenShortcuts,
  onResetAllData,
}) => {
  const { t, tx } = useLang();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      setResetDone(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 hidden md:flex items-center justify-center p-4 bg-[#131316]/35 dark:bg-[#080908]/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="desktop-settings-title"
    >
      <div
        className="animate-modal-in w-full max-w-lg bg-white dark:bg-[#161718] border border-[#131316]/12 dark:border-white/12 rounded-[22px] shadow-[0_24px_64px_-16px_rgba(19,19,22,0.28)] overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#131316]/8 dark:border-white/8 flex items-center justify-between gap-3 shrink-0">
          <h2
            id="desktop-settings-title"
            className="font-display text-base font-bold text-[#131316] dark:text-[#F5F5F7]"
          >
            {t('settings')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-8 h-8 flex items-center justify-center text-[#3A3A44] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] rounded-[10px] transition-colors duration-150"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto thin-scrollbar">
          {/* Suggest Tool & Feedback CTA */}
          <div className="space-y-2">
            <span className="block text-[11px] font-medium text-[#3A3A44] dark:text-[#9A9AA4]">
              {t('settingsFeedbackLabel')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFeedback('suggest');
                }}
                className="h-10 px-3 flex items-center justify-center gap-2 text-xs font-semibold luma-btn-dark rounded-[12px] whitespace-nowrap"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#B8F25C] dark:text-[#131316]" />
                <span className="truncate">{t('suggestToolBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFeedback('feedback');
                }}
                className="h-10 px-3 flex items-center justify-center gap-2 text-xs font-medium text-[#131316] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] hover:bg-[#ECECEF] dark:hover:bg-[#272A27] border border-[#131316]/10 dark:border-white/10 rounded-[12px] transition-colors duration-150 whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span className="truncate">{t('feedbackBtn')}</span>
              </button>
            </div>
            <PWAInstallButton variant="menu" />
          </div>

          {/* Founder Spotlight Card */}
          <FounderSpotlightCard compact={true} />

          {/* Language */}
          <div className="space-y-2 pt-3 border-t border-[#131316]/8 dark:border-white/8">
            <span className="text-[11px] font-medium text-[#3A3A44] dark:text-[#9A9AA4] flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              {t('languageLabel')}
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onSelectLang(l.code)}
                  className={`h-8.5 px-2 flex items-center justify-center gap-1.5 text-xs font-medium rounded-[10px] border transition-colors duration-150 ${
                    lang === l.code
                      ? 'luma-btn-dark border-transparent'
                      : 'bg-[#F5F5F7] dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] border-[#131316]/8 dark:border-white/10'
                  }`}
                >
                  <span>{l.flag}</span>
                  <span className="truncate">{l.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Theme */}
          <div className="space-y-2 pt-3 border-t border-[#131316]/8 dark:border-white/8">
            <span className="block text-[11px] font-medium text-[#3A3A44] dark:text-[#9A9AA4]">
              {t('themeLabel')}
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5F5F7] dark:bg-[#0E0F0E] border border-[#131316]/8 dark:border-white/8 rounded-[12px]">
              <button
                type="button"
                onClick={() => onToggleDark(false)}
                className={`h-8 flex items-center justify-center gap-2 text-xs font-medium rounded-[9px] transition-colors duration-150 ${
                  !dark
                    ? 'bg-white text-[#131316] shadow-[0_1px_2px_rgba(0,0,0,0.06)] border border-[#131316]/8'
                    : 'text-[#3A3A44] dark:text-[#9A9AA4]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                {t('lightTheme')}
              </button>
              <button
                type="button"
                onClick={() => onToggleDark(true)}
                className={`h-8 flex items-center justify-center gap-2 text-xs font-medium rounded-[9px] transition-colors duration-150 ${
                  dark
                    ? 'bg-[#1F211F] text-[#F5F5F7] border border-white/12'
                    : 'text-[#3A3A44] dark:text-[#9A9AA4]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                {t('darkTheme')}
              </button>
            </div>
          </div>

          {/* Recent & Clear */}
          <div className="space-y-2.5 pt-3 border-t border-[#131316]/8 dark:border-white/8">
            <label className="flex items-center justify-between gap-3 h-9 cursor-pointer">
              <span className="text-xs font-medium text-[#131316] dark:text-[#F5F5F7]">
                {t('showRecentBarLabel')}
              </span>
              <input
                type="checkbox"
                checked={showRecentBar}
                onChange={(e) => onToggleShowRecentBar(e.target.checked)}
                className="w-4 h-4 accent-[#141813] dark:accent-[#B8F25C] rounded"
              />
            </label>

            <button
              type="button"
              disabled={recentCount === 0}
              onClick={onClearHistory}
              className="w-full h-9 px-3 flex items-center justify-between text-xs font-medium text-[#131316] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 rounded-[12px] disabled:opacity-45 transition-colors duration-150"
            >
              <span>{t('clearHistoryLabel')}</span>
              <span className="font-mono text-[#3A3A44] dark:text-[#9A9AA4] tabular-nums">{recentCount}</span>
            </button>

            {onOpenShortcuts && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenShortcuts();
                }}
                className="w-full h-9 px-3 flex items-center justify-between text-xs font-medium text-[#131316] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45 rounded-[12px] transition-colors duration-150"
              >
                <span className="inline-flex items-center gap-2">
                  <Keyboard className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                  <span>{tx('Горячие клавиши')}</span>
                </span>
                <kbd className="luma-kbd">?</kbd>
              </button>
            )}

            {onResetAllData && (
              !confirmReset ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(true);
                    setResetDone(false);
                  }}
                  className="w-full h-9 px-3 flex items-center justify-between text-xs font-medium text-[#3A3A44] hover:text-red-600 dark:text-[#9A9AA4] dark:hover:text-red-400 bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 rounded-[12px] transition-colors duration-150"
                >
                  <span>{resetDone ? tx('Настройки и пресеты сброшены') : tx('Сбросить настройки и пресеты')}</span>
                  {resetDone && <Check className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />}
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllData();
                      setConfirmReset(false);
                      setResetDone(true);
                    }}
                    className="flex-1 h-9 px-3 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-[12px] transition-colors"
                  >
                    {tx('Подтвердить сброс')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="h-9 px-3 text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/10 rounded-[12px]"
                  >
                    {tx('Отмена')}
                  </button>
                </div>
              )
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#131316]/8 dark:border-white/8">
            <a
              href="/privacy"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onClose();
                  onOpenLegal('privacy');
                }
              }}
              className="h-9 px-3 flex items-center justify-center text-center text-[11px] font-medium text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 rounded-[11px] transition-colors truncate"
            >
              {t('privacyPolicy')}
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onClose();
                  onOpenLegal('terms');
                }
              }}
              className="h-9 px-3 flex items-center justify-center text-center text-[11px] font-medium text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 rounded-[11px] transition-colors truncate"
            >
              {t('termsOfUse')}
            </a>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] flex items-center justify-between gap-3 text-[11px] text-[#3A3A44] dark:text-[#9A9AA4] shrink-0">
          <span>{t('brand')} · {t('founderRole')}</span>
          <kbd className="luma-kbd">ESC</kbd>
        </div>
      </div>
    </div>
  );
};
