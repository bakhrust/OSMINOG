import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import type { Lang } from '../../utils/i18n';

const SAMPLE_A_BY_LANG: Record<Lang, string> = {
  ru: 'Octopus — набор утилит.\nОбработка происходит на сервере.\nБыстро и бесплатно.',
  en: 'Octopus — a utility toolkit.\nProcessing happens on a server.\nFast and free.',
  ja: 'Octopus — ユーティリティ集。\n処理はサーバー上で行われます。\n高速で無料です。',
  ko: 'Octopus — 유틸리티 모음.\n처리는 서버에서 이루어집니다.\n빠르고 무료입니다.',
  ar: 'Octopus — مجموعة أدوات.\nتتم المعالجة على الخادم.\nسريع ومجاني.',
  zh: 'Octopus — 实用工具箱。\n文件在服务器端处理。\n快速且免费。',
  fr: 'Octopus — boîte à outils.\nLe traitement se fait sur serveur.\nRapide et gratuit.',
};

const SAMPLE_B_BY_LANG: Record<Lang, string> = {
  ru: 'Octopus — минималистичный набор утилит.\nОбработка происходит 100% локально в браузере.\nБыстро и бесплатно.',
  en: 'Octopus — minimalist utility toolkit.\nProcessing runs 100% locally in your browser.\nFast and free.',
  ja: 'Octopus — ミニマルなユーティリティ集。\n処理はブラウザ内で100%ローカル実行されます。\n高速で無料です。',
  ko: 'Octopus — 미니멀 유틸리티 모음.\n처리는 브라우저에서 100% 로컬로 실행됩니다.\n빠르고 무료입니다.',
  ar: 'Octopus — مجموعة أدوات بسيطة.\nتتم المعالجة محلياً 100% في المتصفح.\nسريع ومجاني.',
  zh: 'Octopus — 极简实用工具箱。\n所有处理均在浏览器本地 100% 完成。\n快速且免费。',
  fr: 'Octopus — boîte à outils minimaliste.\nLe traitement est 100 % local dans le navigateur.\nRapide et gratuit.',
};

const SAMPLE_STATS_BY_LANG: Record<Lang, string> = {
  ru: 'Минимализм — это не отсутствие деталей, а идеальный баланс формы и пользы.',
  en: 'Minimalism is not the absence of detail, but the ideal balance of form and utility.',
  ja: 'ミニマリズムとは細部の欠如ではなく、形と実用性の理想的なバランスです。',
  ko: '미니멀리즘은 디테일의 부재가 아니라 형태와 실용성의 이상적인 균형입니다.',
  ar: 'البساطة ليست غياب التفاصيل، بل التوازن المثالي بين الشكل والفائدة.',
  zh: '极简主义不是缺少细节，而是形式与实用性的理想平衡。',
  fr: 'Le minimalisme n’est pas l’absence de détails, mais l’équilibre idéal entre forme et utilité.',
};

interface DiffLine {
  type: 'same' | 'added' | 'removed';
  text: string;
  numA?: number;
  numB?: number;
}

function computeLineDiff(aText: string, bText: string): DiffLine[] {
  const a = aText.split('\n');
  const b = bText.split('\n');
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) dp[i][j] = 1 + dp[i + 1][j + 1];
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ type: 'same', text: a[i], numA: i + 1, numB: j + 1 });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'removed', text: a[i], numA: i + 1 });
      i++;
    } else {
      out.push({ type: 'added', text: b[j], numB: j + 1 });
      j++;
    }
  }
  while (i < m) {
    out.push({ type: 'removed', text: a[i], numA: i + 1 });
    i++;
  }
  while (j < n) {
    out.push({ type: 'added', text: b[j], numB: j + 1 });
    j++;
  }
  return out;
}

