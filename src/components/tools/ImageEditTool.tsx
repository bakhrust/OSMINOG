import React, { useEffect, useRef, useState } from 'react';
import { Download, FlipHorizontal, FlipVertical, RotateCcw, RotateCw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type AspectPreset = 'free' | '1:1' | '16:9' | '4:3' | '3:4';

interface ImageEditToolProps {
  initialFiles?: File[];
}

export const ImageEditTool: React.FC<ImageEditToolProps> = ({ initialFiles }) => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [aspect, setAspect] = useState<AspectPreset>('free');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [exportFmt, setExportFmt] = useState<'image/png' | 'image/jpeg'>('image/png');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadFile = (files: File[]) => {
    const f = files.find((item) => item.type.startsWith('image/'));
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      setFile(f);
      setImgEl(img);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      setAspect('free');
      setBrightness(100);
      setContrast(100);
      setSaturation(100);
      setGrayscale(0);
    };
    img.src = url;
  };

  useEffect(() => {
    if (initialFiles && initialFiles.length > 0) {
      loadFile(initialFiles);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgEl) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const swapped = rotation === 90 || rotation === 270;
    const baseW = swapped ? imgEl.naturalHeight : imgEl.naturalWidth;
    const baseH = swapped ? imgEl.naturalWidth : imgEl.naturalHeight;

    let cropW = baseW;
    let cropH = baseH;
    if (aspect !== 'free') {
      const [rw, rh] = aspect.split(':').map(Number);
      const targetRatio = rw / rh;
      const currentRatio = baseW / baseH;
      if (currentRatio > targetRatio) {
        cropW = Math.round(baseH * targetRatio);
      } else {
        cropH = Math.round(baseW / targetRatio);
      }
    }

    canvas.width = cropW;
    canvas.height = cropH;

    ctx.save();
    if (exportFmt === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, cropW, cropH);
    } else {
      ctx.clearRect(0, 0, cropW, cropH);
    }
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) grayscale(${grayscale}%)`;
    ctx.translate(cropW / 2, cropH / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(imgEl, -imgEl.naturalWidth / 2, -imgEl.naturalHeight / 2);
    ctx.restore();
  }, [imgEl, rotation, flipH, flipV, aspect, brightness, contrast, saturation, grayscale, exportFmt]);

  const handleReset = () => {
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setAspect('free');
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setGrayscale(0);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas || !file) return;
    const ext = exportFmt === 'image/png' ? 'png' : 'jpg';
    canvas.toBlob(
      (blob) => {
        if (blob) downloadBlob(blob, replaceFileExtension(`edited_${file.name}`, ext));
      },
      exportFmt,
      0.94
    );
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="image/*"
        compact={Boolean(imgEl)}
        title="Загрузите фото для редактирования"
        subtitle="Поворот, отражение, кадрирование по пропорциям и цветовые фильтры"
        onFiles={loadFile}
      />

      {imgEl && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-stone-700 dark:text-zinc-300 truncate max-w-[260px]">
                {file?.name}
              </span>
              <span className="text-xs font-mono text-stone-500 dark:text-zinc-400 tabular-nums">
                {canvasRef.current ? `${canvasRef.current.width} × ${canvasRef.current.height} px` : ''}
              </span>
            </div>
            <div className="w-full h-[280px] sm:h-[420px] rounded-lg overflow-hidden border border-stone-200 dark:border-zinc-800 checker-bg flex items-center justify-center p-3">
              <canvas ref={canvasRef} className="max-w-full max-h-full object-contain shadow-sm" />
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-4 space-y-5">
            <div>
              <p className="text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">{tx('Геометрия')}</p>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="py-2 flex items-center justify-center border border-stone-200 dark:border-zinc-700 rounded-lg hover:bg-stone-50 dark:hover:bg-zinc-800 transition-colors"
                  title={tx('Повернуть на 90°')}
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((v) => !v)}
                  className={`py-2 flex items-center justify-center border rounded-lg transition-colors ${
                    flipH
                      ? 'border-[#1D4ED8] text-[#1D4ED8] bg-[#1D4ED8]/5'
                      : 'border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800'
                  }`}
                  title={tx('Отразить по горизонтали')}
                >
                  <FlipHorizontal className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setFlipV((v) => !v)}
                  className={`py-2 flex items-center justify-center border rounded-lg transition-colors ${
                    flipV
                      ? 'border-[#1D4ED8] text-[#1D4ED8] bg-[#1D4ED8]/5'
                      : 'border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800'
                  }`}
                  title={tx('Отразить по вертикали')}
                >
                  <FlipVertical className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="py-2 flex items-center justify-center border border-stone-200 dark:border-zinc-700 rounded-lg hover:bg-stone-50 dark:hover:bg-zinc-800 transition-colors"
                  title={tx('Сбросить')}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">{tx('Обрезка по пропорциям')}</p>
              <div className="grid grid-cols-5 gap-1 p-1 bg-stone-100 dark:bg-zinc-900 rounded-lg">
                {([
                  ['free', tx('Все')],
                  ['1:1', '1:1'],
                  ['16:9', '16:9'],
                  ['4:3', '4:3'],
                  ['3:4', '3:4'],
                ] as const).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAspect(val)}
                    className={`py-1.5 text-[11px] font-medium rounded transition-colors ${
                      aspect === val
                        ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
                        : 'text-stone-600 dark:text-zinc-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {([
                ['Яркость', brightness, setBrightness, 50, 150],
                ['Контраст', contrast, setContrast, 50, 150],
                ['Насыщенность', saturation, setSaturation, 0, 200],
                ['Ч/Б фильтр', grayscale, setGrayscale, 0, 100],
              ] as const).map(([label, val, setter, min, max]) => (
                <div key={label}>
                  <div className="flex justify-between text-xs text-stone-600 dark:text-zinc-400 mb-1">
                    <span>{tx(label)}</span>
                    <span className="font-mono tabular-nums">{val}%</span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={val}
                    onChange={(e) => setter(Number(e.target.value))}
                    className="w-full accent-[#1D4ED8] cursor-pointer"
                  />
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-stone-200 dark:border-zinc-800 flex items-center gap-2">
              <select
                value={exportFmt}
                onChange={(e) => setExportFmt(e.target.value as 'image/png' | 'image/jpeg')}
                className="px-2.5 py-2 text-xs bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg"
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
              </select>
              <button
                type="button"
                onClick={handleDownload}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                {tx('Сохранить фото')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
