import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

const BG_PRESETS = [
  { id: 'paper', label: 'Светлый', color: '#F4F4F5' },
  { id: 'slate', label: 'Графит', color: '#18181B' },
  { id: 'sky', label: 'Голубой', color: '#E0F2FE' },
  { id: 'amber', label: 'Тёплый', color: '#FEF3C7' },
  { id: 'mint', label: 'Мятный', color: '#DCFCE7' },
];

export const ScreenshotFrameTool: React.FC = () => {
  const { tx } = useLang();
  const [fileName, setFileName] = useState('screenshot');
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [padding, setPadding] = useState(48);
  const [radius, setRadius] = useState(14);
  const [shadow, setShadow] = useState(28);
  const [bgColor, setBgColor] = useState('#F4F4F5');
  const [windowBar, setWindowBar] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadFromFile = (f: File) => {
    const img = new Image();
    img.onload = () => {
      setFileName(replaceFileExtension(f.name, '').replace(/\.$/, '') || 'screenshot');
      setImgEl(img);
    };
    img.src = URL.createObjectURL(f);
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'));
      const f = item?.getAsFile();
      if (f) loadFromFile(f);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const barH = windowBar ? 34 : 0;
    const w = imgEl.naturalWidth + padding * 2;
    const h = imgEl.naturalHeight + barH + padding * 2;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    const cardX = padding;
    const cardY = padding;
    const cardW = imgEl.naturalWidth;
    const cardH = imgEl.naturalHeight + barH;

    // Shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.24)';
    ctx.shadowBlur = shadow * 1.4;
    ctx.shadowOffsetY = Math.round(shadow * 0.45);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, radius);
    ctx.fill();
    ctx.restore();

    // Clipped content
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, radius);
    ctx.clip();

    if (windowBar) {
      ctx.fillStyle = '#F4F4F5';
      ctx.fillRect(cardX, cardY, cardW, barH);
      ctx.fillStyle = '#E4E4E7';
      ctx.fillRect(cardX, cardY + barH - 1, cardW, 1);

      const dotY = cardY + barH / 2;
      ['#EF4444', '#F59E0B', '#22C55E'].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(cardX + 18 + i * 18, dotY, 5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.drawImage(imgEl, cardX, cardY + barH);
    ctx.restore();
  }, [imgEl, padding, radius, shadow, bgColor, windowBar]);

  const downloadPng = () => {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${fileName}-framed.png`);
    }, 'image/png');
  };

  return (
    <div className="space-y-4">
      {!imgEl && (
        <DropZone
          accept="image/*"
          title="Загрузите скриншот или вставьте из буфера (Ctrl+V)"
          subtitle="Добавим аккуратные отступы, скругление углов, тень и подложку для презентаций"
          onFiles={(files) => files[0] && loadFromFile(files[0])}
        />
      )}

      {imgEl && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-4 h-fit">
            <div className="space-y-1.5">
              <span className="block text-xs text-zinc-500">{tx('Цвет подложки')}</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {BG_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setBgColor(p.color)}
                    title={tx(p.label)}
                    className={`w-7 h-7 rounded-md border ${
                      bgColor === p.color
                        ? 'border-[#1D4ED8] dark:border-[#3B82F6] ring-2 ring-[#1D4ED8]/25 dark:ring-[#3B82F6]/30'
                        : 'border-zinc-300 dark:border-zinc-700'
                    }`}
                    style={{ backgroundColor: p.color }}
                  />
                ))}
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-8 h-7 rounded border border-zinc-200 dark:border-zinc-700 cursor-pointer"
                />
              </div>
            </div>

            <label className="block space-y-1">
              <span className="flex justify-between text-xs text-zinc-500 tabular-nums">
                <span>{tx('Отступ')}</span>
                <span className="font-mono">{padding}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={120}
                value={padding}
                onChange={(e) => setPadding(Number(e.target.value))}
                className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex justify-between text-xs text-zinc-500 tabular-nums">
                <span>{tx('Скругление')}</span>
                <span className="font-mono">{radius}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={32}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
              />
            </label>

            <label className="block space-y-1">
              <span className="flex justify-between text-xs text-zinc-500 tabular-nums">
                <span>{tx('Тень')}</span>
                <span className="font-mono">{shadow}px</span>
              </span>
              <input
                type="range"
                min={0}
                max={60}
                value={shadow}
                onChange={(e) => setShadow(Number(e.target.value))}
                className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
              />
            </label>

            <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer min-h-[32px]">
              <input
                type="checkbox"
                checked={windowBar}
                onChange={(e) => setWindowBar(e.target.checked)}
                className="w-4 h-4 accent-[#1D4ED8] dark:accent-[#3B82F6]"
              />
              <span>{tx('Панель окна (три точки)')}</span>
            </label>

            <div className="flex items-center gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={downloadPng}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[40px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
              >
                <Download className="w-4 h-4" />
                {tx('Скачать PNG')}
              </button>
              <button
                type="button"
                onClick={() => setImgEl(null)}
                aria-label={tx('Сбросить')}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center border border-zinc-200 dark:border-zinc-700 rounded-md text-zinc-500 hover:text-zinc-950"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-8 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center overflow-auto max-h-[600px]">
            <canvas ref={canvasRef} className="max-w-full max-h-[540px] object-contain" />
          </div>
        </div>
      )}
    </div>
  );
};
