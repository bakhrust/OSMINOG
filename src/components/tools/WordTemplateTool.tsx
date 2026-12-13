import React, { useState } from 'react';
import JSZip from 'jszip';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import { Download, FileText, RotateCcw, Sparkles } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import type { Lang } from '../../utils/i18n';

interface FoundField {
  key: string;
  count: number;
}

const SAMPLE_LINES_BY_LANG: Record<Lang, [string, string, string, string, string]> = {
  ru: [
    'АКТ ВЫПОЛНЕННЫХ РАБОТ № {{Номер}}',
    'Дата составления: {{Дата}}',
    'Исполнитель: {{Исполнитель}}',
    'Заказчик: {{Заказчик}}',
    'Итоговая стоимость работ составляет {{Сумма}} руб.',
  ],
  en: [
    'CERTIFICATE OF COMPLETION #{{Number}}',
    'Date: {{Date}}',
    'Contractor: {{Contractor}}',
    'Client: {{Client}}',
    'Total service fee: {{Amount}} USD.',
  ],
  ja: [
    '業務完了証明書 No.{{番号}}',
    '作成日: {{日付}}',
    '受託者: {{受託者}}',
    '委託者: {{委託者}}',
    '合計金額: {{金額}} 円',
  ],
  ko: [
    '업무 완료 확인서 제{{번호}}호',
    '작성일: {{날짜}}',
    '수급인: {{수급인}}',
    '발주자: {{발주자}}',
    '총 계약 금액: {{금액}} 원',
  ],
  ar: [
    'شهادة إنجاز أعمال رقم {{الرقم}}',
    'تاريخ التحرير: {{التاريخ}}',
    'المنفذ: {{المنفذ}}',
    'العميل: {{العميل}}',
    'القيمة الإجمالية للأعمال: {{المبلغ}}',
  ],
  zh: [
    '项目验收单 编号 {{编号}}',
    '日期：{{日期}}',
    '服务方：{{服务方}}',
    '客户方：{{客户方}}',
    '项目总金额为 {{金额}} 元。',
  ],
  fr: [
    'ATTESTATION DE RÉALISATION N° {{Numéro}}',
    'Date : {{Date}}',
    'Prestataire : {{Prestataire}}',
    'Client : {{Client}}',
    'Montant total des prestations : {{Montant}} EUR.',
  ],
};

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

function scanPlaceholdersInXml(xmlStr: string): Map<string, number> {
  const counts = new Map<string, number>();
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlStr, 'application/xml');
  const paragraphs = Array.from(doc.getElementsByTagName('*')).filter((el) => el.localName === 'p');

  for (const p of paragraphs) {
    const tNodes = getParagraphTextNodes(p);
    const full = tNodes.map((t) => t.textContent ?? '').join('');
    const matches = full.matchAll(/\{\{([^{}]+)\}\}/g);
    for (const m of matches) {
      const key = m[1].trim();
      if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

function replacePlaceholdersInXml(xmlStr: string, values: Record<string, string>): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlStr, 'application/xml');
  const paragraphs = Array.from(doc.getElementsByTagName('*')).filter((el) => el.localName === 'p');

  for (const p of paragraphs) {
    const tNodes = getParagraphTextNodes(p);
    if (tNodes.length === 0) continue;

    // Build character offset map -> { nodeIdx, charOffset }
    const charMap: { nodeIdx: number; offset: number }[] = [];
    let full = '';
    tNodes.forEach((node, nodeIdx) => {
      const text = node.textContent ?? '';
      for (let i = 0; i < text.length; i += 1) {
        charMap.push({ nodeIdx, offset: i });
      }
      full += text;
    });

    const matches = Array.from(full.matchAll(/\{\{([^{}]+)\}\}/g));
    if (matches.length === 0) continue;

    // Work on mutable string arrays per node, replacing matches from end to start
    const nodeChars = tNodes.map((n) => (n.textContent ?? '').split(''));

    for (let mIdx = matches.length - 1; mIdx >= 0; mIdx -= 1) {
      const match = matches[mIdx];
      const key = match[1].trim();
      if (!(key in values)) continue;
      const start = match.index ?? 0;
      const end = start + match[0].length;
      const replacement = values[key] ?? '';

      const affectedNodes = new Set<number>();
      for (let pos = start; pos < end; pos += 1) {
        const ref = charMap[pos];
        if (!ref) continue;
        affectedNodes.add(ref.nodeIdx);
        nodeChars[ref.nodeIdx][ref.offset] = '';
      }
      const firstRef = charMap[start];
      if (firstRef) {
        nodeChars[firstRef.nodeIdx][firstRef.offset] = replacement;
      }
      // Ensure xml:space="preserve" if leading/trailing spaces exist
      affectedNodes.forEach((ni) => {
        tNodes[ni].setAttribute('xml:space', 'preserve');
      });
    }

    tNodes.forEach((node, idx) => {
      node.textContent = nodeChars[idx].join('');
    });
  }

  return new XMLSerializer().serializeToString(doc);
}

