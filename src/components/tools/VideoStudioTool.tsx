import React, { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Minimize2, Video, VolumeX } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { formatVideoTime, renderVideoLocally, VideoRenderResult } from '../../utils/videoEngine';

export const VideoStudioTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [duration, setDuration] = useState<number>(0);
  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const [scale, setScale] = useState<number>(0.75);
  const [fps, setFps] = useState<number>(30);
  const [bitrateMbps, setBitrateMbps] = useState<number>(1.8);
  const [mute, setMute] = useState<boolean>(false);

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
    setDimensions({ w: 0, h: 0 });
    setFile(f);
    setVideoUrl(URL.createObjectURL(f));
  };

  const handleCompress = async () => {
    if (!file) return;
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
        scale,
        fps,
        videoBitsPerSecond: Math.round(bitrateMbps * 1_000_000),
        mute,
        onProgress: setProgress,
        signal: controller.signal,
      });
      setResult(out);
      setResultUrl(URL.createObjectURL(out.blob));
    } catch (err) {
      const msg = err instanceof Error ? err.message : tx('Не удалось сжать видео.');
      if (!controller.signal.aborted) {
        setError(tx(msg));
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  const outW = dimensions.w > 0 ? (Math.max(2, Math.round(dimensions.w * scale)) & ~1 || 2) : 0;
  const outH = dimensions.h > 0 ? (Math.max(2, Math.round(dimensions.h * scale)) & ~1 || 2) : 0;
  const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'video';
  const savedPct =
    file && result && file.size > 0
      ? Math.round(((file.size - result.blob.size) / file.size) * 100)
      : null;

  return (
    <div className="space-y-5">
      <DropZone
        accept="video/*,.mp4,.webm,.mov,.m4v"
        title={tx('Загрузите видео для сжатия или удаления звука (MP4, WebM, MOV)')}
        subtitle={tx('Настройте масштаб, битрейт, FPS и удалите аудиодорожку локально в браузере')}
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
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#EFF1F5] dark:bg-[#1D2028] text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <Video className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#14161B] dark:text-[#ECEEF2] truncate">{file.name}</h3>
                <p className="font-mono text-[11px] text-[#767E8C] dark:text-[#6C7484] tabular-nums">
                  {formatBytes(file.size)}
                  {dimensions.w > 0 ? ` · ${dimensions.w}×${dimensions.h}` : ''}
                  {duration > 0 ? ` · ${formatVideoTime(duration, true)}` : ''}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 bg-[#101114] rounded-lg overflow-hidden aspect-video flex items-center justify-center border border-[#E3E6EC] dark:border-[#262934]">
              <video
                ref={videoRef}
                src={videoUrl}
                controls
                onLoadedMetadata={() => {
                  const v = videoRef.current;
                  if (!v) return;
                  setDuration(Number.isFinite(v.duration) ? v.duration : 0);
                  setDimensions({ w: v.videoWidth || 0, h: v.videoHeight || 0 });
                }}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#F6F7F9] dark:bg-[#101114] space-y-3.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#575E6B] dark:text-[#98A0AF]">{tx('Разрешение (масштаб)')}</span>
                    {outW > 0 && (
                      <span className="font-mono text-[11px] text-[#14161B] dark:text-[#ECEEF2] tabular-nums">
                        {outW}×{outH}
                      </span>
                    )}
                  </div>
                  <select
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full h-9 px-2.5 text-xs bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] rounded-lg"
                  >
                    <option value={1}>100% ({tx('Исходное разрешение')})</option>
                    <option value={0.75}>75% ({tx('Оптимально для веба')})</option>
                    <option value={0.5}>50% ({tx('Компактный размер')})</option>
                    <option value={0.35}>35% ({tx('Минимальный вес')})</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1 block text-xs">
                    <span className="text-[#575E6B] dark:text-[#98A0AF]">{tx('Битрейт')}</span>
                    <select
                      value={bitrateMbps}
                      onChange={(e) => setBitrateMbps(Number(e.target.value))}
                      className="w-full h-9 px-2.5 text-xs font-mono bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] rounded-lg"
                    >
                      <option value={4}>4.0 Mbps</option>
                      <option value={2.5}>2.5 Mbps</option>
                      <option value={1.8}>1.8 Mbps</option>
                      <option value={1.0}>1.0 Mbps</option>
                      <option value={0.6}>0.6 Mbps</option>
                    </select>
                  </label>

                  <label className="space-y-1 block text-xs">
                    <span className="text-[#575E6B] dark:text-[#98A0AF]">{tx('Частота кадров')}</span>
                    <select
                      value={fps}
                      onChange={(e) => setFps(Number(e.target.value))}
                      className="w-full h-9 px-2.5 text-xs font-mono bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] rounded-lg"
                    >
                      <option value={30}>30 FPS</option>
                      <option value={24}>24 FPS</option>
                      <option value={15}>15 FPS</option>
                    </select>
                  </label>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-[#14161B] dark:text-[#ECEEF2] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={mute}
                    onChange={(e) => setMute(e.target.checked)}
                    className="w-4 h-4 accent-[#1D4ED8] dark:accent-[#3B82F6]"
                  />
                  <VolumeX className="w-3.5 h-3.5 text-[#767E8C]" />
                  <span>{tx('Удалить звуковую дорожку (без звука)')}</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCompress}
                  disabled={busy}
                  className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors disabled:opacity-50"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Minimize2 className="w-4 h-4" />}
                  <span>{busy ? `${tx('Сжатие...')} ${progress}%` : tx('Сжать и конвертировать')}</span>
                </button>

                {busy && (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="h-10 px-3 text-xs font-medium rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#EFF1F5] dark:bg-[#1D2028]"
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
                    {tx('Видео перекодируется локально в реальном времени без отправки на сервер.')}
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
                    {tx('Результат обработки')}
                  </h4>
                  <p className="font-mono text-[11px] text-[#575E6B] dark:text-[#98A0AF] tabular-nums">
                    {formatBytes(file.size)} → {formatBytes(result.blob.size)}
                    {savedPct !== null && savedPct > 0 ? ` (-${savedPct}%)` : ''} · {result.width}×{result.height} · {result.ext.toUpperCase()}
                    {mute ? ` · ${tx('без звука')}` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => downloadBlob(result.blob, `${baseName}_compressed.${result.ext}`)}
                  className="inline-flex items-center gap-1.5 px-4 h-9 text-xs font-semibold text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tx('Скачать видео')}</span>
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
