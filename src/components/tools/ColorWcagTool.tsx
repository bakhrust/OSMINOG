import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '../../utils/format';
import { useLang } from '../../utils/langContext';

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function luminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(hex1: string, hex2: string): number {
  const c1 = hexToRgb(hex1);
  const c2 = hexToRgb(hex2);
  if (!c1 || !c2) return 1;
  const l1 = luminance(c1.r, c1.g, c1.b);
  const l2 = luminance(c2.r, c2.g, c2.b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function mixHex(hex: string, target: { r: number; g: number; b: number }, amount: number): string {
  const c = hexToRgb(hex);
  if (!c) return hex;
  const r = Math.round(c.r + (target.r - c.r) * amount);
  const g = Math.round(c.g + (target.g - c.g) * amount);
  const b = Math.round(c.b + (target.b - c.b) * amount);
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

export const ColorWcagTool: React.FC = () => {
  const { tx } = useLang();
  const [fg, setFg] = useState('#18181B');
  const [bg, setBg] = useState('#FAFAF9');
  const [copied, setCopied] = useState<string | null>(null);

  const rgb = useMemo(() => hexToRgb(fg) ?? { r: 24, g: 24, b: 27 }, [fg]);
  const hsl = useMemo(() => rgbToHsl(rgb.r, rgb.g, rgb.b), [rgb]);
  const ratio = useMemo(() => contrastRatio(fg, bg), [fg, bg]);

  const shades = useMemo(() => {
    const white = { r: 255, g: 255, b: 255 };
    const black = { r: 0, g: 0, b: 0 };
    return [
      mixHex(fg, white, 0.85),
      mixHex(fg, white, 0.6),
      mixHex(fg, white, 0.3),
      fg.toUpperCase(),
      mixHex(fg, black, 0.25),
      mixHex(fg, black, 0.5),
      mixHex(fg, black, 0.75),
    ];
  }, [fg]);

  const copyVal = async (val: string) => {
    if (await copyToClipboard(val)) {
      setCopied(val);
      setTimeout(() => setCopied(null), 1400);
    }
  };

  const hexStr = fg.toUpperCase();
  const rgbStr = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
  const hslStr = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Color converter & inputs */}
        <div className="lg:col-span-5 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-5 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">
                {tx('Цвет текста')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={hexToRgb(fg) ? fg : '#000000'}
                  onChange={(e) => setFg(e.target.value)}
                  className="w-10 h-10 rounded-lg border border-stone-200 dark:border-zinc-700 cursor-pointer bg-transparent shrink-0"
                />
                <input
                  type="text"
                  value={fg}
                  onChange={(e) => setFg(e.target.value)}
                  className="w-full px-2.5 py-2 font-mono text-xs bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">
                {tx('Цвет фона')}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={hexToRgb(bg) ? bg : '#ffffff'}
                  onChange={(e) => setBg(e.target.value)}
                  className="w-10 h-10 rounded-lg border border-stone-200 dark:border-zinc-700 cursor-pointer bg-transparent shrink-0"
                />
                <input
                  type="text"
                  value={bg}
                  onChange={(e) => setBg(e.target.value)}
                  className="w-full px-2.5 py-2 font-mono text-xs bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-zinc-800">
            {[
              ['HEX', hexStr],
              ['RGB', rgbStr],
              ['HSL', hslStr],
            ].map(([label, val]) => (
              <div
                key={label}
                className="flex items-center justify-between px-3 py-2 bg-stone-50 dark:bg-zinc-900 rounded-lg"
              >
                <span className="text-xs font-mono text-stone-500">{label}</span>
                <button
                  type="button"
                  onClick={() => copyVal(val)}
                  className="inline-flex items-center gap-2 font-mono text-xs text-stone-900 dark:text-zinc-100 hover:text-[#1D4ED8]"
                >
                  <span>{val}</span>
                  {copied === val ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-stone-400" />}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Contrast preview & WCAG grades */}
        <div className="lg:col-span-7 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-5">
          <div
            className="rounded-lg border border-stone-200 dark:border-zinc-800 p-6 space-y-2"
            style={{ backgroundColor: bg, color: fg }}
          >
            <p className="text-xl font-semibold tracking-tight">
              {tx('Читаемость текста и иерархия интерфейса')}
            </p>
            <p className="text-sm leading-relaxed opacity-90">
              {tx('Пример основного абзаца (14 px). Проверка контрастности помогает убедиться, что элементы управления и подписи легко читаются при любом освещении.')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-stone-50 dark:bg-zinc-900 rounded-lg">
              <p className="text-xs text-stone-500 dark:text-zinc-400">{tx('Контраст')}</p>
              <p className="text-lg font-mono font-semibold tabular-nums mt-0.5">{ratio.toFixed(2)}:1</p>
            </div>
            {[
              ['AA Обычный', ratio >= 4.5, '≥ 4.5'],
              ['AAA Обычный', ratio >= 7, '≥ 7.0'],
              ['AA Крупный', ratio >= 3, '≥ 3.0'],
            ].map(([label, pass, req]) => (
              <div key={String(label)} className="p-3 bg-stone-50 dark:bg-zinc-900 rounded-lg">
                <p className="text-xs text-stone-500 dark:text-zinc-400">{tx(String(label))}</p>
                <p
                  className={`text-sm font-semibold mt-0.5 ${
                    pass ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {pass ? tx('Проходит') : tx('Низкий')} <span className="font-mono text-xs font-normal text-stone-400">({req})</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Shades strip */}
      <div className="bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-stone-700 dark:text-zinc-300">
            {tx('Шкала оттенков выбранного цвета')}
          </span>
          <span className="text-xs text-stone-400">{tx('Нажмите на плитку, чтобы скопировать HEX')}</span>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {shades.map((hex, i) => (
            <button
              key={`${hex}-${i}`}
              type="button"
              onClick={() => copyVal(hex)}
              className="group text-left focus:outline-none"
            >
              <div
                className="h-14 rounded-lg border border-black/10 dark:border-white/10 transition-transform group-hover:-translate-y-0.5"
                style={{ backgroundColor: hex }}
              />
              <p className="mt-1.5 font-mono text-[11px] text-stone-600 dark:text-zinc-400 truncate">
                {copied === hex ? tx('Скопировано') : hex}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
