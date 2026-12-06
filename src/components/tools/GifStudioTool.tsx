import React, { useRef, useState } from 'react';
import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { Download, Film, Images, Loader2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const GifStudioTool: React.FC = () => {
  const { tx } = useLang();
  const [mode, setMode] = useState<'video' | 'images'>('video');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoDuration, setVideoDuration] = useState(0);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(4);
  const [fps, setFps] = useState(10);
  const [targetWidth, setTargetWidth] = useState(480);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [frameDelayMs, setFrameDelayMs] = useState(400);
  const [gifUrl, setGifUrl] = useState('');
  const [gifBlob, setGifBlob] = useState<Blob | null>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleFiles = (files: File[]) => {
    setError('');
    if (gifUrl) URL.revokeObjectURL(gifUrl);
    setGifUrl('');
    setGifBlob(null);

    if (mode === 'video') {
      const f = files[0];
      if (!f || !f.type.startsWith('video/')) {
        setError('Выберите видеофайл (MP4, WebM, MOV).');
        return;
      }
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      setVideoUrl(URL.createObjectURL(f));
    } else {
      const imgs = files.filter((f) => f.type.startsWith('image/'));
      if (imgs.length === 0) {
        setError('Выберите одно или несколько изображений.');
        return;
      }
      setImageFiles(imgs);
    }
  };

  const convertVideoToGif = async () => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;
    setBusy(true);
    setError('');
    setProgress(0);

    try {
      const s = Math.max(0, Math.min(startSec, videoDuration));
      const e = Math.max(s + 0.3, Math.min(endSec, videoDuration));
      const totalDuration = Math.min(e - s, 15);
      const totalFrames = Math.max(2, Math.round(totalDuration * fps));

      const scale = targetWidth / (video.videoWidth || targetWidth);
      const w = Math.max(120, Math.round((video.videoWidth || targetWidth) * scale));
      const h = Math.max(80, Math.round((video.videoHeight || 360) * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas unavailable');

      const gif = GIFEncoder();
      const delay = Math.round(1000 / fps);

      for (let i = 0; i < totalFrames; i++) {
        const t = s + (i / totalFrames) * totalDuration;
        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            resolve();
          };
          video.addEventListener('seeked', onSeeked);
          video.currentTime = t;
        });

        ctx.drawImage(video, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);
        const palette = quantize(data, 256);
        const index = applyPalette(data, palette);
        gif.writeFrame(index, w, h, { palette, delay });
        setProgress(Math.round(((i + 1) / totalFrames) * 100));
      }

      gif.finish();
      const bytes = gif.bytes();
      const blob = new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
      if (gifUrl) URL.revokeObjectURL(gifUrl);
      setGifBlob(blob);
      setGifUrl(URL.createObjectURL(blob));
    } catch {
      setError('Не удалось создать GIF из видео. Попробуйте уменьшить ширину или длительность.');
    } finally {
      setBusy(false);
    }
  };

  const convertImagesToGif = async () => {
    if (imageFiles.length === 0) return;
    setBusy(true);
    setError('');
    setProgress(0);

    try {
      const loadedImgs = await Promise.all(
        imageFiles.map(
          (file) =>
            new Promise<HTMLImageElement>((resolve, reject) => {
              const img = new Image();
              const u = URL.createObjectURL(file);
              img.onload = () => {
                URL.revokeObjectURL(u);
                resolve(img);
              };
              img.onerror = reject;
              img.src = u;
            })
        )
      );

      const first = loadedImgs[0];
      const scale = targetWidth / first.width;
      const w = Math.max(120, Math.round(first.width * scale));
      const h = Math.max(80, Math.round(first.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas unavailable');

      const gif = GIFEncoder();
      for (let i = 0; i < loadedImgs.length; i++) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(loadedImgs[i], 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);
        const palette = quantize(data, 256);
        const index = applyPalette(data, palette);
        gif.writeFrame(index, w, h, { palette, delay: frameDelayMs });
        setProgress(Math.round(((i + 1) / loadedImgs.length) * 100));
      }

      gif.finish();
      const bytes = gif.bytes();
      const blob = new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
      if (gifUrl) URL.revokeObjectURL(gifUrl);
      setGifBlob(blob);
      setGifUrl(URL.createObjectURL(blob));
    } catch {
      setError('Не удалось собрать GIF из изображений.');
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
            setMode('video');
            setError('');
          }}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors ${
            mode === 'video'
              ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <Film className="w-3.5 h-3.5" />
          <span>{tx('Видео → GIF')}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('images');
            setError('');
          }}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors ${
            mode === 'images'
              ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          <Images className="w-3.5 h-3.5" />
          <span>{tx('Фото → GIF')}</span>
        </button>
      </div>

      <DropZone
        accept={mode === 'video' ? 'video/*' : 'image/*'}
        multiple={mode === 'images'}
        title={mode === 'video' ? 'Загрузите видео (MP4, WebM, MOV)' : 'Загрузите серию изображений для GIF-анимации'}
        subtitle={mode === 'video' ? 'Нарежьте нужный фрагмент до 15 секунд и сохраните в GIF' : 'Выберите 2 и более кадров — они объединятся в GIF'}
        onFiles={handleFiles}
      />

      {error && (
        <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
          {tx(error)}
        </div>
      )}

      {mode === 'video' && videoUrl && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-4 space-y-4">
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              muted
              playsInline
              onLoadedMetadata={(e) => {
                const dur = e.currentTarget.duration || 5;
                setVideoDuration(Number(dur.toFixed(1)));
                setStartSec(0);
                setEndSec(Number(Math.min(dur, 4).toFixed(1)));
              }}
              className="w-full max-h-[300px] rounded-xl bg-black"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-zinc-500 dark:text-zinc-400 block">{tx('Старт (сек)')}</span>
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, videoDuration - 0.5)}
                  step={0.1}
                  value={startSec}
                  onChange={(e) => setStartSec(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-zinc-500 dark:text-zinc-400 block">{tx('Конец (сек)')}</span>
                <input
                  type="number"
                  min={0.5}
                  max={videoDuration || 30}
                  step={0.1}
                  value={endSec}
                  onChange={(e) => setEndSec(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-zinc-500 dark:text-zinc-400 block">FPS</span>
                <select
                  value={fps}
                  onChange={(e) => setFps(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114]"
                >
                  <option value={8}>8 FPS</option>
                  <option value={10}>10 FPS</option>
                  <option value={12}>12 FPS</option>
                  <option value={15}>15 FPS</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-zinc-500 dark:text-zinc-400 block">{tx('Ширина')}</span>
                <select
                  value={targetWidth}
                  onChange={(e) => setTargetWidth(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114]"
                >
                  <option value={320}>320 px</option>
                  <option value={480}>480 px</option>
                  <option value={640}>640 px</option>
                  <option value={720}>720 px</option>
                </select>
              </label>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={convertVideoToGif}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] disabled:opacity-50 rounded-xl transition-colors"
            >
              {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{busy ? `${tx('Кодируем GIF...')} ${progress}%` : tx('Создать GIF')}</span>
            </button>
          </div>

          <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-4 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between text-xs border-b border-zinc-200 dark:border-zinc-800 pb-2.5">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">{tx('Готовый GIF')}</span>
              {gifBlob && (
                <span className="font-mono text-zinc-500 tabular-nums">{formatBytes(gifBlob.size)}</span>
              )}
            </div>
            <div className="flex-1 min-h-[220px] flex items-center justify-center bg-zinc-50 dark:bg-[#101114] rounded-xl p-3">
              {gifUrl ? (
                <img src={gifUrl} alt="GIF result" className="max-h-[280px] rounded-lg" />
              ) : (
                <p className="text-xs text-zinc-400 text-center">{tx('Настройте параметры и нажмите «Создать GIF»')}</p>
              )}
            </div>
            {gifBlob && (
              <button
                type="button"
                onClick={() => downloadBlob(gifBlob, 'octopus-animation.gif')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 rounded-xl"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tx('Скачать GIF')}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'images' && imageFiles.length > 0 && (
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 tabular-nums">
              {tx('Выбрано кадров')}: <strong>{imageFiles.length}</strong>
            </span>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-2">
                <span className="text-zinc-500">{tx('Задержка кадра (мс)')}:</span>
                <input
                  type="number"
                  min={80}
                  max={3000}
                  step={50}
                  value={frameDelayMs}
                  onChange={(e) => setFrameDelayMs(Number(e.target.value))}
                  className="w-20 px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#101114] font-mono"
                />
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={convertImagesToGif}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-xl"
              >
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>{busy ? `${progress}%` : tx('Создать GIF')}</span>
              </button>
            </div>
          </div>

          {gifUrl && gifBlob && (
            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex flex-col items-center gap-3">
              <img src={gifUrl} alt="GIF result" className="max-h-[280px] rounded-xl border border-zinc-200 dark:border-zinc-800" />
              <button
                type="button"
                onClick={() => downloadBlob(gifBlob, 'octopus-slideshow.gif')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 rounded-xl"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tx('Скачать GIF')} ({formatBytes(gifBlob.size)})</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
