import React, { useEffect, useRef, useState } from 'react';
import { Download, Eraser, Grid, Paintbrush, RotateCcw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, downloadText, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type PaletteMode = 'full' | 'gameboy' | 'pico8' | 'mono';

const PALETTES: Record<Exclude<PaletteMode, 'full'>, [number, number, number][]> = {
  gameboy: [
    [15, 56, 15],
    [48, 98, 48],
    [139, 172, 15],
    [155, 188, 15],
  ],
  pico8: [
    [0, 0, 0],
    [29, 43, 83],
    [126, 37, 83],
    [0, 135, 81],
    [171, 82, 54],
    [95, 87, 79],
    [194, 195, 199],
    [255, 241, 232],
    [255, 0, 77],
    [255, 163, 0],
    [255, 236, 39],
    [0, 228, 54],
    [41, 173, 255],
    [131, 118, 156],
    [255, 119, 168],
    [255, 204, 170],
  ],
  mono: [
    [20, 20, 22],
    [243, 242, 236],
  ],
};

function nearestColor(r: number, g: number, b: number, palette: [number, number, number][]): [number, number, number] {
  let best = palette[0];
  let bestDist = Infinity;
  for (const c of palette) {
    const dr = r - c[0];
    const dg = g - c[1];
    const db = b - c[2];
    const dist = dr * dr + dg * dg + db * db;
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  }
  return best;
}

const DRAW_COLORS = [
  '#18181B',
  '#FFFFFF',
  '#2563EB',
  '#F59E0B',
  '#10B981',
  '#EF4444',
  '#EC4899',
  '#8B5CF6',
];

const SPRITE_ALIEN = (() => {
  const g = Array(256).fill('');
  const coords = [
    [5, 2], [10, 2], [6, 3], [9, 3],
    [5, 4], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4],
    [4, 5], [5, 5], [7, 5], [8, 5], [10, 5], [11, 5],
    [3, 6], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6], [9, 6], [10, 6], [11, 6], [12, 6],
    [3, 7], [5, 7], [6, 7], [7, 7], [8, 7], [9, 7], [10, 7], [12, 7],
    [3, 8], [5, 8], [10, 8], [12, 8],
    [6, 9], [7, 9], [8, 9], [9, 9],
  ];
  coords.forEach(([x, y]) => {
    g[y * 16 + x] = '#2563EB';
  });
  return g;
})();

interface PixelStudioToolProps {
  initialFiles?: File[];
}

