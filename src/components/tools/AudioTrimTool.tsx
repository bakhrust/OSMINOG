import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Download, Loader2, Play, Plus, Scissors, Square, Trash2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { encodeAudioBufferToWav, formatVideoTime } from '../../utils/videoEngine';

type AudioTrimMode = 'trim' | 'merge';

interface MergeTrack {
  id: string;
  file: File;
  buffer: AudioBuffer;
  duration: number;
}

function createProcessedBuffer(
  src: AudioBuffer,
  startSec: number,
  endSec: number,
  fadeInSec: number,
  fadeOutSec: number,
  normalize: boolean
): AudioBuffer {
  const sr = src.sampleRate;
  const chCount = Math.min(2, src.numberOfChannels);
  const startSample = Math.max(0, Math.floor(startSec * sr));
  const endSample = Math.min(src.length, Math.max(startSample + 1, Math.floor(endSec * sr)));
  const length = Math.max(1, endSample - startSample);

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  const out = ctx.createBuffer(chCount, length, sr);
  ctx.close().catch(() => {});

  const fadeInSamples = Math.min(length, Math.max(0, Math.floor(fadeInSec * sr)));
  const fadeOutSamples = Math.min(length, Math.max(0, Math.floor(fadeOutSec * sr)));

  let peak = 0;
  if (normalize) {
    for (let ch = 0; ch < chCount; ch++) {
      const data = src.getChannelData(ch);
      for (let i = startSample; i < endSample; i++) {
        const v = Math.abs(data[i] || 0);
        if (v > peak) peak = v;
      }
    }
  }
  const normGain = normalize && peak > 0.001 ? 0.96 / peak : 1;

  for (let ch = 0; ch < chCount; ch++) {
    const srcData = src.getChannelData(ch);
    const dstData = out.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      let s = (srcData[startSample + i] || 0) * normGain;
      if (fadeInSamples > 0 && i < fadeInSamples) {
        s *= i / fadeInSamples;
      }
      if (fadeOutSamples > 0 && i >= length - fadeOutSamples) {
        s *= (length - i) / fadeOutSamples;
      }
      dstData[i] = Math.max(-1, Math.min(1, s));
    }
  }

  return out;
}

