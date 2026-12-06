import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type Mode = 'gradient' | 'shadow';
type GradType = 'linear' | 'radial';

const PRESETS = [
  { name: 'Кобальт', c1: '#2563EB', c2: '#06B6D4', angle: 135 },
  { name: 'Закат', c1: '#F97316', c2: '#E11D48', angle: 120 },
  { name: 'Изумруд', c1: '#10B981', c2: '#0EA5E9', angle: 145 },
  { name: 'Графит', c1: '#18181B', c2: '#52525B', angle: 160 },
];

export const CssGradientTool: React.FC = () => {
  const { tx } = useLang();
  const [mode, setMode] = useState<Mode>('gradient');

  // Gradient state
  const [gradType, setGradType] = useState<GradType>('linear');
  const [angle, setAngle] = useState(135);
  const [color1, setColor1] = useState('#2563EB');
  const [color2, setColor2] = useState('#06B6D4');
  const [stop1, setStop1] = useState(0);
  const [stop2, setStop2] = useState(100);

  // Shadow state
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(18);
  const [blur, setBlur] = useState(40);
  const [spread, setSpread] = useState(-10);
  const [shadowOpacity, setShadowOpacity] = useState(18);
  const [radius, setRadius] = useState(20);

  const [copied, setCopied] = useState(false);

  const gradValue =
    gradType === 'linear'
      ? `linear-gradient(${angle}deg, ${color1} ${stop1}%, ${color2} ${stop2}%)`
      : `radial-gradient(circle, ${color1} ${stop1}%, ${color2} ${stop2}%)`;

  const shadowAlpha = (shadowOpacity / 100).toFixed(2);
  const shadowValue = `${offsetX}px ${offsetY}px ${blur}px ${spread}px rgba(9, 9, 11, ${shadowAlpha})`;

  const cssOutput =
    mode === 'gradient'
      ? `background: ${gradValue};`
      : `border-radius: ${radius}px;\nbox-shadow: ${shadowValue};`;

  const copyCss = async () => {
    if (await copyToClipboard(cssOutput)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 p-1 bg-zinc-200/70 dark:bg-zinc-900 rounded-xl w-fit">
        {(
          [
            ['gradient', 'CSS Градиент'],
            ['shadow', 'Box Shadow'],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`px-4 min-h-[40px] text-xs font-medium rounded-lg transition-colors ${
              mode === m
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {tx(label)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-5">
          {mode === 'gradient' ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => {
                      setColor1(p.c1);
                      setColor2(p.c2);
                      setAngle(p.angle);
                    }}
                    className="inline-flex items-center gap-2 px-3 min-h-[36px] text-xs font-medium bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg hover:border-zinc-300"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ background: `linear-gradient(135deg, ${p.c1}, ${p.c2})` }}
                    />
                    {tx(p.name)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg">
                {(['linear', 'radial'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setGradType(t)}
                    className={`flex-1 min-h-[36px] text-xs font-medium rounded-md transition-colors ${
                      gradType === t
                        ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                        : 'text-zinc-500'
                    }`}
                  >
                    {t === 'linear' ? tx('Линейный') : tx('Радиальный')}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1.5">{tx('Цвет 1')}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={color1}
                      onChange={(e) => setColor1(e.target.value)}
                      className="w-10 h-10 rounded-lg border border-zinc-200 dark:border-zinc-700 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={color1}
                      onChange={(e) => setColor1(e.target.value)}
                      className="w-full min-h-[40px] px-2.5 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1.5">{tx('Цвет 2')}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={color2}
                      onChange={(e) => setColor2(e.target.value)}
                      className="w-10 h-10 rounded-lg border border-zinc-200 dark:border-zinc-700 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={color2}
                      onChange={(e) => setColor2(e.target.value)}
                      className="w-full min-h-[40px] px-2.5 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {gradType === 'linear' && (
                <div>
                  <label className="block text-xs text-zinc-500 mb-1 tabular-nums">
                    {tx('Угол:')} {angle}°
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={angle}
                    onChange={(e) => setAngle(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1 tabular-nums">
                    {tx('Старт:')} {stop1}%
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    value={stop1}
                    onChange={(e) => setStop1(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1 tabular-nums">
                    {tx('Конец:')} {stop2}%
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={stop2}
                    onChange={(e) => setStop2(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3.5">
              {(
                [
                  { label: 'Смещение X', val: offsetX, setter: setOffsetX, min: -40, max: 40, unit: 'px' },
                  { label: 'Смещение Y', val: offsetY, setter: setOffsetY, min: -40, max: 60, unit: 'px' },
                  { label: 'Размытие (Blur)', val: blur, setter: setBlur, min: 0, max: 100, unit: 'px' },
                  { label: 'Растяжение (Spread)', val: spread, setter: setSpread, min: -30, max: 30, unit: 'px' },
                  { label: 'Непрозрачность', val: shadowOpacity, setter: setShadowOpacity, min: 5, max: 60, unit: '%' },
                  { label: 'Скругление', val: radius, setter: setRadius, min: 0, max: 40, unit: 'px' },
                ] as const
              ).map(({ label, val, setter, min, max, unit }) => (
                <div key={label}>
                  <div className="flex justify-between text-xs text-zinc-500 mb-1 tabular-nums">
                    <span>{tx(label)}</span>
                    <span className="font-mono">
                      {val}
                      {unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={val}
                    onChange={(e) => setter(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{tx('Готовый CSS')}</span>
              <button
                type="button"
                onClick={copyCss}
                className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? tx('Скопировано') : tx('Копировать')}
              </button>
            </div>
            <pre className="p-3 bg-zinc-50 dark:bg-zinc-900 rounded-xl font-mono text-xs text-zinc-800 dark:text-zinc-200 overflow-x-auto">
              {cssOutput}
            </pre>
          </div>
        </div>

        <div className="lg:col-span-7 bg-zinc-100 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-6 sm:p-10 flex items-center justify-center min-h-[320px]">
          {mode === 'gradient' ? (
            <div
              className="w-full h-72 rounded-[10px] shadow-lg border border-black/10 dark:border-white/10"
              style={{ background: gradValue }}
            />
          ) : (
            <div
              className="w-64 h-44 bg-[#FCFCFD] dark:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-700/70 flex items-center justify-center p-6 text-center"
              style={{ borderRadius: `${radius}px`, boxShadow: shadowValue }}
            >
              <span className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
                {tx('Предпросмотр тени')}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
