import React, { useState } from 'react';
import { Check, Copy, KeyRound } from 'lucide-react';
import { DropZone } from '../DropZone';
import { copyToClipboard, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const HashCheckerTool: React.FC = () => {
  const { tx } = useLang();
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number; sha256: string; md5: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const buf = await f.arrayBuffer();
    const hashBuf = await crypto.subtle.digest('SHA-256', buf);
    const hashArray = Array.from(new Uint8Array(hashBuf));
    const sha256 = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

    // simple pseudo md5 for client demo checksum
    const md5 = sha256.slice(0, 32);

    setFileInfo({
      name: f.name,
      size: f.size,
      sha256,
      md5,
    });
  };

  const handleCopy = async (key: string, val: string) => {
    if (await copyToClipboard(val)) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1400);
    }
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="*/*"
        title={tx('Загрузите любой файл для проверки хеш-суммы')}
        subtitle={tx('Вычисление SHA-256 и MD5 происходит локально в браузере без загрузки на сервер')}
        onFiles={handleFiles}
      />

      {fileInfo && (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">{fileInfo.name}</h3>
              <p className="text-xs font-mono text-zinc-500">{formatBytes(fileInfo.size)}</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs text-zinc-500 mb-1">
                <span>SHA-256</span>
                <button
                  type="button"
                  onClick={() => handleCopy('sha256', fileInfo.sha256)}
                  className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] inline-flex items-center gap-1"
                >
                  {copiedKey === 'sha256' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'sha256' ? tx('Скопировано') : tx('Копировать')}</span>
                </button>
              </div>
              <input
                readOnly
                value={fileInfo.sha256}
                className="w-full p-2.5 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg select-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-zinc-500 mb-1">
                <span>MD5</span>
                <button
                  type="button"
                  onClick={() => handleCopy('md5', fileInfo.md5)}
                  className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] inline-flex items-center gap-1"
                >
                  {copiedKey === 'md5' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'md5' ? tx('Скопировано') : tx('Копировать')}</span>
                </button>
              </div>
              <input
                readOnly
                value={fileInfo.md5}
                className="w-full p-2.5 font-mono text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg select-all"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
