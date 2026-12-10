import React, { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, RotateCcw, Spline } from 'lucide-react';
import { DropZone } from '../DropZone';
import { CopyButton } from '../CopyButton';
import { downloadText, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type TraceMode = 'color' | 'mono';

interface Point {
  x: number;
  y: number;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function perpDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx === 0 && dy === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
}

function simplifyClosedPolygon(pts: Point[], epsilon: number): Point[] {
  if (pts.length <= 4) return pts;

  // First merge strictly collinear edges
  const nonCollinear: Point[] = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const cross = (curr.x - prev.x) * (next.y - curr.y) - (curr.y - prev.y) * (next.x - curr.x);
    if (cross !== 0) {
      nonCollinear.push(curr);
    }
  }
  if (nonCollinear.length <= 4 || epsilon <= 0) return nonCollinear;

  // Closed RDP split
  const rdp = (slice: Point[]): Point[] => {
    if (slice.length <= 2) return slice;
    let maxDist = 0;
    let idx = 0;
    for (let i = 1; i < slice.length - 1; i++) {
      const d = perpDistance(slice[i], slice[0], slice[slice.length - 1]);
      if (d > maxDist) {
        maxDist = d;
        idx = i;
      }
    }
    if (maxDist > epsilon) {
      const left = rdp(slice.slice(0, idx + 1));
      const right = rdp(slice.slice(idx));
      return left.slice(0, -1).concat(right);
    }
    return [slice[0], slice[slice.length - 1]];
  };

  const mid = Math.floor(nonCollinear.length / 2);
  const firstHalf = rdp(nonCollinear.slice(0, mid + 1));
  const secondHalf = rdp(nonCollinear.slice(mid).concat([nonCollinear[0]]));
  return firstHalf.slice(0, -1).concat(secondHalf.slice(0, -1));
}

