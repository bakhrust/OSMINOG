import React, { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Download, Grid3X3, RotateCcw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface SliceItem {
  index: number;
  row: number;
  col: number;
  url: string;
  blob: Blob;
  width: number;
  height: number;
}

export const ImageSplitTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [cols, setCols] = useState(3);
  const [rows, setRows] = useState(1);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg'>('image/png');
  const [slices, setSlices] = useState<SliceItem[]>([]);
  const [busy, setBusy] = useState(false);

  const handleFile = (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      setFile(f);
      setImgEl(img);
    };
    img.src = URL.createObjectURL(f);
  };

  useEffect(() => {
    if (!imgEl) return;
    let cancelled = false;
    setBusy(true);

    const run = async () => {
      const tileW = Math.floor(imgEl.naturalWidth / cols);
      const tileH = Math.floor(imgEl.naturalHeight / rows);
      const out: SliceItem[] = [];
      let idx = 1;

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const sx = c * tileW;
          const sy = r * tileH;
          const sw = c === cols - 1 ? imgEl.naturalWidth - sx : tileW;
          const sh = r === rows - 1 ? imgEl.naturalHeight - sy : tileH;

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, sw);
          canvas.height = Math.max(1, sh);
          const ctx = canvas.getContext('2d')!;
          if (format === 'image/jpeg') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, sw, sh);

          const blob = await new Promise<Blob>((res) =>
            canvas.toBlob((b) => res(b!), format, 0.92)
          );
          if (cancelled) return;
          out.push({
            index: idx,
            row: r + 1,
            col: c + 1,
            url: URL.createObjectURL(blob),
            blob,
            width: sw,
            height: sh,
          });
          idx += 1;
        }
      }
      if (!cancelled) {
        setSlices(out);
        setBusy(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [imgEl, cols, rows, format]);

  const ext = format === 'image/jpeg' ? 'jpg' : 'png';

  const downloadZip = async () => {
    if (!file || slices.length === 0) return;
    const zip = new JSZip();
    slices.forEach((s) => {
      zip.file(`slide-${String(s.index).padStart(2, '0')}_r${s.row}c${s.col}.${ext}`, s.blob);
    });
    const out = await zip.generateAsync({ type: 'blob' });
    const base = file.name.replace(/\.[^.]+$/, '');
    downloadBlob(out, `${base}-split-${cols}x${rows}.zip`);
  };

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept="image/*"
          title="Загрузите фото или панораму для нарезки"
          subtitle="Разрежем картинку на ровную карусель слайдов для Telegram/Instagram или сетку 3×3"
          onFiles={handleFile}
        />
      )}

      {file && imgEl && (
        <>
          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs">
                <Grid3X3 className="w-4 h-4 text-sky-500" />
                <span className="font-semibold text-zinc-950 dark:text-zinc-50 truncate max-w-[220px]">
                  {file.name}
                </span>
                <span className="font-mono text-zinc-500 tabular-nums">
                  {imgEl.naturalWidth}×{imgEl.naturalHeight} px → {cols * rows} {tx('фрагм.')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'image/png' | 'image/jpeg')}
                  className="min-h-[38px] px-2.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                >
                  <option value="image/png">PNG</option>
                  <option value="image/jpeg">JPEG</option>
                </select>

                <button
                  type="button"
                  disabled={busy || slices.length === 0}
                  onClick={downloadZip}
                  className="inline-flex items-center gap-2 px-4 min-h-[38px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md disabled:opacity-40"
                >
                  <Download className="w-4 h-4" />
                  {tx('Скачать все в ZIP')}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setImgEl(null);
                    setSlices([]);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {tx('Другое фото')}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { label: 'Карусель 1×3', c: 3, r: 1 },
                { label: 'Карусель 1×5', c: 5, r: 1 },
                { label: 'Сетка 2×2', c: 2, r: 2 },
                { label: 'Сетка 3×3', c: 3, r: 3 },
                { label: 'Лента 3×1 (верт.)', c: 1, r: 3 },
              ].map((p) => {
                const active = cols === p.c && rows === p.r;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setCols(p.c);
                      setRows(p.r);
                    }}
                    className={`px-3 min-h-[34px] text-xs font-medium rounded-md border transition-colors ${
                      active
                        ? 'bg-zinc-950 text-white border-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100'
                        : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400'
                    }`}
                  >
                    {tx(p.label)}
                  </button>
                );
              })}

              <div className="flex items-center gap-2 ml-auto text-xs text-zinc-500">
                <label className="inline-flex items-center gap-1.5">
                  <span>{tx('Столбцы:')}</span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={cols}
                    onChange={(e) => setCols(Math.min(8, Math.max(1, Number(e.target.value) || 1)))}
                    className="w-14 min-h-[34px] px-2 text-center font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <span>{tx('Строки:')}</span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={rows}
                    onChange={(e) => setRows(Math.min(8, Math.max(1, Number(e.target.value) || 1)))}
                    className="w-14 min-h-[34px] px-2 text-center font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Interactive Cut Preview Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-2">
              <p className="text-xs font-medium text-zinc-500">{tx('Схема разреза')}</p>
              <div className="relative inline-block w-full overflow-hidden rounded border border-zinc-200 dark:border-zinc-800">
                <img src={imgEl.src} alt={tx('Схема')} className="w-full h-auto block" />
                <div
                  className="absolute inset-0 grid pointer-events-none"
                  style={{
                    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: cols * rows }).map((_, i) => (
                    <div
                      key={i}
                      className="border border-dashed border-white/90 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.35)] flex items-center justify-center"
                    >
                      <span className="px-1.5 py-0.5 rounded bg-black/65 text-white font-mono text-[11px] font-bold">
                        {i + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {slices.map((s) => (
                <div
                  key={s.index}
                  className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-2"
                >
                  <div className="aspect-square bg-zinc-100 dark:bg-zinc-900 rounded overflow-hidden flex items-center justify-center">
                    <img src={s.url} alt={`${tx('Слайд')} ${s.index}`} className="max-w-full max-h-full object-contain" />
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[11px]">
                    <span className="font-mono text-zinc-500 tabular-nums">
                      #{s.index} · {formatBytes(s.blob.size)}
                    </span>
                    <button
                      type="button"
                      onClick={() => downloadBlob(s.blob, `slide-${s.index}.${ext}`)}
                      className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 hover:border-zinc-950 dark:hover:border-zinc-300 font-medium"
                    >
                      .{ext}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
