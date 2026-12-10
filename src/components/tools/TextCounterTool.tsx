import React, { useMemo, useState } from 'react';
import { CopyButton } from '../CopyButton';
import { useLang } from '../../utils/langContext';
import { consumePendingHandoffText } from '../../utils/fileHandoff';

export const TextCounterTool: React.FC = () => {
  const { tx } = useLang();
  const [text, setText] = useState(() => consumePendingHandoffText() ?? '');
  const [includeShort, setIncludeShort] = useState(false);

  const stats = useMemo(() => {
    const charsWithSpaces = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const wordsList = text
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 0);
    const words = text.trim() ? wordsList.length : 0;
    const lines = text ? text.split(/\r?\n/).length : 0;
    const paragraphs = text.trim()
      ? text
          .trim()
          .split(/\n\s*\n+/)
          .filter((p) => p.trim().length > 0).length
      : 0;
    const sentences = text.trim()
      ? text
          .split(/[.!?…]+/)
          .map((s) => s.trim())
          .filter(Boolean).length
      : 0;

    const readSeconds = words > 0 ? Math.max(1, Math.round((words / 200) * 60)) : 0;
    const speakSeconds = words > 0 ? Math.max(1, Math.round((words / 130) * 60)) : 0;
    const bytes = new TextEncoder().encode(text).length;

    const cleanWords = wordsList.map((w) =>
      w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    );
    const totalWordLen = cleanWords.reduce((s, w) => s + w.length, 0);
    const avgWordLen = words > 0 ? (totalWordLen / words).toFixed(1) : '0.0';

    const freq = new Map<string, number>();
    for (const w of cleanWords) {
      if (!w) continue;
      if (!includeShort && w.length < 3) continue;
      freq.set(w, (freq.get(w) || 0) + 1);
    }
    const topWords = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    return {
      words,
      charsWithSpaces,
      charsNoSpaces,
      sentences,
      paragraphs,
      lines,
      readSeconds,
      speakSeconds,
      bytes,
      avgWordLen,
      topWords,
    };
  }, [text, includeShort]);

  const formatDuration = (sec: number) => {
    if (sec <= 0) return '0s';
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const summaryText = `${tx('Слова')}: ${stats.words}\n${tx('Знаки (с пробелами)')}: ${stats.charsWithSpaces}\n${tx('Знаки (без пробелов)')}: ${stats.charsNoSpaces}\n${tx('Предложения')}: ${stats.sentences}\n${tx('Абзацы')}: ${stats.paragraphs}\n${tx('Время чтения')}: ${formatDuration(stats.readSeconds)}`;

  return (
    <div className="space-y-5">
      <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
            {tx('Вставьте или введите текст')}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setText(
                  tx(
                    'InTab — быстрый набор локальных инструментов прямо в браузере. Ни один файл не отправляется на сервер: документы, изображения и код обрабатываются мгновенно на вашем устройстве.'
                  )
                )
              }
              className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              {tx('Пример')}
            </button>
            <button
              type="button"
              onClick={() => setText('')}
              className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              {tx('Очистить')}
            </button>
          </div>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder={tx('Введите текст для мгновенного подсчёта слов, знаков и времени чтения...')}
          className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: tx('Слова'), value: stats.words },
          { label: tx('Знаки (с пробелами)'), value: stats.charsWithSpaces },
          { label: tx('Знаки (без пробелов)'), value: stats.charsNoSpaces },
          { label: tx('Предложения'), value: stats.sentences },
          { label: tx('Абзацы'), value: stats.paragraphs },
          { label: tx('Строки'), value: stats.lines },
          { label: tx('Время чтения'), value: formatDuration(stats.readSeconds) },
          { label: tx('Время речи'), value: formatDuration(stats.speakSeconds) },
          { label: tx('Средняя длина слова'), value: stats.avgWordLen },
          { label: tx('Размер UTF-8'), value: `${stats.bytes} B` },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 px-3.5 py-3"
          >
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">{item.label}</p>
            <p className="text-lg font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
              {tx('Частые слова (Топ-10)')}
            </span>
            <label className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={includeShort}
                onChange={(e) => setIncludeShort(e.target.checked)}
                className="rounded border-zinc-300 text-blue-600"
              />
              <span>{tx('Включать короткие слова')}</span>
            </label>
          </div>
          <CopyButton text={summaryText} label={tx('Копировать сводку')} />
        </div>

        {stats.topWords.length === 0 ? (
          <p className="text-xs text-zinc-400 dark:text-zinc-500">
            {tx('Добавьте текст, чтобы увидеть распределение слов.')}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {stats.topWords.map(([word, count]) => {
              const pct = stats.words > 0 ? Math.round((count / stats.words) * 100) : 0;
              return (
                <div
                  key={word}
                  className="flex items-center justify-between px-3 py-1.5 rounded-lg border border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 text-xs"
                >
                  <span className="font-mono text-zinc-800 dark:text-zinc-200 truncate">{word}</span>
                  <span className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400 shrink-0">
                    {count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
