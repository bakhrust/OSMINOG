import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import * as XLSX from 'xlsx';
import {
  CheckCircle2,
  Eraser,
  FileCheck2,
  FileImage,
  FileSpreadsheet,
  Images,
  Layers,
  Loader2,
  Music,
  ScanLine,
  Sparkles,
  Upload,
} from 'lucide-react';
import { parseDocxFile } from '../utils/docxParser';
import { downloadBlob, replaceFileExtension } from '../utils/format';
import { useLang } from '../utils/langContext';
import { encodeAudioBufferToWav } from '../utils/videoEngine';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type PipelineId =
  | 'web-photo'
  | 'scan-to-pdf'
  | 'logo-cutout'
  | 'photos-numbered-pdf'
  | 'pdf-merge-number'
  | 'pdf-to-png-zip'
  | 'doc-extract-txt'
  | 'media-to-wav';

export interface PipelineConfig {
  id: PipelineId;
  acceptKind: 'image' | 'pdf' | 'office' | 'media';
  badge: string;
  title: string;
  desc: string;
  steps: [string, string, string];
  icon: React.FC<{ className?: string }>;
}

export const PIPELINES: PipelineConfig[] = [
  {
    id: 'web-photo',
    acceptKind: 'image',
    badge: 'IMG → WEBP',
    title: 'Фото для сайта',
    desc: 'Удалит EXIF/GPS, уменьшит ширину до 1920 px и сожмёт в WebP',
    steps: ['Очистить EXIF', 'До 1920 px', 'WebP 82%'],
    icon: Sparkles,
  },
  {
    id: 'pdf-merge-number',
    acceptKind: 'pdf',
    badge: 'PDF · 1/N',
    title: 'Склеить PDF + нумерация 1/N',
    desc: 'Объединит несколько PDF-файлов в один документ и пронумерует страницы',
    steps: ['Склейка PDF', 'Штамп 1 / N', 'Готовый PDF'],
    icon: Layers,
  },
  {
    id: 'doc-extract-txt',
    acceptKind: 'office',
    badge: 'DOCX / XLSX → TXT',
    title: 'Документ / таблица → TXT / CSV',
    desc: 'Извлечёт чистый текст и медиа из DOCX или листы таблиц XLSX в CSV',
    steps: ['Разбор файла', 'Текст / CSV', 'Файл / ZIP'],
    icon: FileSpreadsheet,
  },
  {
    id: 'media-to-wav',
    acceptKind: 'media',
    badge: 'MEDIA → WAV',
    title: 'Видео / аудио → чистый WAV',
    desc: 'Декодирует дорожку из видео или аудиофайла в несжатый PCM WAV',
    steps: ['Декодер аудио', 'Стерео PCM', 'Скачать WAV'],
    icon: Music,
  },
  {
    id: 'scan-to-pdf',
    acceptKind: 'image',
    badge: 'SCAN → PDF',
    title: 'Скан в чистый PDF',
    desc: 'Выбелит серый фон бумаги, усилит контраст текста и соберёт PDF',
    steps: ['Выбелить фон', 'Чёткий текст', 'Сборка PDF'],
    icon: ScanLine,
  },
  {
    id: 'logo-cutout',
    acceptKind: 'image',
    badge: 'PNG · ALPHA',
    title: 'Логотип / подпись в PNG',
    desc: 'Определит цвет фона по углам, вырежет его и сгладит края',
    steps: ['Анализ фона', 'Прозрачность', 'PNG / ZIP'],
    icon: Eraser,
  },
  {
    id: 'photos-numbered-pdf',
    acceptKind: 'image',
    badge: 'BATCH → PDF',
    title: 'Фото → сжатый PDF с нумерацией',
    desc: 'Сожмёт фотографии, объединит в документ и расставит номера 1 / N',
    steps: ['Сжатие фото', 'Сборка PDF', 'Нумерация 1/N'],
    icon: Images,
  },
  {
    id: 'pdf-to-png-zip',
    acceptKind: 'pdf',
    badge: 'PDF → PNG ZIP',
    title: 'PDF → страницы в PNG (ZIP)',
    desc: 'Отрендерит все страницы PDF в высоком качестве и упакует в ZIP-архив',
    steps: ['Чтение PDF', 'Рендер PNG 2x', 'Архив ZIP'],
    icon: FileImage,
  },
];

