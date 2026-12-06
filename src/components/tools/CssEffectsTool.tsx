import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { useLang } from '../../utils/langContext';

type EffectsTab = 'shadow' | 'glass';

interface ShadowLayer {
  id: string;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  opacity: number;
  inset: boolean;
  enabled: boolean;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
}

export const CssEffectsTool: React.FC = () => {
  const { tx } = useLang();
  const [tab, setTab] = useState<EffectsTab>('shadow');
  const [darkStage, setDarkStage] = useState(false);

  // Shadow state
  const [cardRadius, setCardRadius] = useState(14);
  const [layers, setLayers] = useState<ShadowLayer[]>([
    { id: '1', x: 0, y: 4, blur: 12, spread: -2, color: '#0f172a', opacity: 0.08, inset: false, enabled: true },
    { id: '2', x: 0, y: 18, blur: 36, spread: -6, color: '#0f172a', opacity: 0.14, inset: false, enabled: true },
  ]);

  // Glassmorphism state
  const [glassColor, setGlassColor] = useState('#ffffff');
  const [glassOpacity, setGlassOpacity] = useState(0.24);
  const [glassBlur, setGlassBlur] = useState(16);
  const [glassSaturation, setGlassSaturation] = useState(160);
  const [glassBorderOpacity, setGlassBorderOpacity] = useState(0.35);
  const [glassRadius, setGlassRadius] = useState(16);

  const shadowValue = useMemo(() => {
    const active = layers.filter((l) => l.enabled);
    if (active.length === 0) return 'none';
    return active
      .map(
        (l) =>
          `${l.inset ? 'inset ' : ''}${l.x}px ${l.y}px ${l.blur}px ${l.spread}px ${hexToRgba(l.color, l.opacity)}`
      )
      .join(', ');
  }, [layers]);

  const shadowCss = `border-radius: ${cardRadius}px;\nbox-shadow: ${shadowValue};`;

  const glassCss = `background: ${hexToRgba(glassColor, glassOpacity)};\nbackdrop-filter: blur(${glassBlur}px) saturate(${glassSaturation}%);\n-webkit-backdrop-filter: blur(${glassBlur}px) saturate(${glassSaturation}%);\nborder: 1px solid ${hexToRgba('#ffffff', glassBorderOpacity)};\nborder-radius: ${glassRadius}px;`;

  const updateLayer = (id: string, patch: Partial<ShadowLayer>) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const applyPreset = (preset: 'soft' | 'elevated' | 'crisp' | 'inset') => {
    if (preset === 'soft') {
      setLayers([
        { id: '1', x: 0, y: 2, blur: 6, spread: 0, color: '#0f172a', opacity: 0.05, inset: false, enabled: true },
        { id: '2', x: 0, y: 12, blur: 28, spread: -4, color: '#0f172a', opacity: 0.1, inset: false, enabled: true },
      ]);
    } else if (preset === 'elevated') {
      setLayers([
        { id: '1', x: 0, y: 8, blur: 20, spread: -4, color: '#0f172a', opacity: 0.12, inset: false, enabled: true },
        { id: '2', x: 0, y: 28, blur: 52, spread: -10, color: '#1d4ed8', opacity: 0.18, inset: false, enabled: true },
      ]);
    } else if (preset === 'crisp') {
      setLayers([
        { id: '1', x: 0, y: 1, blur: 2, spread: 0, color: '#0f172a', opacity: 0.12, inset: false, enabled: true },
        { id: '2', x: 4, y: 4, blur: 0, spread: 0, color: '#1d4ed8', opacity: 0.9, inset: false, enabled: true },
      ]);
    } else {
      setLayers([
        { id: '1', x: 0, y: 2, blur: 8, spread: 0, color: '#0f172a', opacity: 0.14, inset: true, enabled: true },
      ]);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => setTab('shadow')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              tab === 'shadow'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {tx('Многослойные тени (box-shadow)')}
          </button>
          <button
            type="button"
            onClick={() => setTab('glass')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              tab === 'glass'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {tx('Glassmorphism (матовое стекло)')}
          </button>
        </div>

        <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={darkStage}
            onChange={(e) => setDarkStage(e.target.checked)}
            className="rounded border-zinc-300 text-blue-600"
          />
          <span>{tx('Тёмный фон превью')}</span>
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Controls */}
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-4">
          {tab === 'shadow' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyPreset('soft')}
                    className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 text-[11px] hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {tx('Мягкая')}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('elevated')}
                    className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 text-[11px] hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {tx('Объёмная')}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('crisp')}
                    className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 text-[11px] hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {tx('Чёткая')}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('inset')}
                    className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 text-[11px] hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {tx('Вдавленная')}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setLayers((prev) => [
                      ...prev,
                      {
                        id: `${Date.now()}`,
                        x: 0,
                        y: 10,
                        blur: 24,
                        spread: 0,
                        color: '#0f172a',
                        opacity: 0.12,
                        inset: false,
                        enabled: true,
                      },
                    ])
                  }
                  className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-medium flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  {tx('Добавить слой')}
                </button>
              </div>

              <div className="text-xs">
                <div className="flex justify-between mb-1">
                  <span className="text-zinc-600 dark:text-zinc-300">{tx('Скругление (px)')}</span>
                  <span className="font-mono tabular-nums">{cardRadius}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={48}
                  value={cardRadius}
                  onChange={(e) => setCardRadius(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {layers.map((layer, idx) => (
                  <div
                    key={layer.id}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-3 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 font-medium text-zinc-800 dark:text-zinc-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={layer.enabled}
                          onChange={(e) => updateLayer(layer.id, { enabled: e.target.checked })}
                          className="rounded border-zinc-300 text-blue-600"
                        />
                        <span>
                          {tx('Слой')} #{idx + 1}
                        </span>
                      </label>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1 text-[11px] text-zinc-600 dark:text-zinc-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={layer.inset}
                            onChange={(e) => updateLayer(layer.id, { inset: e.target.checked })}
                            className="rounded border-zinc-300 text-blue-600"
                          />
                          <span>inset</span>
                        </label>
                        {layers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setLayers((prev) => prev.filter((item) => item.id !== layer.id))}
                            className="text-zinc-400 hover:text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between text-[11px] text-zinc-500">
                          <span>X</span>
                          <span className="font-mono">{layer.x}px</span>
                        </div>
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          value={layer.x}
                          onChange={(e) => updateLayer(layer.id, { x: Number(e.target.value) })}
                          className="w-full accent-blue-600"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] text-zinc-500">
                          <span>Y</span>
                          <span className="font-mono">{layer.y}px</span>
                        </div>
                        <input
                          type="range"
                          min={-40}
                          max={60}
                          value={layer.y}
                          onChange={(e) => updateLayer(layer.id, { y: Number(e.target.value) })}
                          className="w-full accent-blue-600"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] text-zinc-500">
                          <span>Blur</span>
                          <span className="font-mono">{layer.blur}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={90}
                          value={layer.blur}
                          onChange={(e) => updateLayer(layer.id, { blur: Number(e.target.value) })}
                          className="w-full accent-blue-600"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] text-zinc-500">
                          <span>Spread</span>
                          <span className="font-mono">{layer.spread}px</span>
                        </div>
                        <input
                          type="range"
                          min={-25}
                          max={25}
                          value={layer.spread}
                          onChange={(e) => updateLayer(layer.id, { spread: Number(e.target.value) })}
                          className="w-full accent-blue-600"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={layer.color}
                        onChange={(e) => updateLayer(layer.id, { color: e.target.value })}
                        className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                      />
                      <div className="flex-1">
                        <div className="flex justify-between text-[11px] text-zinc-500">
                          <span>{tx('Прозрачность')}</span>
                          <span className="font-mono">{Math.round(layer.opacity * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0.02}
                          max={0.95}
                          step={0.01}
                          value={layer.opacity}
                          onChange={(e) => updateLayer(layer.id, { opacity: Number(e.target.value) })}
                          className="w-full accent-blue-600"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-zinc-600 dark:text-zinc-300">{tx('Цвет основы')}:</span>
                <input
                  type="color"
                  value={glassColor}
                  onChange={(e) => setGlassColor(e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                />
                <span className="font-mono text-zinc-500">{glassColor}</span>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span>{tx('Размытие (Blur)')}</span>
                  <span className="font-mono tabular-nums">{glassBlur}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={glassBlur}
                  onChange={(e) => setGlassBlur(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span>{tx('Прозрачность фона')}</span>
                  <span className="font-mono tabular-nums">{Math.round(glassOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.02}
                  max={0.85}
                  step={0.01}
                  value={glassOpacity}
                  onChange={(e) => setGlassOpacity(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span>{tx('Насыщенность (saturate)')}</span>
                  <span className="font-mono tabular-nums">{glassSaturation}%</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={240}
                  step={5}
                  value={glassSaturation}
                  onChange={(e) => setGlassSaturation(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span>{tx('Яркость рамки')}</span>
                  <span className="font-mono tabular-nums">{Math.round(glassBorderOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.9}
                  step={0.02}
                  value={glassBorderOpacity}
                  onChange={(e) => setGlassBorderOpacity(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span>{tx('Скругление (px)')}</span>
                  <span className="font-mono tabular-nums">{glassRadius}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={36}
                  value={glassRadius}
                  onChange={(e) => setGlassRadius(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
            </div>
          )}
        </div>

        {/* Live stage & CSS code */}
        <div className="space-y-4">
          <div
            className={`relative overflow-hidden rounded-[10px] border border-zinc-200 dark:border-zinc-800 h-64 flex items-center justify-center p-6 ${
              tab === 'glass'
                ? darkStage
                  ? 'bg-slate-900'
                  : 'bg-sky-100'
                : darkStage
                  ? 'bg-zinc-900'
                  : 'bg-zinc-100'
            }`}
          >
            {tab === 'glass' && (
              <>
                <div className="absolute -left-8 -top-8 w-44 h-44 rounded-full bg-blue-500/70" />
                <div className="absolute right-6 bottom-4 w-36 h-36 rounded-full bg-emerald-400/70" />
                <div className="absolute left-1/3 top-1/3 w-24 h-24 rounded-full bg-amber-400/60" />
              </>
            )}

            {tab === 'shadow' ? (
              <div
                style={{ borderRadius: `${cardRadius}px`, boxShadow: shadowValue }}
                className={`w-64 h-36 flex flex-col justify-between p-5 border ${
                  darkStage
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-100'
                    : 'bg-white border-zinc-200/80 text-zinc-900'
                }`}
              >
                <span className="text-xs font-mono text-zinc-400">box-shadow</span>
                <span className="text-sm font-semibold">{tx('Превью карточки')}</span>
              </div>
            ) : (
              <div
                style={{
                  background: hexToRgba(glassColor, glassOpacity),
                  backdropFilter: `blur(${glassBlur}px) saturate(${glassSaturation}%)`,
                  WebkitBackdropFilter: `blur(${glassBlur}px) saturate(${glassSaturation}%)`,
                  border: `1px solid ${hexToRgba('#ffffff', glassBorderOpacity)}`,
                  borderRadius: `${glassRadius}px`,
                }}
                className="relative z-10 w-68 h-36 flex flex-col justify-between p-5 text-zinc-900 dark:text-white"
              >
                <span className="text-xs font-mono opacity-75">backdrop-filter</span>
                <span className="text-sm font-semibold">{tx('Эффект матового стекла')}</span>
              </div>
            )}
          </div>

          <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">{tx('Готовый CSS-код')}</span>
              <CopyButton text={tab === 'shadow' ? shadowCss : glassCss} />
            </div>
            <pre className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs font-mono text-zinc-800 dark:text-zinc-200">
              {tab === 'shadow' ? shadowCss : glassCss}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
