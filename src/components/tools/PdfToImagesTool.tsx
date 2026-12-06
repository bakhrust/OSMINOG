import React, { useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';
import { Download, FileText, RotateCcw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface RenderedPage {
  pageNum: number;
  url: string;
  blob: Blob;
  width: number;
  height: number;
}

export const PdfToImagesTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [scale, setScale] = useState(2);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg'>('image/png');
  const [pages, setPages] = useState<RenderedPage[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const renderPdf = async (f: File, renderScale: number, outFormat: 'image/png' | 'image/jpeg') => {
    setBusy(true);
    setError('');
    setProgress(0);
    try {
      const data = new Uint8Array(await f.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data }).promise;
      setTotalPages(doc.numPages);

      const rendered: RenderedPage[] = [];
      for (let p = 1; p <= doc.numPages; p += 1) {
        const page = await doc.getPage(p);
        const viewport = page.getViewport({ scale: renderScale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext('2d')!;
        if (outFormat === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;

        const blob = await new Promise<Blob>((res) =>
          canvas.toBlob((b) => res(b!), outFormat, 0.92)
        );
        rendered.push({
          pageNum: p,
          url: URL.createObjectURL(blob),
          blob,
          width: canvas.width,
          height: canvas.height,
        });
        setProgress(p);
      }
      setPages(rendered);
    } catch {
      setError('Не удалось отрендерить PDF. Проверьте, не защищён ли файл паролем.');
    } finally {
      setBusy(false);
    }
  };

  const handleFile = (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setFile(f);
    setPages([]);
    renderPdf(f, scale, format);
  };

  const downloadZip = async () => {
    if (!file || pages.length === 0) return;
    const ext = format === 'image/jpeg' ? 'jpg' : 'png';
    const zip = new JSZip();
    pages.forEach((p) => {
      zip.file(`page-${String(p.pageNum).padStart(3, '0')}.${ext}`, p.blob);
    });
    const out = await zip.generateAsync({ type: 'blob' });
    downloadBlob(out, `${replaceFileExtension(file.name, '')}-pages.zip`);
  };

  const ext = format === 'image/jpeg' ? 'jpg' : 'png';

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept=".pdf,application/pdf"
          title="Выберите PDF-документ"
          subtitle="Преобразуем каждую страницу PDF в отдельную картинку PNG или JPEG"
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
          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-5 h-5 text-zinc-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                  {file.name}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {busy
                    ? `${tx('Рендеринг страницы')} ${progress} ${tx('из')} ${totalPages || '?'}...`
                    : `${tx('Готово страниц:')} ${pages.length}`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={scale}
                disabled={busy}
                onChange={(e) => {
                  const s = Number(e.target.value);
                  setScale(s);
                  renderPdf(file, s, format);
                }}
                className="min-h-[38px] px-2.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <option value={1}>{tx('Качество 1× (72 DPI)')}</option>
                <option value={1.5}>{tx('Качество 1.5× (108 DPI)')}</option>
                <option value={2}>{tx('Качество 2× (144 DPI)')}</option>
                <option value={3}>{tx('Качество 3× (216 DPI)')}</option>
              </select>

              <select
                value={format}
                disabled={busy}
                onChange={(e) => {
                  const fmt = e.target.value as 'image/png' | 'image/jpeg';
                  setFormat(fmt);
                  renderPdf(file, scale, fmt);
                }}
                className="min-h-[38px] px-2.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
              </select>

              {pages.length > 0 && (
                <button
                  type="button"
                  onClick={downloadZip}
                  className="inline-flex items-center gap-2 px-4 min-h-[38px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
                >
                  <Download className="w-4 h-4" />
                  {tx('Скачать все в ZIP')}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPages([]);
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tx('Другой PDF')}
              </button>
            </div>
          </div>

          {pages.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {pages.map((p) => (
                <div
                  key={p.pageNum}
                  className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-2.5"
                >
                  <div className="aspect-[3/4] bg-zinc-100 dark:bg-zinc-900 rounded overflow-hidden flex items-center justify-center border border-zinc-200 dark:border-zinc-800">
                    <img
                      src={p.url}
                      alt={`${tx('Страница')} ${p.pageNum}`}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs text-zinc-500 tabular-nums">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {tx('Стр.')} {p.pageNum}
                      </span>{' '}
                      · {formatBytes(p.blob.size)}
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadBlob(p.blob, `page-${p.pageNum}.${ext}`)}
                      className="inline-flex items-center gap-1 px-2.5 min-h-[32px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:border-zinc-950 dark:hover:border-zinc-300 rounded"
                    >
                      <Download className="w-3.5 h-3.5" />
                      .{ext}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
