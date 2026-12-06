import React, { useMemo, useState } from 'react';
import { Download, Eye, EyeOff, FileLock2, KeyRound, Loader2, Lock, Unlock } from 'lucide-react';
import { DropZone } from '../DropZone';
import { CopyButton } from '../CopyButton';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type CryptoTarget = 'file' | 'text';
type CryptoAction = 'encrypt' | 'decrypt';

const MAGIC = new TextEncoder().encode('OCT1'); // 4 bytes
const PBKDF2_ITERS = 150_000;

async function deriveAesKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: PBKDF2_ITERS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export const FileCryptoTool: React.FC = () => {
  const { tx } = useLang();
  const [target, setTarget] = useState<CryptoTarget>('file');
  const [action, setAction] = useState<CryptoAction>('encrypt');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [textInput, setTextInput] = useState('');
  const [textOutput, setTextOutput] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resultInfo, setResultInfo] = useState<{ blob: Blob; filename: string } | null>(null);

  const pwStrength = useMemo(() => {
    if (!password) return '';
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;
    if (score <= 1) return tx('Слабый пароль');
    if (score <= 2) return tx('Средний пароль');
    return tx('Надёжный пароль');
  }, [password, tx]);

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*_-';
    const arr = crypto.getRandomValues(new Uint32Array(18));
    let out = '';
    for (let i = 0; i < arr.length; i++) out += chars[arr[i] % chars.length];
    setPassword(out);
    setShowPw(true);
  };

  const handleFileProcess = async () => {
    if (!file) {
      setError(tx('Выберите файл.'));
      return;
    }
    if (!password) {
      setError(tx('Введите пароль.'));
      return;
    }
    setBusy(true);
    setError('');
    setResultInfo(null);

    try {
      const raw = new Uint8Array(await file.arrayBuffer());
      if (action === 'encrypt') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveAesKey(password, salt);
        const meta = new TextEncoder().encode(
          JSON.stringify({ name: file.name, type: file.type || 'application/octet-stream' })
        );
        const payload = new Uint8Array(4 + meta.length + raw.length);
        const view = new DataView(payload.buffer);
        view.setUint32(0, meta.length, false);
        payload.set(meta, 4);
        payload.set(raw, 4 + meta.length);

        const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, payload));
        const container = new Uint8Array(4 + 16 + 12 + encrypted.length);
        container.set(MAGIC, 0);
        container.set(salt, 4);
        container.set(iv, 20);
        container.set(encrypted, 32);

        setResultInfo({
          blob: new Blob([container], { type: 'application/octet-stream' }),
          filename: `${file.name}.oct`,
        });
      } else {
        if (
          raw.length < 36 ||
          raw[0] !== MAGIC[0] ||
          raw[1] !== MAGIC[1] ||
          raw[2] !== MAGIC[2] ||
          raw[3] !== MAGIC[3]
        ) {
          throw new Error('BAD_FORMAT');
        }
        const salt = raw.slice(4, 20);
        const iv = raw.slice(20, 32);
        const ciphertext = raw.slice(32);
        const key = await deriveAesKey(password, salt);
        const decrypted = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext));
        const view = new DataView(decrypted.buffer);
        const metaLen = view.getUint32(0, false);
        const metaJson = new TextDecoder().decode(decrypted.slice(4, 4 + metaLen));
        const meta = JSON.parse(metaJson) as { name?: string; type?: string };
        const fileBytes = decrypted.slice(4 + metaLen);

        setResultInfo({
          blob: new Blob([fileBytes], { type: meta.type || 'application/octet-stream' }),
          filename: meta.name || file.name.replace(/\.oct$/i, '') || 'decrypted-file',
        });
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'BAD_FORMAT') {
        setError(tx('Файл не является зашифрованным контейнером .oct.'));
      } else {
        setError(tx('Неверный пароль или повреждённые данные.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleTextProcess = async () => {
    if (!textInput.trim()) {
      setError(tx('Введите текст для обработки.'));
      return;
    }
    if (!password) {
      setError(tx('Введите пароль.'));
      return;
    }
    setBusy(true);
    setError('');
    setTextOutput('');
    try {
      if (action === 'encrypt') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveAesKey(password, salt);
        const plain = new TextEncoder().encode(textInput);
        const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
        const packed = new Uint8Array(16 + 12 + cipher.length);
        packed.set(salt, 0);
        packed.set(iv, 16);
        packed.set(cipher, 28);
        setTextOutput(`OCT1:${bytesToBase64(packed)}`);
      } else {
        const cleaned = textInput.trim().replace(/^OCT1:/, '');
        const packed = base64ToBytes(cleaned);
        if (packed.length < 29) throw new Error('BAD_TEXT');
        const salt = packed.slice(0, 16);
        const iv = packed.slice(16, 28);
        const cipher = packed.slice(28);
        const key = await deriveAesKey(password, salt);
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
        setTextOutput(new TextDecoder().decode(plain));
      }
    } catch {
      setError(tx('Неверный пароль или некорректный шифротекст.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => {
              setTarget('file');
              setError('');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              target === 'file'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {tx('Файлы (.oct)')}
          </button>
          <button
            type="button"
            onClick={() => {
              setTarget('text');
              setError('');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              target === 'text'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {tx('Текст и заметки')}
          </button>
        </div>

        <div className="inline-flex rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => {
              setAction('encrypt');
              setError('');
              setResultInfo(null);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
              action === 'encrypt'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            {tx('Зашифровать')}
          </button>
          <button
            type="button"
            onClick={() => {
              setAction('decrypt');
              setError('');
              setResultInfo(null);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
              action === 'decrypt'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Unlock className="w-3.5 h-3.5" />
            {tx('Расшифровать')}
          </button>
        </div>
      </div>

      <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label className="font-medium text-zinc-700 dark:text-zinc-300">
            {tx('Секретный пароль (AES-256-GCM · PBKDF2 150k)')}
          </label>
          {pwStrength && (
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">{pwStrength}</span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <input
              type={showPw ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tx('Введите надёжный пароль...')}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 pl-3 pr-9 py-2 text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              aria-label={showPw ? tx('Скрыть пароль') : tx('Показать пароль')}
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {action === 'encrypt' && (
            <button
              type="button"
              onClick={generatePassword}
              className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5" />
              {tx('Сгенерировать пароль')}
            </button>
          )}
        </div>
      </div>

      {target === 'file' ? (
        <div className="space-y-4">
          <DropZone
            accept={action === 'decrypt' ? '.oct,*/*' : '*/*'}
            onFiles={(files) => {
              if (files[0]) {
                setFile(files[0]);
                setError('');
                setResultInfo(null);
              }
            }}
            title={
              file
                ? `${file.name} (${formatBytes(file.size)})`
                : action === 'encrypt'
                  ? 'Перетащите любой файл для шифрования'
                  : 'Перетащите зашифрованный файл .oct'
            }
            subtitle="Ключ вычисляется в памяти вашего браузера и никуда не передаётся"
          />

          {file && (
            <button
              type="button"
              onClick={handleFileProcess}
              disabled={busy || !password}
              className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileLock2 className="w-4 h-4" />}
              {action === 'encrypt' ? tx('Зашифровать файл в .oct') : tx('Расшифровать файл')}
            </button>
          )}

          {resultInfo && (
            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">{resultInfo.filename}</p>
                <p className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                  {formatBytes(resultInfo.blob.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => downloadBlob(resultInfo.blob, resultInfo.filename)}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {tx('Скачать результат')}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              rows={6}
              placeholder={
                action === 'encrypt'
                  ? tx('Введите секретный текст, ключи или заметку...')
                  : tx('Вставьте строку формата OCT1:...')
              }
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            <button
              type="button"
              onClick={handleTextProcess}
              disabled={busy || !password || !textInput.trim()}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : action === 'encrypt' ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              {action === 'encrypt' ? tx('Зашифровать текст') : tx('Расшифровать текст')}
            </button>
          </div>

          {textOutput && (
            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">{tx('Результат')}</span>
                <CopyButton text={textOutput} />
              </div>
              <textarea
                readOnly
                value={textOutput}
                rows={5}
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none"
              />
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
    </div>
  );
};
