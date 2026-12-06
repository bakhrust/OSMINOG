import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface CollageItem {
  id: string;
  name: string;
  img: HTMLImageElement;
  url: string;
}

type LayoutMode = 'vertical' | 'horizontal' | 'grid2' | 'grid3';

export const ImageCollageTool: React.FC = () => {
  const { tx } = useLang();
  const [items, setItems] = useState<CollageItem[]>([]);
  const [layout, setLayout] = useState<LayoutMode>('vertical');
  const [gap, setGap] = useState(16);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const addFiles = async (files: File[]) => {
    const imgs = files.filter((f) => f.type.startsWith('image/'));
    const loaded = await Promise.all(
      imgs.map(
        (f) =>
          new Promise<CollageItem>((res) => {
            const url = URL.createObjectURL(f);
            const img = new Image();
            img.onload = () =>
              res({
                id: `${f.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: f.name,
                img,
                url,
              });
            img.src = url;
          })
      )
    );
    setItems((prev) => [...prev, ...loaded]);
  };

  useEffect(() => {
    if (items.length === 0 || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;

    if (layout === 'vertical') {
      const targetW = Math.min(1600, Math.max(...items.map((i) => i.img.naturalWidth)));
      const heights = items.map((i) => Math.round((i.img.naturalHeight / i.img.naturalWidth) * targetW));
      const totalH = heights.reduce((a, b) => a + b, 0) + gap * (items.length + 1);
      canvas.width = targetW + gap * 2;
      canvas.height = totalH;
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      let y = gap;
      items.forEach((item, idx) => {
        ctx.drawImage(item.img, gap, y, targetW, heights[idx]);
        y += heights[idx] + gap;
      });
    } else if (layout === 'horizontal') {
      const targetH = Math.min(1000, Math.max(...items.map((i) => i.img.naturalHeight)));
      const widths = items.map((i) => Math.round((i.img.naturalWidth / i.img.naturalHeight) * targetH));
      const totalW = widths.reduce((a, b) => a + b, 0) + gap * (items.length + 1);
      canvas.width = totalW;
      canvas.height = targetH + gap * 2;
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      let x = gap;
      items.forEach((item, idx) => {
        ctx.drawImage(item.img, x, gap, widths[idx], targetH);
        x += widths[idx] + gap;
      });
    } else {
      const cols = layout === 'grid2' ? 2 : 3;
      const rowsCount = Math.ceil(items.length / cols);
      const cellSize = 640;
      canvas.width = cols * cellSize + gap * (cols + 1);
      canvas.height = rowsCount * cellSize + gap * (rowsCount + 1);
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      items.forEach((item, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = gap + col * (cellSize + gap);
        const cy = gap + row * (cellSize + gap);

        // Cover-fit inside cell
        const scale = Math.max(cellSize / item.img.naturalWidth, cellSize / item.img.naturalHeight);
        const dw = item.img.naturalWidth * scale;
        const dh = item.img.naturalHeight * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx, cy, cellSize, cellSize);
        ctx.clip();
        ctx.drawImage(item.img, cx + (cellSize - dw) / 2, cy + (cellSize - dh) / 2, dw, dh);
        ctx.restore();
      });
    }
  }, [items, layout, gap, bgColor]);

  const move = (idx: number, dir: -1 | 1) => {
    const t = idx + dir;
    if (t < 0 || t >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      const [el] = copy.splice(idx, 1);
      copy.splice(t, 0, el);
      return copy;
    });
  };

  const downloadCollage = () => {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, `collage-${layout}-octopus.png`);
    }, 'image/png');
  };

  return (
    <div className="space-y-4">
      <DropZone
        accept="image/*"
        multiple
        compact={items.length > 0}
        title="Выберите 2 и более фото или скриншотов"
        subtitle="Склеим в длинный вертикальный скриншот, ленту или сетку 2×2 / 3×3"
        onFiles={addFiles}
      />

      {items.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-3">
            <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['vertical', 'Вертикально'],
                    ['horizontal', 'Горизонтально'],
                    ['grid2', 'Сетка 2 кол.'],
                    ['grid3', 'Сетка 3 кол.'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLayout(m)}
                    className={`min-h-[36px] text-xs font-medium rounded-md ${
                      layout === m
                        ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                        : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {tx(label)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex-1 space-y-1">
                  <span className="flex justify-between text-xs text-zinc-500 tabular-nums">
                    <span>{tx('Отступ')}</span>
                    <span className="font-mono">{gap}px</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={48}
                    value={gap}
                    onChange={(e) => setGap(Number(e.target.value))}
                    className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="block text-xs text-zinc-500">{tx('Фон')}</span>
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="h-[34px] w-11 rounded border border-zinc-200 dark:border-zinc-700 cursor-pointer"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={downloadCollage}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
              >
                <Download className="w-4 h-4" />
                {tx('Скачать склейку (PNG)')}
              </button>
            </div>

            <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg bg-[#FCFCFD] dark:bg-[#16181E] divide-y divide-zinc-200 dark:divide-zinc-800">
              {items.map((item, idx) => (
                <div key={item.id} className="p-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={item.url}
                      alt={item.name}
                      className="w-9 h-9 object-cover rounded border border-zinc-200 dark:border-zinc-700 shrink-0"
                    />
                    <span className="text-xs font-medium truncate text-zinc-800 dark:text-zinc-200">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                      className="w-8 h-8 flex items-center justify-center text-zinc-500 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => move(idx, 1)}
                      className="w-8 h-8 flex items-center justify-center text-zinc-500 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                      className="w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 checker-bg flex items-center justify-center overflow-auto max-h-[600px]">
            <canvas ref={canvasRef} className="max-w-full max-h-[540px] object-contain shadow-sm" />
          </div>
        </div>
      )}
    </div>
  );
};
