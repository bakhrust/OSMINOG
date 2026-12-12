import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';
import { Download, FileText, Minimize2, RotateCcw, SplitSquareHorizontal } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes, formatSavingPercent } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { useToolPreset } from '../../utils/useToolPreset';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type PresetId = 'strong' | 'balanced' | 'quality';

const PRESETS: Record<PresetId, { label: string; desc: string; scale: number; quality: number }> = {
  strong: { label: 'Сильное сжатие', desc: 'Минимальный вес для почты и порталов', scale: 1.05, quality: 0.45 },
  balanced: { label: 'Оптимально', desc: 'Чёткий текст и заметная экономия', scale: 1.4, quality: 0.65 },
  quality: { label: 'Высокое качество', desc: 'Для печати и презентаций', scale: 1.85, quality: 0.82 },
};

export const PdfCompressTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [savedPreset, setSavedPreset] = useToolPreset<{
    preset: PresetId;
    jpegQuality: number;
    renderScale: number;
  }>('pdf_compress', {
    preset: 'balanced',
    jpegQuality: 0.65,
    renderScale: 1.4,
  });
  const { preset, jpegQuality, renderScale } = savedPreset;
  const setJpegQuality = (q: number) => setSavedPreset((prev) => ({ ...prev, jpegQuality: q }));
  const setRenderScale = (s: number) => setSavedPreset((prev) => ({ ...prev, renderScale: s }));
  const [progress, setProgress] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [busy, setBusy] = useState(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);
  const [splitPos, setSplitPos] = useState(50);
  const [error, setError] = useState('');
  const previewUrlsRef = useRef<{ before: string | null; after: string | null }>({
    before: null,
    after: null,
  });

  const revokePreviews = () => {
    if (previewUrlsRef.current.before) URL.revokeObjectURL(previewUrlsRef.current.before);
    if (previewUrlsRef.current.after) URL.revokeObjectURL(previewUrlsRef.current.after);
    previewUrlsRef.current = { before: null, after: null };
    setBeforeUrl(null);
    setAfterUrl(null);
  };

  useEffect(() => {
    return () => {
      if (previewUrlsRef.current.before) URL.revokeObjectURL(previewUrlsRef.current.before);
      if (previewUrlsRef.current.after) URL.revokeObjectURL(previewUrlsRef.current.after);
    };
  }, []);

  const applyPreset = (id: PresetId) => {
    setSavedPreset({
      preset: id,
      renderScale: PRESETS[id].scale,
      jpegQuality: PRESETS[id].quality,
    });
    setResultBlob(null);
  };

  const compressPdf = async (f: File, scaleVal: number, qualityVal: number) => {
    setBusy(true);
    setError('');
    setProgress(0);
    setResultBlob(null);
    revokePreviews();
    try {
      const data = new Uint8Array(await f.arrayBuffer());
      const srcDoc = await pdfjsLib.getDocument({ data }).promise;
      setTotalPages(srcDoc.numPages);

      const outDoc = await PDFDocument.create();
      let nextBeforeUrl: string | null = null;
      let nextAfterUrl: string | null = null;

      for (let p = 1; p <= srcDoc.numPages; p += 1) {
        const page = await srcDoc.getPage(p);
        const baseViewport = page.getViewport({ scale: 1 });
        const renderViewport = page.getViewport({ scale: scaleVal });

        if (p === 1) {
          const origViewport = page.getViewport({ scale: Math.max(1.8, scaleVal) });
          const origCanvas = document.createElement('canvas');
          origCanvas.width = Math.max(1, Math.ceil(origViewport.width));
          origCanvas.height = Math.max(1, Math.ceil(origViewport.height));
          const origCtx = origCanvas.getContext('2d');
          if (origCtx) {
            origCtx.fillStyle = '#FFFFFF';
            origCtx.fillRect(0, 0, origCanvas.width, origCanvas.height);
            await page.render({ canvasContext: origCtx, viewport: origViewport, canvas: origCanvas }).promise;
            const pngBlob = await new Promise<Blob | null>((res) => origCanvas.toBlob(res, 'image/png'));
            if (pngBlob) nextBeforeUrl = URL.createObjectURL(pngBlob);
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.ceil(renderViewport.width));
        canvas.height = Math.max(1, Math.ceil(renderViewport.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: renderViewport, canvas }).promise;

        const jpgBlob = await new Promise<Blob | null>((res) =>
          canvas.toBlob(res, 'image/jpeg', qualityVal)
        );
        if (!jpgBlob) continue;

        if (p === 1) {
          nextAfterUrl = URL.createObjectURL(jpgBlob);
        }

        const jpgBytes = await jpgBlob.arrayBuffer();
        const embedded = await outDoc.embedJpg(jpgBytes);
        const outPage = outDoc.addPage([baseViewport.width, baseViewport.height]);
        outPage.drawImage(embedded, {
          x: 0,
          y: 0,
          width: baseViewport.width,
          height: baseViewport.height,
        });
        setProgress(p);
      }

      const outBytes = await outDoc.save({ useObjectStreams: true });
      const blob = new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' });
      previewUrlsRef.current = { before: nextBeforeUrl, after: nextAfterUrl };
      setBeforeUrl(nextBeforeUrl);
      setAfterUrl(nextAfterUrl);
      setResultBlob(blob);
    } catch {
      setError('Не удалось сжать PDF. Возможно, документ защищён паролем или повреждён.');
    } finally {
      setBusy(false);
    }
  };

  const handleFile = (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setFile(f);
    setResultBlob(null);
    setTotalPages(0);
    compressPdf(f, renderScale, jpegQuality);
  };

  const downloadOut = () => {
    if (!file || !resultBlob) return;
    const base = file.name.replace(/\.[^.]+$/, '');
    downloadBlob(resultBlob, `${base}-compressed.pdf`);
  };

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept=".pdf,application/pdf"
          title="Загрузите PDF для уменьшения размера"
          subtitle="Помогает ужать тяжёлые сканы и презентации под лимиты почты, налоговой и Госуслуг"
          onFiles={handleFile}
        />
      )}

      {error && (
        <div className="p-3.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50 dark:bg-red-950/20">
          {tx(error)}
        </div>
      )}

      {file && (
        <>
          <div className="p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-5 h-5 text-rose-500 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                    {file.name}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {tx('Исходный вес:')} {formatBytes(file.size)}
                    {totalPages > 0 ? ` · ${tx('Страниц:')} ${totalPages}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => compressPdf(file, renderScale, jpegQuality)}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] text-xs font-medium border border-zinc-300 dark:border-zinc-700 hover:border-zinc-950 dark:hover:border-zinc-300 rounded-md disabled:opacity-50"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  {busy ? `${tx('Сжатие')} ${progress}/${totalPages || '?'}` : tx('Пересжать')}
                </button>

                {resultBlob && (
                  <button
                    type="button"
                    onClick={downloadOut}
                    className="inline-flex items-center gap-2 px-4 min-h-[38px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
                  >
                    <Download className="w-4 h-4" />
                    {tx('Скачать PDF')}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    revokePreviews();
                    setFile(null);
                    setResultBlob(null);
                    setError('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {tx('Другой PDF')}
                </button>
              </div>
            </div>

            {/* Presets */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(Object.keys(PRESETS) as PresetId[]).map((id) => {
                const p = PRESETS[id];
                const active = preset === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={busy}
                    onClick={() => applyPreset(id)}
                    className={`text-left p-3 rounded-lg border transition-colors ${
                      active
                        ? 'border-zinc-950 dark:border-zinc-200 bg-zinc-50 dark:bg-zinc-900'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600'
                    }`}
                  >
                    <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">{tx(p.label)}</p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{tx(p.desc)}</p>
                  </button>
                );
              })}
            </div>

            {/* Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <label className="space-y-1.5 block text-xs text-zinc-600 dark:text-zinc-400">
                <span className="flex justify-between tabular-nums">
                  <span>{tx('Качество изображений')}</span>
                  <span className="font-mono">{Math.round(jpegQuality * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0.25}
                  max={0.95}
                  step={0.05}
                  value={jpegQuality}
                  onChange={(e) => {
                    setJpegQuality(Number(e.target.value));
                    setResultBlob(null);
                  }}
                  className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
              </label>

              <label className="space-y-1.5 block text-xs text-zinc-600 dark:text-zinc-400">
                <span className="flex justify-between tabular-nums">
                  <span>{tx('Чёткость (масштаб рендера)')}</span>
                  <span className="font-mono">{renderScale.toFixed(2)}×</span>
                </span>
                <input
                  type="range"
                  min={0.75}
                  max={2.25}
                  step={0.15}
                  value={renderScale}
                  onChange={(e) => {
                    setRenderScale(Number(e.target.value));
                    setResultBlob(null);
                  }}
                  className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
                />
              </label>
            </div>
          </div>

          {resultBlob && (
            <>
              <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-6 text-xs tabular-nums">
                  <div>
                    <span className="text-zinc-500 block">{tx('Было')}</span>
                    <span className="font-mono font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                      {formatBytes(file.size)}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">{tx('Стало')}</span>
                    <span className="font-mono font-semibold text-sm text-emerald-600 dark:text-emerald-400">
                      {formatBytes(resultBlob.size)}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">{tx('Изменение')}</span>
                    <span className="font-mono font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                      {formatSavingPercent(file.size, resultBlob.size)}
                    </span>
                  </div>
                </div>

                {resultBlob.size >= file.size ? (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    {tx('Файл уже хорошо сжат (внутри в основном векторный текст). Попробуйте «Сильное сжатие».')}
                  </p>
                ) : (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    {tx('Готово! Итоговый PDF меньше исходного на')} {formatBytes(file.size - resultBlob.size)}.
                  </p>
                )}
              </div>

              {beforeUrl && afterUrl && (
                <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      <SplitSquareHorizontal className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#B8F25C]" />
                      {tx('Сравнение До / После')}
                    </span>
                    <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                      {tx('Страница 1 · Перетаскивайте ползунок')}
                    </span>
                  </div>

                  <div className="relative w-full h-72 sm:h-80 rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white select-none">
                    <img
                      src={afterUrl}
                      alt={tx('После сжатия')}
                      className="absolute inset-0 w-full h-full object-contain"
                    />
                    <div
                      className="absolute inset-0 overflow-hidden"
                      style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                    >
                      <img
                        src={beforeUrl}
                        alt={tx('Оригинал')}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-[#1D4ED8] dark:bg-[#B8F25C]"
                      style={{ left: `${splitPos}%` }}
                    />
                    <div className="absolute bottom-2 left-2 px-2 py-0.5 text-[11px] font-medium bg-black/75 text-white rounded">
                      {tx('Оригинал')}
                    </div>
                    <div className="absolute bottom-2 right-2 px-2 py-0.5 text-[11px] font-medium bg-black/75 text-white rounded">
                      {tx('Сжато')}
                    </div>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={splitPos}
                    onChange={(e) => setSplitPos(Number(e.target.value))}
                    aria-label={tx('Ползунок сравнения')}
                    className="w-full accent-[#1D4ED8] dark:accent-[#B8F25C] cursor-pointer"
                  />
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};
