import React, { useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, File as FileIcon, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface ZipEntryItem {
  name: string;
  size: number;
  getBlob: () => Promise<Blob>;
}

export const ZipStudioTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [mode, setMode] = useState<'create' | 'extract'>('create');
  const [packFiles, setPackFiles] = useState<File[]>([]);
  const [archiveName, setArchiveName] = useState('octopus-archive.zip');
  const [entries, setEntries] = useState<ZipEntryItem[]>([]);
  const [zipFileName, setZipFileName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handlePackFiles = (files: File[]) => {
    setPackFiles((prev) => [...prev, ...files]);
  };

  const createZip = async () => {
    if (packFiles.length === 0) return;
    const zip = new JSZip();
    packFiles.forEach((f) => zip.file(f.name, f));
    const blob = await zip.generateAsync({ type: 'blob' });
    const name = archiveName.trim().endsWith('.zip') ? archiveName.trim() : `${archiveName.trim() || 'archive'}.zip`;
    downloadBlob(blob, name);
  };

  const handleInspectZip = async (files: File[]) => {
    setError(null);
    const f = files[0];
    if (!f) return;
    try {
      const zip = await JSZip.loadAsync(await f.arrayBuffer());
      const list: ZipEntryItem[] = [];
      zip.forEach((relativePath, entry) => {
        if (!entry.dir) {
          const rawSize = (entry as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0;
          list.push({
            name: relativePath,
            size: rawSize,
            getBlob: () => entry.async('blob'),
          });
        }
      });
      setZipFileName(f.name);
      setEntries(list);
    } catch {
      setError('Не удалось прочитать ZIP-архив. Проверьте целостность файла.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="inline-flex p-1 bg-zinc-200/60 dark:bg-zinc-900 rounded-xl">
        <button
          type="button"
          onClick={() => setMode('create')}
          className={`px-4 min-h-[38px] text-xs font-medium rounded-lg transition-colors ${
            mode === 'create'
              ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          {tx('Создать ZIP')}
        </button>
        <button
          type="button"
          onClick={() => setMode('extract')}
          className={`px-4 min-h-[38px] text-xs font-medium rounded-lg transition-colors ${
            mode === 'extract'
              ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          {tx('Открыть ZIP')}
        </button>
      </div>

      {mode === 'create' ? (
        <div className="space-y-5">
          <DropZone
            multiple
            compact={packFiles.length > 0}
            title="Добавьте файлы для упаковки в ZIP"
            subtitle="Любые документы, изображения и архивы — упаковка прямо в браузере"
            onFiles={handlePackFiles}
          />

          {packFiles.length > 0 && (
            <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
              <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={archiveName}
                  onChange={(e) => setArchiveName(e.target.value)}
                  className="px-3 py-2 text-xs font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl min-h-[38px]"
                />
                <button
                  type="button"
                  onClick={createZip}
                  className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors"
                >
                  <Archive className="w-4 h-4" />
                  {tx('Скачать ZIP')} ({packFiles.length})
                </button>
              </div>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-72 overflow-y-auto">
                {packFiles.map((f, idx) => (
                  <div key={`${f.name}-${idx}`} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileIcon className="w-4 h-4 text-zinc-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{f.name}</p>
                        <p className="text-xs text-zinc-500 tabular-nums">{formatBytes(f.size, lang)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPackFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-2 text-zinc-400 hover:text-red-600 rounded-lg"
                      aria-label={tx('Удалить')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <DropZone
            accept=".zip,application/zip"
            compact={entries.length > 0}
            title="Выберите ZIP-архив для просмотра и распаковки"
            subtitle="Просмотрите содержимое архива и скачайте нужные файлы по отдельности"
            onFiles={handleInspectZip}
          />

          {error && (
            <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
              {tx(error)}
            </div>
          )}

          {entries.length > 0 && (
            <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400">
                {zipFileName} · {tx('Файлов внутри:')} <strong className="text-zinc-900 dark:text-zinc-100">{entries.length}</strong>
              </div>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-80 overflow-y-auto">
                {entries.map((entry) => (
                  <div key={entry.name} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{entry.name}</p>
                      {entry.size > 0 && (
                        <p className="text-xs text-zinc-500 tabular-nums">{formatBytes(entry.size, lang)}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const b = await entry.getBlob();
                        const shortName = entry.name.split('/').pop() || 'file';
                        downloadBlob(b, shortName);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:border-[#2563EB] hover:text-[#2563EB] rounded-xl transition-colors shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {tx('Скачать')}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
