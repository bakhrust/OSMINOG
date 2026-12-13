import React, { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun } from 'docx';
import { Check, Copy, Download, FileText, Sparkles } from 'lucide-react';
import { DropZone } from '../DropZone';
import { parseDocxFile, ParsedDocx } from '../../utils/docxParser';
import { copyToClipboard, downloadBlob, downloadText, formatBytes, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const WordReaderTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedDocx | null>(null);
  const [tab, setTab] = useState<'preview' | 'text' | 'media'>('preview');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      parsed?.media.forEach((m) => URL.revokeObjectURL(m.url));
    };
  }, [parsed]);

  const loadDocx = async (files: File[]) => {
    setError(null);
    const f = files[0];
    if (!f) return;
    if (!f.name.toLowerCase().endsWith('.docx')) {
      setError('Пожалуйста, выберите файл в формате .docx.');
      return;
    }
    try {
      const result = await parseDocxFile(f);
      setFile(f);
      setParsed(result);
      setTab('preview');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось открыть документ .docx.');
    }
  };

  const downloadAllMedia = async () => {
    if (!parsed || parsed.media.length === 0) return;
    const zip = new JSZip();
    parsed.media.forEach((m) => zip.file(m.name, m.blob));
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, replaceFileExtension(file?.name || 'word.docx', 'images.zip'));
  };

  const copyPlain = async () => {
    if (!parsed) return;
    if (await copyToClipboard(parsed.plainText)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  };

  const loadSampleDocx = async () => {
    const isRu = lang === 'ru';
    const doc = new Document({
      title: isRu ? 'Бриф проекта — InTab' : 'Project Brief — InTab',
      creator: 'InTab',
      sections: [
        {
          children: [
            new Paragraph({
              heading: HeadingLevel.HEADING_1,
              children: [new TextRun(isRu ? 'Краткий бриф продукта' : 'Product Launch Brief')],
            }),
            new Paragraph({
              children: [
                new TextRun(
                  isRu
                    ? 'Этот пример .docx создан прямо в браузере без обращения к серверу. Вы можете изучить структуру абзацев, таблицу и экспортировать текст в Markdown.'
                    : 'This sample .docx document was generated locally in your browser with zero server calls. Inspect headings, tables, or export to Markdown and TXT.'
                ),
              ],
            }),
            new Paragraph({
              heading: HeadingLevel.HEADING_2,
              children: [new TextRun(isRu ? 'Ключевые этапы' : 'Launch Milestones')],
            }),
            new Table({
              rows: [
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph(isRu ? 'Этап' : 'Milestone')] }),
                    new TableCell({ children: [new Paragraph(isRu ? 'Ответственный' : 'Owner')] }),
                    new TableCell({ children: [new Paragraph(isRu ? 'Статус' : 'Status')] }),
                  ],
                }),
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph(isRu ? 'Проверка инструментов' : 'Tool QA & Audit')] }),
                    new TableCell({ children: [new Paragraph(isRu ? 'Команда разработки' : 'Engineering')] }),
                    new TableCell({ children: [new Paragraph(isRu ? 'Завершено' : 'Completed')] }),
                  ],
                }),
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph(isRu ? 'Публикация релиза' : 'ProductHunt Release')] }),
                    new TableCell({ children: [new Paragraph(isRu ? 'Продукт' : 'Product')] }),
                    new TableCell({ children: [new Paragraph(isRu ? 'Готово к старту' : 'Ready')] }),
                  ],
                }),
              ],
            }),
          ],
        },
      ],
    });
    const blob = await Packer.toBlob(doc);
    const sampleFile = new File([blob], 'sample-brief-intab.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    await loadDocx([sampleFile]);
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        compact={Boolean(parsed)}
        title="Выберите Word-документ (.docx)"
        subtitle="Чтение структуры и таблиц, подсчёт слов, извлечение картинок и экспорт в Markdown"
        onFiles={loadDocx}
      />

      {!parsed && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void loadSampleDocx()}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[34px] text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/10 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45 rounded-[10px] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
            <span>{tx('Попробовать с примером')}</span>
          </button>
        </div>
      )}

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {parsed && file && (
        <div className="space-y-4">
          {/* Stats & actions bar */}
          <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-5 h-5 text-[#2563EB] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">
                  {parsed.meta.title || file.name}
                </p>
                <p className="text-xs text-zinc-500 tabular-nums">
                  {formatBytes(file.size)} · {parsed.stats.words} {tx('слов')} · {parsed.stats.paragraphs} {tx('абз.')} ·{' '}
                  {parsed.stats.tables} {tx('табл.')} · {parsed.stats.images} {tx('фото')}
                  {parsed.meta.creator ? ` · ${tx('Автор:')} ${parsed.meta.creator}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyPlain}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? tx('Скопировано') : tx('Копировать текст')}
              </button>
              <button
                type="button"
                onClick={() => downloadText(parsed.plainText, replaceFileExtension(file.name, 'txt'))}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl"
              >
                <Download className="w-3.5 h-3.5" />
                TXT
              </button>
              <button
                type="button"
                onClick={() => downloadText(parsed.markdown, replaceFileExtension(file.name, 'md'))}
                className="inline-flex items-center gap-1.5 px-4 min-h-[40px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl"
              >
                <Download className="w-3.5 h-3.5" />
                Markdown
              </button>
            </div>
          </div>

          {/* View tabs */}
          <div className="flex items-center gap-1 p-1 bg-zinc-200/70 dark:bg-zinc-900 rounded-xl w-fit">
            {(
              [
                ['preview', tx('Документ')],
                ['text', tx('Чистый текст')],
                ['media', `${tx('Картинки')} (${parsed.media.length})`],
              ] as const
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`px-3.5 min-h-[38px] text-xs font-medium rounded-lg transition-colors ${
                  tab === t
                    ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'preview' && (
            <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-6 sm:p-8 space-y-4">
              {parsed.blocks.length === 0 ? (
                <p className="text-sm text-zinc-500">{tx('Текстовые блоки не обнаружены.')}</p>
              ) : (
                parsed.blocks.map((block, idx) => {
                  if (block.type === 'heading') {
                    const cls =
                      block.level === 1
                        ? 'font-display text-2xl font-bold pt-2'
                        : block.level === 2
                          ? 'font-display text-xl font-bold pt-2'
                          : 'font-display text-base font-bold pt-1';
                    return (
                      <h3 key={idx} className={cls}>
                        {block.text}
                      </h3>
                    );
                  }
                  if (block.type === 'table') {
                    return (
                      <div key={idx} className="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded-xl">
                        <table className="w-full text-xs border-collapse">
                          <tbody>
                            {block.rows.map((row, rIdx) => (
                              <tr
                                key={rIdx}
                                className={`border-b border-zinc-100 dark:border-zinc-800 ${
                                  rIdx === 0 ? 'bg-zinc-50 dark:bg-zinc-900 font-semibold' : ''
                                }`}
                              >
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className="px-3 py-2 border-r border-zinc-100 dark:border-zinc-800 last:border-r-0"
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  }
                  return (
                    <p
                      key={idx}
                      className={`text-sm leading-relaxed text-zinc-800 dark:text-zinc-200 ${
                        block.isListItem ? 'pl-4' : ''
                      }`}
                    >
                      {block.isListItem && <span className="mr-2 text-[#2563EB]">•</span>}
                      {block.runs.map((r, rIdx) => (
                        <span
                          key={rIdx}
                          className={`${r.bold ? 'font-semibold' : ''} ${r.italic ? 'italic' : ''}`}
                        >
                          {r.text}
                        </span>
                      ))}
                    </p>
                  );
                })
              )}
            </div>
          )}

          {tab === 'text' && (
            <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4">
              <textarea
                readOnly
                value={parsed.plainText}
                rows={16}
                className="w-full p-3.5 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none"
              />
            </div>
          )}

          {tab === 'media' && (
            <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
              {parsed.media.length === 0 ? (
                <p className="text-sm text-zinc-500 text-center py-8">
                  {tx('В этом документе нет встроенных изображений.')}
                </p>
              ) : (
                <>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={downloadAllMedia}
                      className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {tx('Скачать все в ZIP')}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {parsed.media.map((m) => (
                      <div
                        key={m.name}
                        className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-2.5 space-y-2"
                      >
                        <img
                          src={m.url}
                          alt={m.name}
                          className="w-full h-32 object-contain bg-zinc-50 dark:bg-zinc-900 rounded-lg"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-zinc-500 truncate">{m.name}</span>
                          <button
                            type="button"
                            onClick={() => downloadBlob(m.blob, m.name)}
                            aria-label={`${tx('Скачать')} ${m.name}`}
                            className="p-1.5 text-[#2563EB] hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg shrink-0"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
