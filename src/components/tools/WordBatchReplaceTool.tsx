import React, { useState } from 'react';
import JSZip from 'jszip';
import { Download, FileText, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface ReplaceRule {
  id: string;
  find: string;
  replace: string;
}

interface ProcessedDoc {
  name: string;
  size: number;
  replacementsCount: number;
  blob: Blob;
}

const TARGET_XML_REGEX = /^word\/(document|header\d+|footer\d+)\.xml$/;

function getParagraphTextNodes(p: Element): Element[] {
  const result: Element[] = [];
  const walk = (node: Element) => {
    for (const child of Array.from(node.children)) {
      if (child.localName === 't') {
        result.push(child);
      } else {
        walk(child);
      }
    }
  };
  walk(p);
  return result;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function applyBatchReplacementsToXml(
  xmlStr: string,
  rules: ReplaceRule[],
  caseSensitive: boolean
): { xml: string; count: number } {
  const activeRules = rules.filter((r) => r.find.length > 0);
  if (activeRules.length === 0) return { xml: xmlStr, count: 0 };

  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlStr, 'application/xml');
  const paragraphs = Array.from(doc.getElementsByTagName('*')).filter((el) => el.localName === 'p');
  let totalCount = 0;

  for (const p of paragraphs) {
    const tNodes = getParagraphTextNodes(p);
    if (tNodes.length === 0) continue;

    for (const rule of activeRules) {
      const charMap: { nodeIdx: number; offset: number }[] = [];
      let full = '';
      tNodes.forEach((node, nodeIdx) => {
        const text = node.textContent ?? '';
        for (let i = 0; i < text.length; i += 1) {
          charMap.push({ nodeIdx, offset: i });
        }
        full += text;
      });

      const flags = caseSensitive ? 'g' : 'gi';
      const regex = new RegExp(escapeRegExp(rule.find), flags);
      const matches = Array.from(full.matchAll(regex));
      if (matches.length === 0) continue;

      const nodeChars = tNodes.map((n) => (n.textContent ?? '').split(''));
      for (let mIdx = matches.length - 1; mIdx >= 0; mIdx -= 1) {
        const match = matches[mIdx];
        const start = match.index ?? 0;
        const end = start + match[0].length;
        totalCount += 1;

        const affected = new Set<number>();
        for (let pos = start; pos < end; pos += 1) {
          const ref = charMap[pos];
          if (!ref) continue;
          affected.add(ref.nodeIdx);
          nodeChars[ref.nodeIdx][ref.offset] = '';
        }
        const firstRef = charMap[start];
        if (firstRef) {
          nodeChars[firstRef.nodeIdx][firstRef.offset] = rule.replace;
        }
        affected.forEach((ni) => {
          tNodes[ni].setAttribute('xml:space', 'preserve');
        });
      }

      tNodes.forEach((node, idx) => {
        node.textContent = nodeChars[idx].join('');
      });
    }
  }

  return { xml: new XMLSerializer().serializeToString(doc), count: totalCount };
}

export const WordBatchReplaceTool: React.FC = () => {
  const { tx } = useLang();
  const [files, setFiles] = useState<File[]>([]);
  const [rules, setRules] = useState<ReplaceRule[]>([
    { id: '1', find: '2025', replace: '2026' },
  ]);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [results, setResults] = useState<ProcessedDoc[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const addFiles = (incoming: File[]) => {
    const valid = incoming.filter((f) => f.name.toLowerCase().endsWith('.docx'));
    if (valid.length === 0) {
      setError('Выберите файлы в формате .docx');
      return;
    }
    setError('');
    setFiles((prev) => [...prev, ...valid]);
    setResults([]);
  };

  const processAll = async () => {
    if (files.length === 0 || rules.every((r) => !r.find)) return;
    setBusy(true);
    setError('');
    try {
      const processed: ProcessedDoc[] = [];
      for (const f of files) {
        const buf = await f.arrayBuffer();
        const zip = await JSZip.loadAsync(buf);
        let fileCount = 0;

        for (const path of Object.keys(zip.files)) {
          if (!TARGET_XML_REGEX.test(path)) continue;
          const xmlStr = await zip.files[path].async('string');
          const { xml, count } = applyBatchReplacementsToXml(xmlStr, rules, caseSensitive);
          if (count > 0) {
            zip.file(path, xml);
            fileCount += count;
          }
        }

        const blob = await zip.generateAsync({
          type: 'blob',
          mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        });
        processed.push({
          name: f.name,
          size: blob.size,
          replacementsCount: fileCount,
          blob,
        });
      }
      setResults(processed);
    } catch {
      setError('Не удалось обработать один из файлов .docx. Проверьте целостность документов.');
    } finally {
      setBusy(false);
    }
  };

  const downloadZip = async () => {
    if (results.length === 0) return;
    const zip = new JSZip();
    results.forEach((r) => {
      zip.file(r.name, r.blob);
    });
    const out = await zip.generateAsync({ type: 'blob' });
    downloadBlob(out, 'word-updated-batch.zip');
  };

  return (
    <div className="space-y-4">
      <DropZone
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        multiple
        compact={files.length > 0}
        title={files.length > 0 ? 'Добавить ещё документы Word (.docx)' : 'Загрузите один или несколько файлов Word (.docx)'}
        subtitle="Массово заменим реквизиты, даты, ФИО или суммы во всех файлах сразу с сохранением форматирования"
        onFiles={addFiles}
      />

      {error && (
        <div className="p-3.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50 dark:bg-red-950/20">
          {tx(error)}
        </div>
      )}

      {files.length > 0 && (
        <div className="p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {tx('Правила замены')}
            </h3>
            <label className="inline-flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => setCaseSensitive(e.target.checked)}
                className="accent-[#1D4ED8] dark:accent-[#3B82F6]"
              />
              <span>{tx('Учитывать регистр')}</span>
            </label>
          </div>

          <div className="space-y-2">
            {rules.map((rule) => (
              <div key={rule.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={rule.find}
                  onChange={(e) =>
                    setRules((prev) =>
                      prev.map((r) => (r.id === rule.id ? { ...r, find: e.target.value } : r))
                    )
                  }
                  placeholder={tx('Найти текст...')}
                  className="sm:col-span-5 min-h-[38px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                />
                <input
                  type="text"
                  value={rule.replace}
                  onChange={(e) =>
                    setRules((prev) =>
                      prev.map((r) => (r.id === rule.id ? { ...r, replace: e.target.value } : r))
                    )
                  }
                  placeholder={tx('Заменить на...')}
                  className="sm:col-span-6 min-h-[38px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
                />
                <button
                  type="button"
                  disabled={rules.length === 1}
                  onClick={() => setRules((prev) => prev.filter((r) => r.id !== rule.id))}
                  className="sm:col-span-1 min-h-[38px] inline-flex items-center justify-center text-zinc-400 hover:text-rose-500 disabled:opacity-30"
                  title={tx('Удалить правило')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={() =>
                setRules((prev) => [
                  ...prev,
                  { id: String(Date.now()), find: '', replace: '' },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-md hover:border-zinc-900 dark:hover:border-zinc-300"
            >
              <Plus className="w-3.5 h-3.5" />
              {tx('Добавить замену')}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={processAll}
                className="inline-flex items-center gap-2 px-4 min-h-[38px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md disabled:opacity-40"
              >
                {busy ? tx('Обработка...') : `${tx('Заменить в')} ${files.length} ${tx('файл.')}`}
              </button>

              {results.length > 0 && (
                <button
                  type="button"
                  onClick={downloadZip}
                  className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-md"
                >
                  <Download className="w-3.5 h-3.5" />
                  {tx('Скачать все в ZIP')}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setFiles([]);
                  setResults([]);
                }}
                className="inline-flex items-center gap-1 px-2.5 min-h-[38px] text-xs text-zinc-500 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {files.length > 0 && (
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] divide-y divide-zinc-200 dark:divide-zinc-800">
          {(results.length > 0
            ? results
            : files.map((f) => ({ name: f.name, size: f.size, replacementsCount: -1, blob: null }))
          ).map((item, idx) => (
            <div key={`${item.name}-${idx}`} className="p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                  {item.name}
                </span>
                <span className="font-mono text-[11px] text-zinc-400 tabular-nums shrink-0">
                  {formatBytes(item.size)}
                </span>
              </div>

              {item.replacementsCount >= 0 ? (
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {tx('Замен:')} {item.replacementsCount}
                  </span>
                  {item.blob && (
                    <button
                      type="button"
                      onClick={() => downloadBlob(item.blob!, item.name.replace(/\.docx$/i, '-updated.docx'))}
                      className="inline-flex items-center gap-1 px-2.5 min-h-[32px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:border-zinc-950 rounded"
                    >
                      <Download className="w-3.5 h-3.5" />
                      .docx
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-[11px] text-zinc-400">{tx('Готов к замене')}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
