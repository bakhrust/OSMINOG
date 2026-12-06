import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { Check, Copy, Download } from 'lucide-react';
import { DropZone } from '../DropZone';
import { copyToClipboard, downloadBlob, downloadText, replaceFileExtension } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import type { Lang } from '../../utils/i18n';

type OutputFormat = 'json' | 'csv' | 'markdown';

const SAMPLE_JSON_BY_LANG: Record<Lang, string> = {
  ru: JSON.stringify(
    [
      { Товар: 'Ноутбук Pro 14', Категория: 'Техника', Цена: 129000, Остаток: 12 },
      { Товар: 'Монитор 27"', Категория: 'Дисплеи', Цена: 44500, Остаток: 8 },
      { Товар: 'Клавиатура', Категория: 'Периферия', Цена: 9900, Остаток: 31 },
    ],
    null,
    2
  ),
  en: JSON.stringify(
    [
      { Product: 'Laptop Pro 14', Category: 'Electronics', Price: 1490, Stock: 12 },
      { Product: 'Monitor 27"', Category: 'Displays', Price: 490, Stock: 8 },
      { Product: 'Keyboard', Category: 'Peripherals', Price: 110, Stock: 31 },
    ],
    null,
    2
  ),
  ja: JSON.stringify(
    [
      { 商品: 'ノートPC Pro 14', カテゴリ: 'パソコン', 価格: 198000, 在庫: 12 },
      { 商品: '27型モニター', カテゴリ: 'ディスプレイ', 価格: 62000, 在庫: 8 },
      { 商品: 'キーボード', カテゴリ: '周辺機器', 価格: 14500, 在庫: 31 },
    ],
    null,
    2
  ),
  ko: JSON.stringify(
    [
      { 상품: '노트북 Pro 14', 카테고리: '전자제품', 가격: 1890000, 재고: 12 },
      { 상품: '모니터 27"', 카테고리: '디스플레이', 가격: 580000, 재고: 8 },
      { 상품: '키보드', 카테고리: '주변기기', 가격: 135000, 재고: 31 },
    ],
    null,
    2
  ),
  ar: JSON.stringify(
    [
      { المنتج: 'حاسوب Pro 14', الفئة: 'إلكترونيات', السعر: 1490, المخزون: 12 },
      { المنتج: 'شاشة 27 بوصة', الفئة: 'شاشات', السعر: 490, المخزون: 8 },
      { المنتج: 'لوحة مفاتيح', الفئة: 'ملحقات', السعر: 110, المخزون: 31 },
    ],
    null,
    2
  ),
  zh: JSON.stringify(
    [
      { 商品: '笔记本电脑 Pro 14', 分类: '数码产品', 价格: 9800, 库存: 12 },
      { 商品: '27寸显示器', 分类: '显示器', 价格: 3200, 库存: 8 },
      { 商品: '机械键盘', 分类: '外设', 价格: 699, 库存: 31 },
    ],
    null,
    2
  ),
  fr: JSON.stringify(
    [
      { Produit: 'Ordinateur Pro 14', Catégorie: 'Informatique', Prix: 1490, Stock: 12 },
      { Produit: 'Écran 27"', Catégorie: 'Moniteurs', Prix: 490, Stock: 8 },
      { Produit: 'Clavier', Catégorie: 'Périphériques', Prix: 110, Stock: 31 },
    ],
    null,
    2
  ),
};

