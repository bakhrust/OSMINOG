import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { encodeAudioBufferToWav, formatVideoTime } from '../../utils/videoEngine';
import { useLang } from '../../utils/langContext';

type OutputFormat = 'wav' | 'webm' | 'ogg';
type NormalizeMode = 'off' | '-1db' | '-3db';

function pickSupportedAudioMime(preferred: 'webm' | 'ogg'): { mimeType: string; ext: string } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const list =
    preferred === 'ogg'
      ? ['audio/ogg;codecs=opus', 'audio/ogg', 'audio/webm;codecs=opus', 'audio/webm']
      : ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  for (const mime of list) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return { mimeType: mime, ext: mime.includes('ogg') ? 'ogg' : 'webm' };
    }
  }
  return null;
}

export const AudioConvertTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [audioBuf, setAudioBuf] = useState<AudioBuffer | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const [format, setFormat] = useState<OutputFormat>('wav');
  const [targetRate, setTargetRate] = useState<number>(0); // 0 = keep original
  const [channels, setChannels] = useState<1 | 2>(2);
  const [speed, setSpeed] = useState<number>(1);
  const [normalize, setNormalize] = useState<NormalizeMode>('-1db');
  const [fadeEdges, setFadeEdges] = useState<boolean>(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);
  const [exportedResult, setExportedResult] = useState<{
    blob: Blob;
    filename: string;
    mimeType: string;
    duration: number;
  } | null>(null);

  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveCtxRef = useRef<AudioContext | null>(null);
  const liveSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const rafRef = useRef<number>(0);

  const stopPreview = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    try {
      liveSourceRef.current?.stop();
    } catch {
      // ignore
    }
    liveSourceRef.current = null;
    if (liveCtxRef.current && liveCtxRef.current.state !== 'closed') {
      liveCtxRef.current.close().catch(() => {});
    }
    liveCtxRef.current = null;
    setIsPlaying(false);
    setPlayProgress(0);
  };

  useEffect(() => {
    return () => stopPreview();
  }, []);

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    stopPreview();
    setLoading(true);
    setError('');
    setExportedResult(null);

    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const buf = await ctx.decodeAudioData(await f.arrayBuffer());
      await ctx.close();
      setFile(f);
      setAudioBuf(buf);
      setChannels(buf.numberOfChannels === 1 ? 1 : 2);
      setTargetRate(0);
      setSpeed(1);
    } catch {
      setError('Не удалось декодировать аудиофайл. Попробуйте MP3, WAV, OGG, M4A или FLAC.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas || !audioBuf) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const data = audioBuf.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    const mid = h / 2;

    ctx.fillStyle = '#4A6E16';
    for (let x = 0; x < w; x++) {
      let min = 1;
      let max = -1;
      const start = x * step;
      for (let j = 0; j < step; j++) {
        const val = data[start + j] || 0;
        if (val < min) min = val;
        if (val > max) max = val;
      }
      const barH = Math.max(2, ((max - min) / 2) * (h * 0.86));
      ctx.fillRect(x, mid - barH / 2, 1.5, barH);
    }
  }, [audioBuf]);

  const buildProcessedBuffer = async (): Promise<AudioBuffer> => {
    if (!audioBuf) throw new Error('NO_AUDIO');
    const outRate = targetRate > 0 ? targetRate : audioBuf.sampleRate;
    const outDuration = Math.max(0.05, audioBuf.duration / speed);
    const outFrames = Math.max(1, Math.ceil(outDuration * outRate));

    const offline = new OfflineAudioContext(channels, outFrames, outRate);
    const src = offline.createBufferSource();
    src.buffer = audioBuf;
    src.playbackRate.value = speed;

    const gainNode = offline.createGain();

    let gainMul = 1;
    if (normalize !== 'off') {
      let peak = 0;
      for (let ch = 0; ch < audioBuf.numberOfChannels; ch++) {
        const chData = audioBuf.getChannelData(ch);
        for (let i = 0; i < chData.length; i++) {
          const abs = Math.abs(chData[i]);
          if (abs > peak) peak = abs;
        }
      }
      if (peak > 0.0001) {
        const targetPeak = normalize === '-1db' ? 0.89125 : 0.70795;
        gainMul = Math.min(8, targetPeak / peak);
      }
    }

    if (fadeEdges && outDuration > 0.6) {
      const fadeSec = Math.min(1.0, outDuration * 0.25);
      gainNode.gain.setValueAtTime(0.001, 0);
      gainNode.gain.linearRampToValueAtTime(gainMul, fadeSec);
      gainNode.gain.setValueAtTime(gainMul, Math.max(fadeSec, outDuration - fadeSec));
      gainNode.gain.linearRampToValueAtTime(0.001, outDuration);
    } else {
      gainNode.gain.setValueAtTime(gainMul, 0);
    }

    src.connect(gainNode);
    gainNode.connect(offline.destination);
    src.start(0);
    return offline.startRendering();
  };

  const togglePlayPreview = async () => {
    if (isPlaying) {
      stopPreview();
      return;
    }
    if (!audioBuf) return;

    try {
      const processed = await buildProcessedBuffer();
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      liveCtxRef.current = ctx;

      const src = ctx.createBufferSource();
      src.buffer = processed;
      src.connect(ctx.destination);
      liveSourceRef.current = src;

      const startedAt = ctx.currentTime;
      const totalDur = processed.duration;

      src.onended = () => {
        stopPreview();
      };

      src.start(0);
      setIsPlaying(true);

      const tick = () => {
        if (!liveCtxRef.current) return;
        const elapsed = liveCtxRef.current.currentTime - startedAt;
        const pct = Math.min(100, Math.max(0, (elapsed / totalDur) * 100));
        setPlayProgress(pct);
        if (elapsed < totalDur) {
          rafRef.current = requestAnimationFrame(tick);
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      stopPreview();
      setError('Не удалось воспроизвести аудио.');
    }
  };

  const handleConvert = async () => {
    if (!audioBuf || !file) return;
    stopPreview();
    setExporting(true);
    setError('');

    try {
      const processed = await buildProcessedBuffer();
      const base = file.name.replace(/\.[^.]+$/, '');

      if (format === 'wav') {
        const blob = encodeAudioBufferToWav(processed);
        const filename = `${base}-converted.wav`;
        setExportedResult({
          blob,
          filename,
          mimeType: 'audio/wav',
          duration: processed.duration,
        });
        downloadBlob(blob, filename);
        return;
      }

      const supported = pickSupportedAudioMime(format);
      if (!supported) {
        const blob = encodeAudioBufferToWav(processed);
        const filename = `${base}-converted.wav`;
        setExportedResult({
          blob,
          filename,
          mimeType: 'audio/wav',
          duration: processed.duration,
        });
        downloadBlob(blob, filename);
        setError('Этот браузер не поддерживает прямую запись WebM/OGG Opus — сохранён качественный WAV.');
        return;
      }

      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const src = ctx.createBufferSource();
      src.buffer = processed;
      const dest = ctx.createMediaStreamDestination();
      src.connect(dest);

      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(dest.stream, { mimeType: supported.mimeType });
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const blobPromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: supported.mimeType }));
        };
      });

      recorder.start(150);
      src.onended = () => {
        if (recorder.state !== 'inactive') recorder.stop();
        ctx.close().catch(() => {});
      };
      src.start(0);

      const blob = await blobPromise;
      const filename = `${base}-converted.${supported.ext}`;
      setExportedResult({
        blob,
        filename,
        mimeType: supported.mimeType,
        duration: processed.duration,
      });
      downloadBlob(blob, filename);
    } catch {
      setError('Ошибка при конвертации аудио.');
    } finally {
      setExporting(false);
    }
  };

  const outDuration = useMemo(() => {
    if (!audioBuf) return 0;
    return audioBuf.duration / speed;
  }, [audioBuf, speed]);

  const resetAll = () => {
    stopPreview();
    setFile(null);
    setAudioBuf(null);
    setExportedResult(null);
    setError('');
  };

  return (
    <div className="space-y-4">
      {!file && (
        <DropZone
          accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac,.webm"
          title="Загрузите аудиофайл для конвертации"
          subtitle="MP3, WAV, OGG, M4A, FLAC — смена формата, частоты, каналов, скорости и нормализация громкости"
          onFiles={handleFiles}
        />
      )}

      {loading && (
        <div className="p-6 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#F5F5F7] dark:bg-[#161718] flex items-center justify-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{tx('Декодируем аудиодорожку...')}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-[14px] border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
          {tx(error)}
        </div>
      )}

      {file && audioBuf && (
        <div className="space-y-4">
          {/* Header & waveform */}
          <div className="p-4 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <AudioLines className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">{file.name}</p>
                  <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                    {formatVideoTime(audioBuf.duration, true)} · {audioBuf.sampleRate} Hz · {audioBuf.numberOfChannels} ch · {formatBytes(file.size)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={togglePlayPreview}
                  className="h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? tx('Остановить') : tx('Предпрослушивание')}</span>
                </button>
                <button
                  type="button"
                  onClick={resetAll}
                  className="h-9 px-3 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{tx('Другой файл')}</span>
                </button>
              </div>
            </div>

            <div className="relative rounded-[12px] bg-[#F3F4F6] dark:bg-[#0F1012] border border-zinc-200/80 dark:border-zinc-800 overflow-hidden h-20">
              <canvas ref={waveCanvasRef} width={760} height={80} className="w-full h-full block opacity-85" />
              {isPlaying && (
                <div
                  className="absolute inset-y-0 start-0 bg-[#B8F25C]/25 border-e-2 border-[#4A6E16] dark:border-[#B8F25C] pointer-events-none"
                  style={{ width: `${playProgress}%` }}
                />
              )}
            </div>
          </div>

          {/* Controls Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {tx('Формат вывода')}
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as OutputFormat)}
                className="w-full h-9 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium"
              >
                <option value="wav">WAV (PCM 16-bit)</option>
                <option value="webm">WebM (Opus)</option>
                <option value="ogg">OGG (Opus)</option>
              </select>
            </div>

            <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {tx('Частота дискретизации')}
              </label>
              <select
                value={targetRate}
                onChange={(e) => setTargetRate(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium"
              >
                <option value={0}>{`${tx('Исходная')} (${audioBuf.sampleRate} Hz)`}</option>
                <option value={16000}>16 000 Hz</option>
                <option value={22050}>22 050 Hz</option>
                <option value={44100}>44 100 Hz</option>
                <option value={48000}>48 000 Hz</option>
              </select>
            </div>

            <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {tx('Каналы')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setChannels(2)}
                  className={`h-9 rounded-[9px] text-xs font-medium border transition-colors ${
                    channels === 2
                      ? 'border-[#4A6E16] dark:border-[#B8F25C] bg-[#B8F25C]/15 text-zinc-900 dark:text-zinc-100'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {tx('Стерео (2)')}
                </button>
                <button
                  type="button"
                  onClick={() => setChannels(1)}
                  className={`h-9 rounded-[9px] text-xs font-medium border transition-colors ${
                    channels === 1
                      ? 'border-[#4A6E16] dark:border-[#B8F25C] bg-[#B8F25C]/15 text-zinc-900 dark:text-zinc-100'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {tx('Моно (1)')}
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {tx('Скорость')}
                </label>
                <span className="text-xs font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                  {speed.toFixed(2)}x ({formatVideoTime(outDuration, true)})
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.05}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full accent-[#4A6E16]"
              />
            </div>

            <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2">
              <label className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                <Volume2 className="w-3.5 h-3.5" />
                <span>{tx('Нормализация громкости')}</span>
              </label>
              <select
                value={normalize}
                onChange={(e) => setNormalize(e.target.value as NormalizeMode)}
                className="w-full h-9 px-2.5 rounded-[9px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium"
              >
                <option value="off">{tx('Без нормализации')}</option>
                <option value="-1db">-1 dB ({tx('Максимум')})</option>
                <option value="-3db">-3 dB ({tx('Стандарт')})</option>
              </select>
            </div>

            <div className="p-3.5 rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">{tx('Плавное начало и затухание')}</p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Fade in / Fade out</p>
              </div>
              <input
                type="checkbox"
                checked={fadeEdges}
                onChange={(e) => setFadeEdges(e.target.checked)}
                className="w-4 h-4 accent-[#4A6E16]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718]">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {tx('Обработка выполняется локально на устройстве без загрузки на сервер.')}
            </p>
            <button
              type="button"
              disabled={exporting}
              onClick={handleConvert}
              className="inline-flex items-center gap-1.5 px-4 h-10 text-xs font-semibold rounded-[11px] luma-btn-dark disabled:opacity-50"
            >
              {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>{exporting ? tx('Конвертация...') : tx('Конвертировать и скачать')}</span>
            </button>
          </div>

          {exportedResult && (
            <div className="p-3.5 rounded-[14px] border border-[#4A6E16]/30 dark:border-[#B8F25C]/30 bg-[#B8F25C]/12 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-zinc-800 dark:text-zinc-200">
                <span className="font-semibold">{exportedResult.filename}</span> · {formatBytes(exportedResult.blob.size)} ·{' '}
                {formatVideoTime(exportedResult.duration, true)}
              </div>
              <button
                type="button"
                onClick={() => downloadBlob(exportedResult.blob, exportedResult.filename)}
                className="h-8 px-3 rounded-[9px] luma-btn-dark text-xs font-medium inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tx('Скачать ещё раз')}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
