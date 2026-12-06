import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob } from '../../utils/format';
import { useLang } from '../../utils/langContext';

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <rect width="120" height="120" rx="20" fill="#18181B"/>
  <path d="M36 42h48v14H50v12h24a12 12 0 0 1 0 24H36V78h34a2 2 0 0 0 0-4H36V42z" fill="#EA580C"/>
</svg>`;

export const SvgToPngTool: React.FC = () => {
  const { tx } = useLang();
  const [svgCode, setSvgCode] = useState(SAMPLE_SVG);
  const [fileName, setFileName] = useState('icon');
  const [scale, setScale] = useState(4);
  const [customWidth, setCustomWidth] = useState(512);
  const [sizeMode, setSizeMode] = useState<'scale' | 'width'>('scale');
  const [transparentBg, setTransparentBg] = useState(true);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [format, setFormat] = useState<'image/png' | 'image/webp'>('image/png');
  const [naturalSize, setNaturalSize] = useState({ w: 120, h: 120 });
  const [error, setError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const txt = await f.text();
    setSvgCode(txt);
    setFileName(f.name.replace(/\.svg$/i, '') || 'icon');
  };

  useEffect(() => {
    setError('');
    if (!svgCode.trim()) return;
    const blob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const nw = img.naturalWidth || 256;
      const nh = img.naturalHeight || 256;
      setNaturalSize({ w: nw, h: nh });

      const outW = sizeMode === 'scale' ? nw * scale : customWidth;
      const outH = Math.max(1, Math.round((nh / nw) * outW));

      if (canvasRef.current) {
        canvasRef.current.width = outW;
        canvasRef.current.height = outH;
        const ctx = canvasRef.current.getContext('2d')!;
        ctx.clearRect(0, 0, outW, outH);
        if (!transparentBg) {
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, outW, outH);
        }
        ctx.drawImage(img, 0, 0, outW, outH);
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setError('Неверный SVG-код или повреждённый файл.');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }, [svgCode, scale, customWidth, sizeMode, transparentBg, bgColor]);

  const exportImage = () => {
    if (!canvasRef.current || error) return;
    const ext = format === 'image/webp' ? 'webp' : 'png';
    canvasRef.current.toBlob(
      (blob) => {
        if (blob) downloadBlob(blob, `${fileName}.${ext}`);
      },
      format,
      0.95
    );
  };

  const outW = sizeMode === 'scale' ? naturalSize.w * scale : customWidth;
  const outH = Math.max(1, Math.round((naturalSize.h / Math.max(1, naturalSize.w)) * outW));

  return (
    <div className="space-y-4">
      <DropZone
        compact
        accept=".svg,image/svg+xml"
        title="Загрузите .svg файл или вставьте SVG-код ниже"
        subtitle="Мгновенная растеризация в PNG или WebP без потери чёткости"
        onFiles={handleFile}
      />

      <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="inline-flex p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md">
            <button
              type="button"
              onClick={() => setSizeMode('scale')}
              className={`px-3 min-h-[34px] text-xs font-medium rounded ${
                sizeMode === 'scale'
                  ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {tx('Масштаб')}
            </button>
            <button
              type="button"
              onClick={() => setSizeMode('width')}
              className={`px-3 min-h-[34px] text-xs font-medium rounded ${
                sizeMode === 'width'
                  ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {tx('Ширина px')}
            </button>
          </div>

          {sizeMode === 'scale' ? (
            <div className="flex items-center gap-1">
              {[1, 2, 4, 8].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScale(s)}
                  className={`px-3 min-h-[38px] text-xs font-mono rounded-md border ${
                    scale === s
                      ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 border-zinc-950 dark:border-zinc-100'
                      : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {s}×
                </button>
              ))}
            </div>
          ) : (
            <input
              type="number"
              min={16}
              max={4096}
              value={customWidth}
              onChange={(e) => setCustomWidth(Math.max(16, Number(e.target.value)))}
              className="w-24 min-h-[38px] px-2.5 text-xs font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
            />
          )}

          <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer min-h-[38px]">
            <input
              type="checkbox"
              checked={transparentBg}
              onChange={(e) => setTransparentBg(e.target.checked)}
              className="w-4 h-4 accent-[#1D4ED8] dark:accent-[#3B82F6]"
            />
            <span>{tx('Прозрачный фон')}</span>
          </label>

          {!transparentBg && (
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="h-[38px] w-11 rounded border border-zinc-200 dark:border-zinc-700 cursor-pointer"
            />
          )}

          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as 'image/png' | 'image/webp')}
            className="min-h-[38px] px-2.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
          >
            <option value="image/png">PNG</option>
            <option value="image/webp">WebP</option>
          </select>
        </div>

        <button
          type="button"
          disabled={Boolean(error)}
          onClick={exportImage}
          className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 disabled:opacity-45 rounded-md"
        >
          <Download className="w-4 h-4" />
          {tx('Скачать')} ({outW}×{outH})
        </button>
      </div>

      {error && (
        <div className="p-3 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50 dark:bg-red-950/20">
          {tx(error)}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <textarea
          value={svgCode}
          onChange={(e) => setSvgCode(e.target.value)}
          rows={12}
          spellCheck={false}
          className="w-full p-4 font-mono text-xs bg-zinc-50 dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-300"
        />

        <div className="p-6 rounded-lg border border-zinc-200 dark:border-zinc-800 checker-bg flex items-center justify-center min-h-[260px]">
          <canvas ref={canvasRef} className="max-w-full max-h-[300px] object-contain" />
        </div>
      </div>
    </div>
  );
};
