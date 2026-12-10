import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { DropZone } from '../DropZone';
import { CopyButton } from '../CopyButton';
import { downloadBlob, downloadText, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface BookChapter {
  title: string;
  paragraphs: string[];
}

interface ParsedBook {
  title: string;
  author: string;
  format: 'EPUB' | 'FB2';
  chapters: BookChapter[];
}

function resolvePath(baseDir: string, rel: string): string {
  const clean = rel.split('#')[0].replace(/^\/+/, '');
  const parts = (baseDir ? `${baseDir}/${clean}` : clean).split('/');
  const out: string[] = [];
  for (const p of parts) {
    if (!p || p === '.') continue;
    if (p === '..') out.pop();
    else out.push(p);
  }
  return out.join('/');
}

function decodeXmlBytes(bytes: Uint8Array): string {
  const head = new TextDecoder('ascii', { fatal: false }).decode(bytes.subarray(0, 200));
  const encMatch = head.match(/encoding=['"]([^'"]+)['"]/i);
  const enc = encMatch ? encMatch[1].toLowerCase() : 'utf-8';
  try {
    return new TextDecoder(enc).decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

function extractParagraphsFromHtml(html: string): { heading: string; paragraphs: string[] } {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const firstHeading = doc.querySelector('h1, h2, h3')?.textContent?.trim() || '';
  const blocks = doc.querySelectorAll('h1, h2, h3, h4, p, li, blockquote');
  const paragraphs: string[] = [];
  blocks.forEach((el) => {
    const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (t) paragraphs.push(t);
  });
  if (paragraphs.length === 0) {
    const bodyText = (doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
    if (bodyText) paragraphs.push(bodyText);
  }
  return { heading: firstHeading, paragraphs };
}

export const EbookReaderTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [book, setBook] = useState<ParsedBook | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [fontSize, setFontSize] = useState(16);
  const [readerTheme, setReaderTheme] = useState<'paper' | 'sepia' | 'night'>('paper');
  const [busy, setBusy] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setBusy(true);
    setError('');
    setBook(null);

    try {
      const ext = f.name.split('.').pop()?.toLowerCase() || '';
      const buf = await f.arrayBuffer();

      if (ext === 'fb2' || ext === 'xml') {
        const xmlStr = decodeXmlBytes(new Uint8Array(buf));
        const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');
        const bookTitle =
          doc.querySelector('title-info > book-title')?.textContent?.trim() ||
          f.name.replace(/\.[^.]+$/, '');
        const firstName = doc.querySelector('title-info > author > first-name')?.textContent?.trim() || '';
        const lastName = doc.querySelector('title-info > author > last-name')?.textContent?.trim() || '';
        const author = [firstName, lastName].filter(Boolean).join(' ') || tx('Автор не указан');

        const body = doc.querySelector('body');
        const sections = body ? Array.from(body.children).filter((el) => el.localName === 'section') : [];
        const chapters: BookChapter[] = [];

        if (sections.length > 0) {
          sections.forEach((sec, idx) => {
            const titleEl = Array.from(sec.children).find((c) => c.localName === 'title');
            const titleText =
              titleEl?.textContent?.replace(/\s+/g, ' ').trim() || `${tx('Глава')} ${idx + 1}`;
            const paras: string[] = [];
            sec.querySelectorAll('p, subtitle, v, cite').forEach((p) => {
              if (titleEl && titleEl.contains(p)) return;
              const txt = (p.textContent || '').replace(/\s+/g, ' ').trim();
              if (txt) paras.push(txt);
            });
            if (paras.length > 0 || titleText) {
              chapters.push({ title: titleText, paragraphs: paras });
            }
          });
        } else if (body) {
          const paras: string[] = [];
          body.querySelectorAll('p').forEach((p) => {
            const txt = (p.textContent || '').replace(/\s+/g, ' ').trim();
            if (txt) paras.push(txt);
          });
          chapters.push({ title: bookTitle, paragraphs: paras });
        }

        if (chapters.length === 0) throw new Error('EMPTY_BOOK');
        setFile(f);
        setBook({ title: bookTitle, author, format: 'FB2', chapters });
        setActiveIdx(0);
      } else {
        const zip = await JSZip.loadAsync(buf);
        const parser = new DOMParser();

        let opfPath = '';
        const containerEntry = zip.file('META-INF/container.xml');
        if (containerEntry) {
          const cDoc = parser.parseFromString(await containerEntry.async('text'), 'application/xml');
          opfPath = cDoc.querySelector('rootfile')?.getAttribute('full-path') || '';
        }
        if (!opfPath) {
          opfPath = Object.keys(zip.files).find((k) => /\.opf$/i.test(k)) || '';
        }
        if (!opfPath || !zip.file(opfPath)) {
          throw new Error('NO_OPF');
        }

        const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';
        const opfDoc = parser.parseFromString(await zip.file(opfPath)!.async('text'), 'application/xml');

        const titleEl = opfDoc.getElementsByTagName('*');
        let bookTitle = f.name.replace(/\.[^.]+$/, '');
        let author = '';
        for (let i = 0; i < titleEl.length; i++) {
          const tag = titleEl[i].localName;
          if (tag === 'title' && titleEl[i].textContent?.trim()) {
            bookTitle = titleEl[i].textContent!.trim();
          } else if (tag === 'creator' && titleEl[i].textContent?.trim() && !author) {
            author = titleEl[i].textContent!.trim();
          }
        }

        const manifestMap = new Map<string, string>();
        opfDoc.querySelectorAll('manifest > item').forEach((item) => {
          const id = item.getAttribute('id') || '';
          const href = item.getAttribute('href') || '';
          if (id && href) manifestMap.set(id, resolvePath(opfDir, decodeURIComponent(href)));
        });

        const spineIds: string[] = [];
        opfDoc.querySelectorAll('spine > itemref').forEach((ref) => {
          const idref = ref.getAttribute('idref');
          if (idref && manifestMap.has(idref)) spineIds.push(manifestMap.get(idref)!);
        });

        const chapterPaths =
          spineIds.length > 0
            ? spineIds
            : Object.keys(zip.files)
                .filter((p) => /\.(xhtml|html|htm)$/i.test(p))
                .sort();

        const chapters: BookChapter[] = [];
        for (let i = 0; i < chapterPaths.length; i++) {
          const entry = zip.file(chapterPaths[i]);
          if (!entry) continue;
          const html = await entry.async('text');
          const { heading, paragraphs } = extractParagraphsFromHtml(html);
          if (paragraphs.length > 0) {
            chapters.push({
              title: heading || `${tx('Глава')} ${chapters.length + 1}`,
              paragraphs,
            });
          }
        }

        if (chapters.length === 0) throw new Error('EMPTY_BOOK');
        setFile(f);
        setBook({
          title: bookTitle,
          author: author || tx('Автор не указан'),
          format: 'EPUB',
          chapters,
        });
        setActiveIdx(0);
      }
    } catch {
      setError('Не удалось прочитать электронную книгу. Проверьте, что это файл .epub или .fb2 без DRM-защиты.');
    } finally {
      setBusy(false);
    }
  };

  const fullText = useMemo(() => {
    if (!book) return '';
    return [
      `${book.title} — ${book.author}`,
      '',
      ...book.chapters.map((ch) => `## ${ch.title}\n\n${ch.paragraphs.join('\n\n')}`),
    ].join('\n\n');
  }, [book]);

  const exportPdf = async () => {
    if (!book || !file) return;
    setExportingPdf(true);
    try {
      const pdf = await PDFDocument.create();
      const pageW = 1190;
      const pageH = 1684;
      const margin = 90;
      const maxW = pageW - margin * 2;
      const lineH = 34;

      let canvas = document.createElement('canvas');
      canvas.width = pageW;
      canvas.height = pageH;
      let ctx = canvas.getContext('2d')!;

      const initPage = () => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, pageW, pageH);
        ctx.fillStyle = '#18181B';
      };

      const flushPage = async () => {
        const pngBytes = await new Promise<ArrayBuffer>((res) =>
          canvas.toBlob((b) => b!.arrayBuffer().then(res), 'image/png')
        );
        const img = await pdf.embedPng(pngBytes);
        const page = pdf.addPage([595, 842]);
        page.drawImage(img, { x: 0, y: 0, width: 595, height: 842 });
        canvas = document.createElement('canvas');
        canvas.width = pageW;
        canvas.height = pageH;
        ctx = canvas.getContext('2d')!;
        initPage();
      };

      initPage();
      let y = margin + 10;

      ctx.font = '700 36px system-ui, -apple-system, sans-serif';
      ctx.fillText(book.title.slice(0, 60), margin, y);
      y += 46;
      ctx.font = '400 22px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#52525B';
      ctx.fillText(book.author.slice(0, 70), margin, y);
      ctx.fillStyle = '#18181B';
      y += 56;

      for (const ch of book.chapters) {
        if (y > pageH - margin - 80) {
          await flushPage();
          y = margin;
        }
        ctx.font = '700 26px system-ui, -apple-system, sans-serif';
        ctx.fillText(ch.title.slice(0, 70), margin, y);
        y += 42;

        ctx.font = '400 22px Georgia, serif';
        for (const para of ch.paragraphs) {
          const words = para.split(/\s+/);
          let line = '';
          for (const word of words) {
            const test = line ? `${line} ${word}` : word;
            if (ctx.measureText(test).width > maxW && line) {
              ctx.fillText(line, margin, y);
              y += lineH;
              line = word;
              if (y > pageH - margin) {
                await flushPage();
                ctx.font = '400 22px Georgia, serif';
                y = margin;
              }
            } else {
              line = test;
            }
          }
          if (line) {
            ctx.fillText(line, margin, y);
            y += lineH + 10;
            if (y > pageH - margin) {
              await flushPage();
              ctx.font = '400 22px Georgia, serif';
              y = margin;
            }
          }
        }
        y += 20;
      }

      if (y > margin) {
        await flushPage();
      }

      const out = await pdf.save();
      const base = file.name.replace(/\.[^.]+$/, '');
      downloadBlob(new Blob([out as BlobPart], { type: 'application/pdf' }), `${base}.pdf`);
    } finally {
      setExportingPdf(false);
    }
  };

  const resetAll = () => {
    setFile(null);
    setBook(null);
    setActiveIdx(0);
    setError('');
  };

  const activeChapter = book?.chapters[activeIdx];
  const themeClasses =
    readerTheme === 'sepia'
      ? 'bg-[#FBF6EB] text-[#3B2E1E] border-[#E8DCC4]'
      : readerTheme === 'night'
        ? 'bg-[#121316] text-[#E4E4E7] border-zinc-800'
        : 'bg-white text-zinc-900 border-zinc-200';

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept=".epub,.fb2,.xml,application/epub+zip"
          title="Загрузите книгу в формате EPUB или FB2"
          subtitle="Удобное чтение с оглавлением в браузере и экспортом книги в TXT, Markdown или PDF"
          onFiles={handleFiles}
        />
      )}

      {busy && (
        <div className="p-6 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#F5F5F7] dark:bg-[#161718] flex items-center justify-center gap-2 text-xs">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{tx('Открываем электронную книгу...')}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-[14px] border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
          {tx(error)}
        </div>
      )}

      {file && book && activeChapter && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <BookOpen className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {book.title}
                </p>
                <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                  {book.author} · {book.format} · {book.chapters.length} {tx('глав')} · {formatBytes(file.size)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={exportingPdf}
                onClick={exportPdf}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-semibold rounded-[11px] luma-btn-dark disabled:opacity-50"
              >
                {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>{tx('Скачать PDF')}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadText(fullText, `${file.name.replace(/\.[^.]+$/, '')}.txt`)}
                className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium rounded-[11px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>.TXT</span>
              </button>
              <CopyButton text={activeChapter.paragraphs.join('\n\n')} label={tx('Копировать главу')} />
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Table of Contents */}
            <div className="lg:col-span-4 space-y-1.5 max-h-[540px] overflow-y-auto pe-1">
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 px-1 pb-1">
                {tx('Оглавление')}
              </p>
              {book.chapters.map((ch, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`w-full text-start px-3 py-2 rounded-[11px] border text-xs transition-colors ${
                    idx === activeIdx
                      ? 'border-[#4A6E16] dark:border-[#B8F25C] bg-[#B8F25C]/15 font-semibold text-zinc-900 dark:text-zinc-100'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] text-zinc-700 dark:text-zinc-300 hover:border-zinc-300'
                  }`}
                >
                  <span className="font-mono text-[10px] text-zinc-400 me-1.5">{idx + 1}.</span>
                  <span className="line-clamp-2">{ch.title}</span>
                </button>
              ))}
            </div>

            {/* Reader Canvas */}
            <div className="lg:col-span-8 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718]">
                <div className="inline-flex items-center gap-1.5">
                  {(['paper', 'sepia', 'night'] as const).map((th) => (
                    <button
                      key={th}
                      type="button"
                      onClick={() => setReaderTheme(th)}
                      className={`h-8 px-2.5 rounded-[8px] text-xs font-medium border ${
                        readerTheme === th
                          ? 'border-[#4A6E16] dark:border-[#B8F25C] bg-[#B8F25C]/15'
                          : 'border-zinc-200 dark:border-zinc-700 text-zinc-500'
                      }`}
                    >
                      {th === 'paper' ? tx('Светлая') : th === 'sepia' ? tx('Сепия') : tx('Тёмная')}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFontSize((s) => Math.max(13, s - 1))}
                    className="w-8 h-8 rounded-[8px] border border-zinc-200 dark:border-zinc-700 text-xs font-mono"
                  >
                    A-
                  </button>
                  <span className="font-mono text-xs tabular-nums w-10 text-center">{fontSize}px</span>
                  <button
                    type="button"
                    onClick={() => setFontSize((s) => Math.min(24, s + 1))}
                    className="w-8 h-8 rounded-[8px] border border-zinc-200 dark:border-zinc-700 text-xs font-mono"
                  >
                    A+
                  </button>
                </div>
              </div>

              <div
                className={`p-6 sm:p-8 rounded-[18px] border min-h-[420px] max-h-[540px] overflow-y-auto space-y-4 ${themeClasses}`}
              >
                <h3 className="text-lg font-bold tracking-tight border-b border-current/10 pb-3">
                  {activeChapter.title}
                </h3>
                <div className="space-y-3 leading-relaxed" style={{ fontSize: `${fontSize}px` }}>
                  {activeChapter.paragraphs.map((p, pIdx) => (
                    <p key={pIdx}>{p}</p>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={activeIdx === 0}
                  onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                  className="h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>{tx('Назад')}</span>
                </button>
                <span className="font-mono text-xs text-zinc-500 tabular-nums">
                  {activeIdx + 1} / {book.chapters.length}
                </span>
                <button
                  type="button"
                  disabled={activeIdx >= book.chapters.length - 1}
                  onClick={() => setActiveIdx((i) => Math.min(book.chapters.length - 1, i + 1))}
                  className="h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <span>{tx('Вперёд')}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
