import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, Check, Copy, ExternalLink, StopCircle } from 'lucide-react';
import { DropZone } from '../DropZone';
import { copyToClipboard } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const QrScannerTool: React.FC = () => {
  const { tx } = useLang();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCamActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const decodeFile = (file: File) => {
    stopCamera();
    setNotFound(false);
    setResult(null);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });
      if (code?.data) {
        setResult(code.data);
      } else {
        setNotFound(true);
      }
    };
    img.src = url;
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'));
      const f = item?.getAsFile();
      if (f) decodeFile(f);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const startCamera = async () => {
    setCamError('');
    setResult(null);
    setNotFound(false);
    setPreviewUrl(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCamActive(true);
      setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

        const tick = () => {
          if (!videoRef.current || !streamRef.current) return;
          const v = videoRef.current;
          if (v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height);
            if (code?.data) {
              setResult(code.data);
              stopCamera();
              return;
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }, 50);
    } catch {
      setCamError('Не удалось получить доступ к камере. Проверьте разрешения браузера.');
    }
  };

  const isUrl = Boolean(result && /^https?:\/\//i.test(result.trim()));

  const handleCopy = async () => {
    if (!result) return;
    if (await copyToClipboard(result)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
        <div className="md:col-span-9">
          <DropZone
            compact={Boolean(previewUrl || camActive)}
            accept="image/*"
            title="Загрузите фото с QR-кодом или вставьте скриншот (Ctrl+V)"
            subtitle="PNG, JPEG, WebP · Распознавание происходит полностью локально"
            onFiles={(files) => files[0] && decodeFile(files[0])}
          />
        </div>
        <button
          type="button"
          onClick={camActive ? stopCamera : startCamera}
          className={`md:col-span-3 min-h-[56px] px-4 rounded-[10px] border flex items-center justify-center gap-2 text-xs font-medium transition-colors ${
            camActive
              ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-[#FCFCFD] dark:bg-[#16181E] border-zinc-200 dark:border-zinc-800 hover:border-zinc-950 dark:hover:border-zinc-300 text-zinc-900 dark:text-zinc-100'
          }`}
        >
          {camActive ? <StopCircle className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
          <span>{camActive ? tx('Остановить камеру') : tx('Сканировать камерой')}</span>
        </button>
      </div>

      {camError && (
        <div className="p-3.5 text-xs text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50 dark:bg-red-950/20">
          {tx(camError)}
        </div>
      )}

      {camActive && (
        <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-950 flex justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            className="max-h-[360px] rounded object-contain"
          />
        </div>
      )}

      {result && (
        <div className="p-4 sm:p-5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {tx('QR-код успешно распознан')}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-md hover:border-zinc-950"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? tx('Скопировано') : tx('Копировать')}
              </button>
              {isUrl && (
                <a
                  href={result.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium text-white bg-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {tx('Открыть ссылку')}
                </a>
              )}
            </div>
          </div>
          <pre className="p-3.5 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-mono text-xs whitespace-pre-wrap break-all text-zinc-900 dark:text-zinc-100">
            {result}
          </pre>
        </div>
      )}

      {notFound && (
        <div className="p-4 text-xs text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/50 rounded-lg bg-amber-50 dark:bg-amber-950/20">
          {tx('QR-код на этом изображении не найден. Попробуйте обрезать фото ближе к коду или загрузить более чёткий снимок.')}
        </div>
      )}

      {previewUrl && (
        <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 flex justify-center">
          <img
            src={previewUrl}
            alt={tx('Предпросмотр QR')}
            className="max-h-[320px] object-contain rounded"
          />
        </div>
      )}
    </div>
  );
};
