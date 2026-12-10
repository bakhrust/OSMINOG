import React, { useEffect, useRef, useState } from 'react';
import {
  PDFCheckBox,
  PDFDocument,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  PDFTextField,
} from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ChevronLeft, ChevronRight, Download, FileCheck2, Loader2, RotateCcw } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type FieldKind = 'text' | 'checkbox' | 'radio' | 'dropdown' | 'optionlist';

interface DetectedFormField {
  name: string;
  kind: FieldKind;
  options?: string[];
  value: string | boolean;
}

export const PdfFormFillTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [fields, setFields] = useState<DetectedFormField[]>([]);
  const [flatten, setFlatten] = useState(false);
  const [numPages, setNumPages] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const renderPagePreview = async (bytes: Uint8Array, pageNum: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
      const doc = await loadingTask.promise;
      setNumPages(doc.numPages);
      const safePage = Math.min(Math.max(1, pageNum), doc.numPages);
      const page = await doc.getPage(safePage);
      const viewport = page.getViewport({ scale: 1.25 });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    } catch {
      // ignore preview render failures
    }
  };

  useEffect(() => {
    if (pdfBytes) {
      renderPagePreview(pdfBytes, activePage);
    }
  }, [pdfBytes, activePage]);

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setBusy(true);
    setError('');
    setFields([]);
    try {
      const raw = new Uint8Array(await f.arrayBuffer());
      const doc = await PDFDocument.load(raw, { ignoreEncryption: true });
      const form = doc.getForm();
      const rawFields = form.getFields();

      const parsed: DetectedFormField[] = [];
      for (const field of rawFields) {
        const name = field.getName();
        if (field instanceof PDFTextField) {
          parsed.push({
            name,
            kind: 'text',
            value: field.getText() || '',
          });
        } else if (field instanceof PDFCheckBox) {
          parsed.push({
            name,
            kind: 'checkbox',
            value: field.isChecked(),
          });
        } else if (field instanceof PDFRadioGroup) {
          parsed.push({
            name,
            kind: 'radio',
            options: field.getOptions(),
            value: field.getSelected() || '',
          });
        } else if (field instanceof PDFDropdown) {
          const sel = field.getSelected();
          parsed.push({
            name,
            kind: 'dropdown',
            options: field.getOptions(),
            value: sel[0] || '',
          });
        } else if (field instanceof PDFOptionList) {
          const sel = field.getSelected();
          parsed.push({
            name,
            kind: 'optionlist',
            options: field.getOptions(),
            value: sel[0] || '',
          });
        }
      }

      setFile(f);
      setPdfBytes(raw);
      setFields(parsed);
      setActivePage(1);
    } catch {
      setError('Не удалось прочитать PDF-форму. Проверьте, что файл не повреждён.');
    } finally {
      setBusy(false);
    }
  };

  const updateField = (name: string, nextVal: string | boolean) => {
    setFields((prev) => prev.map((f) => (f.name === name ? { ...f, value: nextVal } : f)));
  };

  const handleSave = async () => {
    if (!pdfBytes || !file) return;
    setSaving(true);
    try {
      const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
      const form = doc.getForm();

      for (const item of fields) {
        try {
          const target = form.getField(item.name);
          if (target instanceof PDFTextField && typeof item.value === 'string') {
            target.setText(item.value);
          } else if (target instanceof PDFCheckBox && typeof item.value === 'boolean') {
            if (item.value) target.check();
            else target.uncheck();
          } else if (target instanceof PDFRadioGroup && typeof item.value === 'string' && item.value) {
            target.select(item.value);
          } else if (target instanceof PDFDropdown && typeof item.value === 'string' && item.value) {
            target.select(item.value);
          } else if (target instanceof PDFOptionList && typeof item.value === 'string' && item.value) {
            target.select(item.value);
          }
        } catch {
          // skip incompatible field
        }
      }

      if (flatten) {
        form.flatten();
      }

      const outBytes = await doc.save();
      const base = file.name.replace(/\.[^.]+$/, '');
      downloadBlob(new Blob([outBytes as BlobPart], { type: 'application/pdf' }), `${base}-filled.pdf`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept=".pdf,application/pdf"
          title="Загрузите PDF-анкету или форму для заполнения"
          subtitle="Автоматически находим текстовые поля, галочки, списки и сохраняем заполненный PDF"
          onFiles={handleFiles}
        />
      )}

      {busy && (
        <div className="p-6 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#F5F5F7] dark:bg-[#161718] flex items-center justify-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{tx('Ищем интерактивные поля PDF-формы...')}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-[14px] border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
          {tx(error)}
        </div>
      )}

      {file && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <FileCheck2 className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">{file.name}</p>
                <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  {fields.length} {tx('полей')} · {formatBytes(file.size)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={flatten}
                  onChange={(e) => setFlatten(e.target.checked)}
                  className="accent-[#4A6E16] dark:accent-[#B8F25C]"
                />
                <span>{tx('Закрепить поля (Flatten)')}</span>
              </label>

              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-4 h-9 text-xs font-semibold rounded-[11px] luma-btn-dark disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>{tx('Скачать заполненный PDF')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPdfBytes(null);
                  setFields([]);
                }}
                className="inline-flex items-center gap-1 px-2.5 h-9 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tx('Другой файл')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718] p-4 space-y-3 max-h-[560px] overflow-y-auto">
              {fields.length === 0 ? (
                <div className="p-4 rounded-[12px] bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                  {tx('В этом PDF нет интерактивных AcroForm-полей. Если нужно вписать текст или поставить подпись поверх обычного документа, используйте «Подпись и печать PDF».')}
                </div>
              ) : (
                fields.map((field) => (
                  <div key={field.name} className="space-y-1">
                    <label className="block text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate" title={field.name}>
                      {field.name}
                    </label>

                    {field.kind === 'checkbox' ? (
                      <label className="inline-flex items-center gap-2 text-xs text-zinc-800 dark:text-zinc-200 cursor-pointer py-1">
                        <input
                          type="checkbox"
                          checked={Boolean(field.value)}
                          onChange={(e) => updateField(field.name, e.target.checked)}
                          className="w-4 h-4 accent-[#4A6E16] dark:accent-[#B8F25C]"
                        />
                        <span>{Boolean(field.value) ? tx('Отмечено') : tx('Не отмечено')}</span>
                      </label>
                    ) : field.options && field.options.length > 0 ? (
                      <select
                        value={String(field.value)}
                        onChange={(e) => updateField(field.name, e.target.value)}
                        className="w-full h-9 px-3 text-xs rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-zinc-900 dark:text-zinc-100"
                      >
                        <option value="">{tx('Не выбрано')}</option>
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={String(field.value)}
                        onChange={(e) => updateField(field.name, e.target.value)}
                        className="w-full h-9 px-3 text-xs rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#4A6E16] dark:focus:border-[#B8F25C]"
                      />
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-7 space-y-2.5">
              <div className="p-3 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950 flex justify-center overflow-auto max-h-[520px]">
                <canvas ref={canvasRef} className="max-w-full h-auto rounded shadow-sm bg-white" />
              </div>
              {numPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={activePage <= 1}
                    onClick={() => setActivePage((p) => Math.max(1, p - 1))}
                    className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-mono text-zinc-600 dark:text-zinc-300">
                    {activePage} / {numPages}
                  </span>
                  <button
                    type="button"
                    disabled={activePage >= numPages}
                    onClick={() => setActivePage((p) => Math.min(numPages, p + 1))}
                    className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs disabled:opacity-40"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
