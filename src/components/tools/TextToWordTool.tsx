import React, { useEffect, useState } from 'react';
import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { Download } from 'lucide-react';
import { downloadBlob } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import type { Lang } from '../../utils/i18n';

const SAMPLE_BY_LANG: Record<Lang, string> = {
  ru: `# Квартальный отчёт Octopus

## 1. Итоги периода
Все ключевые задачи выполнены **в полном объёме** и в согласованные сроки. Обработка документов теперь происходит полностью локально.

## 2. Основные показатели
- Ускорение сборки отчётов на **40%**
- Автоматическая выгрузка таблиц в *Excel* и *Word*
- Поддержка кириллицы без потери форматирования

| Направление | Статус | Результат |
| Изображения | Готово | 16 инструментов |
| PDF-документы | Готово | 11 инструментов |
| Word и Excel | Готово | 15 инструментов |`,
  en: `# Quarterly Report — Octopus

## 1. Period Summary
All key objectives were completed **in full** and on schedule. Document processing now runs 100% locally in your browser.

## 2. Key Metrics
- Report assembly accelerated by **40%**
- Automated table export to *Excel* and *Word*
- Full Unicode support without losing formatting

| Track | Status | Output |
| Images | Ready | 16 tools |
| PDF Docs | Ready | 11 tools |
| Word & Excel | Ready | 15 tools |`,
  ja: `# 四半期レポート — Octopus

## 1. 期間の総括
主要な目標は**すべて予定通り**に完了しました。ドキュメント処理はお使いの端末内で完全にローカル実行されます。

## 2. 主な指標
- レポート作成時間を **40%** 短縮
- *Excel* や *Word* への表データ自動書き出し
- 多言語フォント対応とレイアウト保持

| 分野 | 状態 | 実績 |
| 画像処理 | 完了 | 16 ツール |
| PDF文書 | 完了 | 11 ツール |
| Word・Excel | 完了 | 15 ツール |`,
  ko: `# 분기 보고서 — Octopus

## 1. 기간 요약
모든 핵심 과제가 **일정에 맞춰** 완료되었습니다. 이제 문서 처리는 브라우저에서 100% 로컬로 실행됩니다.

## 2. 주요 지표
- 보고서 작성 속도 **40%** 향상
- *Excel* 및 *Word* 표 자동 내보내기
- 서식 손실 없는 다국어 지원

| 분야 | 상태 | 결과 |
| 이미지 | 완료 | 16개 도구 |
| PDF 문서 | 완료 | 11개 도구 |
| Word 및 Excel | 완료 | 15개 도구 |`,
  ar: `# التقرير الربع سنوي — Octopus

## 1. ملخص الفترة
تم إنجاز جميع المهام الرئيسية **بالكامل** وفي المواعيد المحددة. تتم معالجة المستندات الآن محلياً بالكامل داخل المتصفح.

## 2. المؤشرات الرئيسية
- تسريع إعداد التقارير بنسبة **40%**
- تصدير تلقائي للجداول إلى *Excel* و *Word*
- دعم كامل للنصوص متعددة اللغات مع الحفاظ على التنسيق

| المسار | الحالة | النتيجة |
| الصور | جاهز | 16 أداة |
| مستندات PDF | جاهز | 11 أداة |
| Word و Excel | جاهز | 15 أداة |`,
  zh: `# Octopus 季度报告

## 1. 阶段总结
所有关键任务均已**按期保质**完成。现在所有文档处理均可直接在您的浏览器本地完成。

## 2. 核心指标
- 报告生成效率提升 **40%**
- 支持表格自动导出为 *Excel* 与 *Word*
- 完整支持多语言字符且保留排版样式

| 模块 | 状态 | 成果 |
| 图像处理 | 已完成 | 16 款工具 |
| PDF 文档 | 已完成 | 11 款工具 |
| Word 与 Excel | 已完成 | 15 款工具 |`,
  fr: `# Rapport trimestriel — Octopus

## 1. Bilan de la période
Tous les objectifs clés ont été atteints **dans les délais**. Le traitement des documents s'effectue désormais entièrement en local.

## 2. Indicateurs clés
- Génération de rapports accélérée de **40%**
- Export automatique des tableaux vers *Excel* et *Word*
- Prise en charge multilingue sans perte de mise en forme

| Pôle | Statut | Résultat |
| Images | Prêt | 16 outils |
| Documents PDF | Prêt | 11 outils |
| Word & Excel | Prêt | 15 outils |`,
};

function parseInlineRuns(text: string, font: string, sizeHalfPt: number): TextRun[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return new TextRun({ text: part.slice(2, -2), bold: true, font, size: sizeHalfPt });
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return new TextRun({ text: part.slice(1, -1), italics: true, font, size: sizeHalfPt });
      }
      return new TextRun({ text: part, font, size: sizeHalfPt });
    });
}

