import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';
import { downloadBlob, downloadText } from '../../utils/format';
import { consumePendingHandoffText } from '../../utils/fileHandoff';
import { useLang } from '../../utils/langContext';

export const QrTool: React.FC = () => {
  const { tx } = useLang();
  const [mode, setMode] = useState<'text' | 'wifi'>('text');
  const [text, setText] = useState(() => consumePendingHandoffText() ?? 'https://intab.app');
  const [ssid, setSsid] = useState('Studio_5G');
  const [wifiPass, setWifiPass] = useState('minimalism2026');
  const [wifiEnc, setWifiEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');

  const [fgColor, setFgColor] = useState('#18181B');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [ecLevel, setEcLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [margin, setMargin] = useState(2);

  const [svgMarkup, setSvgMarkup] = useState('');
  const [pngUrl, setPngUrl] = useState('');

  const payload =
    mode === 'text'
      ? text || ' '
      : `WIFI:T:${wifiEnc};S:${ssid};P:${wifiEnc === 'nopass' ? '' : wifiPass};;`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [svg, dataUrl] = await Promise.all([
          QRCode.toString(payload, {
            type: 'svg',
            margin,
            errorCorrectionLevel: ecLevel,
            color: { dark: fgColor, light: bgColor },
          }),
          QRCode.toDataURL(payload, {
            width: 1024,
            margin,
            errorCorrectionLevel: ecLevel,
            color: { dark: fgColor, light: bgColor },
          }),
        ]);
        if (!cancelled) {
          setSvgMarkup(svg);
          setPngUrl(dataUrl);
        }
      } catch {
        // ignore invalid length
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [payload, fgColor, bgColor, ecLevel, margin]);

  const downloadPng = async () => {
    if (!pngUrl) return;
    const res = await fetch(pngUrl);
    const blob = await res.blob();
    downloadBlob(blob, 'intab-qr.png');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-5 space-y-5">
        <div className="inline-flex p-1 bg-stone-100 dark:bg-zinc-900 rounded-lg">
          <button
            type="button"
            onClick={() => setMode('text')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              mode === 'text'
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            {tx('Ссылка или текст')}
          </button>
          <button
            type="button"
            onClick={() => setMode('wifi')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              mode === 'wifi'
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-sm'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            {tx('Wi-Fi подключение')}
          </button>
        </div>

        {mode === 'text' ? (
          <div>
            <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-2">
              {tx('Содержимое QR-кода')}
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={tx('https://example.com или любой текст...')}
              className="w-full h-28 p-3 text-sm bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-1.5">
                {tx('Имя сети (SSID)')}
              </label>
              <input
                type="text"
                value={ssid}
                onChange={(e) => setSsid(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-1.5">
                {tx('Шифрование')}
              </label>
              <select
                value={wifiEnc}
                onChange={(e) => setWifiEnc(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                className="w-full px-3 py-2 text-sm bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg"
              >
                <option value="WPA">WPA / WPA2</option>
                <option value="WEP">WEP</option>
                <option value="nopass">{tx('Без пароля')}</option>
              </select>
            </div>
            {wifiEnc !== 'nopass' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-1.5">
                  {tx('Пароль от Wi-Fi')}
                </label>
                <input
                  type="text"
                  value={wifiPass}
                  onChange={(e) => setWifiPass(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-stone-200 dark:border-zinc-800">
          <div>
            <label className="block text-xs text-stone-600 dark:text-zinc-400 mb-1.5">{tx('Цвет кода')}</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={fgColor}
                onChange={(e) => setFgColor(e.target.value)}
                className="w-8 h-8 rounded border border-stone-200 dark:border-zinc-700 cursor-pointer bg-transparent"
              />
              <span className="font-mono text-xs text-stone-600 dark:text-zinc-400">{fgColor}</span>
            </div>
          </div>
          <div>
            <label className="block text-xs text-stone-600 dark:text-zinc-400 mb-1.5">{tx('Фон')}</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="w-8 h-8 rounded border border-stone-200 dark:border-zinc-700 cursor-pointer bg-transparent"
              />
              <span className="font-mono text-xs text-stone-600 dark:text-zinc-400">{bgColor}</span>
            </div>
          </div>
          <div>
            <label className="block text-xs text-stone-600 dark:text-zinc-400 mb-1.5">{tx('Коррекция')}</label>
            <select
              value={ecLevel}
              onChange={(e) => setEcLevel(e.target.value as 'L' | 'M' | 'Q' | 'H')}
              className="w-full px-2.5 py-1.5 text-xs bg-stone-50 dark:bg-zinc-900 border border-stone-200 dark:border-zinc-700 rounded-lg"
            >
              <option value="L">L (7%)</option>
              <option value="M">M (15%)</option>
              <option value="Q">Q (25%)</option>
              <option value="H">H (30%)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-stone-600 dark:text-zinc-400 mb-1.5">{tx('Отступ:')} {margin}</label>
            <input
              type="range"
              min={0}
              max={6}
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="w-full accent-[#1D4ED8] mt-2"
            />
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 bg-[#FCFCFD] dark:bg-[#121214] border border-stone-200 dark:border-zinc-800 rounded-xl p-5 flex flex-col items-center">
        <div
          className="w-60 h-60 rounded-lg border border-stone-200 dark:border-zinc-800 overflow-hidden flex items-center justify-center p-3"
          style={{ backgroundColor: bgColor }}
        >
          {pngUrl && (
            <img src={pngUrl} alt={tx('Сгенерированный QR-код')} className="w-full h-full object-contain" />
          )}
        </div>

        <div className="w-full grid grid-cols-2 gap-2.5 mt-5">
          <button
            type="button"
            onClick={downloadPng}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            {tx('Скачать PNG')}
          </button>
          <button
            type="button"
            onClick={() => downloadText(svgMarkup, 'intab-qr.svg', 'image/svg+xml;charset=utf-8')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            {tx('Скачать SVG')}
          </button>
        </div>
      </div>
    </div>
  );
};