export const ExcelConvertTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [mode, setMode] = useState<'from-excel' | 'to-excel'>('from-excel');
  const [fileName, setFileName] = useState('');
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [wbRef, setWbRef] = useState<XLSX.WorkBook | null>(null);
  const [activeSheet, setActiveSheet] = useState('');
  const [outFmt, setOutFmt] = useState<OutputFormat>('json');
  const [copied, setCopied] = useState(false);

  const [jsonOrCsvInput, setJsonOrCsvInput] = useState(() => SAMPLE_JSON_BY_LANG[lang]);
  const [edited, setEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!edited) {
      setJsonOrCsvInput(SAMPLE_JSON_BY_LANG[lang]);
    }
  }, [lang, edited]);

  const loadExcel = async (files: File[]) => {
    setError(null);
    const f = files[0];
    if (!f) return;
    try {
      const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
      if (wb.SheetNames.length === 0) {
        setError('Листы в файле не найдены.');
        return;
      }
      setWbRef(wb);
      setFileName(f.name);
      setSheetNames(wb.SheetNames);
      setActiveSheet(wb.SheetNames[0]);
    } catch {
      setError('Не удалось прочитать Excel-файл.');
    }
  };

  const convertedText = useMemo(() => {
    if (!wbRef || !activeSheet) return '';
    const ws = wbRef.Sheets[activeSheet];
    if (!ws) return '';

    if (outFmt === 'json') {
      const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
      return JSON.stringify(rows, null, 2);
    }
    if (outFmt === 'csv') {
      return XLSX.utils.sheet_to_csv(ws, { FS: ';' });
    }

    const aoa = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(ws, {
      header: 1,
      defval: '',
    });
    if (aoa.length === 0) return '';
    const width = Math.max(1, ...aoa.map((r) => r.length));
    const padRow = (r: (string | number | boolean | null)[]) =>
      Array.from({ length: width }, (_, i) => String(r[i] ?? '').replace(/\|/g, '\\|'));
    const header = padRow(aoa[0]);
    const sep = header.map(() => '---');
    return [
      `| ${header.join(' | ')} |`,
      `| ${sep.join(' | ')} |`,
      ...aoa.slice(1).map((r) => `| ${padRow(r).join(' | ')} |`),
    ].join('\n');
  }, [wbRef, activeSheet, outFmt]);

  const exportToExcelFromText = () => {
    setError(null);
    const trimmed = jsonOrCsvInput.trim();
    if (!trimmed) return;
    try {
      let ws: XLSX.WorkSheet;
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const parsed = JSON.parse(trimmed);
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        ws = XLSX.utils.json_to_sheet(arr);
      } else {
        const wbParsed = XLSX.read(trimmed, { type: 'string' });
        const first = wbParsed.SheetNames[0];
        ws = wbParsed.Sheets[first];
      }
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Data');
      const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      downloadBlob(
        new Blob([out], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
        'octopus-export.xlsx'
      );
    } catch {
      setError('Проверьте корректность JSON-массива или CSV-текста.');
    }
  };

  const copyOut = async () => {
    if (await copyToClipboard(convertedText)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  };

  const downloadOut = () => {
    const ext = outFmt === 'json' ? 'json' : outFmt === 'csv' ? 'csv' : 'md';
    const content = outFmt === 'csv' ? '\uFEFF' + convertedText : convertedText;
    downloadText(
      content,
      replaceFileExtension(fileName || 'sheet.xlsx', `${activeSheet}.${ext}`),
      outFmt === 'json' ? 'application/json' : 'text/plain;charset=utf-8'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 p-1 bg-zinc-200/70 dark:bg-zinc-900 rounded-xl w-fit">
        {(
          [
            ['from-excel', 'Excel → JSON / CSV / MD'],
            ['to-excel', 'JSON / CSV → Excel (.xlsx)'],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={`px-4 min-h-[40px] text-xs font-medium rounded-lg transition-colors ${
              mode === m
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {mode === 'from-excel' ? (
        <div className="space-y-4">
          <DropZone
            accept=".xlsx,.xls,.csv,.ods"
            compact={Boolean(wbRef)}
            title="Загрузите Excel-книгу (.xlsx, .xls, .csv)"
            subtitle="Экспорт любого листа в JSON, CSV или Markdown-таблицу"
            onFiles={loadExcel}
          />

          {wbRef && (
            <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={activeSheet}
                    onChange={(e) => setActiveSheet(e.target.value)}
                    className="min-h-[40px] px-3 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl"
                  >
                    {sheetNames.map((n) => (
                      <option key={n} value={n}>
                        {tx('Лист:')} {n}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-xl">
                    {(['json', 'csv', 'markdown'] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setOutFmt(fmt)}
                        className={`px-3 min-h-[34px] text-xs font-mono uppercase rounded-lg transition-colors ${
                          outFmt === fmt
                            ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                            : 'text-zinc-500'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={copyOut}
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] text-xs font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? tx('Скопировано') : tx('Копировать')}
                  </button>
                  <button
                    type="button"
                    onClick={downloadOut}
                    className="inline-flex items-center gap-1.5 px-4 min-h-[40px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {tx('Скачать')}
                  </button>
                </div>
              </div>

              <textarea
                readOnly
                value={convertedText}
                rows={13}
                className="w-full p-3.5 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none"
              />
            </div>
          )}
        </div>
      ) : (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {tx('Вставьте массив JSON или таблицу CSV')}
            </span>
            <button
              type="button"
              onClick={exportToExcelFromText}
              className="inline-flex items-center gap-2 px-5 min-h-[44px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors"
            >
              <Download className="w-4 h-4" />
              {tx('Скачать Excel (.xlsx)')}
            </button>
          </div>

          <textarea
            value={jsonOrCsvInput}
            onChange={(e) => {
              setJsonOrCsvInput(e.target.value);
              setEdited(true);
            }}
            rows={12}
            className="w-full p-3.5 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
      )}
    </div>
  );
};
