import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { copyToClipboard, downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

const SAMPLE_CODE = `/* Octopus Style */
.header {
  display: flex;
  justify-content: space-between;
  padding: 16px;
  background-color: #ffffff;
}`;

export const CodeMinifierTool: React.FC = () => {
  const { tx } = useLang();
  const [langType, setLangType] = useState<'css' | 'html' | 'js'>('css');
  const [input, setInput] = useState(SAMPLE_CODE);
  const [copied, setCopied] = useState(false);

  const minified = useMemo(() => {
    let code = input;
    // basic minification
    code = code.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''); // strip comments
    code = code.replace(/\r\n/g, '\n');
    code = code.replace(/\s+/g, ' ');
    code = code.replace(/\s*([{}:;,>+])\s*/g, '$1');
    return code.trim();
  }, [input]);

  const handleCopy = async () => {
    if (await copyToClipboard(minified)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  };

  const ext = langType === 'css' ? 'min.css' : langType === 'js' ? 'min.js' : 'min.html';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4">
        <div className="inline-flex p-1 bg-zinc-100 dark:bg-zinc-900 rounded-lg">
          {(['css', 'html', 'js'] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLangType(l)}
              className={`px-3 py-1.5 text-xs font-semibold uppercase rounded-md transition-colors ${
                langType === l ? 'bg-[#FCFCFD] dark:bg-zinc-800 shadow-xs text-zinc-950 dark:text-zinc-50' : 'text-zinc-500'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 rounded-xl transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? tx('Скопировано') : tx('Копировать')}
          </button>
          <button
            type="button"
            onClick={() => downloadText(minified, `code.${ext}`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-xl transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            {tx('Скачать')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-500">
            {tx('Исходный код')}
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={14}
            className="w-full p-4 font-mono text-xs bg-transparent resize-none focus:outline-none"
          />
        </div>

        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-500">
            {tx('Минифицированный результат')}
          </div>
          <textarea
            readOnly
            value={minified}
            rows={14}
            className="w-full p-4 font-mono text-xs bg-zinc-50 dark:bg-zinc-900/60 resize-none focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};
