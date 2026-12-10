import React, { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Images,
  Loader2,
  Presentation,
  RotateCcw,
} from 'lucide-react';
import { DropZone } from '../DropZone';
import { CopyButton } from '../CopyButton';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface SlideRun {
  text: string;
  bold: boolean;
  fontSizePt: number;
  colorHex: string;
}

interface SlideParagraph {
  align: 'left' | 'center' | 'right';
  runs: SlideRun[];
}

interface SlideBox {
  kind: 'text' | 'image';
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  fillHex?: string;
  paragraphs?: SlideParagraph[];
  imageUrl?: string;
}

interface ParsedSlide {
  index: number;
  boxes: SlideBox[];
  plainText: string;
  notes: string;
  bgHex: string;
}

function getLocalTag(el: Element): string {
  return (el.localName || el.tagName.split(':').pop() || '').toLowerCase();
}

function findDescendants(root: Element | Document, localName: string): Element[] {
  const out: Element[] = [];
  const all = root.getElementsByTagName('*');
  const target = localName.toLowerCase();
  for (let i = 0; i < all.length; i++) {
    if (getLocalTag(all[i]) === target) out.push(all[i]);
  }
  return out;
}

function findFirstDescendant(root: Element | Document, localName: string): Element | null {
  const all = root.getElementsByTagName('*');
  const target = localName.toLowerCase();
  for (let i = 0; i < all.length; i++) {
    if (getLocalTag(all[i]) === target) return all[i];
  }
  return null;
}

function resolveZipRelativePath(baseDir: string, target: string): string {
  const clean = target.replace(/^\/+/, '');
  const parts = (baseDir ? `${baseDir}/${clean}` : clean).split('/');
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') stack.pop();
    else stack.push(part);
  }
  return stack.join('/');
}

function getMimeFromExt(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'svg') return 'image/svg+xml';
  return 'application/octet-stream';
}

function extractColorFromFill(el: Element | null): string | undefined {
  if (!el) return undefined;
  const srgb = findFirstDescendant(el, 'srgbClr');
  const val = srgb?.getAttribute('val');
  if (val && /^[0-9a-fA-F]{6}$/.test(val)) {
    return `#${val}`;
  }
  return undefined;
}

