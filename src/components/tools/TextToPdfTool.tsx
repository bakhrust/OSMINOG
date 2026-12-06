import React, { useEffect, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Download } from 'lucide-react';
import { downloadBlob } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import type { Lang } from '../../utils/i18n';

type PageFormat = 'a4' | 'letter';
type FontStyle = 'sans' | 'mono';

const SAMPLE_BY_LANG: Record<Lang, string> = {
  ru: `Техническое задание · Octopus

1. Цель проекта
Подготовить локальный документ с поддержкой кириллицы и автоматическим переносом длинных абзацев на новые страницы.

2. Основные требования
- Обработка происходит полностью в браузере без отправки текста на сервер.
- Поддерживаются пустые строки для разделения смысловых блоков.
- Итоговый файл формируется в стандартном формате PDF (A4 или US Letter).`,
  en: `Project Specification · Octopus

1. Objective
Generate a local PDF document with full Unicode support and automatic line wrapping across pages.

2. Key Requirements
- Processing runs 100% locally inside your browser without uploading text to servers.
- Blank lines cleanly separate logical blocks.
- Output is exported in standard A4 or US Letter PDF format.`,
  ja: `仕様書 · Octopus

1. プロジェクトの目的
多言語テキストに対応し、長い段落を自動改行してPDFドキュメントをローカル作成します。

2. 主な要件
- 処理はサーバーへ送信せずブラウザ内で完結します。
- 空行でセクションを整理できます。
- 出力は標準的なA4またはUS Letter形式のPDFになります。`,
  ko: `프로젝트 사양서 · Octopus

1. 목적
다국어 텍스트를 지원하며 긴 문단을 자동으로 줄바꿈하여 로컬 PDF 문서를 생성합니다.

2. 주요 요구사항
- 모든 처리는 서버 전송 없이 브라우저에서 로컬로 실행됩니다.
- 빈 줄로 단락과 블록을 깔끔하게 구분할 수 있습니다.
- 표준 A4 또는 US Letter PDF 형식으로 저장됩니다.`,
  ar: `مواصفات المشروع · Octopus

1. الهدف
إعداد مستند PDF محلي مع دعم كامل للغة العربية والتفاف الأسطر تلقائياً عبر الصفحات.

2. المتطلبات الأساسية
- تتم المعالجة بالكامل داخل المتصفح دون إرسال النصوص إلى أي خادم.
- الأسطر الفارغة تفصل الفقرات والأقسام بوضوح.
- يتم تصدير الملف بصيغة PDF القياسية (A4 أو US Letter).`,
  zh: `项目需求说明书 · Octopus

1. 项目目标
生成支持多语言文本且自动换页排版的本地 PDF 文档。

2. 核心要求
- 全程在浏览器本地完成处理，绝不将文本上传至服务器。
- 支持使用空行分隔不同语义段落。
- 最终输出为标准 A4 或 US Letter 尺寸的 PDF 文件。`,
  fr: `Cahier des charges · Octopus

1. Objectif
Générer un document PDF local avec prise en charge Unicode et retour à la ligne automatique.

2. Exigences principales
- Traitement 100 % local dans votre navigateur sans envoi sur serveur.
- Les lignes vides séparent clairement les paragraphes.
- Export au format PDF standard A4 ou US Letter.`,
};

