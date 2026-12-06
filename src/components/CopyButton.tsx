import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useLang } from '../utils/langContext';

interface CopyButtonProps {
  text: string;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  text,
  label,
  disabled = false,
  className = '',
}) => {
  const { tx } = useLang();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text || disabled) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={disabled || !text}
      className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[34px] text-xs font-medium rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E] text-[#14161B] dark:text-[#ECEEF2] hover:border-[#CFD5DF] dark:hover:border-[#353A48] disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap ${className}`}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
      ) : (
        <Copy className="w-3.5 h-3.5 text-[#575E6B] dark:text-[#98A0AF] shrink-0" />
      )}
      <span>{copied ? tx('Скопировано') : label ?? tx('Копировать')}</span>
    </button>
  );
};