export const TextToWordTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [fileName, setFileName] = useState('report-octopus');
  const [fontName, setFontName] = useState('Calibri');
  const [fontSizePt, setFontSizePt] = useState(11);
  const [content, setContent] = useState(() => SAMPLE_BY_LANG[lang]);
  const [edited, setEdited] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!edited) {
      setContent(SAMPLE_BY_LANG[lang]);
    }
  }, [lang, edited]);

  const exportDocx = async () => {
    if (!content.trim()) return;
    setBusy(true);
    try {
      const sizeHalfPt = fontSizePt * 2;
      const lines = content.replace(/\r\n/g, '\n').split('\n');
      const children: (Paragraph | Table)[] = [];

      let i = 0;
      while (i < lines.length) {
        const line = lines[i].trim();

        if (!line) {
          i += 1;
          continue;
        }

        // Markdown table block
        if (line.startsWith('|') && line.endsWith('|')) {
          const tableRows: string[][] = [];
          while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
            const cells = lines[i]
              .trim()
              .slice(1, -1)
              .split('|')
              .map((c) => c.trim());
            const isDivider = cells.every((c) => /^:?-{2,}:?$/.test(c));
            if (!isDivider) tableRows.push(cells);
            i += 1;
          }
          if (tableRows.length > 0) {
            children.push(
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: tableRows.map(
                  (row, rIdx) =>
                    new TableRow({
                      children: row.map(
                        (cell) =>
                          new TableCell({
                            children: [
                              new Paragraph({
                                children: [
                                  new TextRun({
                                    text: cell,
                                    bold: rIdx === 0,
                                    font: fontName,
                                    size: sizeHalfPt,
                                  }),
                                ],
                              }),
                            ],
                          })
                      ),
                    })
                ),
              })
            );
          }
          continue;
        }

        if (line.startsWith('# ')) {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_1,
              spacing: { before: 240, after: 120 },
              children: [new TextRun({ text: line.slice(2), bold: true, font: fontName, size: 32 })],
            })
          );
        } else if (line.startsWith('## ')) {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 200, after: 100 },
              children: [new TextRun({ text: line.slice(3), bold: true, font: fontName, size: 26 })],
            })
          );
        } else if (line.startsWith('### ')) {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_3,
              spacing: { before: 160, after: 80 },
              children: [new TextRun({ text: line.slice(4), bold: true, font: fontName, size: 23 })],
            })
          );
        } else if (line.startsWith('- ') || line.startsWith('* ')) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 80 },
              children: parseInlineRuns(line.slice(2), fontName, sizeHalfPt),
            })
          );
        } else {
          children.push(
            new Paragraph({
              spacing: { after: 120 },
              children: parseInlineRuns(line, fontName, sizeHalfPt),
            })
          );
        }
        i += 1;
      }

      const doc = new Document({
        creator: 'Octopus',
        title: fileName.trim() || 'Document',
        sections: [{ children }],
      });

      const blob = await Packer.toBlob(doc);
      const safeName = (fileName.trim() || 'document').replace(/[^a-zA-Z0-9_-]/g, '-');
      downloadBlob(blob, `${safeName}.docx`);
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
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            placeholder={tx('Имя файла')}
            className="min-h-[42px] px-3 text-xs font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl w-44"
          />

          <select
            value={fontName}
            onChange={(e) => setFontName(e.target.value)}
            className="min-h-[42px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
          >
            <option value="Calibri">Calibri</option>
            <option value="Times New Roman">Times New Roman</option>
            <option value="Arial">Arial</option>
            <option value="Georgia">Georgia</option>
          </select>

          <select
            value={fontSizePt}
            onChange={(e) => setFontSizePt(Number(e.target.value))}
            className="min-h-[42px] px-3 text-xs font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
          >
            {[10, 11, 12, 14].map((sz) => (
              <option key={sz} value={sz}>
                {sz} pt
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={busy || !content.trim()}
          onClick={exportDocx}
          className="inline-flex items-center gap-2 px-5 min-h-[44px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 rounded-xl transition-colors"
        >
          <Download className="w-4 h-4" />
          {busy ? tx('Генерация...') : tx('Скачать Word (.docx)')}
        </button>
      </div>

      <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4 sm:p-5 space-y-2">
        <p className="text-xs text-zinc-500">
          {tx('Поддерживаются заголовки (#, ##), списки (- ), выделение (**жирный**, *курсив*) и таблицы (| столбец |).')}
        </p>
        <textarea
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            setEdited(true);
          }}
          rows={15}
          className="w-full p-4 font-mono text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        />
      </div>
    </div>
  );
};
