import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { useLang } from '../utils/langContext';

interface DropZoneProps {
  accept?: string;
  multiple?: boolean;
  title: string;
  subtitle: string;
  onFiles: (files: File[]) => void;
  compact?: boolean;
}

export const DropZone: React.FC<DropZoneProps> = ({
  accept,
  multiple = false,
  title,
  subtitle,
  onFiles,
  compact = false,
}) => {
  const { t, tx } = useLang();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = Array.from(e.dataTransfer.files);
    if (dropped.length > 0) {
      onFiles(multiple ? dropped : [dropped[0]]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    if (selected.length > 0) {
      onFiles(multiple ? selected : [selected[0]]);
    }
    e.target.value = '';
  };

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`group w-full text-start border border-dashed rounded-2xl transition-all duration-150 active:scale-[0.995] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] ${
        compact
          ? 'px-4 py-3.5 min-h-[60px] flex items-center justify-between gap-3'
          : 'px-5 py-9 sm:py-11 min-h-[156px] flex flex-col items-center justify-center text-center'
      } ${
        isDragging
          ? 'border-[#EA580C] bg-orange-500/[0.06] dark:bg-orange-500/[0.12]'
          : 'border-zinc-300 bg-white hover:border-[#EA580C]/60 hover:bg-orange-50/30 dark:border-zinc-700/80 dark:bg-[#13151A] dark:hover:border-orange-500/50 dark:hover:bg-zinc-900/70'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        className="hidden"
        tabIndex={-1}
      />
      <div className={`flex items-center min-w-0 ${compact ? 'gap-3' : 'flex-col gap-3'}`}>
        <div
          className={`flex items-center justify-center rounded-xl border transition-colors shrink-0 ${
            compact ? 'w-10 h-10' : 'w-12 h-12'
          } ${
            isDragging
              ? 'border-[#EA580C]/40 bg-orange-500/10 text-[#EA580C]'
              : 'border-zinc-200 bg-zinc-50 text-zinc-600 group-hover:border-orange-200 group-hover:bg-orange-50 group-hover:text-[#EA580C] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:group-hover:border-orange-900/50 dark:group-hover:bg-orange-950/30 dark:group-hover:text-orange-400'
          }`}
        >
          <Upload className="w-5 h-5 sm:w-4 sm:h-4" />
        </div>
        <div className="min-w-0">
          <p className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate sm:whitespace-normal">
            {tx(title)}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-2">{tx(subtitle)}</p>
        </div>
      </div>
      {compact && (
        <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 group-hover:border-[#EA580C]/50 px-3 py-2 min-h-[38px] flex items-center rounded-xl whitespace-nowrap shrink-0 transition-colors">
          {t('dropzoneSelect')}
        </span>
      )}
    </button>
  );
};
