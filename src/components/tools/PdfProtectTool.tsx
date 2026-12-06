import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { encryptPDF } from '@pdfsmaller/pdf-encrypt-lite';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Download, Eye, EyeOff, Lock, Unlock } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const PdfProtectTool: React.FC = () => {
  const { tx } = useLang();
  const [mode, setMode] = useState<'lock' | 'unlock'>('lock');
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  const handleFiles = (files: File[]) => {
    const f = files[0];
    if (!f) return;
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setError('Пожалуйста, выберите PDF-файл.');
      return;
    }
    setError('');
    setProgress('');
    setFile(f);
  };

  const handleProcess = async () => {
    if (!file) return;
    if (!password.trim()) {
      setError('Введите пароль.');
      return;
    }

    setBusy(true);
    setError('');
    setProgress('');

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());

      if (mode === 'lock') {
        const doc = await PDFDocument.load(bytes);
        const cleanBytes = await doc.save();
        const encrypted = await Promise.resolve(
          encryptPDF(cleanBytes, password.trim(), ownerPassword.trim() || password.trim())
        );
        const blob = new Blob([new Uint8Array(encrypted)], { type: 'application/pdf' });
        downloadBlob(blob, file.name.replace(/\.pdf$/i, '') + '-protected.pdf');
        setProgress('Готово! Защищённый PDF скачан.');
      } else {
        const loadingTask = pdfjsLib.getDocument({
          data: bytes,
          password: password.trim(),
        });
        const srcDoc = await loadingTask.promise;
        const outDoc = await PDFDocument.create();

        for (let p = 1; p <= srcDoc.numPages; p += 1) {
          setProgress(`${p} / ${srcDoc.numPages}`);
          const page = await srcDoc.getPage(p);
          const viewport = page.getViewport({ scale: 2 });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          const imgBlob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, 'image/jpeg', 0.92)
          );
          if (!imgBlob) continue;
          const jpgBytes = new Uint8Array(await imgBlob.arrayBuffer());
          const jpgImg = await outDoc.embedJpg(jpgBytes);
          const origVp = page.getViewport({ scale: 1 });
          const pdfPage = outDoc.addPage([origVp.width, origVp.height]);
          pdfPage.drawImage(jpgImg, {
            x: 0,
            y: 0,
            width: origVp.width,
            height: origVp.height,
          });
        }

        const outBytes = await outDoc.save();
        const blob = new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' });
        downloadBlob(blob, file.name.replace(/\.pdf$/i, '') + '-unlocked.pdf');
        setProgress('Готово! Пароль снят, файл скачан.');
      }
    } catch {
      setError(
        mode === 'unlock'
          ? 'Неверный пароль или файл не удалось расшифровать.'
          : 'Не удалось зашифровать PDF. Возможно, файл уже защищён паролем.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="inline-flex p-1 rounded-xl bg-zinc-100 dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 gap-1">
        <button
          type="button"
          onClick={() => {
            setMode('lock');
            setError('');
            setProgress('');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors ${
            mode === 'lock'
              ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>{tx('Поставить пароль')}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('unlock');
            setError('');
            setProgress('');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors ${
            mode === 'unlock'
              ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <Unlock className="w-3.5 h-3.5" />
          <span>{tx('Снять пароль')}</span>
        </button>
      </div>

      <DropZone
        accept="application/pdf,.pdf"
        compact={Boolean(file)}
        title={mode === 'lock' ? 'Выберите PDF для установки пароля' : 'Выберите защищённый PDF для снятия пароля'}
        subtitle="Шифрование и расшифровка происходят локально на вашем устройстве"
        onFiles={handleFiles}
      />

      {file && (
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 text-xs border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">{file.name}</span>
            <span className="font-mono text-zinc-500 shrink-0 tabular-nums">{formatBytes(file.size)}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-zinc-700 dark:text-zinc-300 block">
                {mode === 'lock' ? tx('Пароль для открытия PDF') : tx('Текущий пароль от PDF')}
              </span>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full ps-3 pe-10 py-2.5 text-sm bg-zinc-50 dark:bg-[#101114] border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={tx('Показать пароль')}
                  className="absolute end-2 top-1/2 -translate-y-1/2 p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            {mode === 'lock' && (
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-zinc-700 dark:text-zinc-300 block">
                  {tx('Пароль владельца (необязательно)')}
                </span>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 text-sm bg-zinc-50 dark:bg-[#101114] border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
                />
              </label>
            )}
          </div>

          {error && (
            <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
              {tx(error)}
            </div>
          )}

          {progress && !error && (
            <div className="px-4 py-3 text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-xl font-medium">
              {tx(progress)}
            </div>
          )}

          <button
            type="button"
            disabled={busy || !password.trim()}
            onClick={handleProcess}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-45 rounded-xl transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>
              {busy
                ? tx('Обработка...')
                : mode === 'lock'
                ? tx('Зашифровать и скачать PDF')
                : tx('Снять пароль и скачать PDF')}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
