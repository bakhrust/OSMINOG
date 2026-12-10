import React, { useMemo, useState } from 'react';
import { BarChart3, Download, Plus, Trash2 } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { downloadBlob, downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type ChartKind = 'bar' | 'line' | 'area' | 'pie' | 'donut';
type PaletteKey = 'lime' | 'ocean' | 'sunset' | 'mono';

interface DataRow {
  label: string;
  value: number;
}

const PALETTES: Record<PaletteKey, string[]> = {
  lime: ['#4A6E16', '#7CB518', '#B8F25C', '#18181B', '#52525B', '#A3E635'],
  ocean: ['#0369A1', '#0284C7', '#38BDF8', '#0F766E', '#2DD4BF', '#6366F1'],
  sunset: ['#C2410C', '#EA580C', '#FB923C', '#DB2777', '#F43F5E', '#FBBF24'],
  mono: ['#18181B', '#3F3F46', '#52525B', '#71717A', '#A1A1AA', '#D4D4D8'],
};

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  const safeEnd = endAngle - startAngle >= 359.99 ? startAngle + 359.99 : endAngle;
  const startOuter = polarToCartesian(cx, cy, outerR, safeEnd);
  const endOuter = polarToCartesian(cx, cy, outerR, startAngle);
  const largeArc = safeEnd - startAngle <= 180 ? '0' : '1';

  if (innerR <= 0) {
    return [
      `M ${cx} ${cy}`,
      `L ${endOuter.x.toFixed(2)} ${endOuter.y.toFixed(2)}`,
      `A ${outerR} ${outerR} 0 ${largeArc} 1 ${startOuter.x.toFixed(2)} ${startOuter.y.toFixed(2)}`,
      'Z',
    ].join(' ');
  }

  const startInner = polarToCartesian(cx, cy, innerR, safeEnd);
  const endInner = polarToCartesian(cx, cy, innerR, startAngle);
  return [
    `M ${endOuter.x.toFixed(2)} ${endOuter.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${startOuter.x.toFixed(2)} ${startOuter.y.toFixed(2)}`,
    `L ${startInner.x.toFixed(2)} ${startInner.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${endInner.x.toFixed(2)} ${endInner.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export const ChartMakerTool: React.FC = () => {
  const { tx } = useLang();
  const [chartType, setChartType] = useState<ChartKind>('bar');
  const [paletteKey, setPaletteKey] = useState<PaletteKey>('lime');
  const [chartTitle, setChartTitle] = useState(() => tx('Динамика показателей'));
  const [showValues, setShowValues] = useState(true);
  const [rows, setRows] = useState<DataRow[]>([
    { label: 'Q1', value: 120 },
    { label: 'Q2', value: 185 },
    { label: 'Q3', value: 240 },
    { label: 'Q4', value: 310 },
  ]);
  const [csvText, setCsvText] = useState('');

  const colors = PALETTES[paletteKey];
  const validRows = useMemo(() => rows.filter((r) => r.label.trim() !== ''), [rows]);

  const svgMarkup = useMemo(() => {
    const W = 760;
    const H = 440;
    const padL = 64;
    const padR = 32;
    const padT = 68;
    const padB = 64;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const elements: string[] = [];
    elements.push(`<rect width="${W}" height="${H}" rx="16" fill="#FFFFFF"/>`);

    if (chartTitle.trim()) {
      elements.push(
        `<text x="${padL}" y="38" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="700" fill="#131316">${escapeXml(
          chartTitle.trim()
        )}</text>`
      );
    }

    if (validRows.length === 0) {
      elements.push(
        `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" fill="#71717A">No data</text>`
      );
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">\n  ${elements.join(
        '\n  '
      )}\n</svg>`;
    }

    if (chartType === 'pie' || chartType === 'donut') {
      const total = Math.max(
        0.0001,
        validRows.reduce((sum, r) => sum + Math.max(0, r.value), 0)
      );
      const cx = 240;
      const cy = 240;
      const outerR = 148;
      const innerR = chartType === 'donut' ? 82 : 0;

      let angle = 0;
      validRows.forEach((r, idx) => {
        const slice = (Math.max(0, r.value) / total) * 360;
        if (slice <= 0) return;
        const fill = colors[idx % colors.length];
        const path = describeArc(cx, cy, outerR, innerR, angle, angle + slice);
        elements.push(`<path d="${path}" fill="${fill}" stroke="#FFFFFF" stroke-width="2"/>`);
        angle += slice;
      });

      if (chartType === 'donut') {
        elements.push(
          `<text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="20" font-weight="700" fill="#131316">${Math.round(
            total
          )}</text>`
        );
      }

      // Legend on the right
      validRows.forEach((r, idx) => {
        const ly = 112 + idx * 32;
        if (ly > H - 24) return;
        const fill = colors[idx % colors.length];
        const pct = ((Math.max(0, r.value) / total) * 100).toFixed(1);
        elements.push(`<rect x="440" y="${ly - 12}" width="14" height="14" rx="4" fill="${fill}"/>`);
        elements.push(
          `<text x="464" y="${ly}" font-family="system-ui, sans-serif" font-size="13" fill="#18181B">${escapeXml(
            r.label
          )} — ${r.value} (${pct}%)</text>`
        );
      });
    } else {
      const maxVal = Math.max(1, ...validRows.map((r) => Math.max(0, r.value)));
      const gridSteps = 4;

      for (let i = 0; i <= gridSteps; i++) {
        const gy = padT + (plotH / gridSteps) * i;
        const val = Math.round(maxVal * (1 - i / gridSteps));
        elements.push(`<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}" stroke="#E4E4E7" stroke-width="1"/>`);
        elements.push(
          `<text x="${padL - 10}" y="${(gy + 4).toFixed(1)}" text-anchor="end" font-family="ui-monospace, monospace" font-size="11" fill="#71717A">${val}</text>`
        );
      }

      if (chartType === 'bar') {
        const slotW = plotW / validRows.length;
        const barW = Math.min(68, Math.max(16, slotW * 0.56));
        validRows.forEach((r, idx) => {
          const val = Math.max(0, r.value);
          const bh = (val / maxVal) * plotH;
          const bx = padL + idx * slotW + (slotW - barW) / 2;
          const by = padT + plotH - bh;
          const fill = colors[idx % colors.length];
          elements.push(`<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="6" fill="${fill}"/>`);
          if (showValues) {
            elements.push(
              `<text x="${(bx + barW / 2).toFixed(1)}" y="${Math.max(padT - 6, by - 8).toFixed(
                1
              )}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="600" fill="#18181B">${val}</text>`
            );
          }
          elements.push(
            `<text x="${(bx + barW / 2).toFixed(1)}" y="${H - padB + 22}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#52525B">${escapeXml(
              r.label.slice(0, 14)
            )}</text>`
          );
        });
      } else {
        const pts = validRows.map((r, idx) => {
          const x =
            validRows.length === 1 ? padL + plotW / 2 : padL + (idx / (validRows.length - 1)) * plotW;
          const y = padT + plotH - (Math.max(0, r.value) / maxVal) * plotH;
          return { x, y, label: r.label, val: r.value };
        });

        const stroke = colors[0];
        if (chartType === 'area' && pts.length > 1) {
          const areaPath =
            `M ${pts[0].x.toFixed(1)} ${padT + plotH} ` +
            pts.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
            ` L ${pts[pts.length - 1].x.toFixed(1)} ${padT + plotH} Z`;
          elements.push(`<path d="${areaPath}" fill="${stroke}" fill-opacity="0.16"/>`);
        }

        const linePath = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        elements.push(`<path d="${linePath}" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);

        pts.forEach((p) => {
          elements.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.5"/>`);
          if (showValues) {
            elements.push(
              `<text x="${p.x.toFixed(1)}" y="${Math.max(padT - 6, p.y - 11).toFixed(
                1
              )}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="600" fill="#18181B">${p.val}</text>`
            );
          }
          elements.push(
            `<text x="${p.x.toFixed(1)}" y="${H - padB + 22}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#52525B">${escapeXml(
              p.label.slice(0, 14)
            )}</text>`
          );
        });
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">\n  ${elements.join(
      '\n  '
    )}\n</svg>`;
  }, [chartType, chartTitle, colors, showValues, validRows]);

  const exportPng = async () => {
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1520;
      canvas.height = 880;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((png) => {
        if (png) downloadBlob(png, 'chart.png');
      }, 'image/png');
    };
    img.src = url;
  };

  const applyCsvPaste = () => {
    const parsed: DataRow[] = [];
    for (const line of csvText.split(/\r?\n/)) {
      const clean = line.trim();
      if (!clean) continue;
      const parts = clean.split(/[,;\t]/);
      if (parts.length >= 2) {
        const val = Number(parts[1].replace(/\s+/g, '').replace(',', '.'));
        if (!Number.isNaN(val)) {
          parsed.push({ label: parts[0].trim(), value: val });
        }
      }
    }
    if (parsed.length > 0) setRows(parsed);
  };

  const previewUrl = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
    [svgMarkup]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Controls & Data */}
        <div className="lg:col-span-5 space-y-3 p-4 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718]">
          <div className="space-y-1.5">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              {tx('Тип диаграммы')}
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {(['bar', 'line', 'area', 'pie', 'donut'] as ChartKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setChartType(k)}
                  className={`h-8 rounded-[9px] text-[11px] font-medium border ${
                    chartType === k
                      ? 'border-[#4A6E16] dark:border-[#B8F25C] bg-[#B8F25C]/15 text-zinc-900 dark:text-zinc-100'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-500'
                  }`}
                >
                  {k === 'bar'
                    ? tx('Столбцы')
                    : k === 'line'
                      ? tx('Линия')
                      : k === 'area'
                        ? tx('Область')
                        : k === 'pie'
                          ? tx('Круг')
                          : tx('Кольцо')}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                {tx('Заголовок')}
              </label>
              <input
                type="text"
                value={chartTitle}
                onChange={(e) => setChartTitle(e.target.value)}
                className="w-full h-9 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                {tx('Палитра')}
              </label>
              <select
                value={paletteKey}
                onChange={(e) => setPaletteKey(e.target.value as PaletteKey)}
                className="w-full h-9 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs"
              >
                <option value="lime">InTab Lime</option>
                <option value="ocean">Ocean Blue</option>
                <option value="sunset">Warm Sunset</option>
                <option value="mono">Monochrome</option>
              </select>
            </div>
          </div>

          <label className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-300 pt-1">
            <span>{tx('Подписи значений')}</span>
            <input
              type="checkbox"
              checked={showValues}
              onChange={(e) => setShowValues(e.target.checked)}
              className="w-4 h-4 accent-[#4A6E16]"
            />
          </label>

          {/* Editable Rows */}
          <div className="space-y-1.5 pt-1 border-t border-zinc-200/80 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                {tx('Данные таблицы')}
              </span>
              <button
                type="button"
                onClick={() => setRows((r) => [...r, { label: `Item ${r.length + 1}`, value: 100 }])}
                className="h-7 px-2 rounded-[8px] border border-zinc-200 dark:border-zinc-700 text-[11px] font-medium inline-flex items-center gap-1 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <Plus className="w-3 h-3" />
                <span>{tx('Добавить')}</span>
              </button>
            </div>

            <div className="space-y-1.5 max-h-[210px] overflow-y-auto pe-1">
              {rows.map((row, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={row.label}
                    onChange={(e) =>
                      setRows((prev) => prev.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)))
                    }
                    className="flex-1 h-8 px-2.5 rounded-[8px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs"
                  />
                  <input
                    type="number"
                    value={row.value}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, value: Number(e.target.value) || 0 } : it))
                      )
                    }
                    className="w-24 h-8 px-2.5 rounded-[8px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-mono"
                  />
                  <button
                    type="button"
                    disabled={rows.length <= 1}
                    onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                    className="w-8 h-8 rounded-[8px] border border-zinc-200 dark:border-zinc-700 inline-flex items-center justify-center text-zinc-400 hover:text-rose-500 disabled:opacity-30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Quick CSV import */}
          <div className="space-y-1.5 pt-2 border-t border-zinc-200/80 dark:border-zinc-800">
            <textarea
              rows={2}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={tx('Или вставьте CSV: Январь,120')}
              className="w-full p-2 rounded-[9px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-[11px] font-mono"
            />
            <button
              type="button"
              disabled={!csvText.trim()}
              onClick={applyCsvPaste}
              className="w-full h-8 rounded-[9px] border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40"
            >
              {tx('Загрузить из CSV')}
            </button>
          </div>
        </div>

        {/* Live Chart Preview */}
        <div className="lg:col-span-7 space-y-3 p-4 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C]" />
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {tx('Предпросмотр графика')}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportPng}
                className="h-9 px-3.5 rounded-[10px] luma-btn-dark text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tx('Скачать PNG (2×)')}</span>
              </button>
              <button
                type="button"
                onClick={() => downloadText(svgMarkup, 'chart.svg', 'image/svg+xml')}
                className="h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>SVG</span>
              </button>
              <CopyButton text={svgMarkup} label={tx('Копировать SVG')} />
            </div>
          </div>

          <div className="rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white overflow-hidden">
            <img src={previewUrl} alt="Chart preview" className="w-full h-auto block" />
          </div>
        </div>
      </div>
    </div>
  );
};
