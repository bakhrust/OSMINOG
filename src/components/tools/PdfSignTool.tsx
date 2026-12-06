import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';
import { ChevronLeft, ChevronRight, Download, Eraser, PenTool, RotateCcw, Stamp, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob } from '../../utils/format';
import { useLang } from '../../utils/langContext';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface Placement {
  id: string;
  pageNum: number;
  xNorm: number; // center x [0..1]
  yNorm: number; // center y [0..1]
  widthNorm: number; // fraction of page width
  dataUrl: string;
  aspectRatio: number; // height / width
}

function trimTransparentCanvas(src: HTMLCanvasElement): string | null {
  const ctx = src.getContext('2d');
  if (!ctx) return null;
  const { width, height } = src;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;

  const pad = 8;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(width - sx, maxX - minX + 1 + pad * 2);
  const sh = Math.min(height - sy, maxY - minY + 1 + pad * 2);

  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  out.getContext('2d')!.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
  return out.toDataURL('image/png');
}

export const PdfSignTool: React.FC = () => {
  const { tx } = useLang();
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSizePx, setPageSizePx] = useState({ w: 600, h: 848 });

  const [stampTab, setStampTab] = useState<'draw' | 'upload'>('draw');
  const [penColor, setPenColor] = useState('#1E3A8A');
  const [penSize, setPenSize] = useState(3.5);
  const [activeStamp, setActiveStamp] = useState<{ dataUrl: string; aspectRatio: number } | null>(null);
  const [stampWidthNorm, setStampWidthNorm] = useState(0.24);
  const [removeWhiteBg, setRemoveWhiteBg] = useState(true);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pageCanvasRef = useRef<HTMLCanvasElement>(null);
  const signCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);

  const renderPage = async (pageNum: number) => {
    if (!pdfDocRef.current || !pageCanvasRef.current) return;
    const page = await pdfDocRef.current.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = pageCanvasRef.current;
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    setPageSizePx({ w: canvas.width, h: canvas.height });
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  };

  useEffect(() => {
    if (pdfDocRef.current && numPages > 0) {
      renderPage(currentPage);
    }
  }, [currentPage, numPages]);

  const handlePdfUpload = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    try {
      const buf = await f.arrayBuffer();
      const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
      pdfDocRef.current = doc;
      setPdfFile(f);
      setPdfBytes(buf);
      setNumPages(doc.numPages);
      setCurrentPage(1);
      setPlacements([]);
    } catch {
      setError('Не удалось открыть PDF. Проверьте, не защищён ли документ паролем.');
    }
  };

  const getSignCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = signCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onSignDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = signCanvasRef.current;
    if (!canvas) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getSignCoords(e);
    const ctx = canvas.getContext('2d')!;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const onSignMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !signCanvasRef.current) return;
    const pt = getSignCoords(e);
    const ctx = signCanvasRef.current.getContext('2d')!;
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const onSignUp = () => {
    if (!drawingRef.current || !signCanvasRef.current) return;
    drawingRef.current = false;
    const trimmedUrl = trimTransparentCanvas(signCanvasRef.current);
    if (!trimmedUrl) return;
    const img = new Image();
    img.onload = () => {
      setActiveStamp({ dataUrl: trimmedUrl, aspectRatio: img.height / Math.max(1, img.width) });
    };
    img.src = trimmedUrl;
  };

  const clearSignaturePad = () => {
    const canvas = signCanvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
    if (stampTab === 'draw') setActiveStamp(null);
  };

  const handleStampFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      if (removeWhiteBg) {
        const imgData = ctx.getImageData(0, 0, c.width, c.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) {
            d[i + 3] = 0;
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
      const url = c.toDataURL('image/png');
      setActiveStamp({ dataUrl: url, aspectRatio: c.height / Math.max(1, c.width) });
    };
    img.src = URL.createObjectURL(f);
    e.target.value = '';
  };

  const placeOnPage = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activeStamp) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xNorm = Math.min(0.92, Math.max(0.08, (e.clientX - rect.left) / rect.width));
    const yNorm = Math.min(0.94, Math.max(0.06, (e.clientY - rect.top) / rect.height));
    const newItem: Placement = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      pageNum: currentPage,
      xNorm,
      yNorm,
      widthNorm: stampWidthNorm,
      dataUrl: activeStamp.dataUrl,
      aspectRatio: activeStamp.aspectRatio,
    };
    setPlacements((prev) => [...prev, newItem]);
  };

  const saveSignedPdf = async () => {
    if (!pdfBytes || !pdfFile || placements.length === 0) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.load(pdfBytes);
      const pages = doc.getPages();
      const cache = new Map<string, Awaited<ReturnType<typeof doc.embedPng>>>();

      for (const item of placements) {
        const page = pages[item.pageNum - 1];
        if (!page) continue;
        let pngImg = cache.get(item.dataUrl);
        if (!pngImg) {
          const res = await fetch(item.dataUrl);
          const bytes = await res.arrayBuffer();
          pngImg = await doc.embedPng(bytes);
          cache.set(item.dataUrl, pngImg);
        }
        const { width: pw, height: ph } = page.getSize();
        const drawW = pw * item.widthNorm;
        const drawH = drawW * item.aspectRatio;
        const drawX = item.xNorm * pw - drawW / 2;
        const drawY = ph - item.yNorm * ph - drawH / 2;
        page.drawImage(pngImg, { x: drawX, y: drawY, width: drawW, height: drawH });
      }

      const outBytes = await doc.save();
      const base = pdfFile.name.replace(/\.[^.]+$/, '');
      downloadBlob(new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }), `${base}-signed.pdf`);
    } finally {
      setBusy(false);
    }
  };

  const currentPlacements = placements.filter((p) => p.pageNum === currentPage);

  return (
    <div className="space-y-4">
      {!pdfFile && (
        <DropZone
          accept=".pdf,application/pdf"
          title="Загрузите PDF для подписи или печати"
          subtitle="Нарисуйте роспись пальцем/мышкой или загрузите скан печати, затем кликните по нужному месту на странице"
          onFiles={handlePdfUpload}
        />
      )}

      {error && (
        <div className="p-3.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50 dark:bg-red-950/20">
          {tx(error)}
        </div>
      )}

      {pdfFile && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left panel: Signature / Stamp Studio */}
          <div className="lg:col-span-4 space-y-3 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E]">
            <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-md">
              <button
                type="button"
                onClick={() => setStampTab('draw')}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[34px] text-xs font-medium rounded ${
                  stampTab === 'draw'
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                {tx('Нарисовать')}
              </button>
              <button
                type="button"
                onClick={() => setStampTab('upload')}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[34px] text-xs font-medium rounded ${
                  stampTab === 'upload'
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Stamp className="w-3.5 h-3.5" />
                {tx('Печать / PNG')}
              </button>
            </div>

            {stampTab === 'draw' ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {[
                      { c: '#1E3A8A', label: 'Синяя' },
                      { c: '#09090B', label: 'Чёрная' },
                      { c: '#991B1B', label: 'Бордовая' },
                    ].map((ink) => (
                      <button
                        key={ink.c}
                        type="button"
                        title={tx(ink.label)}
                        onClick={() => setPenColor(ink.c)}
                        className={`w-6 h-6 rounded-full border-2 ${
                          penColor === ink.c ? 'border-[#1D4ED8] dark:border-[#3B82F6] scale-110' : 'border-zinc-300 dark:border-zinc-700'
                        }`}
                        style={{ backgroundColor: ink.c }}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={clearSignaturePad}
                    className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    {tx('Очистить')}
                  </button>
                </div>

                <canvas
                  ref={signCanvasRef}
                  width={360}
                  height={160}
                  onPointerDown={onSignDown}
                  onPointerMove={onSignMove}
                  onPointerUp={onSignUp}
                  className="w-full h-36 rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 bg-white touch-none cursor-crosshair"
                />

                <label className="flex items-center justify-between gap-3 text-xs text-zinc-500">
                  <span>{tx('Толщина пера')}</span>
                  <input
                    type="range"
                    min={1.5}
                    max={7}
                    step={0.5}
                    value={penSize}
                    onChange={(e) => setPenSize(Number(e.target.value))}
                    className="w-32 accent-[#1D4ED8] dark:accent-[#3B82F6]"
                  />
                </label>
              </div>
            ) : (
              <div className="space-y-3">
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleStampFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className="w-full min-h-[44px] px-3 text-xs font-medium border border-dashed border-zinc-300 dark:border-zinc-700 rounded-md hover:border-zinc-900 dark:hover:border-zinc-300"
                >
                  {tx('Выбрать фото подписи или печати')}
                </button>
                <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={removeWhiteBg}
                    onChange={(e) => setRemoveWhiteBg(e.target.checked)}
                    className="accent-[#1D4ED8] dark:accent-[#3B82F6]"
                  />
                  <span>{tx('Убирать белый фон при загрузке')}</span>
                </label>
                {activeStamp && (
                  <div className="p-2 rounded checker-bg border border-zinc-200 dark:border-zinc-700 flex justify-center">
                    <img src={activeStamp.dataUrl} alt={tx('Подпись')} className="max-h-24 object-contain" />
                  </div>
                )}
              </div>
            )}

            <label className="flex items-center justify-between gap-3 text-xs text-zinc-500 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <span>{tx('Размер на листе')}</span>
              <input
                type="range"
                min={0.1}
                max={0.5}
                step={0.02}
                value={stampWidthNorm}
                onChange={(e) => setStampWidthNorm(Number(e.target.value))}
                className="w-32 accent-[#1D4ED8] dark:accent-[#3B82F6]"
              />
            </label>

            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {activeStamp
                  ? tx('Кликните в любое место на странице PDF справа, чтобы поставить подпись.')
                  : tx('Сначала нарисуйте подпись или загрузите печать выше.')}
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy || placements.length === 0}
                  onClick={saveSignedPdf}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 min-h-[40px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 disabled:opacity-45 rounded-md"
                >
                  <Download className="w-4 h-4" />
                  {busy ? tx('Сохранение...') : `${tx('Скачать PDF')} (${placements.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPdfFile(null);
                    setPdfBytes(null);
                    setPlacements([]);
                  }}
                  className="inline-flex items-center justify-center px-3 min-h-[40px] text-xs border border-zinc-200 dark:border-zinc-700 rounded-md"
                  title={tx('Сменить PDF')}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Right panel: PDF Page Interactive Preview */}
          <div className="lg:col-span-8 space-y-3">
            <div className="px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center border border-zinc-200 dark:border-zinc-700 rounded disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono tabular-nums">
                  {tx('Страница')} {currentPage} {tx('из')} {numPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= numPages}
                  onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                  className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center border border-zinc-200 dark:border-zinc-700 rounded disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {currentPlacements.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setPlacements((prev) => prev.filter((p) => p.pageNum !== currentPage))
                  }
                  className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {tx('Убрать подписи со стр.')} {currentPage}
                </button>
              )}
            </div>

            <div className="p-3 sm:p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950 flex justify-center overflow-auto">
              <div
                onClick={placeOnPage}
                className={`relative inline-block shadow-sm border border-zinc-300 dark:border-zinc-800 ${
                  activeStamp ? 'cursor-crosshair' : 'cursor-default'
                }`}
                style={{ maxWidth: '100%' }}
              >
                <canvas
                  ref={pageCanvasRef}
                  className="block max-w-full h-auto"
                  style={{ aspectRatio: `${pageSizePx.w} / ${pageSizePx.h}` }}
                />

                {currentPlacements.map((item) => (
                  <div
                    key={item.id}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      setPlacements((prev) => prev.filter((x) => x.id !== item.id));
                    }}
                    title={tx('Нажмите, чтобы удалить')}
                    className="absolute -translate-x-1/2 -translate-y-1/2 group border border-dashed border-transparent hover:border-rose-500 rounded cursor-pointer"
                    style={{
                      left: `${item.xNorm * 100}%`,
                      top: `${item.yNorm * 100}%`,
                      width: `${item.widthNorm * 100}%`,
                    }}
                  >
                    <img src={item.dataUrl} alt={tx('Размещённая подпись')} className="w-full h-auto block" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
