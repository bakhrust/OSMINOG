import React, { useEffect, useMemo, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { downloadBlob } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type TextPreset = 'ru-tech' | 'ru-neutral' | 'en-tech' | 'latin';
type OutputUnit = 'paragraphs' | 'sentences' | 'list' | 'json';

const SENTENCES_RU_TECH = [
  'Локальная архитектура позволяет обрабатывать документы и изображения на устройстве пользователя без передачи данных на внешние серверы.',
  'Современный интерфейс строится вокруг чёткой иерархии слоёв, спокойной типографики и предсказуемых сценариев взаимодействия.',
  'Короткие микрозадачи должны выполняться за пару кликов без лишних настроек, регистраций и отвлекающих баннеров.',
  'Оптимизация рендеринга и работа с потоками в памяти браузера сокращают время отклика даже на крупных массивах файлов.',
  'Унификация форматов обмена упрощает интеграцию отчётов, таблиц и конфигураций между разными отделами компании.',
  'Своевременная валидация входных данных защищает сценарий от неожиданных сбоев и повышает надёжность рабочего процесса.',
  'Поддержка горячих клавиш и мгновенной фильтрации экономит десятки минут при ежедневной работе с большим каталогом утилит.',
  'Контрастная палитра и аккуратная моноширинная типографика для числовых показателей делают таблицы максимально читаемыми.',
];

const SENTENCES_RU_NEUTRAL = [
  'Утренний свет мягко ложился на рабочие столы, пока команда обсуждала план предстоящей недели.',
  'Простые и понятные решения чаще всего оказываются самыми долговечными и удобными в повседневной практике.',
  'Даже небольшое улучшение привычного маршрута экономит силы и делает результат значительно аккуратнее.',
  'Чёткая структура текста помогает читателю быстро уловить главную мысль и перейти к практическим действиям.',
  'Внимательное отношение к деталям заметно сразу — от ровных полей документа до выверенного ритма абзацев.',
  'Когда все нужные материалы собраны под рукой, подготовка отчёта или презентации занимает вдвое меньше времени.',
  'Проверенные шаблоны служат хорошей отправной точкой для новых идей и аккуратного оформления материалов.',
  'Спокойный темп работы позволяет сохранить ясность мыслей и избежать случайных неточностей в расчётах.',
];

const SENTENCES_EN_TECH = [
  'Local-first architecture processes documents and images directly on your device without sending sensitive files to external servers.',
  'Clean interfaces rely on clear visual hierarchy, calm typography, and predictable interactions that stay out of your way.',
  'Focused micro-utilities should finish everyday tasks in two clicks without accounts, paywalls, or distracting popups.',
  'Streaming pipelines and in-memory workers keep frame conversion and PDF assembly responsive even on large batches.',
  'Consistent exchange formats simplify sharing spreadsheets, reports, and configuration files across engineering teams.',
  'Strict input validation prevents silent corruption and gives users clear feedback whenever a file needs attention.',
  'Keyboard navigation and instant command search save meaningful time when switching across specialized browser tools.',
  'High-contrast palettes and tabular monospace numerals keep dense financial tables effortless to scan.',
];

const SENTENCES_LATIN = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
  'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  'Curabitur pretium tincidunt lacus, nulla gravida orci a odio, nullam varius turpis et commodo pharetra.',
  'Praesent dapibus, neque id cursus faucibus, tortor neque egestas auguae, eu vulputate magna eros eu erat.',
  'Aliquam erat volutpat, nam dui mi, tincidunt quis, accumsan porttitor, facilisis luctus, metus.',
  'Phasellus ultrices nulla quis nibh, quisque a lectus, donec consectetuer ligula vulputate sem tristique cursus.',
];

