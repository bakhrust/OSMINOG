import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dices, RotateCw, Shuffle, Sparkles } from 'lucide-react';
import type { Lang } from '../../utils/i18n';
import { useLang } from '../../utils/langContext';

const WHEEL_COLORS = [
  '#EA580C',
  '#0284C7',
  '#059669',
  '#D97706',
  '#E11D48',
  '#4F46E5',
  '#0D9488',
  '#DB2777',
];

const SAMPLE_ITEMS_BY_LANG: Record<Lang, string> = {
  ru: 'Пицца\nСуши\nБургеры\nПаста\nСалат\nРамен',
  en: 'Pizza\nSushi\nBurgers\nPasta\nSalad\nRamen',
  ja: 'ピザ\n寿司\nバーガー\nパスタ\nサラダ\nラーメン',
  ko: '피자\n초밥\n버거\n파스타\n샐러드\n라멘',
  ar: 'بيتزا\nسوشي\nبرغر\nباستا\nسلطة\nرامن',
  zh: '披萨\n寿司\n汉堡\n意面\n沙拉\n拉面',
  fr: 'Pizza\nSushi\nBurgers\nPâtes\nSalade\nRamen',
};

export const RandomWheelTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [tab, setTab] = useState<'wheel' | 'numbers' | 'teams'>('wheel');
  const [itemsText, setItemsText] = useState(() => SAMPLE_ITEMS_BY_LANG[lang]);
  const [edited, setEdited] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);

  useEffect(() => {
    if (!edited) {
      setItemsText(SAMPLE_ITEMS_BY_LANG[lang]);
      setWinner(null);
      setShuffledList([]);
    }
  }, [lang, edited]);

  // Numbers generator
  const [minVal, setMinVal] = useState(1);
  const [maxVal, setMaxVal] = useState(100);
  const [numCount, setNumCount] = useState(1);
  const [uniqueNums, setUniqueNums] = useState(true);
  const [randNums, setRandNums] = useState<number[]>([]);

  // Shuffler
  const [shuffledList, setShuffledList] = useState<string[]>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const items = useMemo(
    () =>
      itemsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    [itemsText]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    const r = size / 2;
    ctx.clearRect(0, 0, size, size);

    const list = items.length > 0 ? items : ['1', '2'];
    const slice = (Math.PI * 2) / list.length;

    ctx.save();
    ctx.translate(r, r);
    ctx.rotate((rotation * Math.PI) / 180);

    list.forEach((label, idx) => {
      const start = idx * slice;
      const end = start + slice;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r - 6, start, end);
      ctx.closePath();
      ctx.fillStyle = WHEEL_COLORS[idx % WHEEL_COLORS.length];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.save();
      ctx.rotate(start + slice / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px sans-serif';
      const clipped = label.length > 16 ? `${label.slice(0, 15)}…` : label;
      ctx.fillText(clipped, r - 20, 5);
      ctx.restore();
    });

    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();
  }, [items, rotation]);

  const spinWheel = () => {
    if (spinning || items.length === 0) return;
    setSpinning(true);
    setWinner(null);

    const extraDeg = 1440 + Math.random() * 1440;
    const startRot = rotation;
    const targetRot = startRot + extraDeg;
    const duration = 3600;
    const startTime = performance.now();

    const animate = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      const current = startRot + extraDeg * eased;
      setRotation(current);

      if (p < 1) {
        requestAnimationFrame(animate);
      } else {
        setSpinning(false);
        const norm = (((270 - (targetRot % 360)) % 360) + 360) % 360;
        const sliceDeg = 360 / items.length;
        const winIdx = Math.floor(norm / sliceDeg) % items.length;
        setWinner(items[winIdx]);
      }
    };

    requestAnimationFrame(animate);
  };

  const generateNumbers = () => {
    const lo = Math.min(minVal, maxVal);
    const hi = Math.max(minVal, maxVal);
    const range = hi - lo + 1;
    const count = Math.max(1, Math.min(50, numCount));

    if (uniqueNums && count <= range) {
      const pool = Array.from({ length: range }, (_, i) => lo + i);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      setRandNums(pool.slice(0, count));
    } else {
      setRandNums(Array.from({ length: count }, () => lo + Math.floor(Math.random() * range)));
    }
  };

  const shuffleItems = () => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setShuffledList(copy);
  };

  return (
    <div className="space-y-5">
      <div className="inline-flex p-1 rounded-xl bg-zinc-100 dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 gap-1">
        {(
          [
            ['wheel', 'Колесо фортуны', Sparkles],
            ['numbers', 'Случайные числа', Dices],
            ['teams', 'Перемешать список', Shuffle],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors ${
              tab === id
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{tx(label)}</span>
          </button>
        ))}
      </div>

      {tab === 'wheel' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-6 flex flex-col items-center justify-center gap-4">
            <div className="relative">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1.5 z-10 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-zinc-950 dark:border-t-white" />
              <canvas ref={canvasRef} width={320} height={320} className="max-w-full h-auto" />
            </div>

            <button
              type="button"
              disabled={spinning || items.length < 2}
              onClick={spinWheel}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-45 rounded-xl transition-colors"
            >
              <RotateCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
              <span>{spinning ? tx('Крутим...') : tx('Крутить колесо')}</span>
            </button>

            {winner && (
              <div className="px-5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                {tx('Выпало')}: {winner}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-4 flex flex-col gap-2">
            <label className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              {tx('Варианты (каждый с новой строки)')} ({items.length})
            </label>
            <textarea
              value={itemsText}
              onChange={(e) => {
                setEdited(true);
                setItemsText(e.target.value);
              }}
              className="w-full flex-1 min-h-[280px] p-3 text-sm bg-zinc-50 dark:bg-[#101114] border border-zinc-200 dark:border-zinc-800 rounded-xl resize-none focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
            />
          </div>
        </div>
      )}

      {tab === 'numbers' && (
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1">
              <span className="text-zinc-500 block">{tx('От')}</span>
              <input
                type="number"
                value={minVal}
                onChange={(e) => setMinVal(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-500 block">{tx('До')}</span>
              <input
                type="number"
                value={maxVal}
                onChange={(e) => setMaxVal(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-500 block">{tx('Количество чисел')}</span>
              <input
                type="number"
                min={1}
                max={50}
                value={numCount}
                onChange={(e) => setNumCount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={uniqueNums}
                onChange={(e) => setUniqueNums(e.target.checked)}
                className="accent-[#1D4ED8] dark:accent-[#3B82F6]"
              />
              <span>{tx('Без повторений')}</span>
            </label>
            <button
              type="button"
              onClick={generateNumbers}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-xl"
            >
              <Dices className="w-4 h-4" />
              <span>{tx('Сгенерировать')}</span>
            </button>
          </div>

          {randNums.length > 0 && (
            <div className="flex flex-wrap gap-2.5 pt-3 border-t border-zinc-200 dark:border-zinc-800">
              {randNums.map((n, i) => (
                <span
                  key={i}
                  className="px-4 py-2 text-lg font-mono font-bold rounded-xl bg-[#EEF3FE] text-[#1D4ED8] dark:bg-[#17223B] dark:text-[#60A5FA] tabular-nums"
                >
                  {n}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'teams' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-4 space-y-3">
            <label className="text-xs font-semibold block">{tx('Исходный список')}</label>
            <textarea
              value={itemsText}
              onChange={(e) => {
                setEdited(true);
                setItemsText(e.target.value);
              }}
              className="w-full h-56 p-3 text-sm bg-zinc-50 dark:bg-[#101114] border border-zinc-200 dark:border-zinc-800 rounded-xl resize-none focus:outline-none"
            />
            <button
              type="button"
              onClick={shuffleItems}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-xl"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>{tx('Перемешать')}</span>
            </button>
          </div>

          <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-4 space-y-2">
            <p className="text-xs font-semibold">{tx('Перемешанный порядок')}</p>
            {shuffledList.length === 0 ? (
              <p className="text-xs text-zinc-400 pt-4">{tx('Нажмите «Перемешать», чтобы получить случайный порядок')}</p>
            ) : (
              <ol className="space-y-1.5 text-sm">
                {shuffledList.map((item, idx) => (
                  <li
                    key={`${item}-${idx}`}
                    className="px-3 py-2 rounded-lg bg-zinc-50 dark:bg-[#101114] flex items-center gap-2.5"
                  >
                    <span className="font-mono text-xs text-zinc-400 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
