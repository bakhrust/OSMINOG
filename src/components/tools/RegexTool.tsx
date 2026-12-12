import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { Lang } from '../../utils/i18n';
import { useLang } from '../../utils/langContext';

const PRESETS = [
  { label: 'Email', pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}', flags: 'g' },
  { label: 'URL', pattern: 'https?:\\/\\/[^\\s/$.?#].[^\\s]*', flags: 'gi' },
  { label: 'Телефон (RU)', pattern: '(?:\\+7|8)[\\s-]?\\(?\\d{3}\\)?[\\s-]?\\d{3}[\\s-]?\\d{2}[\\s-]?\\d{2}', flags: 'g' },
  { label: 'HEX-цвет', pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b', flags: 'g' },
  { label: 'IPv4', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', flags: 'g' },
];

const SAMPLE_TEXT_BY_LANG: Record<Lang, string> = {
  ru: 'Контакты команды:\nАлексей — alex@intab.app\nПоддержка — help@studio.org\nТел: +7 (999) 123-45-67, цвет #1D4ED8',
  en: 'Team contacts:\nAlex — alex@intab.app\nSupport — help@studio.org\nPhone: +7 (999) 123-45-67, color #1D4ED8',
  ja: 'チーム連絡先:\nAlex — alex@intab.app\nサポート — help@studio.org\n電話: +7 (999) 123-45-67, カラー #1D4ED8',
  ko: '팀 연락처:\nAlex — alex@intab.app\n지원 — help@studio.org\n전화: +7 (999) 123-45-67, 색상 #1D4ED8',
  ar: 'جهات اتصال الفريق:\nAlex — alex@intab.app\nالدعم — help@studio.org\nالهاتف: +7 (999) 123-45-67، اللون #1D4ED8',
  zh: '团队联系方式：\nAlex — alex@intab.app\n客服 — help@studio.org\n电话: +7 (999) 123-45-67，颜色 #1D4ED8',
  fr: 'Contacts de l’équipe :\nAlex — alex@intab.app\nSupport — help@studio.org\nTél. : +7 (999) 123-45-67, couleur #1D4ED8',
};

export const RegexTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [pattern, setPattern] = useState('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}');
  const [flags, setFlags] = useState({ g: true, i: false, m: true });
  const [text, setText] = useState(SAMPLE_TEXT_BY_LANG[lang]);
  const [edited, setEdited] = useState(false);

  useEffect(() => {
    if (!edited) setText(SAMPLE_TEXT_BY_LANG[lang]);
  }, [lang, edited]);

  const flagStr = `${flags.g ? 'g' : ''}${flags.i ? 'i' : ''}${flags.m ? 'm' : ''}`;

  const result = useMemo(() => {
    if (!pattern) return { valid: true as const, matches: [] as RegExpExecArray[], segments: [{ text, match: false }] };
    try {
      const rx = new RegExp(pattern, flagStr);
      const matches: RegExpExecArray[] = [];
      if (flags.g) {
        let m: RegExpExecArray | null;
        let guard = 0;
        while ((m = rx.exec(text)) !== null && guard < 500) {
          matches.push(m);
          if (m[0].length === 0) rx.lastIndex++;
          guard++;
        }
      } else {
        const m = rx.exec(text);
        if (m) matches.push(m);
      }

      const segments: { text: string; match: boolean }[] = [];
      let cursor = 0;
      for (const m of matches) {
        if (m.index > cursor) {
          segments.push({ text: text.slice(cursor, m.index), match: false });
        }
        if (m[0].length > 0) {
          segments.push({ text: m[0], match: true });
        }
        cursor = m.index + m[0].length;
      }
      if (cursor < text.length) {
        segments.push({ text: text.slice(cursor), match: false });
      }
      return { valid: true as const, matches, segments };
    } catch (err) {
      return {
        valid: false as const,
        error: err instanceof Error ? err.message : tx('Некорректное выражение'),
      };
    }
  }, [pattern, flagStr, flags.g, text, tx]);

  return (
    <div className="space-y-4">
      <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[220px] flex items-center px-3 py-2 bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg focus-within:ring-2 focus-within:ring-[#1D4ED8]">
            <span className="font-mono text-sm text-stone-400 mr-1">/</span>
            <input
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              spellCheck={false}
              placeholder={tx('Регулярное выражение...')}
              className="w-full font-mono text-sm bg-transparent text-stone-900 dark:text-zinc-100 focus:outline-none"
            />
            <span className="font-mono text-sm text-stone-400 ml-1">/{flagStr}</span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-zinc-900 rounded-lg">
            {(['g', 'i', 'm'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFlags((prev) => ({ ...prev, [f]: !prev[f] }))}
                className={`w-8 py-1.5 text-xs font-mono font-medium rounded-md transition-colors ${
                  flags[f]
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-[#1D4ED8] shadow-sm'
                    : 'text-stone-500 dark:text-zinc-400'
                }`}
                title={f === 'g' ? tx('Глобальный поиск') : f === 'i' ? tx('Без учёта регистра') : tx('Многострочный режим')}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-stone-500 dark:text-zinc-400">{tx('Шаблоны:')}</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setPattern(p.pattern);
                setFlags({
                  g: p.flags.includes('g'),
                  i: p.flags.includes('i'),
                  m: p.flags.includes('m'),
                });
              }}
              className="px-2.5 py-1 border border-stone-200 dark:border-zinc-700 hover:border-[#1D4ED8] rounded-md text-stone-700 dark:text-zinc-300 transition-colors"
            >
              {tx(p.label)}
            </button>
          ))}
        </div>

        {!result.valid && (
          <p className="text-xs font-mono text-red-600 dark:text-red-400">{result.error}</p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-4 py-2 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs font-medium text-stone-700 dark:text-zinc-300">
            <span>{tx('Тестовый текст')}</span>
            <button
              type="button"
              onClick={() => {
                setPattern(PRESETS[0].pattern);
                setFlags({ g: true, i: false, m: true });
                setEdited(false);
                setText(SAMPLE_TEXT_BY_LANG[lang]);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 rounded-md transition-colors"
            >
              <Sparkles className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
              <span>{tx('Загрузить пример')}</span>
            </button>
          </div>
          <textarea
            value={text}
            onChange={(e) => {
              setEdited(true);
              setText(e.target.value);
            }}
            className="w-full h-64 p-4 font-mono text-xs leading-relaxed bg-transparent text-stone-900 dark:text-zinc-100 resize-none focus:outline-none"
          />
        </div>

        <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between text-xs">
            <span className="font-medium text-stone-700 dark:text-zinc-300">{tx('Подсветка совпадений')}</span>
            <span className="font-mono tabular-nums text-[#1D4ED8]">
              {result.valid ? `${result.matches.length} ${tx('совп.')}` : '0'}
            </span>
          </div>
          <div className="h-64 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap overflow-y-auto text-stone-800 dark:text-zinc-200">
            {result.valid
              ? result.segments.map((seg, i) =>
                  seg.match ? (
                    <mark
                      key={i}
                      className="bg-[#1D4ED8]/20 text-[#1E3A8A] dark:bg-[#1D4ED8]/30 dark:text-blue-200 rounded px-0.5"
                    >
                      {seg.text}
                    </mark>
                  ) : (
                    <span key={i}>{seg.text}</span>
                  )
                )
              : text}
          </div>
        </div>
      </div>

      {result.valid && result.matches.length > 0 && (
        <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-stone-200 dark:border-zinc-800 text-xs font-medium text-stone-700 dark:text-zinc-300">
            {tx('Найденные значения')}
          </div>
          <div className="divide-y divide-stone-100 dark:divide-zinc-800/80 max-h-48 overflow-y-auto">
            {result.matches.map((m, i) => (
              <div key={i} className="px-4 py-2 flex items-center justify-between gap-4 text-xs font-mono">
                <span className="text-stone-400 tabular-nums">#{i + 1} · pos {m.index}</span>
                <span className="text-stone-900 dark:text-zinc-100 truncate">{m[0]}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