export const WordTemplateTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [zipData, setZipData] = useState<ArrayBuffer | null>(null);
  const [fields, setFields] = useState<FoundField[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setBusy(true);
    setError('');
    try {
      const buf = await f.arrayBuffer();
      const zip = await JSZip.loadAsync(buf);
      const totals = new Map<string, number>();

      for (const path of Object.keys(zip.files)) {
        if (!TARGET_XML_REGEX.test(path)) continue;
        const xmlStr = await zip.files[path].async('string');
        const map = scanPlaceholdersInXml(xmlStr);
        map.forEach((cnt, key) => totals.set(key, (totals.get(key) ?? 0) + cnt));
      }

      const found: FoundField[] = Array.from(totals.entries()).map(([key, count]) => ({
        key,
        count,
      }));
      const initValues: Record<string, string> = {};
      found.forEach((item) => {
        initValues[item.key] = '';
      });

      setFile(f);
      setZipData(buf);
      setFields(found);
      setValues(initValues);
    } catch {
      setError('Не удалось разобрать шаблон .docx. Проверьте целостность файла.');
    } finally {
      setBusy(false);
    }
  };

  const buildSampleTemplateBlob = async () => {
    const [title, line1, line2, line3, line4] = SAMPLE_LINES_BY_LANG[lang] ?? SAMPLE_LINES_BY_LANG.en;
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              spacing: { after: 200 },
              children: [new TextRun({ text: title, bold: true, size: 28 })],
            }),
            new Paragraph({
              spacing: { after: 140 },
              children: [new TextRun({ text: line1, size: 22 })],
            }),
            new Paragraph({
              spacing: { after: 140 },
              children: [new TextRun({ text: line2, size: 22 })],
            }),
            new Paragraph({
              spacing: { after: 140 },
              children: [new TextRun({ text: line3, size: 22 })],
            }),
            new Paragraph({
              spacing: { after: 140 },
              children: [new TextRun({ text: line4, size: 22 })],
            }),
          ],
        },
      ],
    });
    return Packer.toBlob(doc);
  };

  const downloadSampleTemplate = async () => {
    const blob = await buildSampleTemplateBlob();
    downloadBlob(blob, 'template-sample-intab.docx');
  };

  const loadSampleTemplate = async () => {
    const blob = await buildSampleTemplateBlob();
    const sampleFile = new File([blob], 'template-sample-intab.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    await handleFile([sampleFile]);
  };

  const generateFilledDocx = async () => {
    if (!file || !zipData) return;
    setBusy(true);
    try {
      const zip = await JSZip.loadAsync(zipData);
      for (const path of Object.keys(zip.files)) {
        if (!TARGET_XML_REGEX.test(path)) continue;
        const xmlStr = await zip.files[path].async('string');
        const updated = replacePlaceholdersInXml(xmlStr, values);
        zip.file(path, updated);
      }
      const blob = await zip.generateAsync({
        type: 'blob',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      const base = replaceFileExtension(file.name, '').replace(/\.$/, '');
      downloadBlob(blob, `${base}-filled.docx`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {!file && (
        <div className="space-y-3">
          <DropZone
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            title="Загрузите шаблон Word (.docx) с метками {{Поле}}"
            subtitle="Автоматически найдём все переменные вида {{ФИО}}, {{Дата}}, {{Сумма}} и сохраним исходное оформление"
            onFiles={handleFile}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => void loadSampleTemplate()}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[34px] text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/10 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45 rounded-[10px] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
              <span>{tx('Попробовать с примером')}</span>
            </button>
            <button
              type="button"
              onClick={downloadSampleTemplate}
              className="text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 underline underline-offset-4 min-h-[36px]"
            >
              {tx('Скачать пример шаблона .docx')}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50 dark:bg-red-950/20">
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
                  {tx('Найдено полей для заполнения:')} {fields.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {fields.length > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={generateFilledDocx}
                  className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 disabled:opacity-50 rounded-md transition-colors"
                >
                  <Download className="w-4 h-4" />
                  {busy ? tx('Сборка...') : tx('Скачать готовый .docx')}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setZipData(null);
                  setFields([]);
                  setValues({});
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tx('Другой шаблон')}
              </button>
            </div>
          </div>

          {fields.length === 0 ? (
            <div className="p-8 text-center border border-zinc-200 dark:border-zinc-800 rounded-lg bg-[#FCFCFD] dark:bg-[#16181E] space-y-2">
              <p className="text-sm text-zinc-700 dark:text-zinc-300">
                {tx('В файле не найдено меток формата')} <span className="font-mono">{'{{...}}'}</span>.
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {tx('Добавьте в текст Word-документа переменные в двойных фигурных скобках, например')} {'{{Name}}'} / {'{{Date}}'}.
              </p>
            </div>
          ) : (
            <div className="p-4 sm:p-5 border border-zinc-200 dark:border-zinc-800 rounded-lg bg-[#FCFCFD] dark:bg-[#16181E] grid grid-cols-1 sm:grid-cols-2 gap-4">
              {fields.map((field) => (
                <label key={field.key} className="space-y-1.5 block">
                  <span className="flex items-center justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    <span className="font-mono">{`{{${field.key}}}`}</span>
                    <span className="text-[11px] text-zinc-400 tabular-nums">×{field.count}</span>
                  </span>
                  <input
                    type="text"
                    value={values[field.key] ?? ''}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    placeholder={`${tx('Введите значение для')} «${field.key}»`}
                    className="w-full min-h-[40px] px-3 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-300"
                  />
                </label>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
