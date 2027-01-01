import React, { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  Archive,
  Brush,
  Check,
  Copy,
  Crop,
  Download,
  Eraser,
  Loader2,
  MousePointerClick,
  Pipette,
  Redo2,
  RotateCcw,
  Sparkles,
  SplitSquareHorizontal,
  Undo2,
} from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type RemovalMode = 'ai' | 'color';
type AiQuality = 'fast' | 'hd';
type BrushTool = 'pick' | 'erase' | 'restore';
type BgPreset = 'transparent' | 'white' | 'black' | 'gray' | 'gradient' | 'blur' | 'custom';

interface BgEntry {
  id: string;
  file: File;
  url: string;
  img: HTMLImageElement;
  width: number;
  height: number;
  sourceData: ImageData;
  /** Default sampled color from corners */
  sampledHex: string;
  /** Cached AI alpha mask (0..255 per pixel), computed on demand */
  aiMask: Uint8ClampedArray | null;
  aiQuality: AiQuality | null;
  /** Manual brush mask delta: 0 = untouched, 1..255 = erase strength, -1..-255 = restore strength */
  brushMask: Int16Array;
  undoStack: Int16Array[];
  redoStack: Int16Array[];
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [255, 255, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b]
    .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
    .join('')}`;
}

/** Perceptual redmean color distance (0..~765), normalized closely to RGB scale */
function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const rMean = (r1 + r2) * 0.5;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(
    (((512 + rMean) * dr * dr) >> 8) + 4 * dg * dg + (((767 - rMean) * db * db) >> 8)
  );
}

/** Sample median RGB of the 4 image corners to guess backdrop color accurately */
function sampleCornersHex(src: ImageData): string {
  const { data, width, height } = src;
  const patch = Math.max(1, Math.min(8, Math.floor(Math.min(width, height) * 0.04)));
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  const corners: [number, number][] = [
    [0, 0],
    [Math.max(0, width - patch), 0],
    [0, Math.max(0, height - patch)],
    [Math.max(0, width - patch), Math.max(0, height - patch)],
  ];
  for (const [cx, cy] of corners) {
    for (let y = cy; y < Math.min(height, cy + patch); y++) {
      for (let x = cx; x < Math.min(width, cx + patch); x++) {
        const idx = (y * width + x) * 4;
        if (data[idx + 3] > 20) {
          rs.push(data[idx]);
          gs.push(data[idx + 1]);
          bs.push(data[idx + 2]);
        }
      }
    }
  }
  if (rs.length === 0) return '#ffffff';
  rs.sort((a, b) => a - b);
  gs.sort((a, b) => a - b);
  bs.sort((a, b) => a - b);
  const mid = Math.floor(rs.length / 2);
  return rgbToHex(rs[mid], gs[mid], bs[mid]);
}

function extractImageData(img: HTMLImageElement): ImageData {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return new ImageData(1, 1);
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, c.width, c.height);
}

/**
 * Compute an alpha mask (0..255) for solid-color background removal.
 * When `connected` is true, runs a BFS flood-fill seeded from all 4 image borders
 * so interior pixels matching the background color (eyes, shirts, highlights) stay intact.
 */
function computeColorAlphaMask(
  src: ImageData,
  targetHex: string,
  tolerance: number,
  softness: number,
  connected: boolean
): Uint8ClampedArray {
  const { data, width, height } = src;
  const total = width * height;
  const alpha = new Uint8ClampedArray(total);
  const [tr, tg, tb] = hexToRgb(targetHex);
  const maxDist = tolerance * 3.1;
  const featherRange = Math.max(1, softness * 3.1);
  const hardLimit = maxDist + featherRange;

  if (!connected) {
    for (let p = 0; p < total; p++) {
      const i = p * 4;
      const origA = data[i + 3];
      if (origA === 0) {
        alpha[p] = 0;
        continue;
      }
      const d = colorDistance(data[i], data[i + 1], data[i + 2], tr, tg, tb);
      if (d <= maxDist) {
        alpha[p] = 0;
      } else if (d < hardLimit) {
        alpha[p] = Math.round(origA * ((d - maxDist) / featherRange));
      } else {
        alpha[p] = origA;
      }
    }
    return alpha;
  }

  // Flood fill from edges for connected background removal
  for (let p = 0; p < total; p++) {
    alpha[p] = data[p * 4 + 3];
  }
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (x: number, y: number) => {
    const p = y * width + x;
    if (visited[p]) return;
    const i = p * 4;
    if (data[i + 3] === 0) {
      visited[p] = 1;
      alpha[p] = 0;
      queue[tail++] = p;
      return;
    }
    const d = colorDistance(data[i], data[i + 1], data[i + 2], tr, tg, tb);
    if (d <= maxDist) {
      visited[p] = 1;
      alpha[p] = 0;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    trySeed(x, 0);
    if (height > 1) trySeed(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    trySeed(0, y);
    if (width > 1) trySeed(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    const y = (p - x) / width;

    const neighbors: number[] = [];
    if (x > 0) neighbors.push(p - 1);
    if (x < width - 1) neighbors.push(p + 1);
    if (y > 0) neighbors.push(p - width);
    if (y < height - 1) neighbors.push(p + width);

    for (let k = 0; k < neighbors.length; k++) {
      const np = neighbors[k];
      if (visited[np]) continue;
      const ni = np * 4;
      const origA = data[ni + 3];
      if (origA === 0) {
        visited[np] = 1;
        alpha[np] = 0;
        queue[tail++] = np;
        continue;
      }
      const d = colorDistance(data[ni], data[ni + 1], data[ni + 2], tr, tg, tb);
      if (d <= maxDist) {
        visited[np] = 1;
        alpha[np] = 0;
        queue[tail++] = np;
      } else if (d < hardLimit) {
        // Soft edge band next to removed background
        const factor = (d - maxDist) / featherRange;
        alpha[np] = Math.min(alpha[np], Math.round(origA * factor));
      }
    }
  }

  return alpha;
}

/** Smooth 1-pass box blur on alpha edges to eliminate jagged stair-stepping */
function softenAlphaEdges(alpha: Uint8ClampedArray, w: number, h: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(alpha);
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const p = row + x;
      const a = alpha[p];
      // Only touch boundary pixels
      if (a === 0 || a === 255) {
        const minN = Math.min(alpha[p - 1], alpha[p + 1], alpha[p - w], alpha[p + w]);
        const maxN = Math.max(alpha[p - 1], alpha[p + 1], alpha[p - w], alpha[p + w]);
        if (minN === maxN && minN === a) continue;
      }
      const sum =
        alpha[p - w - 1] + alpha[p - w] * 2 + alpha[p - w + 1] +
        alpha[p - 1] * 2 + a * 4 + alpha[p + 1] * 2 +
        alpha[p + w - 1] + alpha[p + w] * 2 + alpha[p + w + 1];
      out[p] = sum >> 4;
    }
  }
  return out;
}

/** Build the cutout canvas with alpha mask, brush deltas, defringe, and optional ink boost */
function buildCutoutCanvas(
  entry: BgEntry,
  opts: {
    mode: RemovalMode;
    targetHex: string;
    tolerance: number;
    softness: number;
    connected: boolean;
    defringe: boolean;
    darkenInk: boolean;
    trim: boolean;
  }
): HTMLCanvasElement {
  const { width, height, sourceData, brushMask } = entry;
  let alpha: Uint8ClampedArray;

  if (opts.mode === 'ai' && entry.aiMask) {
    alpha = new Uint8ClampedArray(entry.aiMask);
  } else {
    alpha = computeColorAlphaMask(
      sourceData,
      opts.targetHex,
      opts.tolerance,
      opts.softness,
      opts.connected
    );
    if (opts.softness > 0) {
      alpha = softenAlphaEdges(alpha, width, height);
    }
  }

  // Apply manual brush mask (positive = erase, negative = restore)
  const src = sourceData.data;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) return outCanvas;

  const outData = new ImageData(new Uint8ClampedArray(src), width, height);
  const dst = outData.data;
  const [tr, tg, tb] = hexToRgb(opts.targetHex);

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    let a = alpha[p];
    const bDelta = brushMask[p];
    if (bDelta > 0) {
      a = Math.max(0, a - bDelta);
    } else if (bDelta < 0) {
      const origA = src[i + 3];
      a = Math.min(origA, a - bDelta);
    }

    dst[i + 3] = a;

    if (a > 0) {
      // Defringe / color decontamination on semi-transparent edges
      if (opts.defringe && a < 235) {
        const af = a / 255;
        if (opts.mode === 'color') {
          // Pull edge pixel color away from background color
          dst[i] = Math.max(0, Math.min(255, Math.round((src[i] - tr * (1 - af)) / Math.max(0.2, af))));
          dst[i + 1] = Math.max(0, Math.min(255, Math.round((src[i + 1] - tg * (1 - af)) / Math.max(0.2, af))));
          dst[i + 2] = Math.max(0, Math.min(255, Math.round((src[i + 2] - tb * (1 - af)) / Math.max(0.2, af))));
        } else {
          // Slightly tighten wispy edge alpha to remove bright halo
          const tightened = Math.max(0, Math.min(255, Math.round((af - 0.12) / 0.88 * 255)));
          dst[i + 3] = tightened;
        }
      }

      if (opts.darkenInk && opts.mode === 'color') {
        // Gamma contrast boost keeps vivid stamp blues/reds vibrant while deepening ink
        dst[i] = Math.round(Math.pow(dst[i] / 255, 1.45) * 255);
        dst[i + 1] = Math.round(Math.pow(dst[i + 1] / 255, 1.45) * 255);
        dst[i + 2] = Math.round(Math.pow(dst[i + 2] / 255, 1.45) * 255);
      }

      if (dst[i + 3] > 10) {
        const x = p % width;
        const y = (p - x) / width;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(outData, 0, 0);

  if (opts.trim && maxX >= minX && maxY >= minY) {
    const pad = Math.max(4, Math.round(Math.max(maxX - minX, maxY - minY) * 0.025));
    const sx = Math.max(0, minX - pad);
    const sy = Math.max(0, minY - pad);
    const sw = Math.min(width - sx, maxX - minX + 1 + pad * 2);
    const sh = Math.min(height - sy, maxY - minY + 1 + pad * 2);
    const trimmed = document.createElement('canvas');
    trimmed.width = sw;
    trimmed.height = sh;
    const tCtx = trimmed.getContext('2d');
    if (tCtx) {
      tCtx.drawImage(outCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
      return trimmed;
    }
  }

  return outCanvas;
}

/** Paint chosen background behind a cutout canvas */
function compositeWithBackground(
  cutout: HTMLCanvasElement,
  entry: BgEntry,
  bgPreset: BgPreset,
  bgCustomHex: string
): HTMLCanvasElement {
  if (bgPreset === 'transparent') return cutout;
  const c = document.createElement('canvas');
  c.width = cutout.width;
  c.height = cutout.height;
  const ctx = c.getContext('2d');
  if (!ctx) return cutout;

  if (bgPreset === 'white') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, c.width, c.height);
  } else if (bgPreset === 'black') {
    ctx.fillStyle = '#0D0D10';
    ctx.fillRect(0, 0, c.width, c.height);
  } else if (bgPreset === 'gray') {
    ctx.fillStyle = '#ECEEF2';
    ctx.fillRect(0, 0, c.width, c.height);
  } else if (bgPreset === 'gradient') {
    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, '#E8F7C5');
    grad.addColorStop(0.55, '#F4F5F7');
    grad.addColorStop(1, '#DCEBFF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);
  } else if (bgPreset === 'blur') {
    ctx.save();
    ctx.filter = `blur(${Math.max(10, Math.round(Math.min(c.width, c.height) * 0.028))}px)`;
    ctx.drawImage(entry.img, -20, -20, c.width + 40, c.height + 40);
    ctx.restore();
  } else if (bgPreset === 'custom') {
    ctx.fillStyle = bgCustomHex;
    ctx.fillRect(0, 0, c.width, c.height);
  }

  ctx.drawImage(cutout, 0, 0);
  return c;
}

const MAX_UNDO = 16;

export const ImageBgRemoveTool: React.FC = () => {
  const { tx } = useLang();
  const [entries, setEntries] = useState<BgEntry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const [mode, setMode] = useState<RemovalMode>('ai');
  const [aiQuality, setAiQuality] = useState<AiQuality>('fast');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiStatusText, setAiStatusText] = useState('');
  const [aiError, setAiError] = useState('');

  // Color / Flood Fill options
  const [targetHex, setTargetHex] = useState('#ffffff');
  const [tolerance, setTolerance] = useState(28);
  const [softness, setSoftness] = useState(12);
  const [connected, setConnected] = useState(true);
  const [defringe, setDefringe] = useState(true);
  const [darkenInk, setDarkenInk] = useState(false);
  const [trimEdges, setTrimEdges] = useState(false);

  // Background replacement
  const [bgPreset, setBgPreset] = useState<BgPreset>('transparent');
  const [bgCustomHex, setBgCustomHex] = useState('#B8F25C');

  // Brush touch-up
  const [brushTool, setBrushTool] = useState<BrushTool>('pick');
  const [brushSize, setBrushSize] = useState(32);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);

  // Comparison & export
  const [compareMode, setCompareMode] = useState(false);
  const [splitPos, setSplitPos] = useState(50);
  const [draggingSplit, setDraggingSplit] = useState(false);
  const [busyZip, setBusyZip] = useState(false);
  const [copied, setCopied] = useState(false);

  const [brushRev, setBrushRev] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const isPaintingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const entriesRef = useRef<BgEntry[]>([]);
  entriesRef.current = entries;

  const activeEntry = entries.find((e) => e.id === activeId) ?? entries[0] ?? null;

  // Revoke object URLs on unmount to avoid memory leaks
  useEffect(() => {
    return () => {
      entriesRef.current.forEach((e) => URL.revokeObjectURL(e.url));
    };
  }, []);

  // Run local neural segmentation in-browser (zero uploads)
  const runAiOnEntry = useCallback(
    async (entryId: string, quality: AiQuality, sourceFile?: File) => {
      const target = sourceFile ?? entriesRef.current.find((e) => e.id === entryId)?.file;
      if (!target) return;

      setAiBusy(true);
      setAiError('');
      setAiProgress(4);
      setAiStatusText(tx('Загружаем локальную AI-модель...'));

      try {
        const { removeBackground } = await import('@imgly/background-removal');
        const modelName = quality === 'hd' ? 'isnet_fp16' : 'isnet_quint8';

        const outBlob = await removeBackground(target, {
          model: modelName,
          output: { format: 'image/png', quality: 1 },
          progress: (key: string, current: number, total: number) => {
            if (total > 0) {
              const pct = Math.min(99, Math.max(5, Math.round((current / total) * 100)));
              setAiProgress(pct);
            }
            if (key.includes('fetch')) {
              setAiStatusText(tx('Загрузка AI-модели в браузер (1 раз)...'));
            } else if (key.includes('compute')) {
              setAiStatusText(tx('Вырезаем объект локально...'));
            }
          },
        });

        const url = URL.createObjectURL(outBlob);
        const maskImg = await new Promise<HTMLImageElement>((resolve, reject) => {
          const i = new Image();
          i.onload = () => resolve(i);
          i.onerror = () => reject(new Error('Failed to decode AI output'));
          i.src = url;
        });

        const currentEntry = entriesRef.current.find((e) => e.id === entryId);
        const w = currentEntry?.width ?? maskImg.naturalWidth;
        const h = currentEntry?.height ?? maskImg.naturalHeight;

        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        let extractedMask: Uint8ClampedArray | null = null;
        if (ctx) {
          ctx.drawImage(maskImg, 0, 0, w, h);
          const data = ctx.getImageData(0, 0, w, h).data;
          extractedMask = new Uint8ClampedArray(w * h);
          for (let p = 0; p < w * h; p++) {
            extractedMask[p] = data[p * 4 + 3];
          }
        }
        URL.revokeObjectURL(url);

        if (extractedMask) {
          setEntries((prev) =>
            prev.map((e) =>
              e.id === entryId ? { ...e, aiMask: extractedMask, aiQuality: quality } : e
            )
          );
          setAiProgress(100);
          setBrushRev((r) => r + 1);
        }
      } catch (err) {
        console.error('Local AI background removal failed:', err);
        setAiError(
          tx('Не удалось запустить AI-модель (нужен интернет при первой загрузке). Переключили на режим «Цвет / Контур».')
        );
        setMode('color');
      } finally {
        setAiBusy(false);
        setAiStatusText('');
      }
    },
    [tx]
  );

  const handleFiles = async (files: File[], preferredMode?: RemovalMode) => {
    const valid = files.filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;

    const loaded: BgEntry[] = [];
    for (const f of valid) {
      const url = URL.createObjectURL(f);
      const img = await new Promise<HTMLImageElement | null>((resolve) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => resolve(null);
        i.src = url;
      });
      if (img) {
        const sourceData = extractImageData(img);
        const sampledHex = sampleCornersHex(sourceData);
        loaded.push({
          id: `${f.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          file: f,
          url,
          img,
          width: img.naturalWidth,
          height: img.naturalHeight,
          sourceData,
          sampledHex,
          aiMask: null,
          aiQuality: null,
          brushMask: new Int16Array(img.naturalWidth * img.naturalHeight),
          undoStack: [],
          redoStack: [],
        });
      } else {
        URL.revokeObjectURL(url);
      }
    }

    if (loaded.length === 0) return;

    const firstNew = loaded[0];
    if (entriesRef.current.length === 0) {
      setTargetHex(firstNew.sampledHex);
    }

    setEntries((prev) => [...prev, ...loaded]);
    setActiveId(firstNew.id);
    setBrushTool('pick');
    setCompareMode(false);
    setAiError('');

    const targetMode = preferredMode ?? mode;
    if (preferredMode) setMode(preferredMode);
    if (targetMode === 'ai') {
      void runAiOnEntry(firstNew.id, aiQuality, firstNew.file);
    }
  };

  // Auto-run AI if user switches to AI mode or switches to another image without cached mask
  useEffect(() => {
    if (!activeEntry || mode !== 'ai' || aiBusy) return;
    if (activeEntry.aiMask && activeEntry.aiQuality === aiQuality) return;
    if (aiError) return;
    void runAiOnEntry(activeEntry.id, aiQuality, activeEntry.file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEntry?.id, mode, aiQuality]);

  // Keep sampled color synced when selecting another image in Color mode
  useEffect(() => {
    if (activeEntry && mode === 'color') {
      setTargetHex(activeEntry.sampledHex);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEntry?.id]);

  // Render preview canvas whenever parameters change
  useEffect(() => {
    if (!activeEntry || !canvasRef.current) return;
    const cutout = buildCutoutCanvas(activeEntry, {
      mode,
      targetHex,
      tolerance,
      softness,
      connected,
      defringe,
      darkenInk,
      trim: compareMode ? false : trimEdges,
    });
    const finalCanvas = compositeWithBackground(cutout, activeEntry, bgPreset, bgCustomHex);
    const dstCanvas = canvasRef.current;
    dstCanvas.width = finalCanvas.width;
    dstCanvas.height = finalCanvas.height;
    const ctx = dstCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, dstCanvas.width, dstCanvas.height);
      ctx.drawImage(finalCanvas, 0, 0);
    }
  }, [
    activeEntry,
    mode,
    targetHex,
    tolerance,
    softness,
    connected,
    defringe,
    darkenInk,
    trimEdges,
    compareMode,
    bgPreset,
    bgCustomHex,
    brushRev,
  ]);

  // Map pointer event to native image pixel coordinates
  const getImageCoords = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } | null => {
    if (!activeEntry || !canvasRef.current) return null;
    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    const x = Math.max(0, Math.min(activeEntry.width - 1, Math.round(rx * activeEntry.width)));
    const y = Math.max(0, Math.min(activeEntry.height - 1, Math.round(ry * activeEntry.height)));
    return { x, y };
  };

  const stampBrush = (entry: BgEntry, x0: number, y0: number, x1: number, y1: number, tool: BrushTool) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scale = rect.width > 0 ? entry.width / rect.width : 1;
    const radius = Math.max(2, Math.round((brushSize * scale) / 2));
    const r2 = radius * radius;
    const innerR = radius * 0.65;
    const sign = tool === 'erase' ? 1 : -1;

    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / Math.max(1, radius * 0.35)));
    const mask = entry.brushMask;
    const w = entry.width;
    const h = entry.height;

    for (let s = 0; s <= steps; s++) {
      const cx = Math.round(x0 + (dx * s) / steps);
      const cy = Math.round(y0 + (dy * s) / steps);
      const minX = Math.max(0, cx - radius);
      const maxX = Math.min(w - 1, cx + radius);
      const minY = Math.max(0, cy - radius);
      const maxY = Math.min(h - 1, cy + radius);

      for (let y = minY; y <= maxY; y++) {
        const dy2 = (y - cy) * (y - cy);
        const row = y * w;
        for (let x = minX; x <= maxX; x++) {
          const dist2 = (x - cx) * (x - cx) + dy2;
          if (dist2 > r2) continue;
          const dist = Math.sqrt(dist2);
          const falloff = dist <= innerR ? 1 : (radius - dist) / Math.max(1, radius - innerR);
          const strength = Math.round(255 * falloff);
          const p = row + x;
          if (sign > 0) {
            mask[p] = Math.max(mask[p], strength);
          } else {
            mask[p] = Math.min(mask[p], -strength);
          }
        }
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeEntry || compareMode) return;
    const pt = getImageCoords(e);
    if (!pt) return;

    if (brushTool === 'pick') {
      if (mode === 'color') {
        const idx = (pt.y * activeEntry.width + pt.x) * 4;
        const d = activeEntry.sourceData.data;
        const hex = rgbToHex(d[idx], d[idx + 1], d[idx + 2]);
        setTargetHex(hex);
      }
      return;
    }

    // If trim is enabled while brushing, disable trim temporarily so coordinates align 1:1
    if (trimEdges) setTrimEdges(false);

    // Save undo snapshot
    activeEntry.undoStack.push(new Int16Array(activeEntry.brushMask));
    if (activeEntry.undoStack.length > MAX_UNDO) {
      activeEntry.undoStack.shift();
    }
    activeEntry.redoStack = [];

    isPaintingRef.current = true;
    lastPtRef.current = pt;
    e.currentTarget.setPointerCapture(e.pointerId);
    stampBrush(activeEntry, pt.x, pt.y, pt.x, pt.y, brushTool);
    setBrushRev((r) => r + 1);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (stageRef.current) {
      const sr = stageRef.current.getBoundingClientRect();
      setCursorPos({ x: e.clientX - sr.left, y: e.clientY - sr.top });
    }
    if (!isPaintingRef.current || !activeEntry || brushTool === 'pick' || compareMode) return;
    const pt = getImageCoords(e);
    if (!pt) return;
    const prev = lastPtRef.current ?? pt;
    stampBrush(activeEntry, prev.x, prev.y, pt.x, pt.y, brushTool);
    lastPtRef.current = pt;
    setBrushRev((r) => r + 1);
  };

  const handlePointerUp = () => {
    isPaintingRef.current = false;
    lastPtRef.current = null;
  };

  const handleUndo = () => {
    if (!activeEntry || activeEntry.undoStack.length === 0) return;
    activeEntry.redoStack.push(new Int16Array(activeEntry.brushMask));
    const prev = activeEntry.undoStack.pop()!;
    activeEntry.brushMask = prev;
    setBrushRev((r) => r + 1);
  };

  const handleRedo = () => {
    if (!activeEntry || activeEntry.redoStack.length === 0) return;
    activeEntry.undoStack.push(new Int16Array(activeEntry.brushMask));
    const next = activeEntry.redoStack.pop()!;
    activeEntry.brushMask = next;
    setBrushRev((r) => r + 1);
  };

  const handleResetBrush = () => {
    if (!activeEntry) return;
    activeEntry.undoStack.push(new Int16Array(activeEntry.brushMask));
    if (activeEntry.undoStack.length > MAX_UNDO) activeEntry.undoStack.shift();
    activeEntry.redoStack = [];
    activeEntry.brushMask = new Int16Array(activeEntry.width * activeEntry.height);
    setBrushRev((r) => r + 1);
  };

  const handleSplitPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingSplit || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    setSplitPos(pct);
  };

  const exportCurrentCanvas = (): HTMLCanvasElement | null => {
    if (!activeEntry) return null;
    const cutout = buildCutoutCanvas(activeEntry, {
      mode,
      targetHex,
      tolerance,
      softness,
      connected,
      defringe,
      darkenInk,
      trim: trimEdges,
    });
    return compositeWithBackground(cutout, activeEntry, bgPreset, bgCustomHex);
  };

  const downloadPng = () => {
    const out = exportCurrentCanvas();
    if (!out || !activeEntry) return;
    out.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${replaceFileExtension(activeEntry.file.name, '')}-nobg.png`);
    }, 'image/png');
  };

  const copyPng = async () => {
    const out = exportCurrentCanvas();
    if (!out) return;
    try {
      const blob = await new Promise<Blob | null>((res) => out.toBlob(res, 'image/png'));
      if (!blob) return;
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be blocked in insecure contexts
    }
  };

  const downloadAllZip = async () => {
    if (entries.length === 0 || busyZip) return;
    setBusyZip(true);
    try {
      const zip = new JSZip();
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const cutout = buildCutoutCanvas(entry, {
          mode,
          targetHex: mode === 'color' ? entry.sampledHex : targetHex,
          tolerance,
          softness,
          connected,
          defringe,
          darkenInk,
          trim: trimEdges,
        });
        const out = compositeWithBackground(cutout, entry, bgPreset, bgCustomHex);
        const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'));
        if (blob) {
          zip.file(`${i + 1}_${replaceFileExtension(entry.file.name, '')}-nobg.png`, blob);
        }
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, 'claus-nobg.zip');
    } finally {
      setBusyZip(false);
    }
  };

  const resetAll = () => {
    entries.forEach((e) => URL.revokeObjectURL(e.url));
    setEntries([]);
    setActiveId(null);
    setCompareMode(false);
    setAiError('');
    setAiProgress(0);
    setBrushTool('pick');
  };

  const loadSampleImage = async () => {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 420;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, c.width, c.height);

    // Stamp ring + inner white counter (tests flood fill keeping inner white!)
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(210, 210, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(210, 210, 92, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#1D4ED8';
    ctx.font = '700 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('APPROVED', 210, 206);
    ctx.font = '500 15px monospace';
    ctx.fillText('LOCAL · NO SERVER', 210, 234);

    // Handwritten signature stroke
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(360, 245);
    ctx.bezierCurveTo(385, 145, 425, 145, 440, 235);
    ctx.bezierCurveTo(455, 290, 490, 160, 520, 215);
    ctx.bezierCurveTo(545, 255, 575, 185, 625, 212);
    ctx.stroke();

    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
    if (!blob) return;
    const file = new File([blob], 'sample-stamp-signature.png', { type: 'image/png' });
    setDarkenInk(false);
    setConnected(false);
    await handleFiles([file], 'color');
  };

  const bgSwatches: { id: BgPreset; label: string; style: string }[] = [
    { id: 'transparent', label: tx('Прозрачный'), style: 'checker-bg' },
    { id: 'white', label: tx('Белый'), style: 'bg-white' },
    { id: 'black', label: tx('Чёрный'), style: 'bg-[#0D0D10]' },
    { id: 'gray', label: tx('Серый'), style: 'bg-[#ECEEF2]' },
    { id: 'gradient', label: tx('Градиент'), style: 'bg-gradient-to-br from-[#E8F7C5] via-[#F4F5F7] to-[#DCEBFF]' },
    { id: 'blur', label: tx('Размытие'), style: 'bg-zinc-400/70 backdrop-blur' },
  ];

  const hasUndo = Boolean(activeEntry && activeEntry.undoStack.length > 0);
  const hasRedo = Boolean(activeEntry && activeEntry.redoStack.length > 0);

  return (
    <div className="space-y-4">
      <DropZone
        accept="image/*"
        multiple
        compact={entries.length > 0}
        title="Загрузите фото, портрет, товар, логотип или подпись"
        subtitle="AI вырезает любой сложный фон прямо в браузере без отправки на сервер — плюс режим «Цвет / Контур» для печатей и подписей"
        onFiles={(f) => void handleFiles(f)}
      />

      {entries.length === 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => void loadSampleImage()}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[34px] text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/10 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45 rounded-[10px] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
            <span>{tx('Попробовать с примером')}</span>
          </button>
        </div>
      )}

      {activeEntry && (
        <>
          {/* Top toolbar: Mode switcher + actions */}
          <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-lg bg-zinc-100 dark:bg-[#0E0F12] border border-zinc-200/80 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  setAiError('');
                  setMode('ai');
                }}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[34px] text-xs font-semibold rounded-md transition-colors ${
                  mode === 'ai'
                    ? 'bg-[#131316] text-white dark:bg-[#B8F25C] dark:text-[#131316] shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{tx('AI для фото')}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('color')}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[34px] text-xs font-semibold rounded-md transition-colors ${
                  mode === 'color'
                    ? 'bg-[#131316] text-white dark:bg-[#B8F25C] dark:text-[#131316] shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Pipette className="w-3.5 h-3.5" />
                <span>{tx('Цвет / Подписи')}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium rounded-lg border transition-colors ${
                  compareMode
                    ? 'border-[#4A6E16] bg-[#B8F25C]/25 text-[#131316] dark:border-[#B8F25C] dark:text-[#B8F25C]'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
                }`}
              >
                <SplitSquareHorizontal className="w-3.5 h-3.5" />
                <span>{tx('До / После')}</span>
              </button>

              <button
                type="button"
                onClick={() => void copyPng()}
                className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 rounded-lg transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? tx('Скопировано') : tx('Копировать')}</span>
              </button>

              <button
                type="button"
                onClick={downloadPng}
                className="inline-flex items-center gap-1.5 px-4 min-h-[38px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-[#B8F25C] dark:hover:bg-[#a9e34b] dark:text-[#131316] rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tx('Скачать PNG')}</span>
              </button>

              {entries.length > 1 && (
                <button
                  type="button"
                  disabled={busyZip}
                  onClick={() => void downloadAllZip()}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 rounded-lg"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>{busyZip ? tx('Обработка...') : tx('ZIP')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={resetAll}
                title={tx('Сбросить')}
                className="inline-flex items-center justify-center w-[38px] h-[38px] text-zinc-500 hover:text-zinc-900 dark:hover:text-white border border-zinc-200 dark:border-zinc-700 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Mode-specific controls */}
          <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-3">
            {mode === 'ai' ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-medium text-zinc-500">{tx('Качество AI')}:</span>
                  <div className="inline-flex p-0.5 rounded-md bg-zinc-100 dark:bg-[#0E0F12] border border-zinc-200/80 dark:border-white/10">
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={() => setAiQuality('fast')}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors ${
                        aiQuality === 'fast'
                          ? 'bg-white dark:bg-[#232527] text-zinc-900 dark:text-white shadow-sm'
                          : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      {tx('Быстро')}
                    </button>
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={() => setAiQuality('hd')}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors ${
                        aiQuality === 'hd'
                          ? 'bg-white dark:bg-[#232527] text-zinc-900 dark:text-white shadow-sm'
                          : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      {tx('Точно (HD)')}
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={() => void runAiOnEntry(activeEntry.id, aiQuality, activeEntry.file)}
                    className="inline-flex items-center gap-1.5 px-2.5 min-h-[30px] text-[11px] font-medium text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {aiBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />}
                    <span>{tx('Повторить')}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-700 dark:text-zinc-300">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={defringe}
                      onChange={(e) => setDefringe(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#4A6E16] dark:accent-[#B8F25C]"
                    />
                    <span>{tx('Убрать ореол')}</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={trimEdges}
                      onChange={(e) => setTrimEdges(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#4A6E16] dark:accent-[#B8F25C]"
                    />
                    <Crop className="w-3.5 h-3.5 opacity-70" />
                    <span>{tx('Обрезать пустоту')}</span>
                  </label>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="space-y-1">
                    <span className="flex items-center gap-1 text-[11px] text-zinc-500">
                      <Pipette className="w-3 h-3" />
                      {tx('Цвет фона')}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={targetHex}
                        onChange={(e) => setTargetHex(e.target.value)}
                        className="h-[32px] w-10 rounded border border-zinc-200 dark:border-zinc-700 cursor-pointer"
                      />
                      <span className="font-mono text-xs uppercase text-zinc-700 dark:text-zinc-300">
                        {targetHex}
                      </span>
                    </div>
                  </label>

                  <label className="space-y-1 w-32">
                    <span className="flex justify-between text-[11px] text-zinc-500 tabular-nums">
                      <span>{tx('Допуск')}</span>
                      <span className="font-mono">{tolerance}</span>
                    </span>
                    <input
                      type="range"
                      min={2}
                      max={120}
                      value={tolerance}
                      onChange={(e) => setTolerance(Number(e.target.value))}
                      className="w-full accent-[#1D4ED8] dark:accent-[#B8F25C]"
                    />
                  </label>

                  <label className="space-y-1 w-28">
                    <span className="flex justify-between text-[11px] text-zinc-500 tabular-nums">
                      <span>{tx('Сглаживание')}</span>
                      <span className="font-mono">{softness}</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={50}
                      value={softness}
                      onChange={(e) => setSoftness(Number(e.target.value))}
                      className="w-full accent-[#1D4ED8] dark:accent-[#B8F25C]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-3.5 text-xs text-zinc-700 dark:text-zinc-300">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={connected}
                      onChange={(e) => setConnected(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#1D4ED8] dark:accent-[#B8F25C]"
                    />
                    <span>{tx('Только внешний фон')}</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={defringe}
                      onChange={(e) => setDefringe(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#1D4ED8] dark:accent-[#B8F25C]"
                    />
                    <span>{tx('Убрать ореол')}</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={darkenInk}
                      onChange={(e) => setDarkenInk(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#1D4ED8] dark:accent-[#B8F25C]"
                    />
                    <span>{tx('Чёткая подпись')}</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={trimEdges}
                      onChange={(e) => setTrimEdges(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#1D4ED8] dark:accent-[#B8F25C]"
                    />
                    <span>{tx('Обрезать пустоту')}</span>
                  </label>
                </div>
              </div>
            )}

            {/* Divider */}
            <div className="h-px bg-zinc-200/80 dark:bg-zinc-800" />

            {/* Brush touch-up + Background replacement row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setBrushTool('pick')}
                  className={`inline-flex items-center gap-1 px-2.5 min-h-[30px] text-[11px] font-medium rounded-md border transition-colors ${
                    brushTool === 'pick'
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-[#B8F25C] dark:bg-[#B8F25C]/20 dark:text-[#B8F25C]'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {mode === 'color' ? <Pipette className="w-3 h-3" /> : <MousePointerClick className="w-3 h-3" />}
                  <span>{mode === 'color' ? tx('Пипетка') : tx('Просмотр')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBrushTool('erase')}
                  className={`inline-flex items-center gap-1 px-2.5 min-h-[30px] text-[11px] font-medium rounded-md border transition-colors ${
                    brushTool === 'erase'
                      ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  <Eraser className="w-3 h-3" />
                  <span>{tx('Стереть')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBrushTool('restore')}
                  className={`inline-flex items-center gap-1 px-2.5 min-h-[30px] text-[11px] font-medium rounded-md border transition-colors ${
                    brushTool === 'restore'
                      ? 'border-emerald-600 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  <Brush className="w-3 h-3" />
                  <span>{tx('Вернуть')}</span>
                </button>

                {brushTool !== 'pick' && (
                  <label className="flex items-center gap-2 ml-2 text-[11px] text-zinc-500 tabular-nums">
                    <span>{brushSize}px</span>
                    <input
                      type="range"
                      min={6}
                      max={120}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-24 accent-zinc-800 dark:accent-[#B8F25C]"
                    />
                  </label>
                )}

                <div className="inline-flex items-center gap-1 ml-1">
                  <button
                    type="button"
                    disabled={!hasUndo}
                    onClick={handleUndo}
                    title={tx('Отменить')}
                    className="inline-flex items-center justify-center w-[28px] h-[28px] rounded border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 disabled:opacity-35"
                  >
                    <Undo2 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={!hasRedo}
                    onClick={handleRedo}
                    title={tx('Повторить')}
                    className="inline-flex items-center justify-center w-[28px] h-[28px] rounded border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 disabled:opacity-35"
                  >
                    <Redo2 className="w-3 h-3" />
                  </button>
                  {(hasUndo || hasRedo) && (
                    <button
                      type="button"
                      onClick={handleResetBrush}
                      className="text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-white px-1.5"
                    >
                      {tx('Сброс кисти')}
                    </button>
                  )}
                </div>
              </div>

              {/* Background fill picker */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-zinc-500 mr-1">{tx('Фон')}:</span>
                {bgSwatches.map((sw) => (
                  <button
                    key={sw.id}
                    type="button"
                    title={sw.label}
                    onClick={() => setBgPreset(sw.id)}
                    className={`w-6 h-6 rounded-md border transition-transform ${sw.style} ${
                      bgPreset === sw.id
                        ? 'border-[#4A6E16] dark:border-[#B8F25C] ring-2 ring-[#B8F25C]/50 scale-110'
                        : 'border-zinc-300 dark:border-zinc-600 hover:scale-105'
                    }`}
                  />
                ))}
                <label title={tx('Свой цвет')} className="relative w-6 h-6 rounded-md overflow-hidden border border-zinc-300 dark:border-zinc-600 cursor-pointer">
                  <input
                    type="color"
                    value={bgCustomHex}
                    onChange={(e) => {
                      setBgCustomHex(e.target.value);
                      setBgPreset('custom');
                    }}
                    className="absolute -inset-2 w-10 h-10 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Error banner if AI fails */}
          {aiError && (
            <div className="px-3.5 py-2.5 rounded-lg border border-amber-300/70 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700/60 text-xs text-amber-800 dark:text-amber-200">
              {aiError}
            </div>
          )}

          {/* Batch image thumbnails */}
          {entries.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {entries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setActiveId(entry.id)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs shrink-0 transition-colors ${
                    entry.id === activeEntry.id
                      ? 'border-[#131316] dark:border-[#B8F25C] bg-[#F5F5F7] dark:bg-[#1F211F] font-semibold'
                      : 'border-zinc-200 dark:border-zinc-800 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={entry.url} alt={entry.file.name} className="w-7 h-7 rounded object-cover" />
                  <span className="max-w-[120px] truncate">{entry.file.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Preview Stage */}
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 checker-bg flex flex-col items-center gap-3 relative overflow-hidden">
            <div className="flex items-center gap-2 text-[11px] text-zinc-600 dark:text-zinc-300 bg-white/90 dark:bg-zinc-900/90 px-3 py-1 rounded-md border border-zinc-200 dark:border-zinc-800">
              {compareMode
                ? tx('Потяните линию на фото, чтобы сравнить «До / После»')
                : brushTool === 'erase'
                  ? tx('Закрасьте кистью участки, которые нужно удалить')
                  : brushTool === 'restore'
                    ? tx('Закрасьте кистью детали, которые нужно вернуть')
                    : mode === 'color'
                      ? tx('Кликните по цвету фона на фото, чтобы удалить его')
                      : tx('Локальный AI вырезал фон · выберите кисть для тонкой правки')}
            </div>

            <div
              ref={stageRef}
              onPointerMove={compareMode ? handleSplitPointerMove : undefined}
              onPointerUp={() => setDraggingSplit(false)}
              onPointerLeave={() => {
                setDraggingSplit(false);
                setCursorPos(null);
              }}
              className="relative inline-flex items-center justify-center max-w-full overflow-hidden rounded-lg select-none"
            >
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{ touchAction: brushTool !== 'pick' && !compareMode ? 'none' : 'auto' }}
                className={`max-w-full max-h-[540px] object-contain rounded-lg ${
                  compareMode
                    ? 'cursor-ew-resize'
                    : brushTool === 'pick'
                      ? mode === 'color'
                        ? 'cursor-crosshair'
                        : 'cursor-default'
                      : 'cursor-none'
                }`}
              />

              {/* Live brush preview ring */}
              {!compareMode && brushTool !== 'pick' && cursorPos && (
                <div
                  className={`pointer-events-none absolute rounded-full border-2 shadow-sm ${
                    brushTool === 'erase' ? 'border-rose-500 bg-rose-500/15' : 'border-emerald-500 bg-emerald-500/15'
                  }`}
                  style={{
                    width: brushSize,
                    height: brushSize,
                    left: cursorPos.x - brushSize / 2,
                    top: cursorPos.y - brushSize / 2,
                  }}
                />
              )}

              {/* AI processing overlay */}
              {aiBusy && (
                <div className="absolute inset-0 bg-[#131316]/65 backdrop-blur-sm flex flex-col items-center justify-center gap-3 p-6 text-white rounded-lg">
                  <Loader2 className="w-7 h-7 animate-spin text-[#B8F25C]" />
                  <p className="text-xs font-medium text-center">{aiStatusText || tx('Обработка фото...')}</p>
                  <div className="w-52 h-1.5 rounded-full bg-white/20 overflow-hidden">
                    <div
                      className="h-full bg-[#B8F25C] transition-all duration-200"
                      style={{ width: `${aiProgress}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-mono opacity-80">{aiProgress}%</span>
                </div>
              )}

              {/* Interactive Compare Split */}
              {compareMode && (
                <>
                  <img
                    src={activeEntry.url}
                    alt={tx('Оригинал')}
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                    style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                  />
                  <div
                    role="slider"
                    aria-label={tx('Ползунок сравнения')}
                    aria-valuenow={Math.round(splitPos)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    tabIndex={0}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setDraggingSplit(true);
                    }}
                    className="absolute top-0 bottom-0 w-0.5 bg-[#B8F25C] shadow-[0_0_8px_rgba(0,0,0,0.45)] cursor-ew-resize"
                    style={{ left: `${splitPos}%` }}
                  >
                    <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[#131316] border-2 border-[#B8F25C] text-[#B8F25C] flex items-center justify-center shadow-md">
                      <SplitSquareHorizontal className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </>
              )}
            </div>

            {compareMode && (
              <div className="w-full max-w-md flex items-center gap-3 bg-white/90 dark:bg-zinc-900/90 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
                <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">{tx('Оригинал')}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={splitPos}
                  onChange={(e) => setSplitPos(Number(e.target.value))}
                  aria-label={tx('Ползунок сравнения')}
                  className="flex-1 accent-[#4A6E16] dark:accent-[#B8F25C] cursor-pointer"
                />
                <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">{tx('Результат')}</span>
              </div>
            )}

            <div className="text-[11px] font-mono text-zinc-500 bg-white/85 dark:bg-zinc-900/85 px-2.5 py-0.5 rounded border border-zinc-200/80 dark:border-zinc-800">
              {activeEntry.width} × {activeEntry.height} px ·{' '}
              {mode === 'ai' ? tx('Локальный AI (0 байт на сервер)') : connected ? tx('Flood Fill (внешний фон)') : tx('Глобальный цвет')}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
