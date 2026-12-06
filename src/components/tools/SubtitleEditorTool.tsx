import React, { useMemo, useState } from 'react';
import { Clock, Copy, Check, Download, Upload } from 'lucide-react';
import { copyToClipboard, downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

const SAMPLE_SRT = `1
00:00:01,000 --> 00:00:04,200
Добро пожаловать в Octopus

2
00:00:04,500 --> 00:00:08,000
Вы можете сдвинуть тайминги или конвертировать SRT в VTT`;

function parseTimeToMs(str: string): number {
  const clean = str.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length === 3) {
    const h = Number(parts[0]) || 0;
    const m = Number(parts[1]) || 0;
    const s = Number(parts[2]) || 0;
    return Math.round((h * 3600 + m * 60 + s) * 1000);
  }
  if (parts.length === 2) {
    const m = Number(parts[0]) || 0;
    const s = Number(parts[1]) || 0;
    return Math.round((m * 60 + s) * 1000);
  }
  return 0;
}

function formatMs(ms: number, sep: ',' | '.'): string {
  const safe = Math.max(0, ms);
  const h = Math.floor(safe / 3600000);
  const m = Math.floor((safe % 3600000) / 60000);
  const s = Math.floor((safe % 60000) / 1000);
  const rem = safe % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(
    2,
    '0'
  )}${sep}${String(rem).padStart(3, '0')}`;
}

export const SubtitleEditorTool: React.FC = () => {
  const { tx } = useLang();
  const [raw, setRaw] = useState(SAMPLE_SRT);
  const [shiftMs, setShiftMs] = useState(0);
  const [outFormat, setOutFormat] = useState<'srt' | 'vtt' | 'txt'>('vtt');
  const [copied, setCopied] = useState(false);

  const output = useMemo(() => {
    const lines = raw.replace(/\r\n/g, '\n').split('\n');
    const timeRegex = /(\d{1,2}:?\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{1,2}:?\d{2}:\d{2}[,.]\d{3})/;

    if (outFormat === 'txt') {
      return lines
        .filter((line) => {
          const trimmed = line.trim();
          if (!trimmed) return false;
          if (/^\d+$/.test(trimmed)) return false;
          if (trimmed === 'WEBVTT') return false;
          if (timeRegex.test(trimmed)) return false;
          return true;
        })
        .join('\n');
    }

    const sep = outFormat === 'srt' ? ',' : '.';
    const converted = lines
      .filter((line) => (outFormat === 'srt' ? line.trim() !== 'WEBVTT' : true))
      .map((line) => {
        const match = line.match(timeRegex);
        if (!match) return line;
        const start = parseTimeToMs(match[1]) + shiftMs;
        const end = parseTimeToMs(match[2]) + shiftMs;
        return line.replace(timeRegex, `${formatMs(start, sep)} --> ${formatMs(end, sep)}`);
      })
      .join('\n')
      .trim();

    if (outFormat === 'vtt' && !converted.startsWith('WEBVTT')) {
      return `WEBVTT\n\n${converted}`;
    }
    return converted;
  }, [raw, shiftMs, outFormat]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRaw(await file.text());
    e.target.value = '';
  };

  const handleCopy = async () => {
    const ok = await copyToClipboard(output);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E]">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium border border-zinc-200 dark:border-zinc-700 rounded-xl cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800">
            <Upload className="w-3.5 h-3.5" />
            <span>{tx('Открыть SRT / VTT')}</span>
            <input type="file" accept=".srt,.vtt,.txt" onChange={handleFile} className="hidden" />
          </label>

          <label className="inline-flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-zinc-600 dark:text-zinc-400">{tx('Сдвиг времени (мс)')}:</span>
            <input
              type="number"
              step={100}
              value={shiftMs}
              onChange={(e) => setShiftMs(Number(e.target.value) || 0)}
              className="w-24 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono"
            />
          </label>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-[#101114]">
          {(['srt', 'vtt', 'txt'] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setOutFormat(fmt)}
              className={`px-3 py-1 text-xs font-medium uppercase rounded-lg transition-colors ${
                outFormat === fmt
                  ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300">
            {tx('Исходные субтитры (SRT / VTT)')}
          </div>
          <textarea
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            spellCheck={false}
            className="w-full h-[300px] p-4 font-mono text-xs leading-relaxed bg-transparent text-zinc-900 dark:text-zinc-100 resize-none focus:outline-none"
          />
        </div>

        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] overflow-hidden flex flex-col">
          <div className="px-4 py-2 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 uppercase">
              {tx('Результат')} ({outFormat})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? tx('Скопировано') : tx('Копировать')}
              </button>
              <button
                type="button"
                onClick={() => downloadText(output, `subtitles.${outFormat}`)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tx('Скачать')}</span>
              </button>
            </div>
          </div>
          <pre className="w-full h-[300px] p-4 font-mono text-xs leading-relaxed text-zinc-800 dark:text-zinc-200 overflow-auto whitespace-pre-wrap">
            {output}
          </pre>
        </div>
      </div>
    </div>
  );
};