export const LoremGenTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [preset, setPreset] = useState<TextPreset>(() => (lang === 'ru' ? 'ru-tech' : 'en-tech'));
  const [presetChanged, setPresetChanged] = useState(false);
  const [unit, setUnit] = useState<OutputUnit>('paragraphs');
  const [count, setCount] = useState(3);
  const [startLorem, setStartLorem] = useState(true);
  const [seed, setSeed] = useState(1);

  useEffect(() => {
    if (!presetChanged) {
      setPreset(lang === 'ru' ? 'ru-tech' : 'en-tech');
    }
  }, [lang, presetChanged]);

  const output = useMemo(() => {
    const bank =
      preset === 'ru-tech'
        ? SENTENCES_RU_TECH
        : preset === 'ru-neutral'
          ? SENTENCES_RU_NEUTRAL
          : preset === 'en-tech'
            ? SENTENCES_EN_TECH
            : SENTENCES_LATIN;

    const pickSentence = (index: number) => {
      if (preset === 'latin' && startLorem && index === 0) return SENTENCES_LATIN[0];
      return bank[(index * 3 + seed) % bank.length];
    };

    if (unit === 'sentences') {
      return Array.from({ length: count }, (_, i) => pickSentence(i)).join(' ');
    }

    if (unit === 'list') {
      return Array.from({ length: count }, (_, i) => `• ${pickSentence(i)}`).join('\n');
    }

    if (unit === 'json') {
      const items = Array.from({ length: count }, (_, i) => ({
        id: i + 1,
        title: pickSentence(i).split(',')[0],
        text: `${pickSentence(i)} ${pickSentence(i + 1)}`,
      }));
      return JSON.stringify(items, null, 2);
    }

    // paragraphs
    const paras: string[] = [];
    for (let p = 0; p < count; p++) {
      const base = p * 3;
      paras.push(`${pickSentence(base)} ${pickSentence(base + 1)} ${pickSentence(base + 2)}`);
    }
    return paras.join('\n\n');
  }, [preset, unit, count, startLorem, seed]);

  const wordCount = output.trim() ? output.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-zinc-500 dark:text-zinc-400 mb-1">{tx('Язык и стиль')}</label>
            <select
              value={preset}
              onChange={(e) => {
                setPresetChanged(true);
                setPreset(e.target.value as TextPreset);
              }}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-2"
            >
              <option value="en-tech">{tx('Английский (IT и продукт)')}</option>
              <option value="ru-tech">{tx('Русский (IT и продукт)')}</option>
              <option value="ru-neutral">{tx('Русский (нейтральный)')}</option>
              <option value="latin">{tx('Классический Lorem Ipsum')}</option>
            </select>
          </div>
          <div>
            <label className="block text-zinc-500 dark:text-zinc-400 mb-1">{tx('Формат вывода')}</label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as OutputUnit)}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-2"
            >
              <option value="paragraphs">{tx('Абзацы')}</option>
              <option value="sentences">{tx('Предложения')}</option>
              <option value="list">{tx('Маркированный список')}</option>
              <option value="json">{tx('JSON-макет')}</option>
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-zinc-500 dark:text-zinc-400">{tx('Количество')}</label>
              <span className="font-mono tabular-nums font-medium">{count}</span>
            </div>
            <input
              type="range"
              min={1}
              max={20}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full accent-blue-600 mt-1.5"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-4">
            {preset === 'latin' && (
              <label className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={startLorem}
                  onChange={(e) => setStartLorem(e.target.checked)}
                  className="rounded border-zinc-300 text-blue-600"
                />
                <span>{tx('Начинать с «Lorem ipsum...»')}</span>
              </label>
            )}
            <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
              {wordCount} {tx('слов')} · {output.length} {tx('знаков')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSeed((s) => s + 1)}
              className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {tx('Обновить')}
            </button>
            <CopyButton text={output} />
            <button
              type="button"
              onClick={() =>
                downloadBlob(
                  new Blob([output], { type: 'text/plain;charset=utf-8' }),
                  unit === 'json' ? 'lorem-mock.json' : 'lorem-text.txt'
                )
              }
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              {tx('Скачать')}
            </button>
          </div>
        </div>
      </div>

      <textarea
        readOnly
        value={output}
        rows={12}
        className={`w-full rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 px-4 py-3 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none ${
          unit === 'json' ? 'font-mono text-xs' : 'leading-relaxed'
        }`}
      />
    </div>
  );
};
