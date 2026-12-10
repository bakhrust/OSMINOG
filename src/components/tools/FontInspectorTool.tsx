import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, RotateCcw, Type } from 'lucide-react';
import { DropZone } from '../DropZone';
import { CopyButton } from '../CopyButton';
import { formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

interface ParsedFontMeta {
  family: string;
  subfamily: string;
  version: string;
  copyright: string;
  format: string;
}

function parseSfntNameTable(buf: ArrayBuffer, fallbackName: string, ext: string): ParsedFontMeta {
  const fallback: ParsedFontMeta = {
    family: fallbackName,
    subfamily: 'Regular',
    version: '—',
    copyright: '—',
    format: ext.toUpperCase(),
  };

  try {
    const view = new DataView(buf);
    if (view.byteLength < 12) return fallback;
    const sfntVersion = view.getUint32(0, false);
    if (sfntVersion !== 0x00010000 && sfntVersion !== 0x4f54544f) {
      return fallback;
    }

    const numTables = view.getUint16(4, false);
    let nameOffset = 0;
    for (let i = 0; i < numTables; i++) {
      const recOff = 12 + i * 16;
      if (recOff + 16 > view.byteLength) break;
      const tag =
        String.fromCharCode(view.getUint8(recOff)) +
        String.fromCharCode(view.getUint8(recOff + 1)) +
        String.fromCharCode(view.getUint8(recOff + 2)) +
        String.fromCharCode(view.getUint8(recOff + 3));
      if (tag === 'name') {
        nameOffset = view.getUint32(recOff + 8, false);
        break;
      }
    }
    if (!nameOffset || nameOffset + 6 > view.byteLength) return fallback;

    const count = view.getUint16(nameOffset + 2, false);
    const stringStorage = nameOffset + view.getUint16(nameOffset + 4, false);
    const recordsStart = nameOffset + 6;
    const extracted: Record<number, string> = {};

    for (let i = 0; i < count; i++) {
      const rOff = recordsStart + i * 12;
      if (rOff + 12 > view.byteLength) break;
      const platformID = view.getUint16(rOff, false);
      const nameID = view.getUint16(rOff + 6, false);
      const len = view.getUint16(rOff + 8, false);
      const offset = stringStorage + view.getUint16(rOff + 10, false);
      if (offset + len > view.byteLength) continue;

      const bytes = new Uint8Array(buf, offset, len);
      let decoded = '';
      if (platformID === 3 || platformID === 0) {
        decoded = new TextDecoder('utf-16be').decode(bytes);
      } else {
        decoded = new TextDecoder('latin1').decode(bytes);
      }
      decoded = decoded.replace(/\0/g, '').trim();
      if (decoded && !extracted[nameID]) {
        extracted[nameID] = decoded;
      }
    }

    return {
      family: extracted[16] || extracted[1] || fallbackName,
      subfamily: extracted[17] || extracted[2] || 'Regular',
      version: extracted[5] || '—',
      copyright: extracted[0] || extracted[13] || '—',
      format: sfntVersion === 0x4f54544f ? 'OTF (CFF)' : 'TTF (TrueType)',
    };
  } catch {
    return fallback;
  }
}

export const FontInspectorTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<ParsedFontMeta | null>(null);
  const [loadedFamily, setLoadedFamily] = useState('');
  const [fontBase64Url, setFontBase64Url] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [sampleText, setSampleText] = useState(
    'Съешь ещё этих мягких французских булок, да выпей чаю. The quick brown fox jumps over the lazy dog. 0123456789'
  );
  const [fontSize, setFontSize] = useState(34);
  const [lineHeight, setLineHeight] = useState(1.35);
  const [letterSpacing, setLetterSpacing] = useState(0);
  const [embedBase64, setEmbedBase64] = useState(false);

  const activeFaceRef = useRef<FontFace | null>(null);

  const unloadCurrentFont = () => {
    if (activeFaceRef.current) {
      try {
        document.fonts.delete(activeFaceRef.current);
      } catch {
        // ignore
      }
      activeFaceRef.current = null;
    }
  };

  useEffect(() => {
    return () => unloadCurrentFont();
  }, []);

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    unloadCurrentFont();
    setBusy(true);
    setError('');

    try {
      const buf = await f.arrayBuffer();
      const ext = f.name.split('.').pop()?.toLowerCase() || 'woff2';
      const fallbackName = f.name.replace(/\.[^.]+$/, '');
      const parsedMeta = parseSfntNameTable(buf, fallbackName, ext);

      const dynamicFamily = `InTabPreviewFont_${Date.now()}`;
      const face = new FontFace(dynamicFamily, buf);
      await face.load();
      document.fonts.add(face);
      activeFaceRef.current = face;

      const bytes = new Uint8Array(buf);
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) {
        bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      const mime =
        ext === 'woff2'
          ? 'font/woff2'
          : ext === 'woff'
            ? 'font/woff'
            : ext === 'otf'
              ? 'font/otf'
              : 'font/ttf';
      setFontBase64Url(`data:${mime};base64,${btoa(bin)}`);

      setFile(f);
      setMeta(parsedMeta);
      setLoadedFamily(dynamicFamily);
    } catch {
      setError('Не удалось загрузить файл шрифта. Проверьте, что это корректный TTF, OTF, WOFF или WOFF2.');
    } finally {
      setBusy(false);
    }
  };

  const cssSnippet = useMemo(() => {
    if (!file || !meta) return '';
    const ext = file.name.split('.').pop()?.toLowerCase() || 'woff2';
    const formatHint =
      ext === 'woff2'
        ? 'woff2'
        : ext === 'woff'
          ? 'woff'
          : ext === 'otf'
            ? 'opentype'
            : 'truetype';
    const src = embedBase64 ? fontBase64Url : `/fonts/${file.name}`;
    return `@font-face {
  font-family: '${meta.family.replace(/'/g, "\\'")}';
  src: url('${src}') format('${formatHint}');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}`;
  }, [file, meta, embedBase64, fontBase64Url]);

  const glyphs = useMemo(
    () =>
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя0123456789!@#$%&*()-+=[]{}.,:;?/«»—₽$€'.split(
        ''
      ),
    []
  );

  const resetAll = () => {
    unloadCurrentFont();
    setFile(null);
    setMeta(null);
    setLoadedFamily('');
    setFontBase64Url('');
    setError('');
  };

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
          title="Загрузите шрифт TTF, OTF, WOFF или WOFF2"
          subtitle="Мгновенное тестирование начертания, просмотр глифов и генерация CSS @font-face без установки в систему"
          onFiles={handleFiles}
        />
      )}

      {busy && (
        <div className="p-6 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#F5F5F7] dark:bg-[#161718] flex items-center justify-center gap-2 text-xs">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{tx('Загружаем шрифт в браузер...')}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-[14px] border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
          {tx(error)}
        </div>
      )}

      {file && meta && loadedFamily && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Type className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {meta.family} · {meta.subfamily}
                </p>
                <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  {meta.format} · {formatBytes(file.size)} · {meta.version}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={resetAll}
              className="h-9 px-3 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{tx('Другой файл')}</span>
            </button>
          </div>

          {/* Interactive typography controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">{tx('Кегль (размер)')}</span>
                <span className="font-mono font-semibold">{fontSize} px</span>
              </div>
              <input
                type="range"
                min={14}
                max={72}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-full accent-[#4A6E16]"
              />
            </div>

            <div className="p-3 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">{tx('Интерлиньяж')}</span>
                <span className="font-mono font-semibold">{lineHeight.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.9}
                max={2.2}
                step={0.05}
                value={lineHeight}
                onChange={(e) => setLineHeight(Number(e.target.value))}
                className="w-full accent-[#4A6E16]"
              />
            </div>

            <div className="p-3 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">{tx('Межбуквенный интервал')}</span>
                <span className="font-mono font-semibold">{letterSpacing.toFixed(1)} px</span>
              </div>
              <input
                type="range"
                min={-3}
                max={12}
                step={0.5}
                value={letterSpacing}
                onChange={(e) => setLetterSpacing(Number(e.target.value))}
                className="w-full accent-[#4A6E16]"
              />
            </div>
          </div>

          {/* Live specimen */}
          <div className="p-4 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              {tx('Тестовая строка (можно редактировать)')}
            </label>
            <textarea
              rows={3}
              value={sampleText}
              onChange={(e) => setSampleText(e.target.value)}
              className="w-full p-3 rounded-[12px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#0F1012] text-zinc-900 dark:text-zinc-100 focus:outline-none"
              style={{
                fontFamily: `'${loadedFamily}', sans-serif`,
                fontSize: `${fontSize}px`,
                lineHeight,
                letterSpacing: `${letterSpacing}px`,
              }}
            />
          </div>

          {/* Glyph Grid */}
          <div className="p-4 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2.5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              {tx('Набор символов и глифов')}
            </p>
            <div
              className="grid grid-cols-8 sm:grid-cols-12 md:grid-cols-16 gap-1.5"
              style={{ fontFamily: `'${loadedFamily}', sans-serif` }}
            >
              {glyphs.map((g, idx) => (
                <div
                  key={idx}
                  className="h-10 rounded-[8px] border border-zinc-200/80 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#0F1012] flex items-center justify-center text-lg text-zinc-900 dark:text-zinc-100"
                >
                  {g}
                </div>
              ))}
            </div>
          </div>

          {/* CSS Snippet */}
          <div className="p-4 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  CSS @font-face
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
                  <input
                    type="checkbox"
                    checked={embedBase64}
                    onChange={(e) => setEmbedBase64(e.target.checked)}
                    className="accent-[#4A6E16]"
                  />
                  <span>{tx('Встроить Base64')}</span>
                </label>
              </div>
              <CopyButton text={cssSnippet} label={tx('Копировать CSS')} />
            </div>
            <pre className="p-3 rounded-[12px] border border-zinc-200 dark:border-zinc-800 bg-[#F8F9FA] dark:bg-[#0F1012] font-mono text-[11px] text-zinc-800 dark:text-zinc-200 overflow-x-auto max-h-40">
              {cssSnippet}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
