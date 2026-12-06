import React, { useEffect, useRef, useState } from 'react';
import { Download, Pipette, RotateCcw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export const ImageBgRemoveTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [targetHex, setTargetHex] = useState('#ffffff');
  const [tolerance, setTolerance] = useState(40);
  const [softness, setSoftness] = useState(14);
  const [darkenInk, setDarkenInk] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFile = (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      setFile(f);
      setImgEl(img);
      // Sample top-left pixel as default background color
      const tmp = document.createElement('canvas');
      tmp.width = 1;
      tmp.height = 1;
      const tCtx = tmp.getContext('2d')!;
      tCtx.drawImage(img, 0, 0, 1, 1);
      const d = tCtx.getImageData(0, 0, 1, 1).data;
      setTargetHex(rgbToHex(d[0], d[1], d[2]));
    };
    img.src = url;
  };

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = imgEl.naturalWidth;
    canvas.height = imgEl.naturalHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(imgEl, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const [tr, tg, tb] = hexToRgb(targetHex);
    const maxDist = tolerance * 1.732;
    const featherRange = Math.max(1, softness * 1.732);

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const dist = Math.sqrt((r - tr) ** 2 + (g - tg) ** 2 + (b - tb) ** 2);

      if (dist <= maxDist) {
        data[i + 3] = 0;
      } else if (dist < maxDist + featherRange) {
        const factor = (dist - maxDist) / featherRange;
        data[i + 3] = Math.round(data[i + 3] * factor);
      } else if (darkenInk) {
        // Boost contrast for scans of signatures and stamps
        data[i] = Math.max(0, Math.round(r * 0.72));
        data[i + 1] = Math.max(0, Math.round(g * 0.72));
        data[i + 2] = Math.max(0, Math.round(b * 0.72));
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }, [imgEl, targetHex, tolerance, softness, darkenInk]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!imgEl || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * imgEl.naturalWidth);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * imgEl.naturalHeight);
    const tmp = document.createElement('canvas');
    tmp.width = imgEl.naturalWidth;
    tmp.height = imgEl.naturalHeight;
    const tCtx = tmp.getContext('2d')!;
    tCtx.drawImage(imgEl, 0, 0);
    const px = tCtx.getImageData(x, y, 1, 1).data;
    setTargetHex(rgbToHex(px[0], px[1], px[2]));
  };

  const downloadPng = () => {
    if (!canvasRef.current || !file) return;
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${replaceFileExtension(file.name, '')}-nobg.png`);
    }, 'image/png');
  };

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept="image/*"
          title="Загрузите фото подписи, печати, логотипа или объекта на однотонном фоне"
          subtitle="Кликните по цвету фона на картинке — сделаем фон прозрачным в PNG"
          onFiles={handleFile}
        />
      )}

      {file && imgEl && (
        <>
          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <label className="space-y-1">
                <span className="flex items-center gap-1 text-xs text-zinc-500">
                  <Pipette className="w-3.5 h-3.5" />
                  {tx('Цвет фона')}
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={targetHex}
                    onChange={(e) => setTargetHex(e.target.value)}
                    className="h-[36px] w-11 rounded border border-zinc-200 dark:border-zinc-700 cursor-pointer"
                  />
                  <span className="font-mono text-xs uppercase text-zinc-700 dark:text-zinc-300">
                    {targetHex}
                  </span>
                </div>
              </label>

              <label className="space-y-1 w-36">
                <span className="flex justify-between text-xs text-zinc-500 tabular-nums">
                  <span>{tx('Допуск')}</span>
                  <span className="font-mono">{tolerance}</span>
                </span>
                <input
                  type="range"
                  min={5}
                  max={140}
                  value={tolerance}
                  onChange={(e) => setTolerance(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
              </label>

              <label className="space-y-1 w-32">
                <span className="flex justify-between text-xs text-zinc-500 tabular-nums">
                  <span>{tx('Мягкость края')}</span>
                  <span className="font-mono">{softness}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={60}
                  value={softness}
                  onChange={(e) => setSoftness(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
              </label>

              <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={darkenInk}
                  onChange={(e) => setDarkenInk(e.target.checked)}
                  className="w-4 h-4 accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
                <span>{tx('Усилить контраст (для подписей)')}</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={downloadPng}
                className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
              >
                <Download className="w-4 h-4" />
                {tx('Скачать PNG')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setImgEl(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tx('Сбросить')}
              </button>
            </div>
          </div>

          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 checker-bg flex flex-col items-center gap-2">
            <p className="text-[11px] text-zinc-500 bg-white/90 dark:bg-zinc-900/90 px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-800">
              {tx('Подсказка: кликните по любому участку изображения, чтобы выбрать цвет фона для удаления')}
            </p>
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="max-w-full max-h-[520px] object-contain cursor-crosshair rounded"
            />
          </div>
        </>
      )}
    </div>
  );
};
