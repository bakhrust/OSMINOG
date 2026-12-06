import React, { useEffect, useRef, useState } from 'react';
import { Download, Mic, Pause, Play, RotateCcw, Square } from 'lucide-react';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';
import { encodeAudioBufferToWav, formatVideoTime } from '../../utils/videoEngine';

type RecordStatus = 'idle' | 'recording' | 'paused' | 'done';
type ExportFmt = 'wav' | 'webm';

export const VoiceRecorderTool: React.FC = () => {
  const { tx } = useLang();
  const [status, setStatus] = useState<RecordStatus>('idle');
  const [exportFmt, setExportFmt] = useState<ExportFmt>('wav');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState('');
  const [busyExport, setBusyExport] = useState(false);

  const [rawBlob, setRawBlob] = useState<Blob | null>(null);
  const [wavBlob, setWavBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);

  const stopResources = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    analyserRef.current = null;
  };

  useEffect(() => {
    return () => {
      stopResources();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const drawWaveform = () => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const data = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(data);

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#3b82f6';
    ctx.beginPath();

    const slice = w / data.length;
    let x = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i] / 128.0;
      const y = (v * h) / 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      x += slice;
    }
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    rafRef.current = requestAnimationFrame(drawWaveform);
  };

  const startRecording = async () => {
    setError('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setRawBlob(null);
    setWavBlob(null);
    setElapsedSec(0);
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;

      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stopResources();
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setRawBlob(blob);
        setBusyExport(true);
        try {
          const ConvertCtx =
            window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const convCtx = new ConvertCtx();
          const buf = await convCtx.decodeAudioData(await blob.arrayBuffer());
          convCtx.close().catch(() => {});
          const wav = encodeAudioBufferToWav(buf);
          setWavBlob(wav);
          setPreviewUrl(URL.createObjectURL(exportFmt === 'wav' ? wav : blob));
        } catch {
          setPreviewUrl(URL.createObjectURL(blob));
        } finally {
          setBusyExport(false);
          setStatus('done');
        }
      };

      recorder.start(200);
      setStatus('recording');
      drawWaveform();
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => Number((prev + 0.1).toFixed(1)));
      }, 100);
    } catch {
      stopResources();
      setError(tx('Доступ к микрофону запрещён или устройство не найдено.'));
    }
  };

  const pauseRecording = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      if (timerRef.current) clearInterval(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setStatus('paused');
    } else if (rec.state === 'paused') {
      rec.resume();
      setStatus('recording');
      drawWaveform();
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => Number((prev + 0.1).toFixed(1)));
      }, 100);
    }
  };

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
  };

  const resetRecorder = () => {
    stopResources();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setRawBlob(null);
    setWavBlob(null);
    setElapsedSec(0);
    setStatus('idle');
    setError('');
  };

  const activeBlob = exportFmt === 'wav' && wavBlob ? wavBlob : rawBlob;
  const activeExt = exportFmt === 'wav' && wavBlob ? 'wav' : 'webm';

  return (
    <div className="space-y-5">
      <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100">
              {formatVideoTime(elapsedSec, true)}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {status === 'recording'
                ? tx('Идёт запись...')
                : status === 'paused'
                  ? tx('Пауза')
                  : status === 'done'
                    ? tx('Запись готова')
                    : tx('Готов к записи')}
            </span>
          </div>

          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setExportFmt('wav')}
              className={`px-3 py-1 rounded-md font-mono font-medium transition-colors ${
                exportFmt === 'wav'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              WAV
            </button>
            <button
              type="button"
              onClick={() => setExportFmt('webm')}
              className={`px-3 py-1 rounded-md font-mono font-medium transition-colors ${
                exportFmt === 'webm'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              WebM
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={800}
          height={120}
          className="w-full h-28 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#0f172a] block"
        />

        <div className="flex flex-wrap items-center gap-3">
          {status === 'idle' && (
            <button
              type="button"
              onClick={startRecording}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors flex items-center gap-1.5"
            >
              <Mic className="w-3.5 h-3.5" />
              {tx('Начать запись')}
            </button>
          )}

          {(status === 'recording' || status === 'paused') && (
            <>
              <button
                type="button"
                onClick={pauseRecording}
                className="px-4 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors flex items-center gap-1.5"
              >
                {status === 'paused' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {status === 'paused' ? tx('Продолжить') : tx('Пауза')}
              </button>
              <button
                type="button"
                onClick={stopRecording}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition-colors flex items-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5" />
                {tx('Остановить')}
              </button>
            </>
          )}

          {status === 'done' && (
            <>
              <button
                type="button"
                onClick={resetRecorder}
                className="px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tx('Записать заново')}
              </button>
              {activeBlob && (
                <button
                  type="button"
                  onClick={() => downloadBlob(activeBlob, `voice-note.${activeExt}`)}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  {tx('Скачать запись')} ({activeExt.toUpperCase()})
                </button>
              )}
            </>
          )}
        </div>

        {busyExport && (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{tx('Кодируем аудио в WAV...')}</p>
        )}

        {status === 'done' && previewUrl && (
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
            <audio controls src={previewUrl} className="w-full" />
            {activeBlob && (
              <p className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                {activeExt.toUpperCase()} · {formatBytes(activeBlob.size)}
              </p>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
    </div>
  );
};
