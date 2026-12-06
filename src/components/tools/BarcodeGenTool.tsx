import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { downloadBlob, downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

// Standard Code 128 widths (bar/space pattern for codes 0..106)
const CODE128_PATTERNS = [
  '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
  '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
  '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
  '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
  '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
  '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
  '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
  '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
  '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
  '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
  '114131','311141','411131','211412','211214','211232','2331112',
];

const EAN_L = [
  '0001101','0011001','0010011','0111101','0100011',
  '0110001','0101111','0111011','0110111','0001011',
];
const EAN_PARITY = [
  'LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG',
  'LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL',
];

const invertBits = (bits: string) => bits.split('').map((b) => (b === '1' ? '0' : '1')).join('');
const reverseStr = (s: string) => s.split('').reverse().join('');
const eanR = (digit: number) => invertBits(EAN_L[digit]);
const eanG = (digit: number) => reverseStr(eanR(digit));

function encodeCode128B(text: string): { bits: string; error?: string } {
  if (!text.length) return { bits: '', error: 'Введите текст или артикул' };
  const codes: number[] = [104]; // Start Code B
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 32 || code > 126) {
      return {
        bits: '',
        error: 'Code 128B поддерживает латиницу, цифры и стандартные ASCII-символы.',
      };
    }
    codes.push(code - 32);
  }
  let checksum = codes[0];
  for (let i = 1; i < codes.length; i += 1) {
    checksum += i * codes[i];
  }
  codes.push(checksum % 103);
  codes.push(106); // Stop

  let bits = '';
  for (const sym of codes) {
    const pattern = CODE128_PATTERNS[sym];
    for (let j = 0; j < pattern.length; j += 1) {
      const w = Number(pattern[j]);
      const bit = j % 2 === 0 ? '1' : '0';
      bits += bit.repeat(w);
    }
  }
  return { bits };
}

function encodeEan13(raw: string): { bits: string; normalized: string; error?: string; errorArg?: number } {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 12 || digits.length > 13) {
    return { bits: '', normalized: digits, error: 'Для EAN-13 введите 12 или 13 цифр.' };
  }
  const base12 = digits.slice(0, 12);
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += Number(base12[i]) * (i % 2 === 0 ? 1 : 3);
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  const full13 = `${base12}${checkDigit}`;

  if (digits.length === 13 && Number(digits[12]) !== checkDigit) {
    return {
      bits: '',
      normalized: full13,
      error: 'Неверная контрольная цифра: для первых 12 цифр она должна быть',
      errorArg: checkDigit,
    };
  }

  const first = Number(full13[0]);
  const parity = EAN_PARITY[first];
  let bits = '101'; // left guard
  for (let i = 1; i <= 6; i += 1) {
    const d = Number(full13[i]);
    bits += parity[i - 1] === 'L' ? EAN_L[d] : eanG(d);
  }
  bits += '01010'; // center guard
  for (let i = 7; i <= 12; i += 1) {
    bits += eanR(Number(full13[i]));
  }
  bits += '101'; // right guard
  return { bits, normalized: full13 };
}

