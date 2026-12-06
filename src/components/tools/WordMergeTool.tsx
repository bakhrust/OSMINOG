import React, { useState } from 'react';
import {
  Document,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { ArrowDown, ArrowUp, Download, FileText, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { ParsedDocx, parseDocxFile } from '../../utils/docxParser';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface DocItem {
  id: string;
  file: File;
  parsed: ParsedDocx;
}

export const WordMergeTool: React.FC = () => {
  const { tx } = useLang();
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [separator, setSeparator] = useState<'page' | 'blank' | 'none'>('page');
  const [fileName, setFileName] = useState('merged-document');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const addFiles = async (files: File[]) => {
    setBusy(true);
    setError('');
    try {
      const added: DocItem[] = [];
      for (const f of files) {
        const parsed = await parseDocxFile(f);
        added.push({
          id: `${f.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file: f,
          parsed,
        });
      }
      setDocs((prev) => [...prev, ...added]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка чтения одного из файлов .docx.');
    } finally {
      setBusy(false);
    }
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= docs.length) return;
    setDocs((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const mergeAndDownload = async () => {
    if (docs.length < 2) return;
    setBusy(true);
    try {
      const children: (Paragraph | Table)[] = [];

      docs.forEach((docItem, dIdx) => {
        if (dIdx > 0) {
          if (separator === 'page') {
            children.push(new Paragraph({ children: [new PageBreak()] }));
          } else if (separator === 'blank') {
            children.push(new Paragraph({ text: '' }));
          }
        }

        docItem.parsed.blocks.forEach((block) => {
          if (block.type === 'heading') {
            const level =
              block.level === 1
                ? HeadingLevel.HEADING_1
                : block.level === 2
                  ? HeadingLevel.HEADING_2
                  : HeadingLevel.HEADING_3;
            children.push(
              new Paragraph({
                heading: level,
                spacing: { before: 200, after: 100 },
                children: [new TextRun({ text: block.text, bold: true })],
              })
            );
          } else if (block.type === 'paragraph') {
            children.push(
              new Paragraph({
                bullet: block.isListItem ? { level: 0 } : undefined,
                spacing: { after: 100 },
                children: block.runs.map(
                  (r) =>
                    new TextRun({
                      text: r.text,
                      bold: r.bold,
                      italics: r.italic,
                    })
                ),
              })
            );
          } else if (block.type === 'table') {
            children.push(
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: block.rows.map(
                  (row) =>
                    new TableRow({
                      children: row.map(
                        (cell) =>
                          new TableCell({
                            children: [new Paragraph({ text: cell })],
                          })
                      ),
                    })
                ),
              })
            );
          }
        });
      });

      const merged = new Document({
        creator: 'Octopus',
        sections: [{ children }],
      });
      const blob = await Packer.toBlob(merged);
      const safe = (fileName.trim() || 'merged-document').replace(/[^a-zA-Z0-9_-]/g, '-');
      downloadBlob(blob, `${safe}.docx`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <DropZone
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        multiple
        compact={docs.length > 0}
        title="Выберите 2 и более файлов Word (.docx)"
        subtitle="Объединим текст, заголовки, списки и таблицы в один документ .docx"
        onFiles={addFiles}
      />

      {error && (
        <div className="p-4 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50 dark:bg-red-950/20">
          {tx(error)}
        </div>
      )}

      {docs.length > 0 && (
        <>
          <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder={tx('Имя файла')}
                className="min-h-[40px] px-3 text-xs font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md w-44"
              />
              <select
                value={separator}
                onChange={(e) => setSeparator(e.target.value as 'page' | 'blank' | 'none')}
                className="min-h-[40px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <option value="page">{tx('С новой страницы (разрыв)')}</option>
                <option value="blank">{tx('Пустая строка между файлами')}</option>
                <option value="none">{tx('Без разделителя')}</option>
              </select>
            </div>

            <button
              type="button"
              disabled={busy || docs.length < 2}
              onClick={mergeAndDownload}
              className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 disabled:opacity-45 rounded-md transition-colors"
            >
              <Download className="w-4 h-4" />
              {busy ? tx('Объединение...') : `${tx('Склеить')} ${docs.length} ${tx('файла (.docx)')}`}
            </button>
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg bg-[#FCFCFD] dark:bg-[#16181E] divide-y divide-zinc-200 dark:divide-zinc-800">
            {docs.map((item, idx) => (
              <div key={item.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-zinc-400 w-5 tabular-nums">{idx + 1}.</span>
                  <FileText className="w-4 h-4 text-zinc-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50 truncate">
                      {item.file.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {formatBytes(item.file.size)} · {tx('Абзацев:')} {item.parsed.stats.paragraphs} · {tx('Таблиц:')} {item.parsed.stats.tables}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    aria-label={tx('Выше')}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 disabled:opacity-30 rounded-md"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === docs.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    aria-label={tx('Ниже')}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-100 disabled:opacity-30 rounded-md"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDocs((prev) => prev.filter((d) => d.id !== item.id))}
                    aria-label={tx('Удалить')}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-400 hover:text-red-600 rounded-md"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
