import React, { useState } from 'react';
import { createWorker } from 'tesseract.js';
import { Check, Copy, Download, FileText, Loader2, ScanText, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { copyToClipboard, downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

const OCR_LANGS = [
  { code: 'rus+eng', label: 'Русский + English' },
  { code: 'rus', label: 'Русский' },
  { code: 'eng', label: 'English' },
  { code: 'jpn+eng', label: '日本語 + English' },
  { code: 'kor+eng', label: '한국어 + English' },
  { code: 'ara+eng', label: 'العربية + English' },
  { code: 'chi_sim+eng', label: '中文 + English' },
  { code: 'fra+eng', label: 'Français + English' },
];

export const OcrStudioTool: React.FC = () => {
  const { tx } = useLang();
  const [imageUrl, setImageUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [ocrLang, setOcrLang] = useState('rus+eng');
  const [text, setText] = useState('');
  const [confidence, setConfidence] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const runOcr = async (fileOrUrl: File | string, targetLang: string) => {
    setBusy(true);
    setError('');
    setProgress(5);
    let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
    try {
      worker = await createWorker(targetLang, 1, {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            setProgress(Math.max(10, Math.round(m.progress * 100)));
          }
        },
      });
      const result = await worker.recognize(fileOrUrl);
      setText(result.data.text.trim());
      setConfidence(Math.round(result.data.confidence));
      setProgress(100);
    } catch {
      setError('Не удалось распознать текст. Проверьте изображение и подключение для загрузки языкового пакета.');
    } finally {
      if (worker) {
        await worker.terminate();
      }
      setBusy(false);
    }
  };

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Пожалуйста, загрузите изображение (PNG, JPG, WebP).');
      return;
    }
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setFileName(file.name);
    setText('');
    setConfidence(null);
    await runOcr(url, ocrLang);
  };

  const handleCopy = async () => {
    if (!text) return;
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  const resetAll = () => {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl('');
    setFileName('');
    setText('');
    setConfidence(null);
    setProgress(0);
    setError('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E]">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            {tx('Язык распознавания')}:
          </label>
          <select
            value={ocrLang}
            onChange={(e) => setOcrLang(e.target.value)}
            disabled={busy}
            className="px-3 py-1.5 text-xs bg-zinc-50 dark:bg-[#101114] border border-zinc-200 dark:border-zinc-700 rounded-xl"
          >
            {OCR_LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
          {imageUrl && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runOcr(imageUrl, ocrLang)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-45 rounded-xl transition-colors"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanText className="w-3.5 h-3.5" />}
              <span>{busy ? `${progress}%` : tx('Распознать снова')}</span>
            </button>
          )}
        </div>

        {imageUrl && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-500 hover:text-red-600 rounded-xl transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{tx('Очистить')}</span>
          </button>
        )}
      </div>

      <DropZone
        accept="image/*"
        compact={Boolean(imageUrl)}
        title="Загрузите фото, скан или скриншот с текстом"
        subtitle="Распознавание текста (OCR) работает локально в браузере · PNG, JPG, WebP"
        onFiles={handleFiles}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {imageUrl && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-700 dark:text-zinc-300 truncate">{fileName}</span>
              {confidence !== null && (
                <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                  {tx('Точность')}: {confidence}%
                </span>
              )}
            </div>
            <div className="p-4 flex items-center justify-center bg-zinc-50 dark:bg-[#101114] min-h-[260px] max-h-[420px]">
              <img
                src={imageUrl}
                alt={fileName}
                className="max-h-[380px] w-auto object-contain rounded-lg"
              />
            </div>
          </div>

          <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] overflow-hidden flex flex-col">
            <div className="px-4 py-2 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                <FileText className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                {tx('Распознанный текст')}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!text}
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? tx('Скопировано') : tx('Копировать')}
                </button>
                <button
                  type="button"
                  disabled={!text}
                  onClick={() => downloadText(text, 'ocr-text.txt')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>TXT</span>
                </button>
              </div>
            </div>

            {busy ? (
              <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center gap-3 p-6 text-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#1D4ED8] dark:text-[#60A5FA]" />
                <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  {tx('Распознаём текст...')} {progress}%
                </p>
                <div className="w-48 h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            ) : (
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={tx('Текст появится здесь после распознавания...')}
                className="w-full flex-1 min-h-[260px] sm:min-h-[340px] p-4 text-sm leading-relaxed bg-transparent text-zinc-900 dark:text-zinc-100 resize-none focus:outline-none"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
