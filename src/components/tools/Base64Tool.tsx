import React, { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { DropZone } from '../DropZone';
import { copyToClipboard } from '../../utils/format';
import type { Lang } from '../../utils/i18n';
import { useLang } from '../../utils/langContext';

const SAMPLE_PLAIN_BY_LANG: Record<Lang, string> = {
  ru: 'Octopus работает 100% локально в браузере.',
  en: 'Octopus runs 100% locally in your browser.',
  ja: 'Octopus はブラウザ上で 100% ローカル処理されます。',
  ko: 'Octopus는 브라우저에서 100% 로컬로 작동합니다.',
  ar: 'يعمل Octopus محلياً بنسبة 100% في متصفحك.',
  zh: 'Octopus 100% 在您的浏览器本地运行。',
  fr: 'Octopus fonctionne à 100 % localement dans votre navigateur.',
};

function toBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin);
}

export const Base64Tool: React.FC = () => {
  const { lang, tx } = useLang();
  const [tab, setTab] = useState<'base64' | 'url' | 'file'>('base64');
  const [plain, setPlain] = useState(SAMPLE_PLAIN_BY_LANG[lang]);
  const [encoded, setEncoded] = useState(() => toBase64Utf8(SAMPLE_PLAIN_BY_LANG[lang]));
  const [edited, setEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileResult, setFileResult] = useState<{ name: string; dataUri: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!edited) {
      const sample = SAMPLE_PLAIN_BY_LANG[lang];
      setPlain(sample);
      setEncoded(tab === 'url' ? encodeURIComponent(sample) : toBase64Utf8(sample));
    }
  }, [lang, edited, tab]);

  const encodeBase64 = (text: string) => {
    setEdited(true);
    setPlain(text);
    setError(null);
    try {
      setEncoded(toBase64Utf8(text));
    } catch {
      setError('Не удалось закодировать строку.');
    }
  };

  const decodeBase64 = (b64: string) => {
    setEdited(true);
    setEncoded(b64);
    setError(null);
    try {
      const bin = atob(b64.trim());
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      setPlain(new TextDecoder().decode(bytes));
    } catch {
      setError('Некорректная Base64-строка.');
    }
  };

  const encodeUrl = (text: string) => {
    setEdited(true);
    setPlain(text);
    setError(null);
    setEncoded(encodeURIComponent(text));
  };

  const decodeUrl = (val: string) => {
    setEdited(true);
    setEncoded(val);
    setError(null);
    try {
      setPlain(decodeURIComponent(val));
    } catch {
      setError('Некорректная URL-кодировка.');
    }
  };

  const handleFile = (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFileResult({ name: f.name, dataUri: reader.result });
      }
    };
    reader.readAsDataURL(f);
  };

  const copyText = async (key: string, val: string) => {
    if (await copyToClipboard(val)) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    }
  };

  return (
    <div className="space-y-5">
      <div className="inline-flex p-1 bg-stone-100 dark:bg-zinc-900 rounded-lg">
        {([
          ['base64', 'Base64 Текст'],
          ['url', 'URL Кодер'],
          ['file', 'Файл в Data URI'],
        ] as const).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => {
              setTab(val);
              setError(null);
              if (val === 'url') {
                setError(null);
                setEncoded(encodeURIComponent(plain));
              }
              if (val === 'base64') {
                setError(null);
                setEncoded(toBase64Utf8(plain));
              }
            }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === val
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            {tx(label)}
          </button>
        ))}
      </div>

      {error && (
        <div className="px-4 py-2.5 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-lg">
          {tx(error)}
        </div>
      )}

      {tab === 'file' ? (
        <div className="space-y-4">
          <DropZone
            title="Перетащите любой файл"
            subtitle="Конвертация изображения, шрифта или иконки в Base64 Data URI для CSS/HTML"
            onFiles={handleFile}
          />
          {fileResult && (
            <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium text-stone-900 dark:text-zinc-100 truncate">
                  {fileResult.name}
                </span>
                <button
                  type="button"
                  onClick={() => copyText('file', fileResult.dataUri)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1D4ED8] text-white rounded-lg"
                >
                  {copiedKey === 'file' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'file' ? tx('Скопировано') : tx('Копировать Data URI')}
                </button>
              </div>
              <textarea
                readOnly
                value={fileResult.dataUri}
                className="w-full h-44 p-3 font-mono text-xs bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-lg resize-none focus:outline-none"
              />
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between">
              <span className="text-xs font-medium text-stone-700 dark:text-zinc-300">{tx('Обычный текст (UTF-8)')}</span>
              <button
                type="button"
                onClick={() => copyText('plain', plain)}
                className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900 dark:hover:text-zinc-100"
              >
                {copiedKey === 'plain' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'plain' ? tx('Скопировано') : tx('Копировать')}
              </button>
            </div>
            <textarea
              value={plain}
              onChange={(e) => (tab === 'base64' ? encodeBase64(e.target.value) : encodeUrl(e.target.value))}
              className="w-full h-64 p-4 font-mono text-xs leading-relaxed bg-transparent resize-none focus:outline-none"
            />
          </div>

          <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between">
              <span className="text-xs font-medium text-stone-700 dark:text-zinc-300">
                {tab === 'base64' ? tx('Base64 результат') : tx('URL-encoded результат')}
              </span>
              <button
                type="button"
                onClick={() => copyText('enc', encoded)}
                className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900 dark:hover:text-zinc-100"
              >
                {copiedKey === 'enc' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'enc' ? tx('Скопировано') : tx('Копировать')}
              </button>
            </div>
            <textarea
              value={encoded}
              onChange={(e) => (tab === 'base64' ? decodeBase64(e.target.value) : decodeUrl(e.target.value))}
              className="w-full h-64 p-4 font-mono text-xs leading-relaxed bg-transparent resize-none focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
};
