import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Camera, Download, Grid3X3, Loader2, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { formatVideoTime } from '../../utils/videoEngine';

interface ExtractedFrame {
  id: string;
  timeSec: number;
  url: string;
  blob: Blob;
  filename: string;
}

type FrameFormat = 'image/png' | 'image/jpeg' | 'image/webp';

export const VideoFramesTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [duration, setDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const [format, setFormat] = useState<FrameFormat>('image/png');
  const [quality, setQuality] = useState<number>(0.92);
  const [batchCount, setBatchCount] = useState<number>(8);

  const [frames, setFrames] = useState<ExtractedFrame[]>([]);
  const [busy, setBusy] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const abortRef = useRef<boolean>(false);
  const framesRef = useRef<ExtractedFrame[]>([]);
  framesRef.current = frames;

  useEffect(() => {
    return () => {
      abortRef.current = true;
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      framesRef.current.forEach((f) => URL.revokeObjectURL(f.url));
    };
  }, [videoUrl]);

  const clearFrames = () => {
    frames.forEach((f) => URL.revokeObjectURL(f.url));
    setFrames([]);
  };

  const handleFiles = (files: File[]) => {
    const f = files.find((item) => item.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv)$/i.test(item.name));
    if (!f) {
      setError(tx('Выберите видеофайл (MP4, WebM, MOV).'));
      return;
    }
    abortRef.current = true;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    clearFrames();
    setError('');
    setProgress(0);
    setDuration(0);
    setCurrentTime(0);
    setFile(f);
    setVideoUrl(URL.createObjectURL(f));
  };

  const extForFormat = (fmt: FrameFormat) =>
    fmt === 'image/png' ? 'png' : fmt === 'image/webp' ? 'webp' : 'jpg';

  const captureFromElement = async (video: HTMLVideoElement, timeSec: number): Promise<ExtractedFrame> => {
    const w = video.videoWidth || 1280;
    const h = video.videoHeight || 720;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(video, 0, 0, w, h);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Не удалось сохранить кадр.'))),
        format,
        format === 'image/png' ? undefined : quality
      );
    });

    const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'video';
    const stamp = formatVideoTime(timeSec, true).replace(/[:.]/g, '-');
    const filename = `${baseName}_${stamp}.${extForFormat(format)}`;
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timeSec,
      url: URL.createObjectURL(blob),
      blob,
      filename,
    };
  };

  const handleCaptureSingle = async () => {
    const v = videoRef.current;
    if (!v) return;
    setError('');
    try {
      const frame = await captureFromElement(v, v.currentTime);
      setFrames((prev) => [frame, ...prev]);
    } catch {
      setError(tx('Не удалось снять стоп-кадр.'));
    }
  };

  const handleExtractStoryboard = async () => {
    if (!file || !videoUrl || duration <= 0) return;
    setBusy(true);
    setError('');
    setProgress(0);
    abortRef.current = false;

    const tempVideo = document.createElement('video');
    tempVideo.src = videoUrl;
    tempVideo.muted = true;
    tempVideo.playsInline = true;
    tempVideo.preload = 'auto';

    try {
      await new Promise<void>((resolve, reject) => {
        tempVideo.onloadedmetadata = () => resolve();
        tempVideo.onerror = () => reject(new Error('Video load failed'));
      });

      const count = Math.max(2, Math.min(40, batchCount));
      const extracted: ExtractedFrame[] = [];

      for (let i = 0; i < count; i++) {
        if (abortRef.current) break;
        const target = count === 1 ? 0 : (i / (count - 1)) * Math.max(0.05, duration - 0.05);
        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            tempVideo.removeEventListener('seeked', onSeeked);
            resolve();
          };
          tempVideo.addEventListener('seeked', onSeeked);
          tempVideo.currentTime = target;
        });
        const frame = await captureFromElement(tempVideo, target);
        extracted.push(frame);
        setProgress(Math.round(((i + 1) / count) * 100));
      }

      if (!abortRef.current && extracted.length > 0) {
        setFrames((prev) => [...extracted, ...prev]);
      } else {
        extracted.forEach((f) => URL.revokeObjectURL(f.url));
      }
    } catch {
      setError(tx('Не удалось выполнить раскадровку видео.'));
    } finally {
      tempVideo.removeAttribute('src');
      tempVideo.load();
      setBusy(false);
    }
  };

  const handleDownloadZip = async () => {
    if (frames.length === 0) return;
    const zip = new JSZip();
    frames.forEach((frame, idx) => {
      zip.file(`${String(idx + 1).padStart(2, '0')}_${frame.filename}`, frame.blob);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'frames';
    downloadBlob(zipBlob, `${baseName}_frames.zip`);
  };

  return (
    <div className="space-y-5">
      <DropZone
        accept="video/*,.mp4,.webm,.mov,.m4v"
        title={tx('Загрузите видео для стоп-кадров (MP4, WebM, MOV)')}
        subtitle={tx('Сохраняйте отдельные кадры в PNG/JPEG или делайте раскадровку в ZIP')}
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
            <span className="font-mono text-xs text-[#575E6B] dark:text-[#98A0AF] tabular-nums">
              {tx('Текущий кадр:')} {formatVideoTime(currentTime, true)}
            </span>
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
                    setDuration(Number.isFinite(v.duration) ? v.duration : 0);
                    setDimensions({ w: v.videoWidth || 0, h: v.videoHeight || 0 });
                  }}
                  onTimeUpdate={() => {
                    if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
                  }}
                  className="w-full h-full object-contain"
                />
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#F6F7F9] dark:bg-[#101114] space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1 text-xs">
                    <span className="text-[#575E6B] dark:text-[#98A0AF]">{tx('Формат')}</span>
                    <select
                      value={format}
                      onChange={(e) => setFormat(e.target.value as FrameFormat)}
                      className="w-full h-9 px-2.5 text-xs bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] rounded-lg"
                    >
                      <option value="image/png">{tx('PNG (без потерь)')}</option>
                      <option value="image/jpeg">JPEG</option>
                      <option value="image/webp">WebP</option>
                    </select>
                  </label>

                  <label className="space-y-1 text-xs">
                    <span className="text-[#575E6B] dark:text-[#98A0AF]">
                      {format === 'image/png' ? tx('Качество: 100%') : `${tx('Качество:')} ${Math.round(quality * 100)}%`}
                    </span>
                    <input
                      type="range"
                      min={0.5}
                      max={1}
                      step={0.02}
                      disabled={format === 'image/png'}
                      value={quality}
                      onChange={(e) => setQuality(Number(e.target.value))}
                      className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6] mt-2 disabled:opacity-40"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleCaptureSingle}
                  disabled={busy || duration <= 0}
                  className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors disabled:opacity-50"
                >
                  <Camera className="w-4 h-4" />
                  <span>{tx('Снять текущий кадр')}</span>
                </button>
              </div>

              <div className="p-4 rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#F6F7F9] dark:bg-[#101114] space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#14161B] dark:text-[#ECEEF2]">{tx('Раскадровка всего видео')}</span>
                  <span className="font-mono text-[#767E8C] tabular-nums">{batchCount} {tx('кадров')}</span>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {[6, 8, 12, 20].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setBatchCount(n)}
                      className={`h-8 text-xs font-mono rounded-md border transition-colors ${
                        batchCount === n
                          ? 'bg-[#EEF3FE] dark:bg-[#17223B] border-[#1D4ED8]/50 dark:border-[#3B82F6]/50 text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
                          : 'bg-[#FCFCFD] dark:bg-[#16181E] border-[#E3E6EC] dark:border-[#262934] text-[#575E6B] dark:text-[#98A0AF]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExtractStoryboard}
                    disabled={busy || duration <= 0}
                    className="flex-1 inline-flex items-center justify-center gap-2 h-9 px-3 text-xs font-medium rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E] text-[#14161B] dark:text-[#ECEEF2] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors disabled:opacity-50"
                  >
                    {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Grid3X3 className="w-3.5 h-3.5" />}
                    <span>{busy ? `${tx('Извлечение...')} ${progress}%` : tx('Сделать раскадровку')}</span>
                  </button>

                  {busy && (
                    <button
                      type="button"
                      onClick={() => {
                        abortRef.current = true;
                      }}
                      className="h-9 px-3 text-xs font-medium rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#EFF1F5] dark:bg-[#1D2028]"
                    >
                      {tx('Стоп')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {frames.length > 0 && (
            <div className="pt-4 border-t border-[#E3E6EC] dark:border-[#262934] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#14161B] dark:text-[#ECEEF2]">
                  {tx('Снятые кадры')} ({frames.length})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={clearFrames}
                    className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-lg border border-[#E3E6EC] dark:border-[#262934] text-[#575E6B] dark:text-[#98A0AF] hover:text-[#C81E3A] dark:hover:text-[#F43F5E]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{tx('Очистить')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadZip}
                    className="inline-flex items-center gap-1.5 px-3.5 h-8 text-xs font-semibold text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{tx('Скачать всё (ZIP)')}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {frames.map((frame) => (
                  <div
                    key={frame.id}
                    className="rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#F6F7F9] dark:bg-[#101114] overflow-hidden flex flex-col"
                  >
                    <div className="aspect-video bg-[#101114] overflow-hidden">
                      <img src={frame.url} alt={frame.filename} className="w-full h-full object-contain" />
                    </div>
                    <div className="px-2.5 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block font-mono text-[11px] font-semibold text-[#14161B] dark:text-[#ECEEF2] tabular-nums">
                          {formatVideoTime(frame.timeSec, true)}
                        </span>
                        <span className="block font-mono text-[10px] text-[#767E8C] tabular-nums">
                          {formatBytes(frame.blob.size)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadBlob(frame.blob, frame.filename)}
                        title={tx('Скачать кадр')}
                        className="w-8 h-8 rounded-md border border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] flex items-center justify-center text-[#14161B] dark:text-[#ECEEF2]"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
