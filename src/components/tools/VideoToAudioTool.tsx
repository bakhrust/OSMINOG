import React, { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Music } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { encodeAudioBufferToWav, formatVideoTime } from '../../utils/videoEngine';

interface AudioOutput {
  blob: Blob;
  url: string;
  ext: string;
  sampleRate?: number;
  channels?: number;
  durationSec: number;
}

export const VideoToAudioTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [duration, setDuration] = useState<number>(0);

  const [useRange, setUseRange] = useState<boolean>(false);
  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(0);

  const [busy, setBusy] = useState<boolean>(false);
  const [progressText, setProgressText] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [output, setOutput] = useState<AudioOutput | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const abortRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      abortRef.current = true;
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (output?.url) URL.revokeObjectURL(output.url);
    };
  }, [videoUrl, output]);

  const handleFiles = (files: File[]) => {
    const f = files.find((item) => item.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv)$/i.test(item.name));
    if (!f) {
      setError(tx('Выберите видеофайл (MP4, WebM, MOV).'));
      return;
    }
    abortRef.current = true;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (output?.url) URL.revokeObjectURL(output.url);
    setError('');
    setOutput(null);
    setDuration(0);
    setStartSec(0);
    setEndSec(0);
    setFile(f);
    setVideoUrl(URL.createObjectURL(f));
  };

  const extractViaPlaybackFallback = async (sourceFile: File, sSec: number, eSec: number): Promise<AudioOutput> => {
    const tempUrl = URL.createObjectURL(sourceFile);
    const v = document.createElement('video');
    v.src = tempUrl;
    v.playsInline = true;
    v.preload = 'auto';

    let audioCtx: AudioContext | null = null;
    try {
      await new Promise<void>((resolve, reject) => {
        v.onloadedmetadata = () => resolve();
        v.onerror = () => reject(new Error('Не удалось загрузить видео.'));
      });

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new AudioCtx();
      const source = audioCtx.createMediaElementSource(v);
      const dest = audioCtx.createMediaStreamDestination();
      source.connect(dest);

      const tracks = dest.stream.getAudioTracks();
      if (tracks.length === 0) {
        throw new Error(tx('В этом видеофайле отсутствует аудиодорожка.'));
      }

      const safeStart = useRange ? Math.max(0, sSec) : 0;
      const safeEnd = useRange && eSec > safeStart ? Math.min(v.duration, eSec) : v.duration;

      await new Promise<void>((resolve) => {
        v.onseeked = () => resolve();
        v.currentTime = safeStart;
      });

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      const recorder = new MediaRecorder(dest.stream, { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      recorder.start(250);
      await v.play();

      await new Promise<void>((resolve) => {
        const tick = () => {
          if (abortRef.current || v.ended || v.currentTime >= safeEnd - 0.05) {
            resolve();
            return;
          }
          const pct = Math.min(100, Math.round(((v.currentTime - safeStart) / Math.max(0.1, safeEnd - safeStart)) * 100));
          setProgressText(`${tx('Запись аудиопотока...')} ${pct}%`);
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      if (recorder.state !== 'inactive') recorder.stop();
      const blob = await done;
      return {
        blob,
        url: URL.createObjectURL(blob),
        ext: 'webm',
        durationSec: Math.max(0.1, safeEnd - safeStart),
      };
    } finally {
      v.pause();
      v.removeAttribute('src');
      v.load();
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.close().catch(() => {});
      }
      URL.revokeObjectURL(tempUrl);
    }
  };

  const handleExtract = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    setProgressText(tx('Декодирование аудиодорожки...'));
    abortRef.current = false;
    if (output?.url) URL.revokeObjectURL(output.url);
    setOutput(null);

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      try {
        const buf = await file.arrayBuffer();
        const audioBuffer = await ctx.decodeAudioData(buf);
        const s = useRange ? startSec : 0;
        const e = useRange && endSec > startSec ? endSec : audioBuffer.duration;
        const wavBlob = encodeAudioBufferToWav(audioBuffer, s, e);
        setOutput({
          blob: wavBlob,
          url: URL.createObjectURL(wavBlob),
          ext: 'wav',
          sampleRate: audioBuffer.sampleRate,
          channels: Math.min(2, audioBuffer.numberOfChannels),
          durationSec: Math.max(0.1, e - s),
        });
      } catch {
        // Fallback when container cannot be decoded directly via decodeAudioData
        setProgressText(tx('Запись аудиопотока...'));
        const fallbackOut = await extractViaPlaybackFallback(file, startSec, endSec);
        if (!abortRef.current) {
          setOutput(fallbackOut);
        }
      } finally {
        if (ctx.state !== 'closed') {
          ctx.close().catch(() => {});
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось извлечь звук из видео.';
      setError(tx(msg));
    } finally {
      setBusy(false);
      setProgressText('');
    }
  };

  const baseName = file ? file.name.replace(/\.[^.]+$/, '') : 'audio';

  return (
    <div className="space-y-5">
      <DropZone
        accept="video/*,.mp4,.webm,.mov,.m4v"
        title={tx('Загрузите видео для извлечения звука (MP4, WebM, MOV)')}
        subtitle={tx('Выделите аудиодорожку в чистый WAV без отправки файла на сервер')}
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
                {duration > 0 ? ` · ${formatVideoTime(duration, true)}` : ''}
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
                    const d = Number.isFinite(v.duration) ? v.duration : 0;
                    setDuration(d);
                    setStartSec(0);
                    setEndSec(Number(d.toFixed(1)));
                  }}
                  className="w-full h-full object-contain"
                />
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#F6F7F9] dark:bg-[#101114] space-y-3">
                <label className="flex items-center gap-2 text-xs font-medium text-[#14161B] dark:text-[#ECEEF2] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useRange}
                    onChange={(e) => setUseRange(e.target.checked)}
                    className="w-4 h-4 accent-[#1D4ED8] dark:accent-[#3B82F6]"
                  />
                  <span>{tx('Выделить только выбранный интервал')}</span>
                </label>

                {useRange && duration > 0 && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <label className="space-y-1 text-xs">
                      <span className="text-[#575E6B] dark:text-[#98A0AF]">{tx('От (сек)')}</span>
                      <input
                        type="number"
                        min={0}
                        max={Math.max(0, endSec - 0.1)}
                        step={0.1}
                        value={startSec}
                        onChange={(e) => setStartSec(Math.max(0, Math.min(Number(e.target.value), endSec - 0.1)))}
                        className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] rounded-lg"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="text-[#575E6B] dark:text-[#98A0AF]">{tx('До (сек)')}</span>
                      <input
                        type="number"
                        min={startSec + 0.1}
                        max={duration}
                        step={0.1}
                        value={endSec}
                        onChange={(e) => setEndSec(Math.min(duration, Math.max(Number(e.target.value), startSec + 0.1)))}
                        className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] rounded-lg"
                      />
                    </label>
                  </div>
                )}

                <p className="text-[11px] text-[#767E8C] dark:text-[#6C7484]">
                  {tx('Звук декодируется в памяти устройства и сохраняется в 16-битный PCM WAV (стерео).')}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExtract}
                  disabled={busy}
                  className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors disabled:opacity-50"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Music className="w-4 h-4" />}
                  <span>{busy ? progressText || tx('Извлечение...') : tx('Извлечь звук')}</span>
                </button>
              </div>
            </div>
          </div>

          {output && (
            <div className="pt-4 border-t border-[#E3E6EC] dark:border-[#262934] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-[#14161B] dark:text-[#ECEEF2]">
                    {tx('Извлечённая аудиодорожка')}
                  </h4>
                  <p className="font-mono text-[11px] text-[#575E6B] dark:text-[#98A0AF] tabular-nums">
                    {formatBytes(output.blob.size)} · {output.ext.toUpperCase()} · {formatVideoTime(output.durationSec, true)}
                    {output.sampleRate ? ` · ${output.sampleRate} Hz` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => downloadBlob(output.blob, `${baseName}.${output.ext}`)}
                  className="inline-flex items-center gap-1.5 px-4 h-9 text-xs font-semibold text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tx('Скачать')} {output.ext.toUpperCase()}</span>
                </button>
              </div>

              <audio src={output.url} controls className="w-full" />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
