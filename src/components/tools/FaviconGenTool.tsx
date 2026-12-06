import React, { useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob } from '../../utils/format';
import { useLang } from '../../utils/langContext';

const ICON_SIZES = [
  { size: 16, name: 'favicon-16x16.png', label: 'Browser Tab 16×16' },
  { size: 32, name: 'favicon-32x32.png', label: 'Browser Tab 32×32' },
  { size: 48, name: 'favicon-48x48.png', label: 'Desktop Shortcut 48×48' },
  { size: 180, name: 'apple-touch-icon.png', label: 'Apple Touch 180×180' },
  { size: 192, name: 'android-chrome-192x192.png', label: 'Android PWA 192×192' },
  { size: 512, name: 'android-chrome-512x512.png', label: 'Splash Icon 512×512' },
];

interface GeneratedIcon {
  size: number;
  name: string;
  label: string;
  url: string;
  blob: Blob;
}

export const FaviconGenTool: React.FC = () => {
  const { tx } = useLang();
  const [icons, setIcons] = useState<GeneratedIcon[]>([]);
  const [appName, setAppName] = useState('Octopus App');
  const [bgRadius, setBgRadius] = useState(20); // % radius

  const renderIcon = (img: HTMLImageElement, size: number, radiusPct: number): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('No context'));
        return;
      }
      const r = (size * radiusPct) / 100;
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(size - r, 0);
      ctx.quadraticCurveTo(size, 0, size, r);
      ctx.lineTo(size, size - r);
      ctx.quadraticCurveTo(size, size, size - r, size);
      ctx.lineTo(r, size);
      ctx.quadraticCurveTo(0, size, 0, size - r);
      ctx.lineTo(0, r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.closePath();
      ctx.clip();

      const minDim = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - minDim) / 2;
      const sy = (img.naturalHeight - minDim) / 2;
      ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob failed'))), 'image/png');
    });
  };

  const handleFile = async (files: File[]) => {
    const f = files.find((item) => item.type.startsWith('image/'));
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = async () => {
      const results: GeneratedIcon[] = [];
      for (const spec of ICON_SIZES) {
        const blob = await renderIcon(img, spec.size, bgRadius);
        results.push({ ...spec, url: URL.createObjectURL(blob), blob });
      }
      setIcons(results);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const downloadBundleZip = async () => {
    if (icons.length === 0) return;
    const zip = new JSZip();
    icons.forEach((ic) => zip.file(ic.name, ic.blob));
    const manifest = {
      name: appName || 'Octopus App',
      short_name: appName || 'Octopus',
      icons: [
        { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
      display: 'standalone',
    };
    zip.file('site.webmanifest', JSON.stringify(manifest, null, 2));
    const out = await zip.generateAsync({ type: 'blob' });
    downloadBlob(out, 'octopus-favicons.zip');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px]">
        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            {tx('Название для site.webmanifest')}
          </label>
          <input
            type="text"
            value={appName}
            onChange={(e) => setAppName(e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
            <span>{tx('Скругление углов')}</span>
            <span className="font-mono tabular-nums">{bgRadius}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={50}
            value={bgRadius}
            onChange={(e) => setBgRadius(Number(e.target.value))}
            className="w-full accent-[#2563EB] mt-1"
          />
        </div>
      </div>

      <DropZone
        accept="image/*"
        compact={icons.length > 0}
        title="Загрузите логотип или квадратное изображение"
        subtitle="Автоматическая нарезка иконок от 16×16 до 512×512 + site.webmanifest"
        onFiles={handleFile}
      />

      {icons.length > 0 && (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-zinc-600 dark:text-zinc-400">
              {tx('Сгенерировано размеров:')} <strong className="text-zinc-900 dark:text-zinc-100">{icons.length}</strong>
            </span>
            <button
              type="button"
              onClick={downloadBundleZip}
              className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors"
            >
              <Archive className="w-4 h-4" />
              {tx('Скачать весь набор (ZIP)')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 p-4">
            {icons.map((ic) => (
              <div
                key={ic.name}
                className="p-3.5 border border-zinc-200 dark:border-zinc-800 rounded-xl flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-lg checker-bg border border-zinc-200 dark:border-zinc-700 flex items-center justify-center shrink-0 p-1">
                    <img src={ic.url} alt={ic.name} className="max-w-full max-h-full object-contain" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">{ic.label}</p>
                    <p className="text-[11px] font-mono text-zinc-500 truncate">{ic.name}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => downloadBlob(ic.blob, ic.name)}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-500 hover:text-[#2563EB] rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  title={tx('Скачать')}
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
