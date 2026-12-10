import React, { useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FolderArchive,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type CaseMode = 'keep' | 'lower' | 'upper' | 'slug';

const CYR_MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
  и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

function toSlug(s: string): string {
  return s
    .toLowerCase()
    .split('')
    .map((ch) => (CYR_MAP[ch] !== undefined ? CYR_MAP[ch] : ch))
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'file';
}

function splitName(fullName: string): { base: string; ext: string } {
  const dot = fullName.lastIndexOf('.');
  if (dot <= 0) return { base: fullName, ext: '' };
  return { base: fullName.slice(0, dot), ext: fullName.slice(dot + 1) };
}

export const BatchRenameTool: React.FC = () => {
  const { tx } = useLang();
  const [files, setFiles] = useState<File[]>([]);
  const [prefix, setPrefix] = useState('');
  const [suffix, setSuffix] = useState('');
  const [customBase, setCustomBase] = useState('');
  const [useCounter, setUseCounter] = useState(true);
  const [startNum, setStartNum] = useState(1);
  const [padDigits, setPadDigits] = useState(3);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [useRegex, setUseRegex] = useState(false);
  const [caseMode, setCaseMode] = useState<CaseMode>('keep');
  const [lowerExt, setLowerExt] = useState(true);
  const [busy, setBusy] = useState(false);

  const addInputRef = useRef<HTMLInputElement | null>(null);

  const addFiles = (incoming: File[]) => {
    if (!incoming.length) return;
    setFiles((prev) => [...prev, ...incoming]);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    setFiles((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const removeItem = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const previewItems = useMemo(() => {
    const usedNames = new Map<string, number>();

    return files.map((file, idx) => {
      const { base: origBase, ext: origExt } = splitName(file.name);
      let base = customBase.trim() ? customBase.trim() : origBase;

      if (findText) {
        if (useRegex) {
          try {
            const re = new RegExp(findText, 'g');
            base = base.replace(re, replaceText);
          } catch {
            // Invalid regex ignored during typing
          }
        } else {
          base = base.split(findText).join(replaceText);
        }
      }

      if (caseMode === 'lower') base = base.toLowerCase();
      else if (caseMode === 'upper') base = base.toUpperCase();
      else if (caseMode === 'slug') base = toSlug(base);

      const counterStr = useCounter
        ? `${customBase.trim() ? '-' : '_'}${String(startNum + idx).padStart(padDigits, '0')}`
        : '';

      const finalBase = `${prefix}${base}${suffix}${counterStr}`;
      const finalExt = lowerExt ? origExt.toLowerCase() : origExt;
      let candidate = finalExt ? `${finalBase}.${finalExt}` : finalBase;

      const key = candidate.toLowerCase();
      const seen = usedNames.get(key) || 0;
      usedNames.set(key, seen + 1);
      if (seen > 0) {
        candidate = finalExt ? `${finalBase} (${seen + 1}).${finalExt}` : `${finalBase} (${seen + 1})`;
      }

      return {
        file,
        oldName: file.name,
        newName: candidate,
      };
    });
  }, [files, prefix, suffix, customBase, useCounter, startNum, padDigits, findText, replaceText, useRegex, caseMode, lowerExt]);

  const exportZip = async () => {
    if (previewItems.length === 0) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      for (const item of previewItems) {
        zip.file(item.newName, await item.file.arrayBuffer());
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(blob, 'renamed-files.zip');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {files.length === 0 && (
        <DropZone
          multiple
          title="Загрузите файлы для пакетного переименования"
          subtitle="Фото, документы, аудио или любые файлы — задайте шаблон, нумерацию, замену текста и скачайте готовый ZIP"
          onFiles={addFiles}
        />
      )}

      {files.length > 0 && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <FolderArchive className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C]" />
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {files.length} {tx('файлов в очереди')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={addInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) addFiles(Array.from(e.target.files));
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => addInputRef.current?.click()}
                className="h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tx('Добавить файлы')}</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={exportZip}
                className="h-9 px-3.5 rounded-[10px] luma-btn-dark text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>{tx('Скачать переименованный ZIP')}</span>
              </button>
              <button
                type="button"
                onClick={() => setFiles([])}
                className="h-9 px-3 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tx('Очистить')}</span>
              </button>
            </div>
          </div>

          {/* Rules Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-1.5">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                {tx('Новое базовое имя')}
              </label>
              <input
                type="text"
                value={customBase}
                onChange={(e) => setCustomBase(e.target.value)}
                placeholder={tx('Оставить исходное')}
                className="w-full h-9 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs"
              />
            </div>

            <div className="p-3 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-1.5">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                {tx('Префикс и суффикс')}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  placeholder="pre_"
                  className="w-full h-9 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-mono"
                />
                <input
                  type="text"
                  value={suffix}
                  onChange={(e) => setSuffix(e.target.value)}
                  placeholder="_suf"
                  className="w-full h-9 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-mono"
                />
              </div>
            </div>

            <div className="p-3 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                  {tx('Найти и заменить')}
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                  <input
                    type="checkbox"
                    checked={useRegex}
                    onChange={(e) => setUseRegex(e.target.checked)}
                    className="accent-[#4A6E16]"
                  />
                  <span>Regex</span>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={findText}
                  onChange={(e) => setFindText(e.target.value)}
                  placeholder={tx('Найти')}
                  className="w-full h-9 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs"
                />
                <input
                  type="text"
                  value={replaceText}
                  onChange={(e) => setReplaceText(e.target.value)}
                  placeholder={tx('Заменить')}
                  className="w-full h-9 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs"
                />
              </div>
            </div>

            <div className="p-3 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-1.5">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                {tx('Регистр и формат')}
              </label>
              <select
                value={caseMode}
                onChange={(e) => setCaseMode(e.target.value as CaseMode)}
                className="w-full h-9 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs"
              >
                <option value="keep">{tx('Без изменений')}</option>
                <option value="lower">{tx('нижний регистр')}</option>
                <option value="upper">{tx('ВЕРХНИЙ РЕГИСТР')}</option>
                <option value="slug">{tx('Латиница slug-url')}</option>
              </select>
            </div>
          </div>

          <div className="p-3 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={useCounter}
                onChange={(e) => setUseCounter(e.target.checked)}
                className="w-4 h-4 accent-[#4A6E16]"
              />
              <span>{tx('Добавить нумерацию')}</span>
            </label>
            {useCounter && (
              <>
                <label className="inline-flex items-center gap-1.5">
                  <span className="text-zinc-500">{tx('Начать с')}:</span>
                  <input
                    type="number"
                    min={0}
                    value={startNum}
                    onChange={(e) => setStartNum(Math.max(0, Number(e.target.value)))}
                    className="w-16 h-8 px-2 rounded-[8px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] font-mono text-xs"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <span className="text-zinc-500">{tx('Разрядов')}:</span>
                  <select
                    value={padDigits}
                    onChange={(e) => setPadDigits(Number(e.target.value))}
                    className="h-8 px-2 rounded-[8px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] font-mono text-xs"
                  >
                    <option value={1}>1 (1, 2)</option>
                    <option value={2}>2 (01, 02)</option>
                    <option value={3}>3 (001, 002)</option>
                    <option value={4}>4 (0001)</option>
                  </select>
                </label>
              </>
            )}
            <label className="inline-flex items-center gap-2 ms-auto">
              <input
                type="checkbox"
                checked={lowerExt}
                onChange={(e) => setLowerExt(e.target.checked)}
                className="w-4 h-4 accent-[#4A6E16]"
              />
              <span>{tx('Расширение в нижнем регистре')}</span>
            </label>
          </div>

          {/* Preview Table */}
          <div className="rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] overflow-hidden">
            <div className="max-h-[380px] overflow-auto">
              <table className="w-full text-start border-collapse text-xs">
                <thead className="bg-[#F5F5F7] dark:bg-[#1B1D1F] sticky top-0 text-[11px] font-mono text-zinc-500">
                  <tr>
                    <th className="py-2.5 px-3 text-start">#</th>
                    <th className="py-2.5 px-3 text-start">{tx('Было')}</th>
                    <th className="py-2.5 px-3 text-start">{tx('Станет')}</th>
                    <th className="py-2.5 px-3 text-end">{tx('Размер')}</th>
                    <th className="py-2.5 px-3 text-end">{tx('Порядок')}</th>
                  </tr>
                </thead>
                <tbody>
                  {previewItems.map((item, idx) => (
                    <tr
                      key={`${item.oldName}-${idx}`}
                      className="border-t border-zinc-100 dark:border-zinc-800/80 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40"
                    >
                      <td className="py-2 px-3 font-mono text-zinc-400">{idx + 1}</td>
                      <td className="py-2 px-3 font-mono text-zinc-500 max-w-[200px] truncate">{item.oldName}</td>
                      <td className="py-2 px-3 font-mono font-semibold text-[#4A6E16] dark:text-[#B8F25C] max-w-[240px] truncate">
                        {item.newName}
                      </td>
                      <td className="py-2 px-3 font-mono text-end text-zinc-400 whitespace-nowrap">
                        {formatBytes(item.file.size)}
                      </td>
                      <td className="py-2 px-3 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveItem(idx, -1)}
                            className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === previewItems.length - 1}
                            onClick={() => moveItem(idx, 1)}
                            className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="p-1 rounded text-zinc-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
