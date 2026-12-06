import React, { useMemo, useState } from 'react';
import { Binary, CopyCheck, Loader2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { CopyButton } from '../CopyButton';
import { formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type InspectorTab = 'hex' | 'dupes';

interface MagicMatch {
  format: string;
  mime: string;
  expectedExt: string[];
  signatureHex: string;
}

function detectMagicBytes(bytes: Uint8Array): MagicMatch | null {
  const hex = (len: number) =>
    Array.from(bytes.slice(0, len))
      .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
      .join(' ');

  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { format: 'PNG Image', mime: 'image/png', expectedExt: ['png'], signatureHex: hex(8) };
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { format: 'JPEG Image', mime: 'image/jpeg', expectedExt: ['jpg', 'jpeg'], signatureHex: hex(3) };
  }
  if (bytes.length >= 6 && String.fromCharCode(...bytes.slice(0, 4)) === 'GIF8') {
    return { format: 'GIF Image', mime: 'image/gif', expectedExt: ['gif'], signatureHex: hex(6) };
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  ) {
    return { format: 'WebP Image', mime: 'image/webp', expectedExt: ['webp'], signatureHex: hex(12) };
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WAVE'
  ) {
    return { format: 'WAV Audio (RIFF)', mime: 'audio/wav', expectedExt: ['wav'], signatureHex: hex(12) };
  }
  if (bytes.length >= 5 && String.fromCharCode(...bytes.slice(0, 5)) === '%PDF-') {
    return { format: 'PDF Document', mime: 'application/pdf', expectedExt: ['pdf'], signatureHex: hex(5) };
  }
  if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05)) {
    return {
      format: 'ZIP / Office OpenXML (DOCX, XLSX)',
      mime: 'application/zip',
      expectedExt: ['zip', 'docx', 'xlsx', 'pptx', 'jar', 'apk'],
      signatureHex: hex(4),
    };
  }
  if (bytes.length >= 8 && String.fromCharCode(...bytes.slice(4, 8)) === 'ftyp') {
    return { format: 'MP4 / MOV / HEIC Container (ISO BMFF)', mime: 'video/mp4', expectedExt: ['mp4', 'mov', 'm4a', 'heic'], signatureHex: hex(12) };
  }
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return { format: 'WebM / Matroska Video', mime: 'video/webm', expectedExt: ['webm', 'mkv'], signatureHex: hex(4) };
  }
  if (bytes.length >= 3 && String.fromCharCode(...bytes.slice(0, 3)) === 'ID3') {
    return { format: 'MP3 Audio (ID3v2)', mime: 'audio/mpeg', expectedExt: ['mp3'], signatureHex: hex(3) };
  }
  if (bytes.length >= 4 && String.fromCharCode(...bytes.slice(0, 4)) === 'OggS') {
    return { format: 'OGG Audio / Vorbis', mime: 'audio/ogg', expectedExt: ['ogg', 'oga'], signatureHex: hex(4) };
  }
  if (bytes.length >= 4 && String.fromCharCode(...bytes.slice(0, 4)) === 'fLaC') {
    return { format: 'FLAC Lossless Audio', mime: 'audio/flac', expectedExt: ['flac'], signatureHex: hex(4) };
  }
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    return { format: 'GZIP Archive', mime: 'application/gzip', expectedExt: ['gz', 'tgz'], signatureHex: hex(2) };
  }
  if (bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a) {
    return { format: 'Windows Executable (PE / MZ)', mime: 'application/x-msdownload', expectedExt: ['exe', 'dll'], signatureHex: hex(2) };
  }
  if (bytes.length >= 4 && String.fromCharCode(...bytes.slice(0, 4)) === 'OCT1') {
    return { format: 'Octopus AES-256 Container (.oct)', mime: 'application/octet-stream', expectedExt: ['oct'], signatureHex: hex(4) };
  }
  return null;
}

