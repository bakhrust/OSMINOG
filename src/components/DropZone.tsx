import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ClipboardPaste, FolderArchive, Upload } from 'lucide-react';
import { useLang } from '../utils/langContext';
import {
  consumePendingHandoffFiles,
  registerDropZoneHandler,
  subscribeSessionOutputs,
  ToolOutputRecord,
} from '../utils/fileHandoff';
import { inferTextFileFromClipboard } from '../utils/fileMatch';

interface DropZoneProps {
  accept?: string;
  multiple?: boolean;
  title: string;
  subtitle: string;
  onFiles: (files: File[]) => void;
  compact?: boolean;
}

function matchesAcceptFilter(file: File, accept?: string): boolean {
  if (!accept || !accept.trim()) return true;
  const tokens = accept
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;

  const nameLower = file.name.toLowerCase();
  const typeLower = (file.type || '').toLowerCase();

  return tokens.some((token) => {
    if (token === '*/*') return true;
    if (token.startsWith('.')) {
      return nameLower.endsWith(token);
    }
    if (token.endsWith('/*')) {
      const prefix = token.slice(0, -1);
      if (typeLower.startsWith(prefix)) return true;
      if (prefix === 'image/' && /\.(png|jpe?g|webp|avif|gif|bmp|svg|heic|heif)$/i.test(nameLower)) return true;
      if (prefix === 'audio/' && /\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(nameLower)) return true;
      if (prefix === 'video/' && /\.(mp4|mov|webm|mkv|avi)$/i.test(nameLower)) return true;
      return false;
    }
    return typeLower === token;
  });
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
  const buttonRef = useRef<HTMLButtonElement>(null);
  const sessionMenuRef = useRef<HTMLDivElement>(null);
  const onFilesRef = useRef(onFiles);
  onFilesRef.current = onFiles;
  const [isDragging, setIsDragging] = useState(false);
  const [sessionOutputs, setSessionOutputs] = useState<ToolOutputRecord[]>([]);
  const [sessionMenuOpen, setSessionMenuOpen] = useState(false);
  const [clipboardHint, setClipboardHint] = useState<string | null>(null);

  useEffect(() => {
    const pending = consumePendingHandoffFiles();
    if (pending && pending.length > 0) {
      onFilesRef.current(multiple ? pending : [pending[0]]);
    }
    return registerDropZoneHandler(
      (pasted) => {
        onFilesRef.current(multiple ? pasted : [pasted[0]]);
      },
      () => Boolean(buttonRef.current && buttonRef.current.getClientRects().length > 0)
    );
  }, [multiple]);

  useEffect(() => subscribeSessionOutputs(setSessionOutputs), []);

  useEffect(() => {
    if (!sessionMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (sessionMenuRef.current && !sessionMenuRef.current.contains(e.target as Node)) {
        setSessionMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSessionMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [sessionMenuOpen]);

  useEffect(() => {
    if (!clipboardHint) return;
    const timer = window.setTimeout(() => setClipboardHint(null), 2600);
    return () => window.clearTimeout(timer);
  }, [clipboardHint]);

  const matchingSessionFiles = useMemo(() => {
    const matched = sessionOutputs.filter((rec) => matchesAcceptFilter(rec.file, accept));
    return matched.length > 0 ? matched : sessionOutputs;
  }, [sessionOutputs, accept]);

  const matchingCount = useMemo(
    () => sessionOutputs.filter((rec) => matchesAcceptFilter(rec.file, accept)).length,
    [sessionOutputs, accept]
  );

  const handlePasteFromClipboard = async () => {
    try {
      if (navigator.clipboard && 'read' in navigator.clipboard) {
        const items = await navigator.clipboard.read();
        const extractedFiles: File[] = [];
        for (const item of items) {
          const mediaType = item.types.find(
            (tp) => tp.startsWith('image/') || tp === 'application/pdf' || tp.startsWith('audio/')
          );
          if (mediaType) {
            const blob = await item.getType(mediaType);
            const ext = mediaType.split('/')[1]?.replace('jpeg', 'jpg') || 'bin';
            extractedFiles.push(new File([blob], `clipboard-${Date.now()}.${ext}`, { type: mediaType }));
          }
        }
        if (extractedFiles.length > 0) {
          onFilesRef.current(multiple ? extractedFiles : [extractedFiles[0]]);
          return;
        }
      }

      if (navigator.clipboard && 'readText' in navigator.clipboard) {
        const text = (await navigator.clipboard.readText()) || '';
        if (text.trim()) {
          const { file } = inferTextFileFromClipboard(text);
          if (matchesAcceptFilter(file, accept)) {
            onFilesRef.current([file]);
            return;
          }
        }
      }

      setClipboardHint(tx('В буфере нет подходящего файла — нажмите Ctrl+V или выберите вручную'));
    } catch {
      setClipboardHint(tx('Вставьте файл через Ctrl+V / ⌘V или выберите с устройства'));
    }
  };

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
    <div className="space-y-2">
      <button
        ref={buttonRef}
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
            ? 'luma-dropzone-active border-[#4A6E16] bg-[#B8F25C]/18 dark:border-[#B8F25C] dark:bg-[#B8F25C]/10 shadow-[inset_0_0_0_1px_rgba(74,110,22,0.22)]'
            : 'border-[#131316]/16 bg-[#F5F5F7] hover:bg-[#ECECEF] hover:border-[#4A6E16]/35 dark:border-white/14 dark:bg-[#161718] dark:hover:bg-[#1C1E1C] dark:hover:border-[#B8F25C]/35'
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
            className={`flex items-center justify-center rounded-full border transition-transform duration-150 shrink-0 ${
              compact ? 'w-9 h-9' : 'w-12 h-12'
            } ${
              isDragging
                ? 'scale-105 border-[#4A6E16]/45 bg-[#B8F25C] text-[#131316] shadow-[0_6px_16px_-6px_rgba(74,110,22,0.45)]'
                : 'border-[#131316]/10 bg-white text-[#131316] shadow-[0_1px_2px_rgba(0,0,0,0.05)] group-hover:scale-[1.03] group-hover:border-[#4A6E16]/35 group-hover:text-[#4A6E16] dark:border-white/12 dark:bg-[#1F211F] dark:text-[#F5F5F7] dark:group-hover:border-[#B8F25C]/45 dark:group-hover:text-[#B8F25C]'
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

      {/* Quick Session File Picker & Clipboard Paste Bar */}
      <div className="relative flex flex-wrap items-center justify-between gap-2" ref={sessionMenuRef}>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handlePasteFromClipboard()}
            className="inline-flex items-center gap-1.5 px-2.5 h-7.5 text-[11px] font-medium text-[#3A3A44] dark:text-[#9A9AA4] bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/10 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45 hover:text-[#131316] dark:hover:text-[#F5F5F7] rounded-[10px] transition-colors"
          >
            <ClipboardPaste className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
            <span>{tx('Вставить из буфера')}</span>
          </button>

          {sessionOutputs.length > 0 && (
            <button
              type="button"
              onClick={() => setSessionMenuOpen((v) => !v)}
              aria-expanded={sessionMenuOpen}
              className={`inline-flex items-center gap-1.5 px-2.5 h-7.5 text-[11px] font-medium rounded-[9px] border transition-colors ${
                sessionMenuOpen
                  ? 'bg-[#B8F25C]/25 text-[#4A6E16] border-[#4A6E16]/35 dark:bg-[#B8F25C]/15 dark:text-[#B8F25C] dark:border-[#B8F25C]/40'
                  : 'bg-[#F5F5F7] dark:bg-[#161718] text-[#131316] dark:text-[#F5F5F7] border-[#131316]/8 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45'
              }`}
            >
              <FolderArchive className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
              <span>{tx('Из сессии')}</span>
              <span className="font-mono text-[10px] opacity-75 tabular-nums">
                ({matchingCount > 0 ? matchingCount : sessionOutputs.length})
              </span>
              <ChevronDown className={`w-3 h-3 transition-transform ${sessionMenuOpen ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>

        {clipboardHint && (
          <span className="text-[11px] text-[#4A6E16] dark:text-[#B8F25C] font-medium animate-panel-in">
            {clipboardHint}
          </span>
        )}

        {sessionMenuOpen && matchingSessionFiles.length > 0 && (
          <div className="animate-modal-in absolute start-0 top-full mt-1.5 z-30 w-full max-w-md rounded-[14px] border border-[#131316]/12 dark:border-white/12 bg-white dark:bg-[#161718] shadow-[0_18px_40px_-14px_rgba(19,19,22,0.28)] overflow-hidden">
            <div className="px-3 py-2 border-b border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#121314] flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#52525E] dark:text-[#9A9AA4]">
              <span>{tx('Файлы текущей сессии')}</span>
              <span>{matchingSessionFiles.length}</span>
            </div>
            <div className="max-h-56 overflow-y-auto thin-scrollbar divide-y divide-[#131316]/6 dark:divide-white/6">
              {matchingSessionFiles.map((rec) => {
                const strictMatch = matchesAcceptFilter(rec.file, accept);
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => {
                      onFiles(multiple ? [rec.file] : [rec.file]);
                      setSessionMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 text-start flex items-center justify-between gap-2.5 hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                          strictMatch
                            ? 'bg-[#141813] text-[#B8F25C] dark:bg-[#B8F25C] dark:text-[#131316]'
                            : 'bg-[#F5F5F7] text-[#52525E] dark:bg-[#1F211F] dark:text-[#9A9AA4]'
                        }`}
                      >
                        {rec.ext}
                      </span>
                      <span className="text-xs font-medium text-[#131316] dark:text-[#F5F5F7] truncate">
                        {rec.name}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-[#52525E] dark:text-[#9A9AA4] tabular-nums shrink-0">
                      {rec.sizeLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