export const TextDiffTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [tab, setTab] = useState<'diff' | 'stats'>('diff');
  const [textA, setTextA] = useState(() => SAMPLE_A_BY_LANG[lang]);
  const [textB, setTextB] = useState(() => SAMPLE_B_BY_LANG[lang]);
  const [statsText, setStatsText] = useState(() => SAMPLE_STATS_BY_LANG[lang]);
  const [editedA, setEditedA] = useState(false);
  const [editedB, setEditedB] = useState(false);
  const [editedStats, setEditedStats] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!editedA) setTextA(SAMPLE_A_BY_LANG[lang]);
  }, [lang, editedA]);

  useEffect(() => {
    if (!editedB) setTextB(SAMPLE_B_BY_LANG[lang]);
  }, [lang, editedB]);

  useEffect(() => {
    if (!editedStats) setStatsText(SAMPLE_STATS_BY_LANG[lang]);
  }, [lang, editedStats]);

  const diff = useMemo(() => computeLineDiff(textA, textB), [textA, textB]);
  const addedCount = diff.filter((d) => d.type === 'added').length;
  const removedCount = diff.filter((d) => d.type === 'removed').length;

  const stats = useMemo(() => {
    const trimmed = statsText.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = statsText.length;
    const charsNoSpace = statsText.replace(/\s/g, '').length;
    const lines = statsText ? statsText.split('\n').length : 0;
    const bytes = new TextEncoder().encode(statsText).length;
    const readSec = Math.ceil((words / 180) * 60);
    return { words, chars, charsNoSpace, lines, bytes, readSec };
  }, [statsText]);

  const transformCase = (mode: 'upper' | 'lower' | 'title' | 'snake') => {
    setEditedStats(true);
    if (mode === 'upper') setStatsText((s) => s.toUpperCase());
    if (mode === 'lower') setStatsText((s) => s.toLowerCase());
    if (mode === 'title') {
      setStatsText((s) => s.replace(/\S+/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase()));
    }
    if (mode === 'snake') {
      setStatsText((s) =>
        s
          .trim()
          .toLowerCase()
          .replace(/[\s-]+/g, '_')
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="inline-flex p-1 bg-stone-100 dark:bg-zinc-900 rounded-lg">
        <button
          type="button"
          onClick={() => setTab('diff')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
            tab === 'diff'
              ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
              : 'text-stone-600 dark:text-zinc-400'
          }`}
        >
          {tx('Сравнение текста (Diff)')}
        </button>
        <button
          type="button"
          onClick={() => setTab('stats')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
            tab === 'stats'
              ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
              : 'text-stone-600 dark:text-zinc-400'
          }`}
        >
          {tx('Счётчик и регистр')}
        </button>
      </div>

      {tab === 'diff' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 border-b border-stone-200 dark:border-zinc-800 text-xs font-medium text-stone-700 dark:text-zinc-300">
                {tx('Исходный вариант')}
              </div>
              <textarea
                value={textA}
                onChange={(e) => {
                  setEditedA(true);
                  setTextA(e.target.value);
                }}
                className="w-full h-44 p-4 font-mono text-xs leading-relaxed bg-transparent resize-none focus:outline-none"
              />
            </div>

            <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 border-b border-stone-200 dark:border-zinc-800 text-xs font-medium text-stone-700 dark:text-zinc-300">
                {tx('Изменённый вариант')}
              </div>
              <textarea
                value={textB}
                onChange={(e) => {
                  setEditedB(true);
                  setTextB(e.target.value);
                }}
                className="w-full h-44 p-4 font-mono text-xs leading-relaxed bg-transparent resize-none focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between text-xs">
              <span className="font-medium text-stone-700 dark:text-zinc-300">{tx('Результат сравнения')}</span>
              <div className="flex items-center gap-3 font-mono tabular-nums">
                <span className="text-emerald-700 dark:text-emerald-400">+{addedCount} {tx('доб.')}</span>
                <span className="text-red-600 dark:text-red-400">−{removedCount} {tx('уд.')}</span>
              </div>
            </div>
            <div className="divide-y divide-stone-100 dark:divide-zinc-800/60 font-mono text-xs overflow-x-auto">
              {diff.map((line, i) => (
                <div
                  key={i}
                  className={`px-4 py-1.5 flex items-baseline gap-3 whitespace-pre ${
                    line.type === 'added'
                      ? 'bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                      : line.type === 'removed'
                      ? 'bg-red-500/10 text-red-900 dark:text-red-200'
                      : 'text-stone-700 dark:text-zinc-300'
                  }`}
                >
                  <span className="w-5 text-stone-400 select-none">
                    {line.type === 'added' ? '+' : line.type === 'removed' ? '−' : ' '}
                  </span>
                  <span>{line.text || ' '}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {([
              [tx('Слов'), stats.words],
              [tx('Символов'), stats.chars],
              [tx('Без пробелов'), stats.charsNoSpace],
              [tx('Строк'), stats.lines],
              [tx('Байт (UTF-8)'), stats.bytes],
            ] as const).map(([label, val]) => (
              <div
                key={label}
                className="p-3.5 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl"
              >
                <p className="text-xs text-stone-500 dark:text-zinc-400">{label}</p>
                <p className="text-lg font-mono font-semibold tabular-nums mt-0.5 text-stone-900 dark:text-zinc-100">
                  {val}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-stone-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {([
                  ['upper', tx('ВЕРХНИЙ')],
                  ['lower', tx('нижний')],
                  ['title', tx('С Заглавной')],
                  ['snake', 'snake_case'],
                ] as const).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => transformCase(mode)}
                    className="px-2.5 py-1 text-xs border border-stone-200 dark:border-zinc-700 hover:border-[#1D4ED8] rounded-md transition-colors"
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (await copyToClipboard(statsText)) {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1400);
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs text-stone-600 dark:text-zinc-300 hover:text-[#1D4ED8]"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? tx('Скопировано') : tx('Копировать')}
              </button>
            </div>
            <textarea
              value={statsText}
              onChange={(e) => {
                setEditedStats(true);
                setStatsText(e.target.value);
              }}
              className="w-full h-56 p-4 text-sm leading-relaxed bg-transparent resize-none focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
};