export const BarcodeGenTool: React.FC = () => {
  const { tx } = useLang();
  const [format, setFormat] = useState<'code128' | 'ean13'>('code128');
  const [value, setValue] = useState('OCTOPUS-2026-WB');
  const [showText, setShowText] = useState(true);
  const [barHeight, setBarHeight] = useState(90);
  const [barScale, setBarScale] = useState(2);
  const [fgColor, setFgColor] = useState('#09090B');
  const [bgColor, setBgColor] = useState('#FFFFFF');

  const encoded = useMemo(() => {
    if (format === 'code128') {
      const res = encodeCode128B(value);
      return { bits: res.bits, caption: value, error: res.error, errorArg: undefined };
    }
    const res = encodeEan13(value);
    return { bits: res.bits, caption: res.normalized, error: res.error, errorArg: res.errorArg };
  }, [format, value]);

  const quietModules = 10;
  const totalWidth = encoded.bits ? (encoded.bits.length + quietModules * 2) * barScale : 240;
  const textZone = showText ? 26 : 0;
  const totalHeight = barHeight + 16 + textZone;

  const rects = useMemo(() => {
    const out: { x: number; w: number }[] = [];
    const bits = encoded.bits;
    let i = 0;
    while (i < bits.length) {
      if (bits[i] === '1') {
        const start = i;
        while (i < bits.length && bits[i] === '1') i += 1;
        out.push({ x: (start + quietModules) * barScale, w: (i - start) * barScale });
      } else {
        i += 1;
      }
    }
    return out;
  }, [encoded.bits, barScale]);

  const svgMarkup = useMemo(() => {
    const barsSvg = rects
      .map((r) => `<rect x="${r.x}" y="8" width="${r.w}" height="${barHeight}" fill="${fgColor}" />`)
      .join('');
    const labelSvg = showText
      ? `<text x="${totalWidth / 2}" y="${barHeight + 28}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="15" font-weight="600" fill="${fgColor}">${encoded.caption.replace(/[<>&]/g, '')}</text>`
      : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${totalHeight}" viewBox="0 0 ${totalWidth} ${totalHeight}"><rect width="100%" height="100%" fill="${bgColor}" />${barsSvg}${labelSvg}</svg>`;
  }, [rects, barHeight, fgColor, bgColor, showText, totalWidth, totalHeight, encoded.caption]);

  const downloadPng = () => {
    if (!encoded.bits) return;
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = totalWidth * scale;
    canvas.height = totalHeight * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, totalWidth, totalHeight);
    ctx.fillStyle = fgColor;
    rects.forEach((r) => ctx.fillRect(r.x, 8, r.w, barHeight));
    if (showText) {
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(encoded.caption, totalWidth / 2, barHeight + 28);
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `barcode-${format}-${encoded.caption || 'code'}.png`);
    }, 'image/png');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <div className="lg:col-span-5 p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-4">
        <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-md">
          {(
            [
              { id: 'code128', label: 'Code 128 (WB / Ozon)' },
              { id: 'ean13', label: 'EAN-13 (Товарный)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setFormat(item.id);
                setValue(item.id === 'ean13' ? '460123456789' : 'OCTOPUS-2026-WB');
              }}
              className={`min-h-[36px] px-2 text-xs font-medium rounded transition-colors ${
                format === item.id
                  ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {tx(item.label)}
            </button>
          ))}
        </div>

        <label className="space-y-1.5 block">
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
            {format === 'ean13' ? tx('12 или 13 цифр (13-ю вычислим сами)') : tx('Артикул, текст или номер')}
          </span>
          <input
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={format === 'ean13' ? '460123456789' : 'SKU-10420'}
            className="w-full min-h-[42px] px-3 font-mono text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-300"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs text-zinc-500">
            <span>{tx('Высота:')} {barHeight} px</span>
            <input
              type="range"
              min={45}
              max={150}
              value={barHeight}
              onChange={(e) => setBarHeight(Number(e.target.value))}
              className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
            />
          </label>
          <label className="space-y-1 text-xs text-zinc-500">
            <span>{tx('Ширина штриха:')} {barScale}×</span>
            <input
              type="range"
              min={1}
              max={4}
              value={barScale}
              onChange={(e) => setBarScale(Number(e.target.value))}
              className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-600 dark:text-zinc-300">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showText}
              onChange={(e) => setShowText(e.target.checked)}
              className="accent-[#1D4ED8] dark:accent-[#3B82F6]"
            />
            <span>{tx('Подпись под штрихкодом')}</span>
          </label>

          <label className="inline-flex items-center gap-1.5">
            <span>{tx('Штрихи:')}</span>
            <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="w-6 h-6 rounded" />
          </label>
          <label className="inline-flex items-center gap-1.5">
            <span>{tx('Фон:')}</span>
            <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-6 h-6 rounded" />
          </label>
        </div>
      </div>

      <div className="lg:col-span-7 p-5 sm:p-6 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-col items-center justify-center gap-5 min-h-[260px]">
        {encoded.error ? (
          <p className="text-xs text-rose-600 dark:text-rose-400 text-center max-w-sm">
            {tx(encoded.error)}
            {encoded.errorArg !== undefined ? ` ${encoded.errorArg}.` : ''}
          </p>
        ) : (
          <>
            <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white overflow-x-auto max-w-full">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width={totalWidth}
                height={totalHeight}
                viewBox={`0 0 ${totalWidth} ${totalHeight}`}
              >
                <rect width="100%" height="100%" fill={bgColor} />
                {rects.map((r, idx) => (
                  <rect key={idx} x={r.x} y={8} width={r.w} height={barHeight} fill={fgColor} />
                ))}
                {showText && (
                  <text
                    x={totalWidth / 2}
                    y={barHeight + 28}
                    textAnchor="middle"
                    fontFamily="'JetBrains Mono', monospace"
                    fontSize={15}
                    fontWeight={600}
                    fill={fgColor}
                  >
                    {encoded.caption}
                  </text>
                )}
              </svg>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadPng}
                className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
              >
                <Download className="w-4 h-4" />
                {tx('Скачать PNG')}
              </button>
              <button
                type="button"
                onClick={() => downloadText(svgMarkup, `barcode-${format}-${encoded.caption}.svg`, 'image/svg+xml')}
                className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:border-zinc-950 dark:hover:border-zinc-300 rounded-md"
              >
                <Download className="w-4 h-4" />
                {tx('Скачать SVG')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
