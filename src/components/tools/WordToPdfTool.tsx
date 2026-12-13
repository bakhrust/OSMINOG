import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Download, FileText } from 'lucide-react';
import { DropZone } from '../DropZone';
import { parseDocxFile, ParsedDocx } from '../../utils/docxParser';
import { downloadBlob, formatBytes, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const WordToPdfTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedDocx | null>(null);
  const [pageFormat, setPageFormat] = useState<'a4' | 'letter'>('a4');
  const [baseSize, setBaseSize] = useState(12);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const parsedRef = useRef<ParsedDocx | null>(null);
  parsedRef.current = parsed;

  useEffect(() => {
    return () => {
      parsedRef.current?.media.forEach((m) => URL.revokeObjectURL(m.url));
    };
  }, []);

  const loadDocx = async (files: File[]) => {
    setError(null);
    const f = files[0];
    if (!f || !f.name.toLowerCase().endsWith('.docx')) {
      setError('Выберите файл в формате .docx.');
      return;
    }
    try {
      const res = await parseDocxFile(f);
      parsedRef.current?.media.forEach((m) => URL.revokeObjectURL(m.url));
      setFile(f);
      setParsed(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось прочитать .docx файл.');
    }
  };

  const convertToPdf = async () => {
    if (!parsed || !file) return;
    setBusy(true);
    setError(null);

    try {
      const ptW = pageFormat === 'a4' ? 595.28 : 612;
      const ptH = pageFormat === 'a4' ? 841.89 : 792;
      const scale = 2;
      const cw = Math.round(ptW * scale);
      const ch = Math.round(ptH * scale);
      const margin = 52 * scale;
      const usableW = cw - margin * 2;

      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const pdf = await PDFDocument.create();
      pdf.setTitle(parsed.meta.title || file.name);

      let y = margin;

      const resetPage = () => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, cw, ch);
        y = margin;
      };

      const flushPage = async () => {
        const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
        if (!blob) return;
        const img = await pdf.embedPng(await blob.arrayBuffer());
        const page = pdf.addPage([ptW, ptH]);
        page.drawImage(img, { x: 0, y: 0, width: ptW, height: ptH });
      };

      const ensureSpace = async (needed: number) => {
        if (y + needed > ch - margin) {
          await flushPage();
          resetPage();
        }
      };

      const wrapText = (text: string, font: string, maxW: number): string[] => {
        ctx.font = font;
        const words = text.split(/\s+/);
        const lines: string[] = [];
        let cur = '';
        for (const w of words) {
          const next = cur ? `${cur} ${w}` : w;
          if (ctx.measureText(next).width <= maxW) {
            cur = next;
          } else {
            if (cur) lines.push(cur);
            cur = w;
          }
        }
        if (cur) lines.push(cur);
        return lines;
      };

      resetPage();

      for (const block of parsed.blocks) {
        if (block.type === 'heading') {
          const px = (block.level === 1 ? baseSize + 8 : block.level === 2 ? baseSize + 4 : baseSize + 2) * scale;
          const lh = Math.round(px * 1.35);
          const font = `700 ${px}px Manrope, system-ui, sans-serif`;
          const lines = wrapText(block.text, font, usableW);
          y += Math.round(px * 0.4);
          for (const line of lines) {
            await ensureSpace(lh);
            ctx.font = font;
            ctx.fillStyle = '#09090B';
            ctx.textBaseline = 'top';
            ctx.fillText(line, margin, y);
            y += lh;
          }
          y += Math.round(px * 0.3);
        } else if (block.type === 'paragraph') {
          const px = baseSize * scale;
          const lh = Math.round(px * 1.5);
          const indent = block.isListItem ? 18 * scale : 0;
          const prefix = block.isListItem ? '• ' : '';
          const font = `400 ${px}px Onest, system-ui, sans-serif`;
          const lines = wrapText(prefix + block.text, font, usableW - indent);
          for (const line of lines) {
            await ensureSpace(lh);
            ctx.font = font;
            ctx.fillStyle = '#18181B';
            ctx.textBaseline = 'top';
            ctx.fillText(line, margin + indent, y);
            y += lh;
          }
          y += Math.round(px * 0.45);
        } else if (block.type === 'table') {
          const px = Math.max(9, baseSize - 1) * scale;
          const rowH = Math.round(px * 2.1);
          const cols = Math.max(1, ...block.rows.map((r) => r.length));
          const colW = usableW / cols;

          for (let rIdx = 0; rIdx < block.rows.length; rIdx++) {
            await ensureSpace(rowH);
            const row = block.rows[rIdx];
            ctx.fillStyle = rIdx === 0 ? '#F4F4F5' : '#FFFFFF';
            ctx.fillRect(margin, y, usableW, rowH);
            ctx.strokeStyle = '#D4D4D8';
            ctx.lineWidth = 1;
            ctx.strokeRect(margin, y, usableW, rowH);

            ctx.font = `${rIdx === 0 ? 700 : 400} ${px}px Onest, system-ui, sans-serif`;
            ctx.fillStyle = '#18181B';
            ctx.textBaseline = 'middle';

            for (let cIdx = 0; cIdx < cols; cIdx++) {
              const cellText = row[cIdx] ?? '';
              const cellX = margin + cIdx * colW;
              if (cIdx > 0) {
                ctx.beginPath();
                ctx.moveTo(cellX, y);
                ctx.lineTo(cellX, y + rowH);
                ctx.stroke();
              }
              const trimmed = cellText.length > 32 ? `${cellText.slice(0, 30)}…` : cellText;
              ctx.fillText(trimmed, cellX + 8 * scale, y + rowH / 2);
            }
            y += rowH;
          }
          y += Math.round(px * 0.8);
        }
      }

      if (parsed.media.length > 0) {
        for (const media of parsed.media) {
          try {
            const img = new Image();
            const ok = await new Promise<boolean>((res) => {
              img.onload = () => res(true);
              img.onerror = () => res(false);
              img.src = media.url;
            });
            if (!ok || img.naturalWidth === 0) continue;
            const maxImgH = Math.round((ch - margin * 2) * 0.6);
            const ratio = Math.min(usableW / img.naturalWidth, maxImgH / img.naturalHeight, 1);
            const drawW = Math.round(img.naturalWidth * ratio);
            const drawH = Math.round(img.naturalHeight * ratio);
            await ensureSpace(drawH + 16 * scale);
            ctx.drawImage(img, margin, y, drawW, drawH);
            y += drawH + 16 * scale;
          } catch {
            // skip unsupported media blob
          }
        }
      }

      await flushPage();
      const bytes = await pdf.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        replaceFileExtension(file.name, 'pdf')
      );
    } catch {
      setError('Ошибка при конвертации документа в PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        compact={Boolean(parsed)}
        title="Выберите файл Word (.docx) для перевода в PDF"
        subtitle="Сохраняет заголовки, абзацы, списки и таблицы с поддержкой кириллицы"
        onFiles={loadDocx}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {parsed && file && (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{file.name}</p>
                <p className="text-xs text-zinc-500 tabular-nums">
                  {formatBytes(file.size)} · {parsed.stats.paragraphs} {tx('абз.')} · {parsed.stats.tables} {tx('табл.')} · {parsed.stats.images} {tx('фото')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-xl">
                {(['a4', 'letter'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setPageFormat(fmt)}
                    className={`px-3 min-h-[36px] text-xs font-medium uppercase rounded-lg ${
                      pageFormat === fmt
                        ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                        : 'text-zinc-500'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>

              <select
                value={baseSize}
                onChange={(e) => setBaseSize(Number(e.target.value))}
                className="min-h-[40px] px-3 text-xs font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
              >
                {[10, 11, 12, 14].map((s) => (
                  <option key={s} value={s}>
                    {s} pt
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={busy}
                onClick={convertToPdf}
                className="inline-flex items-center gap-2 px-5 min-h-[44px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-xl transition-colors"
              >
                <Download className="w-4 h-4" />
                {busy ? tx('Конвертация...') : tx('Скачать PDF')}
              </button>
            </div>
          </div>

          <p className="text-xs text-zinc-500 leading-relaxed line-clamp-4">
            {parsed.plainText || tx('Документ готов к экспорту.')}
          </p>
        </div>
      )}
    </div>
  );
};