export const PixelStudioTool: React.FC<PixelStudioToolProps> = ({ initialFiles }) => {
  const { tx } = useLang();
  const [tab, setTab] = useState<'pixelate' | 'draw'>('pixelate');

  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [pixelSize, setPixelSize] = useState(12);
  const [paletteMode, setPaletteMode] = useState<PaletteMode>('full');
  const [showGridLines, setShowGridLines] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [cells, setCells] = useState<string[]>(() => [...SPRITE_ALIEN]);
  const [brushColor, setBrushColor] = useState('#2563EB');
  const [erasing, setErasing] = useState(false);
  const [mirrorX, setMirrorX] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  const loadFiles = (files: File[]) => {
    const f = files.find((item) => item.type.startsWith('image/'));
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      setFile(f);
      setImgEl(img);
      setTab('pixelate');
    };
    img.src = url;
  };

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      loadFiles(initialFiles);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const stop = () => setIsDrawing(false);
    window.addEventListener('mouseup', stop);
    return () => window.removeEventListener('mouseup', stop);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgEl) return;
    const w = imgEl.naturalWidth;
    const h = imgEl.naturalHeight;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cols = Math.max(4, Math.floor(w / pixelSize));
    const rows = Math.max(4, Math.floor(h / pixelSize));

    const off = document.createElement('canvas');
    off.width = cols;
    off.height = rows;
    const offCtx = off.getContext('2d')!;
    offCtx.drawImage(imgEl, 0, 0, cols, rows);

    if (paletteMode !== 'full') {
      const imgData = offCtx.getImageData(0, 0, cols, rows);
      const d = imgData.data;
      const pal = PALETTES[paletteMode];
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 20) continue;
        const [nr, ng, nb] = nearestColor(d[i], d[i + 1], d[i + 2], pal);
        d[i] = nr;
        d[i + 1] = ng;
        d[i + 2] = nb;
      }
      offCtx.putImageData(imgData, 0, 0);
    }

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(off, 0, 0, w, h);

    if (showGridLines) {
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.lineWidth = 1;
      const stepX = w / cols;
      const stepY = h / rows;
      for (let x = 0; x <= cols; x++) {
        ctx.beginPath();
        ctx.moveTo(x * stepX, 0);
        ctx.lineTo(x * stepX, h);
        ctx.stroke();
      }
      for (let y = 0; y <= rows; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * stepY);
        ctx.lineTo(w, y * stepY);
        ctx.stroke();
      }
    }
  }, [imgEl, pixelSize, paletteMode, showGridLines]);

  const paintCell = (idx: number) => {
    const col = idx % 16;
    const row = Math.floor(idx / 16);
    const val = erasing ? '' : brushColor;
    setCells((prev) => {
      if (prev[idx] === val && (!mirrorX || prev[row * 16 + (15 - col)] === val)) return prev;
      const next = [...prev];
      next[idx] = val;
      if (mirrorX) {
        next[row * 16 + (15 - col)] = val;
      }
      return next;
    });
  };

  const downloadSpritePng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    const cellSize = 32;
    cells.forEach((color, idx) => {
      if (!color) return;
      const x = (idx % 16) * cellSize;
      const y = Math.floor(idx / 16) * cellSize;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, cellSize, cellSize);
    });
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'octopus-sprite-16x16.png');
    }, 'image/png');
  };

  const downloadSpriteSvg = () => {
    const rects = cells
      .map((color, idx) => {
        if (!color) return '';
        const x = idx % 16;
        const y = Math.floor(idx / 16);
        return `<rect x="${x}" y="${y}" width="1" height="1" fill="${color}"/>`;
      })
      .filter(Boolean)
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects}</svg>`;
    downloadText(svg, 'octopus-sprite-16x16.svg', 'image/svg+xml;charset=utf-8');
  };

  return (
    <div className="space-y-5">
      <div className="inline-flex p-1 bg-stone-100 dark:bg-zinc-900 rounded-lg">
        <button
          type="button"
          onClick={() => setTab('pixelate')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
            tab === 'pixelate'
              ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
              : 'text-stone-600 dark:text-zinc-400'
          }`}
        >
          {tx('Пикселизатор фото')}
        </button>
        <button
          type="button"
          onClick={() => setTab('draw')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
            tab === 'draw'
              ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
              : 'text-stone-600 dark:text-zinc-400'
          }`}
        >
          {tx('Холст 16×16')}
        </button>
      </div>

      {tab === 'pixelate' ? (
        <div className="space-y-6">
          <DropZone
            accept="image/*"
            compact={Boolean(imgEl)}
            title="Загрузите фото для пикселизации"
            subtitle="Превратите изображение в пиксель-арт с палитрами GameBoy или PICO-8"
            onFiles={loadFiles}
          />

          {imgEl && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 bg-[#FCFCFD] dark:bg-[#16181D] border border-stone-200 dark:border-zinc-800 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium truncate max-w-[260px]">{file?.name}</span>
                  <span className="text-xs font-mono text-stone-500 dark:text-zinc-400 tabular-nums">
                    {tx('Блок:')} {pixelSize}px
                  </span>
                </div>
                <div className="w-full h-[280px] sm:h-[400px] checker-bg border border-stone-200 dark:border-zinc-800 rounded-lg flex items-center justify-center p-2 overflow-hidden">
                  <canvas ref={canvasRef} className="max-w-full max-h-full object-contain pixelated-canvas" />
                </div>
              </div>

              <div className="lg:col-span-4 bg-[#FCFCFD] dark:bg-[#16181D] border border-stone-200 dark:border-zinc-800 rounded-xl p-4 space-y-5">
                <div>
                  <div className="flex justify-between text-xs font-medium mb-2">
                    <span>{tx('Размер пикселя')}</span>
                    <span className="font-mono text-[#2563EB] tabular-nums">{pixelSize} px</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={40}
                    value={pixelSize}
                    onChange={(e) => setPixelSize(Number(e.target.value))}
                    className="w-full accent-[#2563EB] cursor-pointer"
                  />
                </div>

                <div>
                  <p className="text-xs font-medium mb-2">{tx('Палитра цветов')}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      ['full', 'Полная RGB'],
                      ['pico8', 'PICO-8 (16)'],
                      ['gameboy', 'GameBoy (4)'],
                      ['mono', '1-Bit Ч/Б'],
                    ] as const).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setPaletteMode(val)}
                        className={`py-2 px-2.5 text-xs font-medium rounded-lg border transition-colors ${
                          paletteMode === val
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : 'border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {tx(label)}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between text-xs cursor-pointer select-none pt-2 border-t border-stone-200 dark:border-zinc-800">
                  <span className="inline-flex items-center gap-2">
                    <Grid className="w-4 h-4" />
                    {tx('Показать сетку пикселей')}
                  </span>
                  <input
                    type="checkbox"
                    checked={showGridLines}
                    onChange={(e) => setShowGridLines(e.target.checked)}
                    className="accent-[#2563EB]"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    const c = canvasRef.current;
                    if (!c || !file) return;
                    c.toBlob((blob) => {
                      if (blob) downloadBlob(blob, replaceFileExtension(`pixel_${file.name}`, 'png'));
                    }, 'image/png');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  {tx('Скачать PNG')}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-[#FCFCFD] dark:bg-[#16181D] border border-stone-200 dark:border-zinc-800 rounded-xl p-5 flex justify-center">
            <div
              className="grid grid-cols-16 border border-stone-300 dark:border-zinc-700 rounded-lg overflow-hidden checker-bg select-none touch-none"
              style={{ width: 'min(100%, 400px)', aspectRatio: '1 / 1' }}
              onMouseLeave={() => setIsDrawing(false)}
            >
              {cells.map((color, idx) => (
                <div
                  key={idx}
                  onMouseDown={() => {
                    setIsDrawing(true);
                    paintCell(idx);
                  }}
                  onMouseEnter={() => {
                    if (isDrawing) paintCell(idx);
                  }}
                  style={{ backgroundColor: color || 'transparent' }}
                  className="border-[0.5px] border-black/10 dark:border-white/10 cursor-crosshair"
                />
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#FCFCFD] dark:bg-[#16181D] border border-stone-200 dark:border-zinc-800 rounded-xl p-5 space-y-5">
            <div>
              <p className="text-xs font-medium mb-2.5">{tx('Палитра кисти')}</p>
              <div className="grid grid-cols-8 gap-2">
                {DRAW_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => {
                      setErasing(false);
                      setBrushColor(hex);
                    }}
                    style={{ backgroundColor: hex }}
                    aria-label={`${tx('Цвет')} ${hex}`}
                    className={`h-8 rounded-md border transition-transform ${
                      !erasing && brushColor === hex
                        ? 'border-[#2563EB] ring-2 ring-[#2563EB]/40 scale-105'
                        : 'border-stone-300 dark:border-zinc-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setErasing(false)}
                className={`py-2 px-3 text-xs font-medium rounded-lg border inline-flex items-center justify-center gap-1.5 ${
                  !erasing
                    ? 'bg-stone-900 text-white border-stone-900 dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-stone-200 dark:border-zinc-700'
                }`}
              >
                <Paintbrush className="w-3.5 h-3.5" />
                {tx('Кисть')}
              </button>
              <button
                type="button"
                onClick={() => setErasing(true)}
                className={`py-2 px-3 text-xs font-medium rounded-lg border inline-flex items-center justify-center gap-1.5 ${
                  erasing
                    ? 'bg-stone-900 text-white border-stone-900 dark:bg-zinc-100 dark:text-zinc-900'
                    : 'border-stone-200 dark:border-zinc-700'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" />
                {tx('Ластик')}
              </button>
              <button
                type="button"
                onClick={() => setCells(Array(256).fill(''))}
                className="py-2 px-3 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 inline-flex items-center justify-center gap-1.5 hover:bg-stone-50 dark:hover:bg-zinc-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tx('Очистить')}
              </button>
            </div>

            <label className="flex items-center justify-between text-xs cursor-pointer select-none pt-2 border-t border-stone-200 dark:border-zinc-800">
              <span>{tx('Симметрия по вертикали')}</span>
              <input
                type="checkbox"
                checked={mirrorX}
                onChange={(e) => setMirrorX(e.target.checked)}
                className="accent-[#2563EB]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={downloadSpritePng}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                PNG (512px)
              </button>
              <button
                type="button"
                onClick={downloadSpriteSvg}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium bg-[#FCFCFD] dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                {tx('SVG Вектор')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
