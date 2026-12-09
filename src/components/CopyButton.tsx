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
      className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[34px] text-xs font-medium rounded-[10px] border border-[#131316]/10 dark:border-white/12 bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-[#F5F5F7] dark:hover:bg-[#272A27] disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap ${className}`}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
      ) : (
        <Copy className="w-3.5 h-3.5 text-[#5F5F6A] dark:text-[#9A9AA4] shrink-0" />
      )}
      <span>{copied ? tx('Скопировано') : label ?? tx('Копировать')}</span>
    </button>
  );
};