async function stampPdfPageNumbers(pdfDoc: PDFDocument) {
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();
  const total = pages.length;
  pages.forEach((page, idx) => {
    const { width } = page.getSize();
    const fontSize = Math.max(11, Math.round(width * 0.018));
    const label = `${idx + 1} / ${total}`;
    const textW = font.widthOfTextAtSize(label, fontSize);
    const padX = Math.round(fontSize * 0.65);
    const padY = Math.round(fontSize * 0.35);
    const margin = Math.max(14, Math.round(width * 0.024));
    const boxW = textW + padX * 2;
    const boxH = fontSize + padY * 2;
    const x = width - boxW - margin;
    const y = margin;

    page.drawRectangle({
      x,
      y,
      width: boxW,
      height: boxH,
      color: rgb(0.08, 0.08, 0.09),
      opacity: 0.72,
    });
    page.drawText(label, {
      x: x + padX,
      y: y + padY + fontSize * 0.14,
      size: fontSize,
      font,
      color: rgb(1, 1, 1),
    });
  });
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image load failed'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Export failed'));
      },
      mime,
      quality
    );
  });
}

export const WorkflowPipelines: React.FC = () => {
  const { tx } = useLang();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const officeInputRef = useRef<HTMLInputElement>(null);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const pendingIdRef = useRef<PipelineId>('web-photo');
  const [dragOverId, setDragOverId] = useState<PipelineId | null>(null);
  const [runningId, setRunningId] = useState<PipelineId | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [doneId, setDoneId] = useState<PipelineId | null>(null);
  const [errorText, setErrorText] = useState('');
  const [highlightedId, setHighlightedId] = useState<PipelineId | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let highlightTimer: number | undefined;
    let scrollTimer: number | undefined;
    const onTrigger = (e: Event) => {
      const custom = e as CustomEvent<{ id: PipelineId; openPicker?: boolean }>;
      const id = custom.detail?.id;
      const idx = PIPELINES.findIndex((p) => p.id === id);
      if (idx === -1) return;
      const cfg = PIPELINES[idx];

      if (idx >= 4) {
        setShowAll(true);
      }
      setHighlightedId(id);
      window.clearTimeout(highlightTimer);
      highlightTimer = window.setTimeout(() => setHighlightedId(null), 2600);

      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        document.getElementById(`pipeline-card-${id}`)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 40);

      if (custom.detail?.openPicker) {
        pendingIdRef.current = id;
        if (cfg.acceptKind === 'pdf') {
          pdfInputRef.current?.click();
        } else if (cfg.acceptKind === 'office') {
          officeInputRef.current?.click();
        } else if (cfg.acceptKind === 'media') {
          mediaInputRef.current?.click();
        } else {
          imageInputRef.current?.click();
        }
      }
    };
    window.addEventListener('intab-trigger-pipeline', onTrigger);
    return () => {
      window.clearTimeout(highlightTimer);
      window.clearTimeout(scrollTimer);
      window.removeEventListener('intab-trigger-pipeline', onTrigger);
    };
  }, []);

  const runPipeline = async (pipelineId: PipelineId, rawFiles: File[]) => {
    const cfg = PIPELINES.find((p) => p.id === pipelineId);
    const kind = cfg?.acceptKind || 'image';

    const images =
      kind === 'image'
        ? rawFiles.filter(
            (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|avif|gif|bmp)$/i.test(f.name)
          )
        : [];
    const pdfs =
      kind === 'pdf'
        ? rawFiles.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name))
        : [];
    const officeFiles =
      kind === 'office'
        ? rawFiles.filter((f) => /\.(docx|xlsx|xls|ods|csv)$/i.test(f.name))
        : [];
    const mediaFiles =
      kind === 'media'
        ? rawFiles.filter(
            (f) =>
              f.type.startsWith('audio/') ||
              f.type.startsWith('video/') ||
              /\.(mp4|webm|mov|m4v|mkv|mp3|wav|m4a|ogg|aac|flac)$/i.test(f.name)
          )
        : [];

    if (kind === 'image' && images.length === 0) {
      setErrorText(tx('Выберите одно или несколько изображений (PNG, JPG, WebP).'));
      return;
    }
    if (kind === 'pdf' && pdfs.length === 0) {
      setErrorText(tx('Выберите один или несколько PDF-файлов.'));
      return;
    }
    if (kind === 'office' && officeFiles.length === 0) {
      setErrorText(tx('Выберите документ DOCX или таблицу XLSX, XLS, ODS, CSV.'));
      return;
    }
    if (kind === 'media' && mediaFiles.length === 0) {
      setErrorText(tx('Выберите видео- или аудиофайл (MP4, WebM, MP3, WAV, M4A).'));
      return;
    }

    setErrorText('');
    setDoneId(null);
    setRunningId(pipelineId);
    setStepIdx(0);
    setProgressText('');

    try {
      if (pipelineId === 'web-photo') {
        const outputs: { name: string; blob: Blob }[] = [];
        for (let i = 0; i < images.length; i += 1) {
          const f = images[i];
          setStepIdx(0);
          setProgressText(`${i + 1}/${images.length}`);
          const img = await loadImageElement(f);

          setStepIdx(1);
          const maxW = 1920;
          const ratio = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
          const w = Math.max(1, Math.round(img.naturalWidth * ratio));
          const h = Math.max(1, Math.round(img.naturalHeight * ratio));

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.drawImage(img, 0, 0, w, h);

          setStepIdx(2);
          const blob = await canvasToBlob(canvas, 'image/webp', 0.82);
          outputs.push({
            name: replaceFileExtension(f.name, 'webp'),
            blob,
          });
        }

        if (outputs.length === 1) {
          downloadBlob(outputs[0].blob, outputs[0].name);
        } else if (outputs.length > 1) {
          const zip = new JSZip();
          outputs.forEach((o, idx) => zip.file(`${idx + 1}_${o.name}`, o.blob));
          const zipBlob = await zip.generateAsync({ type: 'blob' });
          downloadBlob(zipBlob, 'intab-web-photos.zip');
        }
      } else if (pipelineId === 'scan-to-pdf') {
        const pdfDoc = await PDFDocument.create();
        for (let i = 0; i < images.length; i += 1) {
          const f = images[i];
          setStepIdx(0);
          setProgressText(`${i + 1}/${images.length}`);
          const img = await loadImageElement(f);

          const maxSide = 2200;
          const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) continue;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          setStepIdx(1);
          const imgData = ctx.getImageData(0, 0, w, h);
          const d = imgData.data;
          for (let p = 0; p < d.length; p += 4) {
            const lum = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
            if (lum > 188) {
              d[p] = 255;
              d[p + 1] = 255;
              d[p + 2] = 255;
            } else {
              // Deepen ink slightly & boost contrast
              d[p] = Math.max(0, Math.min(255, Math.round((d[p] - 24) * 1.12)));
              d[p + 1] = Math.max(0, Math.min(255, Math.round((d[p + 1] - 24) * 1.12)));
              d[p + 2] = Math.max(0, Math.min(255, Math.round((d[p + 2] - 24) * 1.12)));
            }
          }
          ctx.putImageData(imgData, 0, 0);

          setStepIdx(2);
          const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', 0.88);
          const jpgBytes = await jpgBlob.arrayBuffer();
          const embedded = await pdfDoc.embedJpg(jpgBytes);
          const page = pdfDoc.addPage([w, h]);
          page.drawImage(embedded, { x: 0, y: 0, width: w, height: h });
        }

        const outBytes = await pdfDoc.save({ useObjectStreams: true });
        downloadBlob(new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }), 'intab-clean-scan.pdf');
      } else if (pipelineId === 'logo-cutout') {
        const outputs: { name: string; blob: Blob }[] = [];
        for (let i = 0; i < images.length; i += 1) {
          const f = images[i];
          setStepIdx(0);
          setProgressText(`${i + 1}/${images.length}`);
          const img = await loadImageElement(f);

          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) continue;
          ctx.drawImage(img, 0, 0);

          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const d = imgData.data;

          // Sample average of 4 corners
          const sampleIndices = [
            0,
            (canvas.width - 1) * 4,
            (canvas.height - 1) * canvas.width * 4,
            (canvas.height * canvas.width - 1) * 4,
          ];
          let tr = 0;
          let tg = 0;
          let tb = 0;
          for (const idx of sampleIndices) {
            tr += d[idx];
            tg += d[idx + 1];
            tb += d[idx + 2];
          }
          tr = Math.round(tr / 4);
          tg = Math.round(tg / 4);
          tb = Math.round(tb / 4);

          setStepIdx(1);
          const maxDist = 42 * 1.732;
          const feather = 16 * 1.732;
          for (let p = 0; p < d.length; p += 4) {
            const dist = Math.sqrt((d[p] - tr) ** 2 + (d[p + 1] - tg) ** 2 + (d[p + 2] - tb) ** 2);
            if (dist <= maxDist) {
              d[p + 3] = 0;
            } else if (dist < maxDist + feather) {
              d[p + 3] = Math.round(d[p + 3] * ((dist - maxDist) / feather));
            }
          }
          ctx.putImageData(imgData, 0, 0);

          setStepIdx(2);
          const pngBlob = await canvasToBlob(canvas, 'image/png');
          outputs.push({
            name: `${replaceFileExtension(f.name, '')}-nobg.png`,
            blob: pngBlob,
          });
        }

        if (outputs.length === 1) {
          downloadBlob(outputs[0].blob, outputs[0].name);
        } else if (outputs.length > 1) {
          const zip = new JSZip();
          outputs.forEach((o, idx) => zip.file(`${idx + 1}_${o.name}`, o.blob));
          const zipBlob = await zip.generateAsync({ type: 'blob' });
          downloadBlob(zipBlob, 'intab-cutouts.zip');
        }
      } else if (pipelineId === 'photos-numbered-pdf') {
        const pdfDoc = await PDFDocument.create();
        const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

        for (let i = 0; i < images.length; i += 1) {
          const f = images[i];
          setStepIdx(0);
          setProgressText(`${i + 1}/${images.length}`);
          const img = await loadImageElement(f);

          const maxSide = 1800;
          const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
          const w = Math.max(1, Math.round(img.naturalWidth * scale));
          const h = Math.max(1, Math.round(img.naturalHeight * scale));

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          setStepIdx(1);
          const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', 0.8);
          const jpgBytes = await jpgBlob.arrayBuffer();
          const embedded = await pdfDoc.embedJpg(jpgBytes);
          const page = pdfDoc.addPage([w, h]);
          page.drawImage(embedded, { x: 0, y: 0, width: w, height: h });
        }

        setStepIdx(2);
        await stampPdfPageNumbers(pdfDoc);

        const outBytes = await pdfDoc.save({ useObjectStreams: true });
        downloadBlob(new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }), 'intab-numbered.pdf');
      } else if (pipelineId === 'pdf-merge-number') {
        const mergedDoc = await PDFDocument.create();
        for (let i = 0; i < pdfs.length; i += 1) {
          setStepIdx(0);
          setProgressText(`${i + 1}/${pdfs.length}`);
          const srcBytes = await pdfs[i].arrayBuffer();
          const srcDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
          const copiedPages = await mergedDoc.copyPages(srcDoc, srcDoc.getPageIndices());
          copiedPages.forEach((p) => mergedDoc.addPage(p));
        }
        setStepIdx(1);
        await stampPdfPageNumbers(mergedDoc);
        setStepIdx(2);
        const outBytes = await mergedDoc.save({ useObjectStreams: true });
        downloadBlob(
          new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }),
          'intab-merged-numbered.pdf'
        );
      } else if (pipelineId === 'pdf-to-png-zip') {
        const rendered: { name: string; blob: Blob }[] = [];
        for (let fIdx = 0; fIdx < pdfs.length; fIdx += 1) {
          const pdfFile = pdfs[fIdx];
          setStepIdx(0);
          const data = new Uint8Array(await pdfFile.arrayBuffer());
          const doc = await pdfjsLib.getDocument({ data }).promise;
          const baseName = replaceFileExtension(pdfFile.name, '');

          for (let p = 1; p <= doc.numPages; p += 1) {
            setStepIdx(1);
            setProgressText(
              pdfs.length > 1
                ? `${fIdx + 1}/${pdfs.length} · ${p}/${doc.numPages}`
                : `${p}/${doc.numPages}`
            );
            const page = await doc.getPage(p);
            const viewport = page.getViewport({ scale: 2 });
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            const ctx = canvas.getContext('2d');
            if (!ctx) continue;
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport, canvas }).promise;
            const blob = await canvasToBlob(canvas, 'image/png');
            const pageLabel = `page-${String(p).padStart(3, '0')}.png`;
            rendered.push({
              name: pdfs.length > 1 ? `${baseName}/${pageLabel}` : pageLabel,
              blob,
            });
          }
        }

        setStepIdx(2);
        if (rendered.length === 1) {
          downloadBlob(rendered[0].blob, `${replaceFileExtension(pdfs[0].name, '')}-page-1.png`);
        } else if (rendered.length > 1) {
          const zip = new JSZip();
          rendered.forEach((item) => zip.file(item.name, item.blob));
          const zipBlob = await zip.generateAsync({ type: 'blob' });
          const archiveName =
            pdfs.length === 1
              ? `${replaceFileExtension(pdfs[0].name, '')}-pages.zip`
              : 'intab-pdf-pages.zip';
          downloadBlob(zipBlob, archiveName);
        }
      } else if (pipelineId === 'doc-extract-txt') {
        const outputs: { name: string; blob: Blob }[] = [];
        for (let i = 0; i < officeFiles.length; i += 1) {
          const f = officeFiles[i];
          setStepIdx(0);
          setProgressText(`${i + 1}/${officeFiles.length}`);
          const base = replaceFileExtension(f.name, '');

          if (/\.docx$/i.test(f.name)) {
            const parsed = await parseDocxFile(f);
            setStepIdx(1);
            const textContent = parsed.markdown || parsed.plainText || '';
            outputs.push({
              name: `${base}.txt`,
              blob: new Blob([textContent], { type: 'text/plain;charset=utf-8' }),
            });
            parsed.media.forEach((m, mIdx) => {
              outputs.push({
                name: `${base}-media/${mIdx + 1}-${m.name}`,
                blob: m.blob,
              });
            });
          } else {
            const buf = await f.arrayBuffer();
            const wb = XLSX.read(buf, { type: 'array' });
            setStepIdx(1);
            wb.SheetNames.forEach((sheetName, sIdx) => {
              const ws = wb.Sheets[sheetName];
              const csv = XLSX.utils.sheet_to_csv(ws);
              const safeSheet = sheetName.replace(/[\\/:*?"<>|]+/g, '_') || `sheet-${sIdx + 1}`;
              outputs.push({
                name:
                  wb.SheetNames.length > 1 || officeFiles.length > 1
                    ? `${base}-${safeSheet}.csv`
                    : `${base}.csv`,
                blob: new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }),
              });
            });
          }
        }

        setStepIdx(2);
        if (outputs.length === 1) {
          downloadBlob(outputs[0].blob, outputs[0].name);
        } else if (outputs.length > 1) {
          const zip = new JSZip();
          outputs.forEach((item) => zip.file(item.name, item.blob));
          const zipBlob = await zip.generateAsync({ type: 'blob' });
          downloadBlob(zipBlob, 'intab-extracted-docs.zip');
        }
      } else if (pipelineId === 'media-to-wav') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const audioCtx = new AudioCtx();
        const outputs: { name: string; blob: Blob }[] = [];

        try {
          for (let i = 0; i < mediaFiles.length; i += 1) {
            const f = mediaFiles[i];
            setStepIdx(0);
            setProgressText(`${i + 1}/${mediaFiles.length}`);
            const buf = await f.arrayBuffer();
            const decoded = await audioCtx.decodeAudioData(buf.slice(0));
            setStepIdx(1);
            const wavBlob = encodeAudioBufferToWav(decoded);
            outputs.push({
              name: replaceFileExtension(f.name, 'wav'),
              blob: wavBlob,
            });
          }
        } finally {
          await audioCtx.close().catch(() => {});
        }

        setStepIdx(2);
        if (outputs.length === 1) {
          downloadBlob(outputs[0].blob, outputs[0].name);
        } else if (outputs.length > 1) {
          const zip = new JSZip();
          outputs.forEach((item, idx) => zip.file(`${idx + 1}_${item.name}`, item.blob));
          const zipBlob = await zip.generateAsync({ type: 'blob' });
          downloadBlob(zipBlob, 'intab-audio-wav.zip');
        }
      }

      setDoneId(pipelineId);
    } catch {
      setErrorText(tx('Не удалось обработать файлы. Проверьте формат файлов.'));
    } finally {
      setRunningId(null);
      setProgressText('');
    }
  };

  return (
    <section
      id="workflow-pipelines"
      className="scroll-mt-16 rounded-[24px] border border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] p-5 sm:p-7 space-y-5"
    >
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          const picked = Array.from(e.target.files || []);
          e.target.value = '';
          if (picked.length > 0) {
            void runPipeline(pendingIdRef.current, picked);
          }
        }}
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        className="sr-only"
        onChange={(e) => {
          const picked = Array.from(e.target.files || []);
          e.target.value = '';
          if (picked.length > 0) {
            void runPipeline(pendingIdRef.current, picked);
          }
        }}
      />
      <input
        ref={officeInputRef}
        type="file"
        accept=".docx,.xlsx,.xls,.ods,.csv,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        multiple
        className="sr-only"
        onChange={(e) => {
          const picked = Array.from(e.target.files || []);
          e.target.value = '';
          if (picked.length > 0) {
            void runPipeline(pendingIdRef.current, picked);
          }
        }}
      />
      <input
        ref={mediaInputRef}
        type="file"
        accept="video/*,audio/*,.mp4,.webm,.mov,.mp3,.wav,.m4a,.ogg,.aac,.flac"
        multiple
        className="sr-only"
        onChange={(e) => {
          const picked = Array.from(e.target.files || []);
          e.target.value = '';
          if (picked.length > 0) {
            void runPipeline(pendingIdRef.current, picked);
          }
        }}
      />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] text-[#4A6E16] dark:text-[#B8F25C]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{tx('Автоматические цепочки · 1 клик')}</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-[-0.025em] text-[#131316] dark:text-[#F5F5F7]">
            {tx('Готовые сценарии в 1 клик')}
          </h2>
          <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] max-w-2xl">
            {tx('Перетащите файлы прямо на нужную карточку — несколько шагов выполнятся автоматически друг за другом.')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {doneId && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A6E16] dark:text-[#B8F25C]">
              <FileCheck2 className="w-3.5 h-3.5" />
              {tx('Цепочка выполнена, результат скачан')}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="px-3 h-8 rounded-[10px] border border-[#131316]/10 dark:border-white/12 bg-white dark:bg-[#1F211F] hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45 text-xs font-medium text-[#131316] dark:text-[#F5F5F7] transition-colors whitespace-nowrap"
          >
            {showAll ? tx('Свернуть') : `${tx('Показать все')} (${PIPELINES.length})`}
          </button>
        </div>
      </div>

      {errorText && (
        <div className="p-3 rounded-[12px] border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {errorText}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {(showAll ? PIPELINES : PIPELINES.slice(0, 4)).map((p) => {
          const Icon = p.icon;
          const isRunning = runningId === p.id;
          const isDone = doneId === p.id && !isRunning;
          const isDrag = dragOverId === p.id;
          const isHighlighted = highlightedId === p.id;

          return (
            <div
              key={p.id}
              id={`pipeline-card-${p.id}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverId(p.id);
              }}
              onDragLeave={() => setDragOverId((prev) => (prev === p.id ? null : prev))}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragOverId(null);
                const dropped = Array.from(e.dataTransfer.files || []);
                if (dropped.length > 0 && !runningId) {
                  void runPipeline(p.id, dropped);
                }
              }}
              className={`rounded-[18px] border p-4 flex flex-col justify-between gap-3 transition-all duration-150 ${
                isDrag
                  ? 'border-[#4A6E16] bg-[#B8F25C]/20 dark:border-[#B8F25C] dark:bg-[#B8F25C]/12'
                  : isHighlighted
                    ? 'border-[#4A6E16] dark:border-[#B8F25C] ring-2 ring-[#B8F25C]/60 bg-white dark:bg-[#0E0F0E]'
                    : 'border-[#131316]/8 dark:border-white/10 bg-white dark:bg-[#0E0F0E]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-[10px] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 flex items-center justify-center text-[#4A6E16] dark:text-[#B8F25C] shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-mono text-[10px] font-semibold text-[#52525E] dark:text-[#9A9AA4]">
                    {p.badge}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#131316] dark:text-[#F5F5F7] leading-snug">
                    {tx(p.title)}
                  </h3>
                  <p className="text-[11px] text-[#3A3A44] dark:text-[#9A9AA4] mt-1 leading-relaxed">
                    {tx(p.desc)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] pt-0.5">
                  {p.steps.map((step, sIdx) => {
                    const activeStep = isRunning && stepIdx === sIdx;
                    const completedStep = isRunning && sIdx < stepIdx;
                    return (
                      <React.Fragment key={step}>
                        <span
                          className={`transition-colors ${
                            activeStep
                              ? 'text-[#131316] dark:text-[#B8F25C] font-semibold underline underline-offset-4'
                              : completedStep || isDone
                                ? 'text-[#4A6E16] dark:text-[#B8F25C] font-medium'
                                : 'text-[#52525E] dark:text-[#9A9AA4]'
                          }`}
                        >
                          {tx(step)}
                        </span>
                        {sIdx < p.steps.length - 1 && (
                          <span className="text-[#9898A6] dark:text-[#52525E]" aria-hidden="true">
                            →
                          </span>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={Boolean(runningId)}
                onClick={() => {
                  pendingIdRef.current = p.id;
                  if (p.acceptKind === 'pdf') {
                    pdfInputRef.current?.click();
                  } else if (p.acceptKind === 'office') {
                    officeInputRef.current?.click();
                  } else if (p.acceptKind === 'media') {
                    mediaInputRef.current?.click();
                  } else {
                    imageInputRef.current?.click();
                  }
                }}
                className="w-full h-9 rounded-[10px] border border-[#131316]/12 dark:border-white/14 bg-[#F5F5F7] dark:bg-[#161718] hover:border-[#4A6E16]/50 dark:hover:border-[#B8F25C]/50 hover:bg-[#B8F25C]/15 dark:hover:bg-[#B8F25C]/12 text-xs font-semibold text-[#131316] dark:text-[#F5F5F7] inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4A6E16] dark:text-[#B8F25C]" />
                    <span>
                      {tx('Обработка')} {progressText}
                    </span>
                  </>
                ) : isDone ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                    <span>{tx('Запустить ещё')}</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                    <span>
                      {p.acceptKind === 'pdf'
                        ? tx('Выбрать или перетащить PDF')
                        : p.acceptKind === 'office'
                          ? tx('Выбрать DOCX или XLSX')
                          : p.acceptKind === 'media'
                            ? tx('Выбрать видео или аудио')
                            : tx('Выбрать или перетащить фото')}
                    </span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
