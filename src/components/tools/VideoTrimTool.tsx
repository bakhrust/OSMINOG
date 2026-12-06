import React, { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Play, Scissors, Square, VolumeX } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { formatVideoTime, renderVideoLocally, VideoRenderResult } from '../../utils/videoEngine';

export const VideoTrimTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [duration, setDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(0);
  const [mute, setMute] = useState<boolean>(false);
  const [bitrateMbps, setBitrateMbps] = useState<number>(3);
  const [previewingClip, setPreviewingClip] = useState<boolean>(false);

  const [busy, setBusy] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<VideoRenderResult | null>(null);
  const [resultUrl, setResultUrl] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [videoUrl, resultUrl]);

  const handleFiles = (files: File[]) => {
    const f = files.find((item) => item.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv)$/i.test(item.name));
    if (!f) {
      setError(tx('Выберите видеофайл (MP4, WebM, MOV).'));
      return;
    }
    abortRef.current?.abort();
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);

    setError('');
    setResult(null);
    setResultUrl('');
    setProgress(0);
    setDuration(0);
    setCurrentTime(0);
    setStartSec(0);
    setEndSec(0);
    setFile(f);
    setVideoUrl(URL.createObjectURL(f));
  };

  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    const dur = Number.isFinite(v.duration) ? v.duration : 0;
    setDuration(dur);
    setStartSec(0);
    setEndSec(Number(dur.toFixed(1)));
    setDimensions({ w: v.videoWidth || 0, h: v.videoHeight || 0 });
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    if (previewingClip && endSec > startSec && v.currentTime >= endSec) {
      v.pause();
      setPreviewingClip(false);
    }
  };

  const updateStart = (val: number) => {
    const clamped = Math.max(0, Math.min(val, Math.max(0, endSec - 0.2)));
    setStartSec(Number(clamped.toFixed(1)));
    if (videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
  };

  const updateEnd = (val: number) => {
    const clamped = Math.min(duration, Math.max(val, Math.min(duration, startSec + 0.2)));
    setEndSec(Number(clamped.toFixed(1)));
  };

  const toggleClipPreview = () => {
    const v = videoRef.current;
    if (!v) return;
    if (previewingClip) {
      v.pause();
      setPreviewingClip(false);
      return;
    }
    v.currentTime = startSec;
    setPreviewingClip(true);
    void v.play();
  };

  const handleTrim = async () => {
    if (!file || duration <= 0) return;
    setBusy(true);
    setError('');
    setProgress(0);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResult(null);
    setResultUrl('');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const out = await renderVideoLocally({
        file,
        startSec,
        endSec,
        fps: 30,
        videoBitsPerSecond: bitrateMbps * 1_000_000,
        mute,
        onProgress: setProgress,
        signal: controller.signal,
      });
      setResult(out);
      setResultUrl(URL.createObjectURL(out.blob));
    } catch (err) {
      const msg = err instanceof Error ? err.message : tx('Не удалось обрезать видео.');
      if (!controller.signal.aborted) {
        setError(tx(msg));
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  const clipLen = Math.max(0, endSec - startSec);
  const startPct = duration > 0 ? (startSec / duration) * 100 : 0;
  const endPct = duration > 0 ? (endSec / duration) * 100 : 100;
  const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'video';

  return (
    <div className="space-y-5">
      <DropZone
        accept="video/*,.mp4,.webm,.mov,.m4v"
        title={tx('Загрузите видео для обрезки (MP4, WebM, MOV)')}
        subtitle={tx('Точная вырезка фрагмента локально в браузере без отправки на сервер')}
        onFiles={handleFiles}
      />

      {error && (
        <div className="p-3.5 rounded-[10px] border border-[#C81E3A]/30 bg-[#FDF0F2] dark:bg-[#2B1218] text-xs text-[#C81E3A] dark:text-[#F43F5E]">
          {error}
        </div>
      )}

      {file && videoUrl && (
        <div className="rounded-[10px] border border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E] p-4 sm:p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E6EC] dark:border-[#262934] pb-3.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#14161B] dark:text-[#ECEEF2] truncate">{file.name}</p>
              <p className="font-mono text-[11px] text-[#767E8C] dark:text-[#6C7484] tabular-nums">
                {formatBytes(file.size)}
                {dimensions.w > 0 ? ` · ${dimensions.w}×${dimensions.h}` : ''}
                {duration > 0 ? ` · ${formatVideoTime(duration, true)}` : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={toggleClipPreview}
              disabled={busy || duration <= 0}
              className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#EFF1F5] dark:bg-[#1D2028] text-[#14161B] dark:text-[#ECEEF2] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors disabled:opacity-50"
            >
              {previewingClip ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{previewingClip ? tx('Стоп') : tx('Просмотр фрагмента')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-3">
              <div className="bg-[#101114] rounded-lg overflow-hidden aspect-video flex items-center justify-center border border-[#E3E6EC] dark:border-[#262934]">
                <video
                  ref={videoRef}
                  src={videoUrl}
                  controls
                  onLoadedMetadata={handleLoadedMetadata}
                  onTimeUpdate={handleTimeUpdate}
                  onPause={() => setPreviewingClip(false)}
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Visual Range Bar */}
              {duration > 0 && (
                <div className="p-3 rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#F6F7F9] dark:bg-[#101114] space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#575E6B] dark:text-[#98A0AF] tabular-nums">
                    <span>{tx('Позиция:')} {formatVideoTime(currentTime, true)}</span>
                    <span className="text-[#1D4ED8] dark:text-[#60A5FA] font-semibold">
                      {tx('Фрагмент:')} {formatVideoTime(clipLen, true)}
                    </span>
                  </div>
                  <div className="relative h-2 rounded-full bg-[#E3E6EC] dark:bg-[#262934] overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 bg-[#1D4ED8] dark:bg-[#3B82F6]"
                      style={{ left: `${startPct}%`, width: `${Math.max(1, endPct - startPct)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#F6F7F9] dark:bg-[#101114] space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#14161B] dark:text-[#ECEEF2]">{tx('Начало (сек)')}</span>
                    <button
                      type="button"
                      onClick={() => updateStart(currentTime)}
                      className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                    >
                      {tx('Взять текущее время')}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0.2, endSec - 0.2)}
                      step={0.1}
                      value={startSec}
                      onChange={(e) => updateStart(Number(e.target.value))}
                      className="flex-1 accent-[#1D4ED8] dark:accent-[#3B82F6]"
                    />
                    <input
                      type="number"
                      min={0}
                      max={Math.max(0, endSec - 0.2)}
                      step={0.1}
                      value={startSec}
                      onChange={(e) => updateStart(Number(e.target.value))}
                      className="w-20 h-8 px-2 text-xs font-mono tabular-nums bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] rounded-md"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#14161B] dark:text-[#ECEEF2]">{tx('Конец (сек)')}</span>
                    <button
                      type="button"
                      onClick={() => updateEnd(currentTime)}
                      className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                    >
                      {tx('Взять текущее время')}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={Math.min(duration, startSec + 0.2)}
                      max={duration || 1}
                      step={0.1}
                      value={endSec}
                      onChange={(e) => updateEnd(Number(e.target.value))}
                      className="flex-1 accent-[#1D4ED8] dark:accent-[#3B82F6]"
                    />
                    <input
                      type="number"
                      min={startSec + 0.2}
                      max={duration}
                      step={0.1}
                      value={endSec}
                      onChange={(e) => updateEnd(Number(e.target.value))}
                      className="w-20 h-8 px-2 text-xs font-mono tabular-nums bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] rounded-md"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="space-y-1 block text-xs">
                    <span className="text-[#575E6B] dark:text-[#98A0AF]">{tx('Качество (битрейт)')}</span>
                    <select
                      value={bitrateMbps}
                      onChange={(e) => setBitrateMbps(Number(e.target.value))}
                      className="w-full h-9 px-2.5 text-xs bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] rounded-lg"
                    >
                      <option value={5}>5 Mbps ({tx('Высокое')})</option>
                      <option value={3}>3 Mbps ({tx('Оптимально')})</option>
                      <option value={1.5}>1.5 Mbps ({tx('Компактно')})</option>
                    </select>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-[#14161B] dark:text-[#ECEEF2] cursor-pointer pt-5">
                    <input
                      type="checkbox"
                      checked={mute}
                      onChange={(e) => setMute(e.target.checked)}
                      className="w-4 h-4 accent-[#1D4ED8] dark:accent-[#3B82F6]"
                    />
                    <VolumeX className="w-3.5 h-3.5 text-[#767E8C]" />
                    <span>{tx('Без звука')}</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTrim}
                  disabled={busy || clipLen < 0.2}
                  className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors disabled:opacity-50"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Scissors className="w-4 h-4" />}
                  <span>
                    {busy
                      ? `${tx('Вырезка...')} ${progress}%`
                      : tx('Вырезать фрагмент')}
                  </span>
                </button>

                {busy && (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="h-10 px-3 text-xs font-medium rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#EFF1F5] dark:bg-[#1D2028] text-[#14161B] dark:text-[#ECEEF2]"
                  >
                    {tx('Отмена')}
                  </button>
                )}
              </div>

              {busy && (
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-[#EFF1F5] dark:bg-[#1D2028] overflow-hidden">
                    <div
                      className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-150"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#767E8C] dark:text-[#6C7484]">
                    {tx('Запись фрагмента идёт в реальном времени без отправки на сервер.')}
                  </p>
                </div>
              )}
            </div>
          </div>

          {result && resultUrl && (
            <div className="pt-4 border-t border-[#E3E6EC] dark:border-[#262934] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-[#14161B] dark:text-[#ECEEF2]">
                    {tx('Готовый фрагмент')}
                  </h4>
                  <p className="font-mono text-[11px] text-[#575E6B] dark:text-[#98A0AF] tabular-nums">
                    {formatBytes(result.blob.size)} · {result.width}×{result.height} · {formatVideoTime(result.durationSec, true)} · {result.ext.toUpperCase()}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => downloadBlob(result.blob, `${baseName}_trim.${result.ext}`)}
                  className="inline-flex items-center gap-1.5 px-4 h-9 text-xs font-semibold text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tx('Скачать фрагмент')}</span>
                </button>
              </div>

              <div className="bg-[#101114] rounded-lg overflow-hidden max-h-72 flex items-center justify-center border border-[#E3E6EC] dark:border-[#262934]">
                <video src={resultUrl} controls className="w-full max-h-72 object-contain" />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
