import React, { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { Lang } from '../../utils/i18n';
import { useLang } from '../../utils/langContext';

const SAMPLE_PROMPT_BY_LANG: Record<Lang, string> = {
  ru: 'Сформулируй 5 идей для минималистичного веб-сервиса, который обрабатывает PDF и изображения локально в браузере.',
  en: 'Come up with 5 ideas for a minimalist web service that processes PDFs and images locally in the browser.',
  ja: 'PDFや画像をブラウザ内でローカル処理するミニマルなWebサービスのアイデアを5つ挙げてください。',
  ko: '브라우저에서 로컬로 PDF와 이미지를 처리하는 미니멀한 웹 서비스 아이디어 5가지를 제안해 주세요.',
  ar: 'اقترح 5 أفكار لخدمة ويب بسيطة تعالج ملفات PDF والصور محلياً داخل المتصفح.',
  zh: '请构思 5 个能够在浏览器本地直接处理 PDF 和图片的极简网页工具创意。',
  fr: 'Propose 5 idées de service web minimaliste traitant les PDF et les images localement dans le navigateur.',
};

function estimateTokens(text: string): number {
  if (!text) return 0;
  // Heuristic: Latin chars ~4 chars/token, Cyrillic/CJK ~2 chars/token + punctuation/whitespace
  let latinOrDigits = 0;
  let cyrillicOrOther = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code <= 127) latinOrDigits++;
    else cyrillicOrOther++;
  }
  return Math.max(1, Math.ceil(latinOrDigits / 4 + cyrillicOrOther / 1.9));
}

export const TokenCounterTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [prompt, setPrompt] = useState(SAMPLE_PROMPT_BY_LANG[lang]);
  const [edited, setEdited] = useState(false);

  useEffect(() => {
    if (!edited) setPrompt(SAMPLE_PROMPT_BY_LANG[lang]);
  }, [lang, edited]);

  const metrics = useMemo(() => {
    const tokens = estimateTokens(prompt);
    const chars = prompt.length;
    const words = prompt.trim() ? prompt.trim().split(/\s+/).length : 0;
    const lines = prompt ? prompt.split('\n').length : 0;
    const costInputPer1M = 0.3; // reference $0.30 / 1M input tokens
    const estCost = (tokens / 1_000_000) * costInputPer1M;
    return { tokens, chars, words, lines, estCost };
  }, [prompt]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ['~ Токенов', metrics.tokens],
          ['Символов', metrics.chars],
          ['Слов', metrics.words],
          ['Строк', metrics.lines],
        ].map(([label, val]) => (
          <div
            key={String(label)}
            className="p-4 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px]"
          >
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{tx(String(label))}</p>
            <p className="text-2xl font-mono font-bold tabular-nums text-zinc-950 dark:text-zinc-50 mt-1">
              {val}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
        <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {tx('Текст промпта или документа')}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEdited(true);
                setPrompt((p) => p.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim());
              }}
              className="px-3 py-1.5 text-xs border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            >
              {tx('Сжать пробелы')}
            </button>
            <button
              type="button"
              onClick={() => {
                setEdited(true);
                setPrompt('');
              }}
              aria-label={tx('Очистить')}
              className="p-1.5 text-zinc-400 hover:text-red-600 rounded-lg"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        <textarea
          value={prompt}
          onChange={(e) => {
            setEdited(true);
            setPrompt(e.target.value);
          }}
          placeholder={tx('Вставьте промпт, код или статью...')}
          className="w-full h-56 sm:h-64 p-4 text-sm leading-relaxed bg-transparent resize-none focus:outline-none"
        />
        <div className="px-4 py-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
          <span>{tx('Ориентировочная оценка для GPT / Gemini / Claude (учитывает кириллицу)')}</span>
          <span className="font-mono tabular-nums">
            ~${metrics.estCost.toFixed(5)} {tx('при $0.30/1M токенов')}
          </span>
        </div>
      </div>
    </div>
  );
};