interface DupeEntry {
  name: string;
  size: number;
  hash: string;
}

export const FileInspectorTool: React.FC = () => {
  const { tx } = useLang();
  const [tab, setTab] = useState<InspectorTab>('hex');

  // Hex state
  const [file, setFile] = useState<File | null>(null);
  const [headBytes, setHeadBytes] = useState<Uint8Array>(new Uint8Array());
  const [dumpSize, setDumpSize] = useState(512);
  const [fileHash, setFileHash] = useState('');

  // Duplicate finder state
  const [scanning, setScanning] = useState(false);
  const [entries, setEntries] = useState<DupeEntry[]>([]);

  const handleInspectFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setFile(f);
    const sliceLen = Math.min(f.size, 4096);
    const buf = new Uint8Array(await f.slice(0, sliceLen).arrayBuffer());
    setHeadBytes(buf);

    try {
      const full = await f.slice(0, Math.min(f.size, 32 * 1024 * 1024)).arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', full);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      setFileHash(f.size <= 32 * 1024 * 1024 ? hex : '');
    } catch {
      setFileHash('');
    }
  };

  const magic = useMemo(() => (headBytes.length ? detectMagicBytes(headBytes) : null), [headBytes]);
  const ext = file?.name.split('.').pop()?.toLowerCase() || '';
  const extMismatch = Boolean(magic && ext && !magic.expectedExt.includes(ext));

  const hexLines = useMemo(() => {
    const len = Math.min(headBytes.length, dumpSize);
    const rows: string[] = [];
    for (let offset = 0; offset < len; offset += 16) {
      const slice = headBytes.slice(offset, offset + 16);
      const addr = offset.toString(16).padStart(8, '0').toUpperCase();
      const hexCols = Array.from({ length: 16 }, (_, i) =>
        i < slice.length ? slice[i].toString(16).padStart(2, '0').toUpperCase() : '  '
      ).join(' ');
      const ascii = Array.from(slice)
        .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
        .join('');
      rows.push(`${addr}  ${hexCols}  |${ascii}|`);
    }
    return rows.join('\n');
  }, [headBytes, dumpSize]);

  const handleDupeFiles = async (files: File[]) => {
    if (!files.length) return;
    setScanning(true);
    try {
      const next: DupeEntry[] = [];
      for (const f of files) {
        const buf = await f.arrayBuffer();
        const digest = await crypto.subtle.digest('SHA-256', buf);
        const hash = Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        next.push({ name: f.name, size: f.size, hash });
      }
      setEntries((prev) => [...prev, ...next]);
    } finally {
      setScanning(false);
    }
  };

  const dupeGroups = useMemo(() => {
    const map = new Map<string, DupeEntry[]>();
    for (const item of entries) {
      const arr = map.get(item.hash) || [];
      arr.push(item);
      map.set(item.hash, arr);
    }
    const all = Array.from(map.entries()).map(([hash, items]) => ({ hash, items }));
    all.sort((a, b) => b.items.length - a.items.length);
    const wastedBytes = all.reduce(
      (sum, g) => sum + (g.items.length > 1 ? g.items[0].size * (g.items.length - 1) : 0),
      0
    );
    const dupeGroupCount = all.filter((g) => g.items.length > 1).length;
    return { all, wastedBytes, dupeGroupCount };
  }, [entries]);

  return (
    <div className="space-y-5">
      <div className="inline-flex rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-1">
        <button
          type="button"
          onClick={() => setTab('hex')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
            tab === 'hex'
              ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <Binary className="w-3.5 h-3.5" />
          {tx('Hex и Magic Bytes')}
        </button>
        <button
          type="button"
          onClick={() => setTab('dupes')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
            tab === 'dupes'
              ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <CopyCheck className="w-3.5 h-3.5" />
          {tx('Поиск дубликатов (SHA-256)')}
        </button>
      </div>

      {tab === 'hex' && (
        <>
          <DropZone
            accept="*/*"
            onFiles={handleInspectFile}
            title={file ? `${file.name} (${formatBytes(file.size)})` : 'Перетащите файл для анализа сигнатуры и Hex'}
            subtitle="Определение истинного формата по первым байтам заголовка"
          />

          {file && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3.5">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{tx('Сигнатура (Magic Bytes)')}</p>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mt-1">
                    {magic ? magic.format : tx('Текстовый или неизвестный бинарный формат')}
                  </p>
                  {magic && (
                    <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mt-1">
                      {magic.signatureHex}
                    </p>
                  )}
                </div>
                <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3.5">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{tx('Размер и MIME')}</p>
                  <p className="text-sm font-mono tabular-nums font-medium text-zinc-900 dark:text-zinc-100 mt-1">
                    {formatBytes(file.size)}
                  </p>
                  <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mt-1 truncate">
                    {magic?.mime || file.type || 'application/octet-stream'}
                  </p>
                </div>
                <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3.5">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{tx('SHA-256')}</p>
                  <p className="text-[11px] font-mono text-zinc-800 dark:text-zinc-200 mt-1 break-all">
                    {fileHash || tx('Файл больше 32 МБ')}
                  </p>
                </div>
              </div>

              {extMismatch && (
                <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                  {tx('Внимание: расширение файла не совпадает с его реальной бинарной сигнатурой.')} (.{ext} →{' '}
                  {magic?.expectedExt.join(', ')})
                </div>
              )}

              <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">{tx('Hex-дамп заголовка')}:</span>
                    <select
                      value={dumpSize}
                      onChange={(e) => setDumpSize(Number(e.target.value))}
                      className="rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2 py-1 font-mono"
                    >
                      <option value={256}>256 B</option>
                      <option value={512}>512 B</option>
                      <option value={1024}>1 KB</option>
                      <option value={4096}>4 KB</option>
                    </select>
                  </div>
                  <CopyButton text={hexLines} label={tx('Копировать Hex')} />
                </div>
                <pre className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-[11px] font-mono leading-relaxed text-zinc-800 dark:text-zinc-200">
                  {hexLines}
                </pre>
              </div>
            </div>
          )}
        </>
      )}

      {tab === 'dupes' && (
        <>
          <DropZone
            accept="*/*"
            multiple
            onFiles={handleDupeFiles}
            title="Добавьте несколько файлов для поиска точных копий"
            subtitle="Сравнение выполняется по криптографическому отпечатку SHA-256"
          />

          {scanning && (
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              {tx('Вычисление хешей файлов...')}
            </div>
          )}

          {entries.length > 0 && (
            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                  {tx('Проверено файлов')}: {entries.length} · {tx('Групп дубликатов')}: {dupeGroups.dupeGroupCount} ·{' '}
                  {tx('Лишний объём')}: {formatBytes(dupeGroups.wastedBytes)}
                </span>
                <button
                  type="button"
                  onClick={() => setEntries([])}
                  className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                >
                  {tx('Очистить список')}
                </button>
              </div>

              <div className="space-y-2">
                {dupeGroups.all.map((g) => {
                  const isDupe = g.items.length > 1;
                  return (
                    <div
                      key={g.hash}
                      className={`rounded-lg border p-3 text-xs ${
                        isDupe
                          ? 'border-amber-300/70 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {g.hash.slice(0, 16)}… · {formatBytes(g.items[0].size)}
                        </span>
                        <span
                          className={`font-medium ${
                            isDupe ? 'text-amber-700 dark:text-amber-400' : 'text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {isDupe ? `${tx('Дубликаты')}: ${g.items.length}` : tx('Уникальный')}
                        </span>
                      </div>
                      <ul className="space-y-0.5 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                        {g.items.map((f, i) => (
                          <li key={`${f.name}-${i}`} className="truncate">
                            • {f.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
