import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Sparkles } from 'lucide-react';
import { copyToClipboard, downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
  <!-- Author: Octopus -->
  <circle cx="100" cy="100" r="80" fill="#EA580C" />
  <text x="100" y="105" font-family="sans-serif" font-size="20" fill="#ffffff" text-anchor="middle">Octopus SVG</text>
</svg>`;

export const SvgMinifierTool: React.FC = () => {
  const { tx } = useLang();
  const [input, setInput] = useState(SAMPLE_SVG);
  const [copied, setCopied] = useState(false);

  const { minified, savings, cssSnippet, dataUri } = useMemo(() => {
    let code = input.trim();
    // remove comments
    code = code.replace(/<!--[\s\S]*?-->/g, '');
    // collapse whitespace
    code = code.replace(/\r\n/g, '\n');
    code = code.replace(/>\s+</g, '><');
    code = code.replace(/\s{2,}/g, ' ');
    code = code.trim();

    const origBytes = new TextEncoder().encode(input).length;
    const miniBytes = new TextEncoder().encode(code).length;
    const diff = origBytes > 0 ? Math.max(0, ((origBytes - miniBytes) / origBytes) * 100).toFixed(1) : '0';

    const base64 = btoa(unescape(encodeURIComponent(code)));
    const uri = `data:image/svg+xml;base64,${base64}`;
    const css = `background-image: url("data:image/svg+xml;utf8,${encodeURIComponent(code)}");`;

    return { minified: code, savings: diff, cssSnippet: css, dataUri: uri };
  }, [input]);

  const handleCopy = async (text: string) => {
    if (await copyToClipboard(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {tx('SVG исходник')}
          </label>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
              {tx('Сжатие:')} −{savings}%
            </span>
            <button
              type="button"
              onClick={() => handleCopy(minified)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 rounded-lg transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? tx('Скопировано') : tx('Копировать код')}
            </button>
            <button
              type="button"
              onClick={() => downloadText(minified, 'icon-min.svg', 'image/svg+xml;charset=utf-8')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              {tx('Скачать .svg')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            placeholder={tx('Вставьте SVG-код здесь...')}
            className="w-full p-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:ring-[#3B82F6]"
          />
          <textarea
            readOnly
            value={minified}
            rows={12}
            className="w-full p-3 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl resize-none focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <span>CSS Background Snippet</span>
            <button type="button" onClick={() => handleCopy(cssSnippet)} className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]">
              {tx('Копировать')}
            </button>
          </div>
          <input
            readOnly
            value={cssSnippet}
            className="w-full p-2.5 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg select-all"
          />
        </div>

        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <span>Data URI (Base64)</span>
            <button type="button" onClick={() => handleCopy(dataUri)} className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]">
              {tx('Копировать')}
            </button>
          </div>
          <input
            readOnly
            value={dataUri}
            className="w-full p-2.5 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg truncate select-all"
          />
        </div>
      </div>
    </div>
  );
};