function wrapParagraphs(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  const rawLines = text.replace(/\r\n/g, '\n').split('\n');

  for (const raw of rawLines) {
    if (!raw.trim()) {
      lines.push('');
      continue;
    }
    const words = raw.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export const TextToPdfTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [title, setTitle] = useState('document-octopus');
  const [content, setContent] = useState(SAMPLE_BY_LANG[lang]);
  const [edited, setEdited] = useState(false);
  const [pageSize, setPageSize] = useState<PageFormat>('a4');
  const [fontStyle, setFontStyle] = useState<FontStyle>('sans');
  const [fontSize, setFontSize] = useState(14);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!edited) {
      setContent(SAMPLE_BY_LANG[lang]);
    }
  }, [lang, edited]);

  const exportPdf = async () => {
    if (!content.trim()) return;
    setBusy(true);
    try {
      // PDF points (72 dpi), render at 2x resolution onto canvas for sharp Cyrillic glyphs
      const ptWidth = pageSize === 'a4' ? 595.28 : 612;
      const ptHeight = pageSize === 'a4' ? 841.89 : 792;
      const scale = 2;
      const canvasW = Math.round(ptWidth * scale);
      const canvasH = Math.round(ptHeight * scale);
      const margin = 52 * scale;
      const usableW = canvasW - margin * 2;
      const pxFont = fontSize * scale;
      const lineHeight = Math.round(pxFont * 1.5);

      const canvas = document.createElement('canvas');
      canvas.width = canvasW;
      canvas.height = canvasH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const fontFamily =
        fontStyle === 'mono'
          ? '"JetBrains Mono", monospace'
          : 'Onest, Manrope, system-ui, sans-serif';
      ctx.font = `${pxFont}px ${fontFamily}`;

      const wrapped = wrapParagraphs(ctx, content, usableW);
      const linesPerPage = Math.max(1, Math.floor((canvasH - margin * 2) / lineHeight));

      const pdf = await PDFDocument.create();
      if (title.trim()) pdf.setTitle(title.trim());

      for (let i = 0; i < wrapped.length; i += linesPerPage) {
        const chunk = wrapped.slice(i, i + linesPerPage);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvasW, canvasH);
        ctx.fillStyle = '#18181B';
        ctx.font = `${pxFont}px ${fontFamily}`;
        ctx.textBaseline = 'top';

        chunk.forEach((line, rowIdx) => {
          if (line) {
            ctx.fillText(line, margin, margin + rowIdx * lineHeight);
          }
        });

        const pngBlob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
        if (!pngBlob) continue;
        const pngImage = await pdf.embedPng(await pngBlob.arrayBuffer());
        const page = pdf.addPage([ptWidth, ptHeight]);
        page.drawImage(pngImage, { x: 0, y: 0, width: ptWidth, height: ptHeight });
      }

      const bytes = await pdf.save();
      const safeName = (title.trim() || 'document').replace(/[^a-zA-Z0-9_-]/g, '-');
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${safeName}.pdf`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={tx('Имя файла')}
            className="min-h-[42px] px-3 text-xs font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl w-44"
          />

          <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-xl">
            {(['a4', 'letter'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setPageSize(fmt)}
                className={`px-3 min-h-[34px] text-xs font-medium uppercase rounded-lg transition-colors ${
                  pageSize === fmt
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                    : 'text-zinc-500'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-xl">
            {(
              [
                ['sans', 'Обычный'],
                ['mono', 'Моно'],
              ] as const
            ).map(([st, label]) => (
              <button
                key={st}
                type="button"
                onClick={() => setFontStyle(st)}
                className={`px-3 min-h-[34px] text-xs font-medium rounded-lg transition-colors ${
                  fontStyle === st
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                    : 'text-zinc-500'
                }`}
              >
                {tx(label)}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-zinc-500">
            <span>{tx('Кегль:')}</span>
            <select
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="min-h-[38px] px-2.5 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-xs font-mono"
            >
              {[11, 12, 14, 16, 18].map((sz) => (
                <option key={sz} value={sz}>
                  {sz} pt
                </option>
              ))}
            </select>
          </label>
        </div>

        <button
          type="button"
          disabled={busy || !content.trim()}
          onClick={exportPdf}
          className="inline-flex items-center gap-2 px-5 min-h-[44px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-xl transition-colors"
        >
          <Download className="w-4 h-4" />
          {busy ? tx('Сборка...') : tx('Экспорт в PDF')}
        </button>
      </div>

      <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4 sm:p-5">
        <textarea
          value={content}
          onChange={(e) => {
            setEdited(true);
            setContent(e.target.value);
          }}
          rows={14}
          placeholder={tx('Вставьте или напишите текст для сохранения в PDF...')}
          className={`w-full p-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
            fontStyle === 'mono' ? 'font-mono' : ''
          }`}
        />
      </div>
    </div>
  );
};
