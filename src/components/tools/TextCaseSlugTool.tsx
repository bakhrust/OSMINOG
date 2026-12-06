import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import type { Lang } from '../../utils/i18n';

const SAMPLE_INPUT_BY_LANG: Record<Lang, string> = {
  ru: 'Быстрый старт: Руководство пользователя\nНовая фича проекта\nБыстрый старт: Руководство пользователя',
  en: 'Quick Start: User Guide\nNew project feature\nQuick Start: User Guide',
  ja: 'Quick Start: ユーザーガイド\nNew project feature\nQuick Start: ユーザーガイド',
  ko: 'Quick Start: 사용자 가이드\nNew project feature\nQuick Start: 사용자 가이드',
  ar: 'Quick Start: دليل المستخدم\nNew project feature\nQuick Start: دليل المستخدم',
  zh: 'Quick Start: 用户指南\nNew project feature\nQuick Start: 用户指南',
  fr: 'Démarrage rapide : Guide utilisateur\nNouvelle fonctionnalité\nDémarrage rapide : Guide utilisateur',
};

const LOCALE_MAP: Record<Lang, string> = {
  ru: 'ru',
  en: 'en',
  ja: 'ja',
  ko: 'ko',
  ar: 'ar',
  zh: 'zh',
  fr: 'fr',
};

const CYR_MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh',
  з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
  п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

function transliterate(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const lower = ch.toLowerCase();
      if (!(lower in CYR_MAP)) return ch;
      const mapped = CYR_MAP[lower];
      if (!mapped) return '';
      return ch !== lower ? mapped.charAt(0).toUpperCase() + mapped.slice(1) : mapped;
    })
    .join('');
}

function toWords(text: string): string[] {
  return transliterate(text)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export const TextCaseSlugTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [input, setInput] = useState(() => SAMPLE_INPUT_BY_LANG[lang]);
  const [edited, setEdited] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!edited) setInput(SAMPLE_INPUT_BY_LANG[lang]);
  }, [lang, edited]);

  const transforms = useMemo(() => {
    const firstLine = input.split('\n').find((l) => l.trim()) ?? '';
    const words = toWords(firstLine);
    const lowerWords = words.map((w) => w.toLowerCase());

    const slug = lowerWords.join('-');
    const snake = lowerWords.join('_');
    const constant = lowerWords.map((w) => w.toUpperCase()).join('_');
    const camel = lowerWords
      .map((w, i) => (i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)))
      .join('');
    const pascal = lowerWords
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join('');
    const translitFull = transliterate(input);

    return [
      { key: 'slug', label: 'URL Slug', val: slug },
      { key: 'camel', label: 'camelCase', val: camel },
      { key: 'pascal', label: 'PascalCase', val: pascal },
      { key: 'snake', label: 'snake_case', val: snake },
      { key: 'const', label: 'CONSTANT_CASE', val: constant },
      { key: 'translit', label: tx('Транслитерация'), val: translitFull.replace(/\n/g, ' ') },
    ];
  }, [input, tx]);

  const applyListAction = (action: 'dedupe' | 'sort-asc' | 'sort-desc' | 'trim' | 'upper' | 'lower') => {
    setEdited(true);
    const lines = input.split('\n');
    const loc = LOCALE_MAP[lang];
    switch (action) {
      case 'dedupe': {
        const seen = new Set<string>();
        const unique = lines.filter((l) => {
          if (seen.has(l)) return false;
          seen.add(l);
          return true;
        });
        setInput(unique.join('\n'));
        break;
      }
      case 'sort-asc':
        setInput([...lines].sort((a, b) => a.localeCompare(b, loc)).join('\n'));
        break;
      case 'sort-desc':
        setInput([...lines].sort((a, b) => b.localeCompare(a, loc)).join('\n'));
        break;
      case 'trim':
        setInput(
          lines
            .map((l) => l.trim().replace(/\s{2,}/g, ' '))
            .filter(Boolean)
            .join('\n')
        );
        break;
      case 'upper':
        setInput(input.toUpperCase());
        break;
      case 'lower':
        setInput(input.toLowerCase());
        break;
    }
  };

  const handleCopy = async (key: string, val: string) => {
    if (await copyToClipboard(val)) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1400);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {tx('Исходный текст или список строк')}
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['dedupe', tx('Удалить дубли')],
                ['sort-asc', tx('Сорт. А→Я')],
                ['sort-desc', tx('Сорт. Я→А')],
                ['trim', tx('Очистить пробелы')],
                ['upper', tx('ВСЕ ЗАГЛАВНЫЕ')],
                ['lower', tx('все строчные')],
              ] as const
            ).map(([action, label]) => (
              <button
                key={action}
                type="button"
                onClick={() => applyListAction(action)}
                className="px-3 min-h-[36px] text-xs font-medium bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-800 rounded-lg transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={input}
          onChange={(e) => {
            setEdited(true);
            setInput(e.target.value);
          }}
          rows={5}
          placeholder={tx('Введите заголовок для генерации URL-slug, имени переменной или список строк...')}
          className="w-full p-3.5 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {transforms.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => handleCopy(item.key, item.val)}
            className="text-left p-4 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 rounded-[10px] flex items-center justify-between gap-3 transition-colors"
          >
            <div className="min-w-0 space-y-1">
              <span className="block text-xs text-zinc-500">{item.label}</span>
              <p className="font-mono text-xs sm:text-sm font-medium text-zinc-950 dark:text-zinc-50 truncate">
                {item.val || '—'}
              </p>
            </div>
            {copiedKey === item.key ? (
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <Copy className="w-4 h-4 text-zinc-400 shrink-0" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