function pointsToSvgPath(pts: Point[], smooth: boolean, scaleX: number, scaleY: number): string {
  if (pts.length < 3) return '';
  const scaled = pts.map((p) => ({
    x: Number((p.x * scaleX).toFixed(2)),
    y: Number((p.y * scaleY).toFixed(2)),
  }));

  if (!smooth) {
    return (
      `M${scaled[0].x} ${scaled[0].y} ` +
      scaled
        .slice(1)
        .map((p) => `L${p.x} ${p.y}`)
        .join(' ') +
      ' Z'
    );
  }

  const parts: string[] = [];
  const n = scaled.length;
  const midPoint = (a: Point, b: Point) => ({
    x: Number(((a.x + b.x) / 2).toFixed(2)),
    y: Number(((a.y + b.y) / 2).toFixed(2)),
  });
  const firstMid = midPoint(scaled[n - 1], scaled[0]);
  parts.push(`M${firstMid.x} ${firstMid.y}`);
  for (let i = 0; i < n; i++) {
    const curr = scaled[i];
    const next = scaled[(i + 1) % n];
    const m = midPoint(curr, next);
    parts.push(`Q${curr.x} ${curr.y} ${m.x} ${m.y}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

function traceMaskLoops(mask: Uint8Array, w: number, h: number): Point[][] {
  // Build directed boundary edges around pixel cells where inside === 1
  const outEdges = new Map<number, number[]>();
  const key = (x: number, y: number) => y * (w + 1) + x;

  const addEdge = (x1: number, y1: number, x2: number, y2: number) => {
    const k1 = key(x1, y1);
    const k2 = key(x2, y2);
    const list = outEdges.get(k1);
    if (list) list.push(k2);
    else outEdges.set(k1, [k2]);
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      // Top edge (x, y) -> (x+1, y)
      if (y === 0 || !mask[(y - 1) * w + x]) addEdge(x, y, x + 1, y);
      // Right edge (x+1, y) -> (x+1, y+1)
      if (x === w - 1 || !mask[y * w + (x + 1)]) addEdge(x + 1, y, x + 1, y + 1);
      // Bottom edge (x+1, y+1) -> (x, y+1)
      if (y === h - 1 || !mask[(y + 1) * w + x]) addEdge(x + 1, y + 1, x, y + 1);
      // Left edge (x, y+1) -> (x, y)
      if (x === 0 || !mask[y * w + (x - 1)]) addEdge(x, y + 1, x, y);
    }
  }

  const loops: Point[][] = [];
  for (const [startK] of outEdges) {
    while ((outEdges.get(startK)?.length || 0) > 0) {
      const loopKeys: number[] = [startK];
      let curr = startK;
      while (true) {
        const nextList = outEdges.get(curr);
        if (!nextList || nextList.length === 0) break;
        const next = nextList.pop()!;
        if (next === startK) break;
        loopKeys.push(next);
        curr = next;
      }
      if (loopKeys.length >= 4) {
        loops.push(
          loopKeys.map((k) => ({
            x: k % (w + 1),
            y: Math.floor(k / (w + 1)),
          }))
        );
      }
    }
  }
  return loops;
}

function quantizeColors(pixels: Uint8ClampedArray, k: number, transparentBgColor: [number, number, number] | null): {
  labels: Int16Array;
  palette: [number, number, number][];
} {
  const n = pixels.length / 4;
  const samples: [number, number, number][] = [];

  for (let i = 0; i < n; i++) {
    const a = pixels[i * 4 + 3];
    if (a < 120) continue;
    const r = pixels[i * 4];
    const g = pixels[i * 4 + 1];
    const b = pixels[i * 4 + 2];
    if (
      transparentBgColor &&
      Math.abs(r - transparentBgColor[0]) < 24 &&
      Math.abs(g - transparentBgColor[1]) < 24 &&
      Math.abs(b - transparentBgColor[2]) < 24
    ) {
      continue;
    }
    samples.push([r, g, b]);
  }

  if (samples.length === 0) {
    return { labels: new Int16Array(n).fill(-1), palette: [] };
  }

  // Deterministic k-means initialization evenly across samples
  const palette: [number, number, number][] = [];
  const step = Math.max(1, Math.floor(samples.length / k));
  for (let c = 0; c < k; c++) {
    const s = samples[Math.min(samples.length - 1, c * step)];
    palette.push([s[0], s[1], s[2]]);
  }

  // Run 6 k-means iterations
  for (let iter = 0; iter < 6; iter++) {
    const sumR = new Float64Array(k);
    const sumG = new Float64Array(k);
    const sumB = new Float64Array(k);
    const counts = new Uint32Array(k);

    for (let i = 0; i < samples.length; i += Math.max(1, Math.floor(samples.length / 4000))) {
      const [r, g, b] = samples[i];
      let best = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const dr = r - palette[c][0];
        const dg = g - palette[c][1];
        const db = b - palette[c][2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      sumR[best] += r;
      sumG[best] += g;
      sumB[best] += b;
      counts[best]++;
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        palette[c] = [sumR[c] / counts[c], sumG[c] / counts[c], sumB[c] / counts[c]];
      }
    }
  }

  const labels = new Int16Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const a = pixels[i * 4 + 3];
    if (a < 120) continue;
    const r = pixels[i * 4];
    const g = pixels[i * 4 + 1];
    const b = pixels[i * 4 + 2];
    if (
      transparentBgColor &&
      Math.abs(r - transparentBgColor[0]) < 24 &&
      Math.abs(g - transparentBgColor[1]) < 24 &&
      Math.abs(b - transparentBgColor[2]) < 24
    ) {
      continue;
    }
    let best = 0;
    let bestDist = Infinity;
    for (let c = 0; c < k; c++) {
      const dr = r - palette[c][0];
      const dg = g - palette[c][1];
      const db = b - palette[c][2];
      const d = dr * dr + dg * dg + db * db;
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    labels[i] = best;
  }

  return { labels, palette };
}

export const ImageToSvgTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [busy, setBusy] = useState(false);

  const [mode, setMode] = useState<TraceMode>('color');
  const [colorCount, setColorCount] = useState(6);
  const [threshold, setThreshold] = useState(145);
  const [detailSize, setDetailSize] = useState(140);
  const [simplifyEps, setSimplifyEps] = useState(0.6);
  const [smoothCurves, setSmoothCurves] = useState(true);
  const [removeCornerBg, setRemoveCornerBg] = useState(true);
  const [monoColor, setMonoColor] = useState('#18181B');

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setBusy(true);
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      setFile(f);
      setPreviewUrl(url);
      setImgEl(img);
      setBusy(false);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setBusy(false);
    };
    img.src = url;
  };

  const { svgText, pathCount } = useMemo(() => {
    if (!imgEl) return { svgText: '', pathCount: 0 };

    const srcW = imgEl.naturalWidth || imgEl.width;
    const srcH = imgEl.naturalHeight || imgEl.height;
    const scale = Math.min(1, detailSize / Math.max(srcW, srcH));
    const gw = Math.max(16, Math.round(srcW * scale));
    const gh = Math.max(16, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = gw;
    canvas.height = gh;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, gw, gh);
    ctx.drawImage(imgEl, 0, 0, gw, gh);

    const imgData = ctx.getImageData(0, 0, gw, gh).data;
    const sx = srcW / gw;
    const sy = srcH / gh;

    const bgColor: [number, number, number] | null =
      removeCornerBg && imgData[3] > 200 ? [imgData[0], imgData[1], imgData[2]] : null;

    const paths: string[] = [];
    let totalPaths = 0;

    if (mode === 'mono') {
      const mask = new Uint8Array(gw * gh);
      for (let i = 0; i < gw * gh; i++) {
        const a = imgData[i * 4 + 3];
        if (a < 100) continue;
        const r = imgData[i * 4];
        const g = imgData[i * 4 + 1];
        const b = imgData[i * 4 + 2];
        if (
          bgColor &&
          Math.abs(r - bgColor[0]) < 24 &&
          Math.abs(g - bgColor[1]) < 24 &&
          Math.abs(b - bgColor[2]) < 24
        ) {
          continue;
        }
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum < threshold) mask[i] = 1;
      }

      const loops = traceMaskLoops(mask, gw, gh)
        .map((loop) => simplifyClosedPolygon(loop, simplifyEps))
        .filter((loop) => loop.length >= 3);

      const dCombined = loops.map((pts) => pointsToSvgPath(pts, smoothCurves, sx, sy)).join(' ');
      if (dCombined) {
        paths.push(`<path fill="${monoColor}" fill-rule="evenodd" d="${dCombined}"/>`);
        totalPaths = loops.length;
      }
    } else {
      const { labels, palette } = quantizeColors(imgData, colorCount, bgColor);
      for (let c = 0; c < palette.length; c++) {
        const mask = new Uint8Array(gw * gh);
        let count = 0;
        for (let i = 0; i < gw * gh; i++) {
          if (labels[i] === c) {
            mask[i] = 1;
            count++;
          }
        }
        if (count < 2) continue;

        const loops = traceMaskLoops(mask, gw, gh)
          .map((loop) => simplifyClosedPolygon(loop, simplifyEps))
          .filter((loop) => loop.length >= 3);

        const dCombined = loops.map((pts) => pointsToSvgPath(pts, smoothCurves, sx, sy)).join(' ');
        if (dCombined) {
          const hex = rgbToHex(palette[c][0], palette[c][1], palette[c][2]);
          paths.push(`<path fill="${hex}" fill-rule="evenodd" d="${dCombined}"/>`);
          totalPaths += loops.length;
        }
      }
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${srcW} ${srcH}" width="${srcW}" height="${srcH}">\n  ${paths.join('\n  ')}\n</svg>`;
    return { svgText: svg, pathCount: totalPaths };
  }, [imgEl, mode, colorCount, threshold, detailSize, simplifyEps, smoothCurves, removeCornerBg, monoColor]);

  const svgPreviewDataUrl = useMemo(() => {
    if (!svgText) return '';
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
  }, [svgText]);

  const resetAll = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
    setImgEl(null);
  };

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
          title="Загрузите PNG, JPG или WebP для векторизации"
          subtitle="Преобразование растрового логотипа, иконки или иллюстрации в чистый масштабируемый вектор SVG"
          onFiles={handleFiles}
        />
      )}

      {busy && (
        <div className="p-6 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#F5F5F7] dark:bg-[#161718] flex items-center justify-center gap-2 text-xs">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{tx('Загружаем изображение...')}</span>
        </div>
      )}

      {file && imgEl && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Spline className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">{file.name}</p>
                <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  {imgEl.naturalWidth}×{imgEl.naturalHeight} · {pathCount} {tx('контуров')} · {formatBytes(svgText.length)} SVG
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadText(svgText, `${file.name.replace(/\.[^.]+$/, '')}.svg`, 'image/svg+xml')}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-semibold rounded-[11px] luma-btn-dark"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tx('Скачать SVG')}</span>
              </button>
              <CopyButton text={svgText} label={tx('Копировать SVG код')} />
              <button
                type="button"
                onClick={resetAll}
                className="h-9 px-3 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tx('Другой файл')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {tx('Режим трассировки')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('color')}
                  className={`h-9 rounded-[9px] text-xs font-medium border ${
                    mode === 'color'
                      ? 'border-[#4A6E16] dark:border-[#B8F25C] bg-[#B8F25C]/15'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-500'
                  }`}
                >
                  {tx('Цветной')}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('mono')}
                  className={`h-9 rounded-[9px] text-xs font-medium border ${
                    mode === 'mono'
                      ? 'border-[#4A6E16] dark:border-[#B8F25C] bg-[#B8F25C]/15'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-500'
                  }`}
                >
                  {tx('Силуэт (Ч/Б)')}
                </button>
              </div>
            </div>

            {mode === 'color' ? (
              <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">{tx('Цветов в палитре')}</span>
                  <span className="font-mono font-semibold">{colorCount}</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={12}
                  value={colorCount}
                  onChange={(e) => setColorCount(Number(e.target.value))}
                  className="w-full accent-[#4A6E16]"
                />
              </div>
            ) : (
              <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">{tx('Порог яркости')}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">{threshold}</span>
                    <input
                      type="color"
                      value={monoColor}
                      onChange={(e) => setMonoColor(e.target.value)}
                      className="w-5 h-5 rounded cursor-pointer border-0"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min={30}
                  max={235}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="w-full accent-[#4A6E16]"
                />
              </div>
            )}

            <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">{tx('Детализация')}</span>
                <span className="font-mono font-semibold">{detailSize} px</span>
              </div>
              <input
                type="range"
                min={64}
                max={240}
                step={16}
                value={detailSize}
                onChange={(e) => setDetailSize(Number(e.target.value))}
                className="w-full accent-[#4A6E16]"
              />
            </div>

            <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">{tx('Упрощение точек')}</span>
                <span className="font-mono font-semibold">{simplifyEps.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={2.4}
                step={0.2}
                value={simplifyEps}
                onChange={(e) => setSimplifyEps(Number(e.target.value))}
                className="w-full accent-[#4A6E16]"
              />
            </div>

            <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">{tx('Сглаживать кривые Безье')}</span>
              <input
                type="checkbox"
                checked={smoothCurves}
                onChange={(e) => setSmoothCurves(e.target.checked)}
                className="w-4 h-4 accent-[#4A6E16]"
              />
            </div>

            <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">{tx('Удалять цвет фона (по углу)')}</span>
              <input
                type="checkbox"
                checked={removeCornerBg}
                onChange={(e) => setRemoveCornerBg(e.target.checked)}
                className="w-4 h-4 accent-[#4A6E16]"
              />
            </div>
          </div>

          {/* Side-by-side comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-[#F5F5F7] dark:bg-[#161718] space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {tx('Оригинал (растр)')}
              </p>
              <div className="h-[280px] rounded-[12px] bg-white dark:bg-[#0F1012] border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-center p-3 overflow-hidden">
                <img src={previewUrl} alt={file.name} className="max-w-full max-h-full object-contain" />
              </div>
            </div>

            <div className="p-3.5 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-[#F5F5F7] dark:bg-[#161718] space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {tx('Результат (вектор SVG)')}
              </p>
              <div
                className="h-[280px] rounded-[12px] border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-center p-3 overflow-hidden"
                style={{
                  backgroundImage:
                    'linear-gradient(45deg, rgba(128,128,128,0.12) 25%, transparent 25%), linear-gradient(-45deg, rgba(128,128,128,0.12) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.12) 75%), linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.12) 75%)',
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                }}
              >
                {svgPreviewDataUrl && (
                  <img src={svgPreviewDataUrl} alt="Vector SVG" className="max-w-full max-h-full object-contain" />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
