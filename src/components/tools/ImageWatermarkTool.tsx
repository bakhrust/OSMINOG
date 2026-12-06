import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type Position = 'center' | 'bottom-right' | 'bottom-left' | 'top-right' | 'tile';
type OutFormat = 'image/png' | 'image/jpeg' | 'image/webp';

export const ImageWatermarkTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [text, setText] = useState('© Octopus Studio');
  const [position, setPosition] = useState<Position>('bottom-right');
  const [sizePct, setSizePct] = useState(5);
  const [opacity, setOpacity] = useState(55);
  const [color, setColor] = useState('#FFFFFF');
  const [format, setFormat] = useState<OutFormat>('image/png');
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadFile = (files: File[]) => {
    setError(null);
    const f = files.find((item) => item.type.startsWith('image/'));
    if (!f) {
      setError('Выберите файл изображения (PNG, JPEG, WebP).');
      return;
    }
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      setImgEl(img);
      setFile(f);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('Не удалось загрузить изображение.');
    };
    img.src = url;
  };

  const renderToCanvas = (canvas: HTMLCanvasElement, img: HTMLImageElement) => {
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    const label = text.trim();
    if (!label) return;

    const minSide = Math.min(canvas.width, canvas.height);
    const px = Math.max(14, Math.round((minSide * sizePct) / 100));
    const pad = Math.round(px * 0.9);

    ctx.save();
    ctx.globalAlpha = opacity / 100;
    ctx.fillStyle = color;
    ctx.font = `700 ${px}px Manrope, system-ui, sans-serif`;
    ctx.shadowColor = color.toLowerCase() === '#000000' ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = Math.max(2, Math.round(px * 0.14));

    if (position === 'tile') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const stepX = Math.max(px * 4.5, ctx.measureText(label).width + px * 2);
      const stepY = px * 3.5;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((-28 * Math.PI) / 180);
      const span = Math.hypot(canvas.width, canvas.height);
      for (let y = -span; y <= span; y += stepY) {
        for (let x = -span; x <= span; x += stepX) {
          ctx.fillText(label, x, y);
        }
      }
    } else if (position === 'center') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, canvas.width / 2, canvas.height / 2);
    } else if (position === 'bottom-right') {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, canvas.width - pad, canvas.height - pad);
    } else if (position === 'bottom-left') {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, pad, canvas.height - pad);
    } else if (position === 'top-right') {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(label, canvas.width - pad, pad);
    }
    ctx.restore();
  };

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    renderToCanvas(canvasRef.current, imgEl);
  }, [imgEl, text, position, sizePct, opacity, color]);

  const handleDownload = () => {
    if (!canvasRef.current || !file) return;
    const ext = format === 'image/png' ? 'png' : format === 'image/jpeg' ? 'jpg' : 'webp';
    canvasRef.current.toBlob(
      (blob) => {
        if (blob) {
          downloadBlob(blob, replaceFileExtension(file.name, `watermarked.${ext}`));
        }
      },
      format,
      0.92
    );
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="image/*"
        compact={Boolean(file)}
        title="Выберите фото для нанесения водяного знака"
        subtitle="Поддержка кириллицы, угловых подписей и диагональной сетки"
        onFiles={loadFile}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {imgEl && file && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                {tx('Текст водяного знака')}
              </label>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={tx('© Ваше имя или бренд')}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                {tx('Расположение')}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(
                  [
                    ['bottom-right', 'Справа внизу'],
                    ['bottom-left', 'Слева внизу'],
                    ['top-right', 'Справа вверху'],
                    ['center', 'По центру'],
                    ['tile', 'Сетка'],
                  ] as const
                ).map(([pos, label]) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setPosition(pos)}
                    className={`px-2.5 min-h-[40px] text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      position === pos
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                    }`}
                  >
                    {tx(label)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-500 mb-1 tabular-nums">
                  {tx('Размер:')} {sizePct}%
                </label>
                <input
                  type="range"
                  min={2}
                  max={16}
                  value={sizePct}
                  onChange={(e) => setSizePct(Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-500 mb-1 tabular-nums">
                  {tx('Прозрачность:')} {opacity}%
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={opacity}
                  onChange={(e) => setOpacity(Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500">{tx('Цвет:')}</span>
                {['#FFFFFF', '#000000', '#2563EB', '#F59E0B'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`${tx('Цвет')} ${c}`}
                    onClick={() => setColor(c)}
                    className={`w-8 h-8 rounded-lg border-2 transition-transform ${
                      color === c ? 'border-[#2563EB] scale-110' : 'border-zinc-300 dark:border-zinc-700'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>

              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as OutFormat)}
                className="min-h-[40px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg"
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/webp">WebP</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleDownload}
              className="w-full inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors"
            >
              <Download className="w-4 h-4" />
              {tx('Скачать изображение')}
            </button>
          </div>

          <div className="lg:col-span-7 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4">
            <div className="checker-bg rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 flex items-center justify-center max-h-[520px]">
              <canvas
                ref={canvasRef}
                className="max-w-full max-h-[500px] w-auto h-auto object-contain"
              />
            </div>
            <p className="mt-2.5 text-xs text-zinc-500 tabular-nums">
              {imgEl.naturalWidth} × {imgEl.naturalHeight} px · {file.name}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
