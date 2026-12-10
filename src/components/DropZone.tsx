import React, { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { useLang } from '../utils/langContext';
import { consumePendingHandoffFiles, registerDropZoneHandler } from '../utils/fileHandoff';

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
  const onFilesRef = useRef(onFiles);
  onFilesRef.current = onFiles;
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const pending = consumePendingHandoffFiles();
    if (pending && pending.length > 0) {
      onFilesRef.current(multiple ? pending : [pending[0]]);
    }
    return registerDropZoneHandler((pasted) => {
      onFilesRef.current(multiple ? pasted : [pasted[0]]);
    });
  }, [multiple]);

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
      className={`group w-full border border-dashed rounded-[18px] transition-all duration-150 ease-out active:scale-[0.998] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#131316] dark:focus-visible:ring-[#B8F25C] ${
        compact
          ? 'px-4 py-3 min-h-[58px] flex items-center justify-between gap-3 text-start'
          : 'px-5 py-8 sm:py-10 min-h-[152px] flex flex-col items-center justify-center text-center'
      } ${
        isDragging
          ? 'border-[#4A6E16] bg-[#B8F25C]/18 dark:border-[#B8F25C] dark:bg-[#B8F25C]/12 shadow-[inset_0_0_0_1px_rgba(74,110,22,0.25)]'
          : 'border-[#131316]/16 bg-[#F5F5F7] hover:bg-[#ECECEF] hover:border-[#131316]/28 dark:border-white/14 dark:bg-[#161718] dark:hover:bg-[#1E201E] dark:hover:border-white/24'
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
      <div className={`flex items-center min-w-0 ${compact ? 'gap-3' : 'w-full flex-col justify-center gap-3 text-center'}`}>
        <div
          className={`flex items-center justify-center rounded-full border transition-all duration-150 shrink-0 ${
            compact ? 'w-9 h-9' : 'w-12 h-12'
          } ${
            isDragging
              ? 'border-[#4A6E16]/40 bg-[#B8F25C] text-[#131316]'
              : 'border-[#131316]/10 bg-white text-[#131316] shadow-[0_1px_2px_rgba(0,0,0,0.05)] group-hover:shadow-[0_0_0_3px_rgba(184,242,92,0.35)] dark:border-white/12 dark:bg-[#1F211F] dark:text-[#F5F5F7] dark:group-hover:border-[#B8F25C]/50'
          }`}
        >
          <Upload className="w-4 h-4" />
        </div>
        <div className={`min-w-0 ${compact ? '' : 'w-full max-w-md mx-auto text-center'}`}>
          <p
            className={`font-display text-sm font-semibold text-[#131316] dark:text-[#F5F5F7] ${
              compact ? 'truncate sm:whitespace-normal' : 'whitespace-normal text-center'
            }`}
          >
            {tx(title)}
          </p>
          <p
            className={`text-xs text-[#3A3A44] dark:text-[#9A9AA4] mt-0.5 line-clamp-2 ${
              compact ? '' : 'text-center'
            }`}
          >
            {tx(subtitle)}
          </p>
        </div>
      </div>
      {compact && (
        <span className="text-xs font-medium text-[#131316] dark:text-[#F5F5F7] border border-[#131316]/12 dark:border-white/14 bg-white dark:bg-[#1F211F] shadow-[0_1px_2px_rgba(0,0,0,0.04)] px-3.5 py-1.5 min-h-[36px] flex items-center rounded-[10px] whitespace-nowrap shrink-0 transition-colors duration-150">
          {t('dropzoneSelect')}
        </span>
      )}
    </button>
  );
};
