import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Circle,
  Copy,
  Download,
  Hash,
  Pen,
  RotateCcw,
  Square,
  Type,
  Undo2,
} from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type ToolKind = 'arrow' | 'rect' | 'ellipse' | 'pen' | 'step' | 'text';

type ShapeItem =
  | { kind: 'arrow'; x1: number; y1: number; x2: number; y2: number; color: string; width: number }
  | { kind: 'rect'; x1: number; y1: number; x2: number; y2: number; color: string; width: number }
  | { kind: 'ellipse'; x1: number; y1: number; x2: number; y2: number; color: string; width: number }
  | { kind: 'pen'; points: { x: number; y: number }[]; color: string; width: number }
  | { kind: 'step'; x: number; y: number; num: number; color: string; size: number }
  | { kind: 'text'; x: number; y: number; text: string; color: string; size: number };

const COLORS = ['#EF4444', '#EA580C', '#2563EB', '#16A34A', '#FACC15', '#09090B', '#FFFFFF'];

function drawShape(ctx: CanvasRenderingContext2D, item: ShapeItem, scaleFactor: number) {
  ctx.save();
  ctx.strokeStyle = item.color;
  ctx.fillStyle = item.color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (item.kind === 'rect') {
    ctx.lineWidth = item.width * scaleFactor;
    const x = Math.min(item.x1, item.x2);
    const y = Math.min(item.y1, item.y2);
    ctx.strokeRect(x, y, Math.abs(item.x2 - item.x1), Math.abs(item.y2 - item.y1));
  } else if (item.kind === 'ellipse') {
    ctx.lineWidth = item.width * scaleFactor;
    const cx = (item.x1 + item.x2) / 2;
    const cy = (item.y1 + item.y2) / 2;
    const rx = Math.max(1, Math.abs(item.x2 - item.x1) / 2);
    const ry = Math.max(1, Math.abs(item.y2 - item.y1) / 2);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (item.kind === 'arrow') {
    const lw = item.width * scaleFactor;
    ctx.lineWidth = lw;
    const dx = item.x2 - item.x1;
    const dy = item.y2 - item.y1;
    const angle = Math.atan2(dy, dx);
    const headLen = Math.max(14 * scaleFactor, lw * 4);

    ctx.beginPath();
    ctx.moveTo(item.x1, item.y1);
    ctx.lineTo(item.x2 - Math.cos(angle) * headLen * 0.6, item.y2 - Math.sin(angle) * headLen * 0.6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(item.x2, item.y2);
    ctx.lineTo(
      item.x2 - headLen * Math.cos(angle - Math.PI / 6),
      item.y2 - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      item.x2 - headLen * Math.cos(angle + Math.PI / 6),
      item.y2 - headLen * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
  } else if (item.kind === 'pen') {
    if (item.points.length < 2) return;
    ctx.lineWidth = item.width * scaleFactor;
    ctx.beginPath();
    ctx.moveTo(item.points[0].x, item.points[0].y);
    for (let i = 1; i < item.points.length; i += 1) {
      ctx.lineTo(item.points[i].x, item.points[i].y);
    }
    ctx.stroke();
  } else if (item.kind === 'step') {
    const r = item.size * scaleFactor;
    ctx.beginPath();
    ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
    ctx.fillStyle = item.color;
    ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.strokeStyle = item.color === '#FFFFFF' ? '#09090B' : '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = item.color === '#FFFFFF' || item.color === '#FACC15' ? '#09090B' : '#FFFFFF';
    ctx.font = `700 ${Math.round(r * 1.15)}px "Golos Text", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(item.num), item.x, item.y + 1);
  } else if (item.kind === 'text') {
    const fontSize = Math.round(item.size * scaleFactor);
    ctx.font = `700 ${fontSize}px "Golos Text", sans-serif`;
    ctx.textBaseline = 'top';
    ctx.lineWidth = Math.max(3, fontSize * 0.16);
    ctx.strokeStyle = item.color === '#FFFFFF' || item.color === '#FACC15' ? '#09090B' : '#FFFFFF';
    ctx.strokeText(item.text, item.x, item.y);
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, item.x, item.y);
  }

  ctx.restore();
}

export const ImageAnnotateTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [tool, setTool] = useState<ToolKind>('arrow');
  const [color, setColor] = useState('#EF4444');
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [textValue, setTextValue] = useState('');
  const [shapes, setShapes] = useState<ShapeItem[]>([]);
  const [draft, setDraft] = useState<ShapeItem | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);

  const loadImageBlob = (f: File) => {
    const img = new Image();
    img.onload = () => {
      setFile(f);
      setImgEl(img);
      setShapes([]);
      setDraft(null);
    };
    img.src = URL.createObjectURL(f);
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            loadImageBlob(new File([blob], 'screenshot.png', { type: blob.type }));
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const scaleFactor = imgEl ? Math.max(1, imgEl.naturalWidth / 900) : 1;

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = imgEl.naturalWidth;
    canvas.height = imgEl.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(imgEl, 0, 0);
    shapes.forEach((s) => drawShape(ctx, s, scaleFactor));
    if (draft) drawShape(ctx, draft, scaleFactor);
  }, [imgEl, shapes, draft, scaleFactor]);

  const toCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const nextStepNumber = shapes.filter((s) => s.kind === 'step').length + 1;

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toCoords(e);
    if (tool === 'step') {
      setShapes((prev) => [
        ...prev,
        { kind: 'step', x: pt.x, y: pt.y, num: nextStepNumber, color, size: 16 },
      ]);
      return;
    }
    if (tool === 'text') {
      const txt = textValue.trim() || tx('Заметка');
      setShapes((prev) => [
        ...prev,
        { kind: 'text', x: pt.x, y: pt.y, text: txt, color, size: 22 },
      ]);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    startRef.current = pt;
    if (tool === 'pen') {
      setDraft({ kind: 'pen', points: [pt], color, width: strokeWidth });
    } else {
      setDraft({ kind: tool, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y, color, width: strokeWidth });
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!startRef.current || !draft) return;
    const pt = toCoords(e);
    if (draft.kind === 'pen') {
      setDraft({ ...draft, points: [...draft.points, pt] });
    } else if (draft.kind === 'arrow' || draft.kind === 'rect' || draft.kind === 'ellipse') {
      setDraft({ ...draft, x2: pt.x, y2: pt.y });
    }
  };

  const onPointerUp = () => {
    if (draft) {
      if (draft.kind === 'pen') {
        if (draft.points.length >= 2) setShapes((prev) => [...prev, draft]);
      } else if (draft.kind === 'arrow' || draft.kind === 'rect' || draft.kind === 'ellipse') {
        const dist = Math.hypot(draft.x2 - draft.x1, draft.y2 - draft.y1);
        if (dist >= 8) setShapes((prev) => [...prev, draft]);
      }
    }
    startRef.current = null;
    setDraft(null);
  };

  const downloadPng = () => {
    if (!canvasRef.current || !file) return;
    canvasRef.current.toBlob((blob) => {
      if (blob) {
        const base = file.name.replace(/\.[^.]+$/, '');
        downloadBlob(blob, `${base}-annotated.png`);
      }
    }, 'image/png');
  };

  const copyPng = () => {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob(async (blob) => {
      if (!blob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedMsg(true);
        setTimeout(() => setCopiedMsg(false), 1500);
      } catch {
        // Fallback if clipboard image write is unsupported
        downloadPng();
      }
    }, 'image/png');
  };

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept="image/*"
          title="Загрузите фото или вставьте скриншот (Ctrl+V)"
          subtitle="Рисуйте стрелки, рамки, номера шагов и подписи прямо на изображении"
          onFiles={(fs) => fs[0] && loadImageBlob(fs[0])}
        />
      )}

      {file && imgEl && (
        <>
          <div className="p-3.5 sm:p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Tools */}
              <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md">
                {(
                  [
                    { id: 'arrow', label: 'Стрелка', icon: ArrowUpRight },
                    { id: 'rect', label: 'Рамка', icon: Square },
                    { id: 'ellipse', label: 'Овал', icon: Circle },
                    { id: 'pen', label: 'Маркер', icon: Pen },
                    { id: 'step', label: 'Шаг 1·2·3', icon: Hash },
                    { id: 'text', label: 'Текст', icon: Type },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTool(id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 min-h-[34px] text-xs font-medium rounded transition-colors ${
                      tool === id
                        ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tx(label)}</span>
                  </button>
                ))}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={shapes.length === 0}
                  onClick={() => setShapes((prev) => prev.slice(0, -1))}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs border border-zinc-200 dark:border-zinc-700 rounded-md disabled:opacity-40"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  {tx('Отменить')}
                </button>
                <button
                  type="button"
                  onClick={copyPng}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:border-zinc-900 dark:hover:border-zinc-300 rounded-md"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedMsg ? tx('В буфере!') : tx('Копировать')}
                </button>
                <button
                  type="button"
                  onClick={downloadPng}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[36px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
                >
                  <Download className="w-3.5 h-3.5" />
                  {tx('Скачать PNG')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setImgEl(null);
                    setShapes([]);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 min-h-[36px] text-xs text-zinc-500 border border-zinc-200 dark:border-zinc-700 rounded-md"
                  title={tx('Загрузить другое фото')}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Color, Stroke & Text Input */}
            <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    aria-label={`${tx('Цвет')} ${c}`}
                    className={`w-6 h-6 rounded-full border transition-transform ${
                      color === c
                        ? 'ring-2 ring-offset-2 ring-[#1D4ED8] dark:ring-[#3B82F6] dark:ring-offset-zinc-900 scale-110'
                        : 'border-zinc-300 dark:border-zinc-700'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>

              {(tool === 'arrow' || tool === 'rect' || tool === 'ellipse' || tool === 'pen') && (
                <label className="flex items-center gap-2 text-xs text-zinc-500">
                  <span>{tx('Толщина')}</span>
                  <input
                    type="range"
                    min={2}
                    max={12}
                    value={strokeWidth}
                    onChange={(e) => setStrokeWidth(Number(e.target.value))}
                    className="w-24 accent-[#1D4ED8] dark:accent-[#3B82F6]"
                  />
                </label>
              )}

              {tool === 'text' && (
                <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                  <span>{tx('Подпись:')}</span>
                  <input
                    type="text"
                    value={textValue}
                    onChange={(e) => setTextValue(e.target.value)}
                    placeholder={tx('Введите текст и кликните на фото')}
                    className="min-h-[34px] px-2.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md w-52"
                  />
                </label>
              )}

              {tool === 'step' && (
                <span className="text-xs text-zinc-500 tabular-nums">
                  {tx('Кликните на скриншот, чтобы поставить маркер №')}{nextStepNumber}
                </span>
              )}
            </div>
          </div>

          <div className="p-3 sm:p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex justify-center">
            <canvas
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              className="max-w-full max-h-[600px] object-contain cursor-crosshair touch-none rounded border border-zinc-200 dark:border-zinc-800"
            />
          </div>
        </>
      )}
    </div>
  );
};