export const PptxViewerTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [slides, setSlides] = useState<ParsedSlide[]>([]);
  const [slideDims, setSlideDims] = useState<{ w: number; h: number }>({ w: 1280, h: 720 });
  const [activeIdx, setActiveIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState<'' | 'pdf' | 'zip' | 'png'>('');
  const [error, setError] = useState('');
  const [createdUrls, setCreatedUrls] = useState<string[]>([]);

  useEffect(() => {
    return () => {
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [createdUrls]);

  const resetAll = () => {
    createdUrls.forEach((u) => URL.revokeObjectURL(u));
    setCreatedUrls([]);
    setFile(null);
    setSlides([]);
    setActiveIdx(0);
    setError('');
  };

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setBusy(true);
    setError('');
    createdUrls.forEach((u) => URL.revokeObjectURL(u));
    const objectUrls: string[] = [];

    try {
      const zip = await JSZip.loadAsync(await f.arrayBuffer());
      const parser = new DOMParser();

      let slideWidthEmu = 9144000;
      let slideHeightEmu = 5143500;
      const presEntry = zip.file('ppt/presentation.xml');
      if (presEntry) {
        const presXml = parser.parseFromString(await presEntry.async('text'), 'application/xml');
        const sldSz = findFirstDescendant(presXml, 'sldSz');
        const cx = Number(sldSz?.getAttribute('cx'));
        const cy = Number(sldSz?.getAttribute('cy'));
        if (cx > 0 && cy > 0) {
          slideWidthEmu = cx;
          slideHeightEmu = cy;
        }
      }

      const ratio = slideHeightEmu / slideWidthEmu;
      const renderW = 1280;
      const renderH = Math.max(480, Math.round(renderW * ratio));
      setSlideDims({ w: renderW, h: renderH });

      const slidePaths = Object.keys(zip.files)
        .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
        .sort((a, b) => {
          const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
          const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
          return na - nb;
        });

      if (slidePaths.length === 0) {
        throw new Error('NO_SLIDES');
      }

      const mediaUrlCache = new Map<string, string>();
      const getMediaUrl = async (zipPath: string): Promise<string | undefined> => {
        if (mediaUrlCache.has(zipPath)) return mediaUrlCache.get(zipPath);
        const entry = zip.file(zipPath);
        if (!entry) return undefined;
        const buf = await entry.async('arraybuffer');
        const blob = new Blob([buf], { type: getMimeFromExt(zipPath) });
        const url = URL.createObjectURL(blob);
        objectUrls.push(url);
        mediaUrlCache.set(zipPath, url);
        return url;
      };

      const parsedSlides: ParsedSlide[] = [];

      for (let i = 0; i < slidePaths.length; i++) {
        const slidePath = slidePaths[i];
        const xmlText = await zip.file(slidePath)!.async('text');
        const doc = parser.parseFromString(xmlText, 'application/xml');

        const slideFileName = slidePath.split('/').pop() || '';
        const relsPath = `ppt/slides/_rels/${slideFileName}.rels`;
        const relMap = new Map<string, string>();
        let notesPath = '';

        const relsEntry = zip.file(relsPath);
        if (relsEntry) {
          const relsDoc = parser.parseFromString(await relsEntry.async('text'), 'application/xml');
          for (const rel of findDescendants(relsDoc, 'Relationship')) {
            const id = rel.getAttribute('Id') || '';
            const target = rel.getAttribute('Target') || '';
            const type = rel.getAttribute('Type') || '';
            if (id && target) {
              const resolved = resolveZipRelativePath('ppt/slides', target);
              relMap.set(id, resolved);
              if (type.includes('notesSlide')) {
                notesPath = resolved;
              }
            }
          }
        }

        let notesText = '';
        if (notesPath && zip.file(notesPath)) {
          const notesDoc = parser.parseFromString(await zip.file(notesPath)!.async('text'), 'application/xml');
          const parts: string[] = [];
          for (const p of findDescendants(notesDoc, 'p')) {
            const line = findDescendants(p, 't')
              .map((t) => t.textContent || '')
              .join('')
              .trim();
            if (line && !/^\d+$/.test(line)) parts.push(line);
          }
          notesText = parts.join('\n');
        }

        let bgHex = '#FFFFFF';
        const bgEl = findFirstDescendant(doc, 'bg');
        if (bgEl) {
          const bgFill = extractColorFromFill(bgEl);
          if (bgFill) bgHex = bgFill;
        }

        const spTree = findFirstDescendant(doc, 'spTree');
        const boxes: SlideBox[] = [];
        const slideLines: string[] = [];

        if (spTree) {
          const children = Array.from(spTree.children);
          for (const child of children) {
            const tag = getLocalTag(child);
            const xfrm = findFirstDescendant(child, 'xfrm');
            const off = xfrm ? findFirstDescendant(xfrm, 'off') : null;
            const ext = xfrm ? findFirstDescendant(xfrm, 'ext') : null;
            const x = Number(off?.getAttribute('x') || 0);
            const y = Number(off?.getAttribute('y') || 0);
            const cx = Number(ext?.getAttribute('cx') || 0);
            const cy = Number(ext?.getAttribute('cy') || 0);

            const xPct = Math.max(0, Math.min(96, (x / slideWidthEmu) * 100));
            const yPct = Math.max(0, Math.min(96, (y / slideHeightEmu) * 100));
            const wPct = cx > 0 ? Math.min(100 - xPct, (cx / slideWidthEmu) * 100) : 84;
            const hPct = cy > 0 ? Math.min(100 - yPct, (cy / slideHeightEmu) * 100) : 18;

            if (tag === 'pic') {
              const blip = findFirstDescendant(child, 'blip');
              const embedId = blip?.getAttribute('r:embed') || blip?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed') || '';
              const mediaPath = embedId ? relMap.get(embedId) : undefined;
              if (mediaPath) {
                const url = await getMediaUrl(mediaPath);
                if (url) {
                  boxes.push({
                    kind: 'image',
                    xPct,
                    yPct,
                    wPct,
                    hPct,
                    imageUrl: url,
                  });
                }
              }
            } else if (tag === 'sp') {
              const spPr = findFirstDescendant(child, 'spPr');
              const fillHex = spPr ? extractColorFromFill(findFirstDescendant(spPr, 'solidFill')) : undefined;
              const txBody = findFirstDescendant(child, 'txBody');
              const paragraphs: SlideParagraph[] = [];

              if (txBody) {
                for (const pEl of findDescendants(txBody, 'p')) {
                  const pPr = findFirstDescendant(pEl, 'pPr');
                  const algn = pPr?.getAttribute('algn');
                  const align: 'left' | 'center' | 'right' =
                    algn === 'ctr' ? 'center' : algn === 'r' ? 'right' : 'left';
                  const runs: SlideRun[] = [];
                  for (const rEl of findDescendants(pEl, 'r')) {
                    const tEl = findFirstDescendant(rEl, 't');
                    const text = tEl?.textContent || '';
                    if (!text) continue;
                    const rPr = findFirstDescendant(rEl, 'rPr');
                    const szRaw = Number(rPr?.getAttribute('sz') || 1800);
                    const fontSizePt = Math.max(10, Math.min(64, Math.round(szRaw / 100)));
                    const bold = rPr?.getAttribute('b') === '1';
                    const colorHex =
                      extractColorFromFill(rPr ? findFirstDescendant(rPr, 'solidFill') : null) || '#18181B';
                    runs.push({ text, bold, fontSizePt, colorHex });
                  }
                  const lineText = runs.map((r) => r.text).join('').trim();
                  if (lineText) {
                    paragraphs.push({ align, runs });
                    slideLines.push(lineText);
                  }
                }
              }

              if (paragraphs.length > 0 || fillHex) {
                boxes.push({
                  kind: 'text',
                  xPct: cx > 0 ? xPct : 8,
                  yPct: cy > 0 ? yPct : 10 + boxes.length * 16,
                  wPct: cx > 0 ? wPct : 84,
                  hPct: cy > 0 ? hPct : 20,
                  fillHex,
                  paragraphs,
                });
              }
            } else {
              // Fallback text inside group/table shapes
              const texts = findDescendants(child, 't')
                .map((t) => t.textContent || '')
                .join(' ')
                .trim();
              if (texts) {
                slideLines.push(texts);
                boxes.push({
                  kind: 'text',
                  xPct: cx > 0 ? xPct : 8,
                  yPct: cy > 0 ? yPct : 12 + boxes.length * 14,
                  wPct: cx > 0 ? wPct : 84,
                  hPct: cy > 0 ? hPct : 18,
                  paragraphs: [
                    {
                      align: 'left',
                      runs: [{ text: texts, bold: false, fontSizePt: 16, colorHex: '#18181B' }],
                    },
                  ],
                });
              }
            }
          }
        }

        parsedSlides.push({
          index: i + 1,
          boxes,
          plainText: slideLines.join('\n'),
          notes: notesText,
          bgHex,
        });
      }

      setCreatedUrls(objectUrls);
      setFile(f);
      setSlides(parsedSlides);
      setActiveIdx(0);
    } catch {
      objectUrls.forEach((u) => URL.revokeObjectURL(u));
      setError('Не удалось открыть .pptx файл. Убедитесь, что это неповреждённая презентация PowerPoint (.pptx).');
    } finally {
      setBusy(false);
    }
  };

  const renderSlideToCanvas = async (slide: ParsedSlide): Promise<HTMLCanvasElement> => {
    const canvas = document.createElement('canvas');
    canvas.width = slideDims.w;
    canvas.height = slideDims.h;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = slide.bgHex || '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (const box of slide.boxes) {
      const bx = (box.xPct / 100) * canvas.width;
      const by = (box.yPct / 100) * canvas.height;
      const bw = (box.wPct / 100) * canvas.width;
      const bh = (box.hPct / 100) * canvas.height;

      if (box.kind === 'image' && box.imageUrl) {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            ctx.drawImage(img, bx, by, bw, bh);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = box.imageUrl!;
        });
      } else if (box.kind === 'text') {
        if (box.fillHex) {
          ctx.fillStyle = box.fillHex;
          ctx.fillRect(bx, by, bw, bh);
        }
        let curY = by + 18;
        for (const para of box.paragraphs || []) {
          const fullText = para.runs.map((r) => r.text).join('');
          const first = para.runs[0] || { fontSizePt: 18, bold: false, colorHex: '#18181B' };
          const pxSize = Math.round(first.fontSizePt * 1.45);
          ctx.font = `${first.bold ? '700' : '400'} ${pxSize}px system-ui, -apple-system, sans-serif`;
          ctx.fillStyle = first.colorHex || '#18181B';
          ctx.textAlign = para.align;
          const drawX =
            para.align === 'center' ? bx + bw / 2 : para.align === 'right' ? bx + bw - 8 : bx + 8;

          const words = fullText.split(/\s+/);
          let line = '';
          const maxW = Math.max(80, bw - 16);
          for (const word of words) {
            const test = line ? `${line} ${word}` : word;
            if (ctx.measureText(test).width > maxW && line) {
              ctx.fillText(line, drawX, curY);
              curY += pxSize * 1.28;
              line = word;
            } else {
              line = test;
            }
          }
          if (line) {
            ctx.fillText(line, drawX, curY);
            curY += pxSize * 1.4;
          }
        }
      }
    }
    return canvas;
  };

  const exportAllPdf = async () => {
    if (slides.length === 0 || !file) return;
    setExporting('pdf');
    try {
      const pdfDoc = await PDFDocument.create();
      for (const slide of slides) {
        const canvas = await renderSlideToCanvas(slide);
        const pngBytes = await new Promise<ArrayBuffer>((res) =>
          canvas.toBlob((b) => b!.arrayBuffer().then(res), 'image/png')
        );
        const img = await pdfDoc.embedPng(pngBytes);
        const page = pdfDoc.addPage([slideDims.w * 0.75, slideDims.h * 0.75]);
        page.drawImage(img, {
          x: 0,
          y: 0,
          width: slideDims.w * 0.75,
          height: slideDims.h * 0.75,
        });
      }
      const bytes = await pdfDoc.save();
      const base = file.name.replace(/\.[^.]+$/, '');
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), `${base}.pdf`);
    } finally {
      setExporting('');
    }
  };

  const exportAllPngZip = async () => {
    if (slides.length === 0 || !file) return;
    setExporting('zip');
    try {
      const zip = new JSZip();
      for (const slide of slides) {
        const canvas = await renderSlideToCanvas(slide);
        const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/png'));
        zip.file(`slide-${String(slide.index).padStart(2, '0')}.png`, blob);
      }
      const out = await zip.generateAsync({ type: 'blob' });
      const base = file.name.replace(/\.[^.]+$/, '');
      downloadBlob(out, `${base}-slides.zip`);
    } finally {
      setExporting('');
    }
  };

  const exportCurrentPng = async () => {
    const active = slides[activeIdx];
    if (!active || !file) return;
    setExporting('png');
    try {
      const canvas = await renderSlideToCanvas(active);
      const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/png'));
      const base = file.name.replace(/\.[^.]+$/, '');
      downloadBlob(blob, `${base}-slide-${active.index}.png`);
    } finally {
      setExporting('');
    }
  };

  const allText = useMemo(
    () =>
      slides
        .map((s) => {
          const header = `--- ${tx('Слайд')} ${s.index} ---`;
          const notes = s.notes ? `\n[${tx('Заметки докладчика')}]: ${s.notes}` : '';
          return `${header}\n${s.plainText}${notes}`;
        })
        .join('\n\n'),
    [slides, tx]
  );

  const activeSlide = slides[activeIdx];

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          title="Загрузите презентацию PowerPoint (.pptx)"
          subtitle="Просмотр слайдов, заметок докладчика и быстрый экспорт в PDF или PNG прямо в браузере"
          onFiles={handleFiles}
        />
      )}

      {busy && (
        <div className="p-6 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#F5F5F7] dark:bg-[#161718] flex items-center justify-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{tx('Разбираем слайды презентации...')}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-[14px] border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
          {tx(error)}
        </div>
      )}

      {file && slides.length > 0 && activeSlide && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Presentation className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">{file.name}</p>
                <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  {slides.length} {tx('слайдов')} · {formatBytes(file.size)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={exporting !== ''}
                onClick={exportAllPdf}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-semibold rounded-[11px] luma-btn-dark disabled:opacity-50"
              >
                {exporting === 'pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>{tx('Экспорт в PDF')}</span>
              </button>
              <button
                type="button"
                disabled={exporting !== ''}
                onClick={exportAllPngZip}
                className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium rounded-[11px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50"
              >
                {exporting === 'zip' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Images className="w-3.5 h-3.5" />}
                <span>{tx('PNG архив (ZIP)')}</span>
              </button>
              <CopyButton text={allText} label={tx('Копировать текст')} />
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 px-3 h-9 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tx('Другой файл')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Slide Strip */}
            <div className="lg:col-span-3 space-y-2 max-h-[520px] overflow-y-auto pe-1">
              {slides.map((s, idx) => (
                <button
                  key={s.index}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`w-full text-start p-2.5 rounded-[12px] border transition-colors ${
                    idx === activeIdx
                      ? 'border-[#4A6E16] dark:border-[#B8F25C] bg-[#B8F25C]/14 dark:bg-[#B8F25C]/10'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mb-1">
                    <span>
                      {tx('Слайд')} #{s.index}
                    </span>
                    {s.notes && <FileText className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />}
                  </div>
                  <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200 line-clamp-2">
                    {s.plainText || tx('Пустой слайд или графика')}
                  </p>
                </button>
              ))}
            </div>

            {/* Active Slide Canvas */}
            <div className="lg:col-span-9 space-y-3">
              <div
                className="relative w-full rounded-[16px] border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden"
                style={{
                  aspectRatio: `${slideDims.w} / ${slideDims.h}`,
                  backgroundColor: activeSlide.bgHex,
                }}
              >
                {activeSlide.boxes.map((box, bIdx) =>
                  box.kind === 'image' && box.imageUrl ? (
                    <img
                      key={bIdx}
                      src={box.imageUrl}
                      alt=""
                      className="absolute object-contain pointer-events-none"
                      style={{
                        left: `${box.xPct}%`,
                        top: `${box.yPct}%`,
                        width: `${box.wPct}%`,
                        height: `${box.hPct}%`,
                      }}
                    />
                  ) : (
                    <div
                      key={bIdx}
                      className="absolute overflow-hidden px-2 py-1"
                      style={{
                        left: `${box.xPct}%`,
                        top: `${box.yPct}%`,
                        width: `${box.wPct}%`,
                        height: `${box.hPct}%`,
                        backgroundColor: box.fillHex || 'transparent',
                      }}
                    >
                      {(box.paragraphs || []).map((para, pIdx) => (
                        <p
                          key={pIdx}
                          className="leading-snug mb-1"
                          style={{ textAlign: para.align }}
                        >
                          {para.runs.map((run, rIdx) => (
                            <span
                              key={rIdx}
                              style={{
                                fontSize: `${Math.max(11, Math.min(34, Math.round(run.fontSizePt * 0.82)))}px`,
                                fontWeight: run.bold ? 700 : 400,
                                color: run.colorHex,
                              }}
                            >
                              {run.text}
                            </span>
                          ))}
                        </p>
                      ))}
                    </div>
                  )
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activeIdx === 0}
                    onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                    className="h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium disabled:opacity-40 inline-flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>{tx('Назад')}</span>
                  </button>
                  <span className="px-2.5 font-mono text-xs text-zinc-600 dark:text-zinc-300 tabular-nums">
                    {activeIdx + 1} / {slides.length}
                  </span>
                  <button
                    type="button"
                    disabled={activeIdx >= slides.length - 1}
                    onClick={() => setActiveIdx((i) => Math.min(slides.length - 1, i + 1))}
                    className="h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium disabled:opacity-40 inline-flex items-center gap-1"
                  >
                    <span>{tx('Вперёд')}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={exporting !== ''}
                  onClick={exportCurrentPng}
                  className="h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tx('Скачать слайд PNG')}</span>
                </button>
              </div>

              {activeSlide.notes && (
                <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-[#F5F5F7] dark:bg-[#161718] space-y-1">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {tx('Заметки докладчика')}
                  </p>
                  <p className="text-xs text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                    {activeSlide.notes}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
