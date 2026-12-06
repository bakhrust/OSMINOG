import React, { useEffect, useRef, useState } from 'react';
import { Download, FlipHorizontal2, FlipVertical2, Loader2, RotateCw, VolumeX } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { formatVideoTime, renderVideoLocally, VideoRenderResult } from '../../utils/videoEngine';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
const ROTATIONS: (0 | 90 | 180 | 270)[] = [0, 90, 180, 270];

export const VideoTransformTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [duration, setDuration] = useState<number>(0);

  const [speed, setSpeed] = useState<number>(1);
  const [rotateDeg, setRotateDeg] = useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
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

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
      videoRef.current.muted = mute;
    }
  }, [speed, mute]);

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
    setFile(f);
    setVideoUrl(URL.createObjectURL(f));
  };

  const handleRender = async () => {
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
        playbackRate: speed,
        rotateDeg,
        flipH,
        flipV,
        mute,
        fps: 30,
        videoBitsPerSecond: 2_800_000,
        onProgress: setProgress,
        signal: controller.signal,
      });
      setResult(out);
      setResultUrl(URL.createObjectURL(out.blob));
    } catch (err) {
      const msg = err instanceof Error ? err.message : tx('Не удалось обработать видео.');
      if (!controller.signal.aborted) {
        setError(tx(msg));
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'video';
  const previewTransform = `rotate(${rotateDeg}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`;

  return (
    <div className="space-y-5">
      <DropZone
        accept="video/*,.mp4,.webm,.mov,.m4v"
        title={tx('Загрузите видео для изменения скорости или поворота')}
        subtitle={tx('Ускорение, замедление, поворот на 90°/180°/270° и зеркальное отражение в браузере')}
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
                {duration > 0 ? ` · ${formatVideoTime(duration, true)} → ${formatVideoTime(duration / speed, true)}` : ''}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7">
              <div className="bg-[#101114] rounded-lg overflow-hidden aspect-video flex items-center justify-center border border-[#E3E6EC] dark:border-[#262934]">
                <video
                  ref={videoRef}
                  src={videoUrl}
                  controls
                  onLoadedMetadata={() => {
                    const v = videoRef.current;
                    if (!v) return;
                    v.playbackRate = speed;
                    v.muted = mute;
                    setDuration(Number.isFinite(v.duration) ? v.duration : 0);
                  }}
                  style={{ transform: previewTransform }}
                  className="max-w-full max-h-full object-contain transition-transform duration-150"
                />
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#F6F7F9] dark:bg-[#101114] space-y-4">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[#14161B] dark:text-[#ECEEF2]">
                    {tx('Скорость воспроизведения')}
                  </span>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {SPEEDS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSpeed(s)}
                        className={`h-8 text-xs font-mono rounded-md border transition-colors ${
                          speed === s
                            ? 'bg-[#EEF3FE] dark:bg-[#17223B] border-[#1D4ED8]/50 dark:border-[#3B82F6]/50 text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
                            : 'bg-[#FCFCFD] dark:bg-[#16181E] border-[#E3E6EC] dark:border-[#262934] text-[#575E6B] dark:text-[#98A0AF]'
                        }`}
                      >
                        {s}×
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[#14161B] dark:text-[#ECEEF2]">
                    {tx('Поворот кадра')}
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {ROTATIONS.map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() => setRotateDeg(deg)}
                        className={`h-8 text-xs font-mono rounded-md border transition-colors ${
                          rotateDeg === deg
                            ? 'bg-[#EEF3FE] dark:bg-[#17223B] border-[#1D4ED8]/50 dark:border-[#3B82F6]/50 text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
                            : 'bg-[#FCFCFD] dark:bg-[#16181E] border-[#E3E6EC] dark:border-[#262934] text-[#575E6B] dark:text-[#98A0AF]'
                        }`}
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[#14161B] dark:text-[#ECEEF2]">
                    {tx('Отражение и звук')}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setFlipH((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-md border transition-colors ${
                        flipH
                          ? 'bg-[#EEF3FE] dark:bg-[#17223B] border-[#1D4ED8]/50 dark:border-[#3B82F6]/50 text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'bg-[#FCFCFD] dark:bg-[#16181E] border-[#E3E6EC] dark:border-[#262934] text-[#575E6B] dark:text-[#98A0AF]'
                      }`}
                    >
                      <FlipHorizontal2 className="w-3.5 h-3.5" />
                      <span>{tx('По горизонтали')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFlipV((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-md border transition-colors ${
                        flipV
                          ? 'bg-[#EEF3FE] dark:bg-[#17223B] border-[#1D4ED8]/50 dark:border-[#3B82F6]/50 text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'bg-[#FCFCFD] dark:bg-[#16181E] border-[#E3E6EC] dark:border-[#262934] text-[#575E6B] dark:text-[#98A0AF]'
                      }`}
                    >
                      <FlipVertical2 className="w-3.5 h-3.5" />
                      <span>{tx('По вертикали')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMute((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-md border transition-colors ${
                        mute
                          ? 'bg-[#EEF3FE] dark:bg-[#17223B] border-[#1D4ED8]/50 dark:border-[#3B82F6]/50 text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'bg-[#FCFCFD] dark:bg-[#16181E] border-[#E3E6EC] dark:border-[#262934] text-[#575E6B] dark:text-[#98A0AF]'
                      }`}
                    >
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>{tx('Без звука')}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRender}
                  disabled={busy}
                  className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors disabled:opacity-50"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCw className="w-4 h-4" />}
                  <span>{busy ? `${tx('Экспорт...')} ${progress}%` : tx('Сохранить результат')}</span>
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
                <div className="h-1.5 w-full rounded-full bg-[#EFF1F5] dark:bg-[#1D2028] overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          {result && resultUrl && (
            <div className="pt-4 border-t border-[#E3E6EC] dark:border-[#262934] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-[#14161B] dark:text-[#ECEEF2]">
                    {tx('Готовое видео')}
                  </h4>
                  <p className="font-mono text-[11px] text-[#575E6B] dark:text-[#98A0AF] tabular-nums">
                    {formatBytes(result.blob.size)} · {result.width}×{result.height} · {formatVideoTime(result.durationSec, true)} · {speed}× · {rotateDeg}°
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => downloadBlob(result.blob, `${baseName}_${speed}x.${result.ext}`)}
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
