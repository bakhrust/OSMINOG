import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Sparkles } from 'lucide-react';
import { copyToClipboard, downloadText } from '../../utils/format';
import { consumePendingHandoffText } from '../../utils/fileHandoff';
import { useLang } from '../../utils/langContext';
import type { Lang } from '../../utils/i18n';

const SAMPLE_TYPOGRAF_BY_LANG: Record<Lang, string> = {
  ru: `   "Привет мир!" - сказал разработчик,  открывая документ   на  странице 10-15.
**Важно:** текст скопирован из PDF,
поэтому строки разорваны в
случайных местах   и встречаются лишние пробелы .`,
  en: `   "Hello world!" - said the developer,  opening the document   on  page 10-15.
**Note:** this text was copied from a PDF,
so lines are broken in
random places   and have extra spaces .`,
  ja: `   "こんにちは！" - 開発者は   10-15ページを開きながら言いました。
**重要:** PDFからコピーしたため、
行が途中で改行され   余分なスペースがあります .`,
  ko: `   "안녕하세요!" - 개발자가   10-15페이지를 열며 말했습니다.
**중요:** PDF에서 복사한 텍스트라
줄이 중간에 끊기고   불필요한 공백이 있습니다 .`,
  ar: `   "مرحباً بالعالم!" - قال المطور،  وهو يفتح المستند   في  الصفحة 10-15.
**مهم:** تم نسخ النص من PDF،
لذلك انقطعت الأسطر في
أماكن عشوائية   وتوجد مسافات زائدة .`,
  zh: `   "你好，世界！" - 开发者打开文档第 10-15 页时说道。
**注意：**该文本复制自 PDF，
因此出现了随机断行   以及多余的空格 。`,
  fr: `   "Bonjour le monde !" - dit le développeur,  en ouvrant le document   page 10-15.
**Important :** ce texte vient d'un PDF,
les lignes sont coupées à
des endroits aléatoires   avec des espaces en trop .`,
};

export const TextTypografTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [initialHandoff] = useState(() => consumePendingHandoffText());
  const [input, setInput] = useState(() => initialHandoff ?? SAMPLE_TYPOGRAF_BY_LANG[lang]);
  const [edited, setEdited] = useState(() => initialHandoff !== null);
  const [useGuillemets, setUseGuillemets] = useState(true);
  const [useDashes, setUseDashes] = useState(true);
  const [useNbsp, setUseNbsp] = useState(true);
  const [cleanAiMarkdown, setCleanAiMarkdown] = useState(true);
  const [joinPdfBreaks, setJoinPdfBreaks] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!edited) setInput(SAMPLE_TYPOGRAF_BY_LANG[lang]);
  }, [lang, edited]);

  const { output, fixes } = useMemo(() => {
    let text = input.replace(/\r\n/g, '\n');
    let fixCount = 0;

    // Strip invisible zero-width chars
    const cleanedInvisible = text.replace(/[\u200B-\u200D\uFEFF]/g, '');
    if (cleanedInvisible !== text) fixCount += 1;
    text = cleanedInvisible;

    if (cleanAiMarkdown) {
      const noMd = text
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/__([^_]+)__/g, '$1');
      if (noMd !== text) fixCount += 1;
      text = noMd;
    }

    if (joinPdfBreaks) {
      const joined = text.replace(/([^\.\!\?\:\n])\n(?=[a-zа-яё])/g, '$1 ');
      if (joined !== text) fixCount += 1;
      text = joined;
    }

    // Collapse duplicate spaces and space before punctuation
    const normalizedSpaces = text
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/ +([,.;:!?])/g, '$1')
      .replace(/\n{3,}/g, '\n\n')
      .split('\n')
      .map((l) => l.trim())
      .join('\n');
    if (normalizedSpaces !== text) fixCount += 1;
    text = normalizedSpaces;

    if (useGuillemets) {
      const withQuotes = text
        .replace(/(^|[\s(\[—])"([^"\n]+)"/g, '$1«$2»')
        .replace(/"([^"\n]+)"/g, '«$1»');
      if (withQuotes !== text) fixCount += 1;
      text = withQuotes;
    }

    if (useDashes) {
      const withDashes = text
        .replace(/(\s)[-–—]{1,2}(\s)/g, ' —$2')
        .replace(/^[-–]\s+/gm, '— ')
        .replace(/(\d)-(\d)/g, '$1–$2');
      if (withDashes !== text) fixCount += 1;
      text = withDashes;
    }

    if (useNbsp) {
      const withNbsp = text
        .replace(/(^|\s)(в|во|на|и|с|со|к|ко|у|о|об|из|по|от|до|за|не|ни|но|а|или|да)\s+/gi, '$1$2\u00A0')
        .replace(/\s—/g, '\u00A0—');
      if (withNbsp !== text) fixCount += 1;
      text = withNbsp;
    }

    return { output: text, fixes: fixCount };
  }, [input, useGuillemets, useDashes, useNbsp, cleanAiMarkdown, joinPdfBreaks]);

  const handleCopy = async () => {
    if (await copyToClipboard(output)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-700 dark:text-zinc-300">
          {[
            { label: tx('Кавычки «ёлочки»'), val: useGuillemets, set: setUseGuillemets },
            { label: tx('Длинное тире (—)'), val: useDashes, set: setUseDashes },
            { label: tx('Неразрывные пробелы'), val: useNbsp, set: setUseNbsp },
            { label: tx('Убрать **Markdown**'), val: cleanAiMarkdown, set: setCleanAiMarkdown },
            { label: tx('Склеить строки из PDF'), val: joinPdfBreaks, set: setJoinPdfBreaks },
          ].map((opt) => (
            <label key={opt.label} className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={opt.val}
                onChange={(e) => opt.set(e.target.checked)}
                className="accent-[#1D4ED8] dark:accent-[#3B82F6]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? tx('Скопировано!') : tx('Копировать результат')}
          </button>
          <button
            type="button"
            onClick={() => downloadText(output, 'typograf-intab.txt')}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:border-zinc-950 dark:hover:border-zinc-300 rounded-md"
          >
            <Download className="w-3.5 h-3.5" />
            .TXT
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>{tx('Исходный текст')}</span>
            <button
              type="button"
              onClick={() => {
                setEdited(true);
                setInput('');
              }}
              className="hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              {tx('Очистить')}
            </button>
          </div>
          <textarea
            value={input}
            onChange={(e) => {
              setEdited(true);
              setInput(e.target.value);
            }}
            rows={14}
            placeholder={tx('Вставьте текст для типографики и очистки...')}
            className="w-full p-3 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm leading-relaxed focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-300"
          />
        </div>

        <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
              {tx('Готовый текст')}
            </span>
            <span className="font-mono tabular-nums">{tx('Применено правил:')} {fixes}</span>
          </div>
          <textarea
            readOnly
            value={output}
            rows={14}
            className="w-full p-3 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm leading-relaxed focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};
