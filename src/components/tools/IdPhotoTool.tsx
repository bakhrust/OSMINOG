import React, { useEffect, useRef, useState } from 'react';
import { Download, Grid, RotateCcw, UserCheck } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface PhotoPreset {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
  pxWidth: number;
  pxHeight: number;
}

const PRESETS: PhotoPreset[] = [
  { id: '3x4', label: '3×4 см (30×40 мм)', widthMm: 30, heightMm: 40, pxWidth: 354, pxHeight: 472 },
  { id: '35x45', label: '35×45 мм (Паспорт / Шенген)', widthMm: 35, heightMm: 45, pxWidth: 413, pxHeight: 531 },
  { id: '51x51', label: '51×51 мм (Виза США / 2×2")', widthMm: 51, heightMm: 51, pxWidth: 600, pxHeight: 600 },
  { id: '40x50', label: '40×50 мм (Удостоверение)', widthMm: 40, heightMm: 50, pxWidth: 472, pxHeight: 591 },
];

type BgOption = 'original' | 'white' | 'light-gray' | 'light-blue';

export const IdPhotoTool: React.FC = () => {
  const { tx } = useLang();
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [presetId, setPresetId] = useState<string>('35x45');
  const [zoom, setZoom] = useState(1.1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [brightness, setBrightness] = useState(104);
  const [bgMode, setBgMode] = useState<BgOption>('original');
  const [showGuide, setShowGuide] = useState(true);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[1];

  const handleFiles = (files: File[]) => {
    const file = files[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        setImg(image);
        setZoom(1.1);
        setOffsetX(0);
        setOffsetY(0);
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const renderToCanvas = (canvas: HTMLCanvasElement, drawGuideOverlay: boolean) => {
    if (!img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = preset.pxWidth;
    const h = preset.pxHeight;
    canvas.width = w;
    canvas.height = h;

    ctx.clearRect(0, 0, w, h);

    const bgHex =
      bgMode === 'white'
        ? '#FFFFFF'
        : bgMode === 'light-gray'
        ? '#F1F5F9'
        : bgMode === 'light-blue'
        ? '#EFF6FF'
        : '#FFFFFF';

    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, w, h);

    // Draw scaled image centered with user offsets
    const baseScale = Math.max(w / img.width, h / img.height);
    const scale = baseScale * zoom;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const dx = (w - drawW) / 2 + (offsetX / 100) * w;
    const dy = (h - drawH) / 2 + (offsetY / 100) * h;

    ctx.save();
    ctx.filter = `brightness(${brightness}%)`;
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.restore();

    // Optional soft edge-connected background replacement using corner color flood heuristic
    if (bgMode !== 'original') {
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      const sampleCorners = [
        0,
        (w - 1) * 4,
        ((h - 1) * w) * 4,
        ((h - 1) * w + (w - 1)) * 4,
      ];
      let sr = 0;
      let sg = 0;
      let sb = 0;
      sampleCorners.forEach((idx) => {
        sr += d[idx];
        sg += d[idx + 1];
        sb += d[idx + 2];
      });
      sr /= 4;
      sg /= 4;
      sb /= 4;

      const targetRgb =
        bgMode === 'white'
          ? [255, 255, 255]
          : bgMode === 'light-gray'
          ? [241, 245, 249]
          : [239, 246, 255];

      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;

      const pushIfMatch = (x: number, y: number) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const pIdx = y * w + x;
        if (visited[pIdx]) return;
        const i = pIdx * 4;
        const dist = Math.hypot(d[i] - sr, d[i + 1] - sg, d[i + 2] - sb);
        if (dist < 46) {
          visited[pIdx] = 1;
          queue[tail++] = pIdx;
        }
      };

      for (let x = 0; x < w; x++) {
        pushIfMatch(x, 0);
        pushIfMatch(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        pushIfMatch(0, y);
        pushIfMatch(w - 1, y);
      }

      while (head < tail) {
        const cur = queue[head++];
        const i = cur * 4;
        d[i] = targetRgb[0];
        d[i + 1] = targetRgb[1];
        d[i + 2] = targetRgb[2];
        const cx = cur % w;
        const cy = (cur - cx) / w;
        pushIfMatch(cx + 1, cy);
        pushIfMatch(cx - 1, cy);
        pushIfMatch(cx, cy + 1);
        pushIfMatch(cx, cy - 1);
      }
      ctx.putImageData(imgData, 0, 0);
    }

    if (drawGuideOverlay) {
      ctx.save();
      ctx.strokeStyle = 'rgba(234, 88, 12, 0.78)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.43, w * 0.28, h * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Eye line
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.75)';
      ctx.beginPath();
      ctx.moveTo(w * 0.15, h * 0.42);
      ctx.lineTo(w * 0.85, h * 0.42);
      ctx.stroke();
      ctx.restore();
    }
  };

  useEffect(() => {
    if (previewCanvasRef.current && img) {
      renderToCanvas(previewCanvasRef.current, showGuide);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, presetId, zoom, offsetX, offsetY, brightness, bgMode, showGuide]);

  const downloadSingle = () => {
    if (!img) return;
    const off = document.createElement('canvas');
    renderToCanvas(off, false);
    off.toBlob(
      (blob) => {
        if (blob) downloadBlob(blob, `id-photo-${preset.id}.jpg`);
      },
      'image/jpeg',
      0.95
    );
  };

  const downloadSheet = () => {
    if (!img) return;
    const single = document.createElement('canvas');
    renderToCanvas(single, false);

    // 10x15 cm sheet at 300 DPI (1772 x 1181 px landscape)
    const sheet = document.createElement('canvas');
    sheet.width = 1772;
    sheet.height = 1181;
    const ctx = sheet.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, sheet.width, sheet.height);

    const gap = 28;
    const cols = Math.max(1, Math.floor((sheet.width - gap) / (single.width + gap)));
    const rows = Math.max(1, Math.floor((sheet.height - gap) / (single.height + gap)));
    const startX = (sheet.width - (cols * single.width + (cols - 1) * gap)) / 2;
    const startY = (sheet.height - (rows * single.height + (rows - 1) * gap)) / 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = startX + c * (single.width + gap);
        const y = startY + r * (single.height + gap);
        ctx.drawImage(single, x, y);
        ctx.strokeStyle = '#D4D4D8';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, single.width, single.height);
      }
    }

    sheet.toBlob(
      (blob) => {
        if (blob) downloadBlob(blob, `id-photo-sheet-10x15-${preset.id}.jpg`);
      },
      'image/jpeg',
      0.95
    );
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept="image/*"
        compact={Boolean(img)}
        title="Загрузите портретное фото для документа"
        subtitle="Настройте масштаб, выровняйте по овалу и скачайте фото или лист 10×15 для печати"
        onFiles={handleFiles}
      />

      {img && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 flex flex-col items-center justify-center gap-4">
            <div className="checker-bg p-3 rounded-xl border border-zinc-200 dark:border-zinc-800">
              <canvas
                ref={previewCanvasRef}
                className="max-h-[340px] w-auto rounded shadow-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={showGuide}
                onChange={(e) => setShowGuide(e.target.checked)}
                className="accent-[#1D4ED8] dark:accent-[#3B82F6]"
              />
              <span>{tx('Показывать разметку для лица')}</span>
            </label>
          </div>

          <div className="lg:col-span-7 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                {tx('Формат документа')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPresetId(p.id)}
                    className={`px-3 py-2 text-xs font-medium rounded-xl border text-start transition-colors ${
                      presetId === p.id
                        ? 'bg-[#EEF3FE] border-[#1D4ED8] text-[#1D4ED8] dark:bg-[#17223B] dark:border-[#3B82F6] dark:text-[#60A5FA]'
                        : 'bg-zinc-50 dark:bg-[#101114] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {tx(p.label)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 block">
                {tx('Фон фотографии')}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    ['original', 'Оригинал'],
                    ['white', 'Белый'],
                    ['light-gray', 'Светло-серый'],
                    ['light-blue', 'Голубой'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setBgMode(val)}
                    className={`px-3 py-2 text-xs font-medium rounded-xl border transition-colors ${
                      bgMode === val
                        ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 border-transparent'
                        : 'bg-zinc-50 dark:bg-[#101114] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {tx(label)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">{tx('Масштаб')}</span>
                  <span className="font-mono tabular-nums">{Math.round(zoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={2.4}
                  step={0.02}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">{tx('Яркость')}</span>
                  <span className="font-mono tabular-nums">{brightness}%</span>
                </div>
                <input
                  type="range"
                  min={75}
                  max={135}
                  step={1}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">{tx('Сдвиг по горизонтали')}</span>
                  <span className="font-mono tabular-nums">{offsetX}%</span>
                </div>
                <input
                  type="range"
                  min={-40}
                  max={40}
                  step={1}
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">{tx('Сдвиг по вертикали')}</span>
                  <span className="font-mono tabular-nums">{offsetY}%</span>
                </div>
                <input
                  type="range"
                  min={-40}
                  max={40}
                  step={1}
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
              </label>
            </div>

            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={downloadSingle}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-xl transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tx('Скачать фото')}</span>
              </button>

              <button
                type="button"
                onClick={downloadSheet}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl transition-colors"
              >
                <Grid className="w-3.5 h-3.5" />
                <span>{tx('Лист 10×15 для печати')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setZoom(1.1);
                  setOffsetX(0);
                  setOffsetY(0);
                  setBrightness(104);
                  setBgMode('original');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tx('Сбросить')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
