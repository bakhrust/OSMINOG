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
      className={`group w-full text-start border border-dashed rounded-[10px] transition-colors duration-150 ease-out active:scale-[0.998] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] dark:focus-visible:ring-[#3B82F6] ${
        compact
          ? 'px-4 py-3 min-h-[56px] flex items-center justify-between gap-3'
          : 'px-5 py-8 sm:py-10 min-h-[148px] flex flex-col items-center justify-center text-center'
      } ${
        isDragging
          ? 'border-[#1D4ED8] bg-[#EEF3FE] dark:border-[#3B82F6] dark:bg-[#17223B]'
          : 'border-[#CFD5DF] bg-[#FCFCFD] hover:border-[#1D4ED8]/60 hover:bg-[#F2F4F7] dark:border-[#323746] dark:bg-[#16181E] dark:hover:border-[#3B82F6]/60 dark:hover:bg-[#1C1F27]'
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
          className={`flex items-center justify-center rounded-lg border transition-colors duration-150 shrink-0 ${
            compact ? 'w-9 h-9' : 'w-11 h-11'
          } ${
            isDragging
              ? 'border-[#1D4ED8]/40 bg-[#1D4ED8]/10 text-[#1D4ED8] dark:border-[#3B82F6]/40 dark:bg-[#3B82F6]/15 dark:text-[#60A5FA]'
              : 'border-[#E3E6EC] bg-[#EFF1F5] text-[#575E6B] group-hover:border-[#1D4ED8]/30 group-hover:bg-[#EEF3FE] group-hover:text-[#1D4ED8] dark:border-[#262934] dark:bg-[#1D2028] dark:text-[#98A0AF] dark:group-hover:border-[#3B82F6]/40 dark:group-hover:bg-[#17223B] dark:group-hover:text-[#60A5FA]'
          }`}
        >
          <Upload className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="font-display text-sm font-semibold text-[#14161B] dark:text-[#ECEEF2] truncate sm:whitespace-normal">
            {tx(title)}
          </p>
          <p className="text-xs text-[#575E6B] dark:text-[#98A0AF] mt-0.5 line-clamp-2">{tx(subtitle)}</p>
        </div>
      </div>
      {compact && (
        <span className="text-xs font-medium text-[#14161B] dark:text-[#ECEEF2] border border-[#E3E6EC] dark:border-[#262934] bg-[#EFF1F5] dark:bg-[#1D2028] group-hover:border-[#1D4ED8]/50 dark:group-hover:border-[#3B82F6]/50 px-3 py-1.5 min-h-[36px] flex items-center rounded-lg whitespace-nowrap shrink-0 transition-colors duration-150">
          {t('dropzoneSelect')}
        </span>
      )}
    </button>
  );
};