export const AudioTrimTool: React.FC = () => {
  const { tx } = useLang();
  const [mode, setMode] = useState<AudioTrimMode>('trim');

  // Trim state
  const [file, setFile] = useState<File | null>(null);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [duration, setDuration] = useState(0);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [fadeInSec, setFadeInSec] = useState(0);
  const [fadeOutSec, setFadeOutSec] = useState(0);
  const [normalize, setNormalize] = useState(false);

  // Playback preview state
  const [playing, setPlaying] = useState(false);
  const playCtxRef = useRef<AudioContext | null>(null);
  const playSrcRef = useRef<AudioBufferSourceNode | null>(null);

  // Merge state
  const [tracks, setTracks] = useState<MergeTrack[]>([]);
  const [gapSec, setGapSec] = useState(0);

  // Result / status
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultUrl, setResultUrl] = useState('');
  const [resultName, setResultName] = useState('audio-output.wav');

  const waveCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    return () => {
      stopPreview();
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  const stopPreview = () => {
    try {
      playSrcRef.current?.stop();
    } catch {
      // ignore
    }
    playSrcRef.current = null;
    if (playCtxRef.current && playCtxRef.current.state !== 'closed') {
      playCtxRef.current.close().catch(() => {});
    }
    playCtxRef.current = null;
    setPlaying(false);
  };

  // Draw waveform whenever buffer or trim range changes
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas || !audioBuffer) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const ch = audioBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(ch.length / w));
    const mid = h / 2;

    const startRatio = duration > 0 ? startSec / duration : 0;
    const endRatio = duration > 0 ? endSec / duration : 1;
    const xStart = Math.round(startRatio * w);
    const xEnd = Math.round(endRatio * w);

    // Selected region tint
    ctx.fillStyle = 'rgba(59, 130, 246, 0.16)';
    ctx.fillRect(xStart, 0, Math.max(2, xEnd - xStart), h);

    // Waveform bars
    for (let x = 0; x < w; x++) {
      let min = 1;
      let max = -1;
      const offset = x * step;
      for (let j = 0; j < step && offset + j < ch.length; j++) {
        const val = ch[offset + j];
        if (val < min) min = val;
        if (val > max) max = val;
      }
      const inSelection = x >= xStart && x <= xEnd;
      ctx.fillStyle = inSelection ? '#60a5fa' : '#475569';
      const yTop = mid + min * mid * 0.86;
      const barH = Math.max(1.5, (max - min) * mid * 0.86);
      ctx.fillRect(x, yTop, 1.5, barH);
    }

    // Selection boundaries
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(xStart, 0, 2, h);
    ctx.fillRect(Math.max(0, xEnd - 2), 0, 2, h);
  }, [audioBuffer, startSec, endSec, duration]);

  const decodeAudioFile = async (f: File): Promise<AudioBuffer> => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    try {
      const arr = await f.arrayBuffer();
      return await ctx.decodeAudioData(arr);
    } finally {
      ctx.close().catch(() => {});
    }
  };

  const handleTrimFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    stopPreview();
    setError('');
    setBusy(true);
    try {
      const decoded = await decodeAudioFile(f);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      setResultBlob(null);
      setResultUrl('');
      setFile(f);
      setAudioBuffer(decoded);
      setDuration(decoded.duration);
      setStartSec(0);
      setEndSec(Number(decoded.duration.toFixed(2)));
    } catch {
      setError(tx('Не удалось декодировать аудиофайл. Попробуйте MP3, WAV или OGG.'));
    } finally {
      setBusy(false);
    }
  };

  const handleMergeFiles = async (files: File[]) => {
    if (!files.length) return;
    setError('');
    setBusy(true);
    try {
      const added: MergeTrack[] = [];
      for (const f of files) {
        const decoded = await decodeAudioFile(f);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file: f,
          buffer: decoded,
          duration: decoded.duration,
        });
      }
      setTracks((prev) => [...prev, ...added]);
    } catch {
      setError(tx('Один из файлов не удалось прочитать как аудио.'));
    } finally {
      setBusy(false);
    }
  };

  const togglePreview = () => {
    if (playing) {
      stopPreview();
      return;
    }
    if (!audioBuffer) return;
    try {
      const processed = createProcessedBuffer(audioBuffer, startSec, endSec, fadeInSec, fadeOutSec, normalize);
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const src = ctx.createBufferSource();
      src.buffer = processed;
      src.connect(ctx.destination);
      src.onended = () => {
        setPlaying(false);
        ctx.close().catch(() => {});
      };
      playCtxRef.current = ctx;
      playSrcRef.current = src;
      src.start(0);
      setPlaying(true);
    } catch {
      setError(tx('Не удалось воспроизвести фрагмент.'));
    }
  };

  const handleExportTrim = () => {
    if (!audioBuffer || !file) return;
    stopPreview();
    setBusy(true);
    setError('');
    try {
      const processed = createProcessedBuffer(audioBuffer, startSec, endSec, fadeInSec, fadeOutSec, normalize);
      const wavBlob = encodeAudioBufferToWav(processed);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      const url = URL.createObjectURL(wavBlob);
      setResultBlob(wavBlob);
      setResultUrl(url);
      setResultName(`${file.name.replace(/\.[^.]+$/, '')}-trim.wav`);
    } catch {
      setError(tx('Ошибка при сохранении WAV.'));
    } finally {
      setBusy(false);
    }
  };

  const handleExportMerge = async () => {
    if (tracks.length < 2) {
      setError(tx('Добавьте минимум 2 аудиофайла для склейки.'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const targetRate = tracks[0].buffer.sampleRate;
      const maxChannels = Math.min(2, Math.max(...tracks.map((t) => t.buffer.numberOfChannels)));

      // Resample tracks if needed
      const resampled: AudioBuffer[] = [];
      for (const tr of tracks) {
        if (tr.buffer.sampleRate === targetRate) {
          resampled.push(tr.buffer);
        } else {
          const outLen = Math.max(1, Math.ceil(tr.buffer.duration * targetRate));
          const offline = new OfflineAudioContext(maxChannels, outLen, targetRate);
          const s = offline.createBufferSource();
          s.buffer = tr.buffer;
          s.connect(offline.destination);
          s.start(0);
          resampled.push(await offline.startRendering());
        }
      }

      const gapSamples = Math.max(0, Math.round(gapSec * targetRate));
      const totalSamples =
        resampled.reduce((sum, b) => sum + b.length, 0) + gapSamples * Math.max(0, resampled.length - 1);

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const tmpCtx = new AudioCtx();
      const merged = tmpCtx.createBuffer(maxChannels, Math.max(1, totalSamples), targetRate);
      tmpCtx.close().catch(() => {});

      let peak = 0;
      if (normalize) {
        for (const b of resampled) {
          for (let ch = 0; ch < b.numberOfChannels; ch++) {
            const d = b.getChannelData(ch);
            for (let i = 0; i < d.length; i++) {
              const av = Math.abs(d[i]);
              if (av > peak) peak = av;
            }
          }
        }
      }
      const normGain = normalize && peak > 0.001 ? 0.96 / peak : 1;

      for (let ch = 0; ch < maxChannels; ch++) {
        const dst = merged.getChannelData(ch);
        let cursor = 0;
        for (let idx = 0; idx < resampled.length; idx++) {
          const b = resampled[idx];
          const srcCh = b.getChannelData(Math.min(ch, b.numberOfChannels - 1));
          for (let i = 0; i < b.length; i++) {
            dst[cursor + i] = Math.max(-1, Math.min(1, srcCh[i] * normGain));
          }
          cursor += b.length + (idx < resampled.length - 1 ? gapSamples : 0);
        }
      }

      const wavBlob = encodeAudioBufferToWav(merged);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      setResultBlob(wavBlob);
      setResultUrl(URL.createObjectURL(wavBlob));
      setResultName(`merged-${tracks.length}-tracks.wav`);
    } catch {
      setError(tx('Не удалось склеить аудиодорожки.'));
    } finally {
      setBusy(false);
    }
  };

  const moveTrack = (index: number, dir: -1 | 1) => {
    const next = index + dir;
    if (next < 0 || next >= tracks.length) return;
    setTracks((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(next, 0, item);
      return copy;
    });
  };

  const clipLen = Math.max(0, endSec - startSec);

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-1">
        <button
          type="button"
          onClick={() => {
            stopPreview();
            setMode('trim');
            setError('');
          }}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
            mode === 'trim'
              ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <Scissors className="w-3.5 h-3.5" />
          {tx('Обрезать трек')}
        </button>
        <button
          type="button"
          onClick={() => {
            stopPreview();
            setMode('merge');
            setError('');
          }}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
            mode === 'merge'
              ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          {tx('Склеить треки')}
        </button>
      </div>

      {mode === 'trim' && (
        <>
          <DropZone
            accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac"
            onFiles={handleTrimFiles}
            title={file ? `${file.name} (${formatBytes(file.size)})` : 'Перетащите аудиофайл (MP3, WAV, OGG)'}
            subtitle="Обработка звуковой волны происходит локально в браузере"
          />

          {audioBuffer && (
            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-mono tabular-nums">
                  {tx('Длительность')}: {formatVideoTime(duration, true)} · {audioBuffer.sampleRate} Hz ·{' '}
                  {audioBuffer.numberOfChannels} ch
                </span>
                <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400 font-medium">
                  {tx('Выбранный фрагмент')}: {formatVideoTime(clipLen, true)}
                </span>
              </div>

              <canvas
                ref={waveCanvasRef}
                width={820}
                height={130}
                className="w-full h-32 rounded-lg border border-zinc-200 dark:border-zinc-800 block"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-zinc-600 dark:text-zinc-300">{tx('Начало (сек)')}</span>
                    <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatVideoTime(startSec, true)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0.1, duration - 0.1)}
                    step={0.05}
                    value={startSec}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setStartSec(Math.min(v, Math.max(0, endSec - 0.1)));
                    }}
                    className="w-full accent-blue-600"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-zinc-600 dark:text-zinc-300">{tx('Конец (сек)')}</span>
                    <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatVideoTime(endSec, true)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={duration}
                    step={0.05}
                    value={endSec}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setEndSec(Math.max(v, Math.min(duration, startSec + 0.1)));
                    }}
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-zinc-600 dark:text-zinc-300">{tx('Плавное появление (Fade-in)')}</span>
                    <span className="font-mono tabular-nums">{fadeInSec.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={0.1}
                    value={fadeInSec}
                    onChange={(e) => setFadeInSec(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-zinc-600 dark:text-zinc-300">{tx('Плавное затухание (Fade-out)')}</span>
                    <span className="font-mono tabular-nums">{fadeOutSec.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={0.1}
                    value={fadeOutSec}
                    onChange={(e) => setFadeOutSec(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer self-center">
                  <input
                    type="checkbox"
                    checked={normalize}
                    onChange={(e) => setNormalize(e.target.checked)}
                    className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>{tx('Нормализовать громкость')}</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={togglePreview}
                  className="px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors flex items-center gap-1.5"
                >
                  {playing ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {playing ? tx('Остановить') : tx('Прослушать фрагмент')}
                </button>
                <button
                  type="button"
                  onClick={handleExportTrim}
                  disabled={busy}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors flex items-center gap-1.5 disabled:opacity-60"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Scissors className="w-3.5 h-3.5" />}
                  {tx('Экспортировать в WAV')}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {mode === 'merge' && (
        <>
          <DropZone
            accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac"
            multiple
            onFiles={handleMergeFiles}
            title="Добавьте несколько аудиофайлов для объединения"
            subtitle="Расставьте порядок дорожек и сохраните единый WAV"
          />

          {tracks.length > 0 && (
            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-4">
              <div className="space-y-2">
                {tracks.map((tr, idx) => (
                  <div
                    key={tr.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {idx + 1}. {tr.file.name}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                        {formatVideoTime(tr.duration, true)} · {formatBytes(tr.file.size)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveTrack(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 disabled:opacity-30"
                        title={tx('Вверх')}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveTrack(idx, 1)}
                        disabled={idx === tracks.length - 1}
                        className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-500 disabled:opacity-30"
                        title={tx('Вниз')}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTracks((prev) => prev.filter((item) => item.id !== tr.id))}
                        className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-zinc-400 hover:text-red-500"
                        title={tx('Удалить')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-zinc-600 dark:text-zinc-300">{tx('Пауза между треками')}:</span>
                    <select
                      value={gapSec}
                      onChange={(e) => setGapSec(Number(e.target.value))}
                      className="px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-mono"
                    >
                      <option value={0}>0s</option>
                      <option value={0.5}>0.5s</option>
                      <option value={1}>1s</option>
                      <option value={2}>2s</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={normalize}
                      onChange={(e) => setNormalize(e.target.checked)}
                      className="rounded border-zinc-300 text-blue-600"
                    />
                    <span>{tx('Нормализовать громкость')}</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleExportMerge}
                  disabled={busy || tracks.length < 2}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  {tx('Склеить в WAV')}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {resultBlob && resultUrl && (
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">{resultName}</p>
              <p className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                WAV · {formatBytes(resultBlob.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadBlob(resultBlob, resultName)}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              {tx('Скачать WAV')}
            </button>
          </div>
          <audio controls src={resultUrl} className="w-full" />
        </div>
      )}
    </div>
  );
};
