import React, { useEffect, useRef, useState } from 'react';
import { Circle, Download, Mic, Monitor, Square, Volume2 } from 'lucide-react';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const ScreenRecorderTool: React.FC = () => {
  const { tx } = useLang();
  const [recording, setRecording] = useState(false);
  const [includeMic, setIncludeMic] = useState(false);
  const [includeSystemAudio, setIncludeSystemAudio] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState('');
  const [error, setError] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamsRef = useRef<MediaStream[]>([]);
  const timerRef = useRef<number | null>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, [recordedUrl]);

  const stopAllStreams = () => {
    streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    streamsRef.current = [];
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startRecording = async () => {
    setError('');
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError('Ваш браузер не поддерживает запись экрана.');
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: includeSystemAudio,
      });
      streamsRef.current.push(displayStream);

      const tracks: MediaStreamTrack[] = [...displayStream.getVideoTracks()];
      const audioTracks: MediaStreamTrack[] = [...displayStream.getAudioTracks()];

      if (includeMic) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamsRef.current.push(micStream);
          audioTracks.push(...micStream.getAudioTracks());
        } catch {
          // Proceed with screen even if mic rejected
        }
      }

      let combinedStream: MediaStream;
      if (audioTracks.length > 1) {
        const audioCtx = new AudioContext();
        const dest = audioCtx.createMediaStreamDestination();
        audioTracks.forEach((track) => {
          const src = audioCtx.createMediaStreamSource(new MediaStream([track]));
          src.connect(dest);
        });
        combinedStream = new MediaStream([...tracks, ...dest.stream.getAudioTracks()]);
      } else {
        combinedStream = new MediaStream([...tracks, ...audioTracks]);
      }

      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = displayStream;
      }

      const chunks: BlobPart[] = [];
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(combinedStream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
        setRecording(false);
        stopAllStreams();
      };

      displayStream.getVideoTracks()[0].onended = () => {
        if (recorder.state !== 'inactive') recorder.stop();
      };

      recorder.start(500);
      setRecording(true);
      setElapsedSec(0);
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      setRecordedUrl('');
      setRecordedBlob(null);

      timerRef.current = window.setInterval(() => {
        setElapsedSec((s) => s + 1);
      }, 1000);
    } catch {
      stopAllStreams();
      setError('Доступ к экрану отменён или заблокирован настройками браузера.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const formatTimer = (sec: number) => {
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={includeSystemAudio}
                disabled={recording}
                onChange={(e) => setIncludeSystemAudio(e.target.checked)}
                className="accent-[#1D4ED8] dark:accent-[#3B82F6] w-4 h-4"
              />
              <Volume2 className="w-3.5 h-3.5 text-zinc-500" />
              <span>{tx('Звук вкладки / системы')}</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={includeMic}
                disabled={recording}
                onChange={(e) => setIncludeMic(e.target.checked)}
                className="accent-[#1D4ED8] dark:accent-[#3B82F6] w-4 h-4"
              />
              <Mic className="w-3.5 h-3.5 text-zinc-500" />
              <span>{tx('Записывать микрофон')}</span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            {recording && (
              <span className="inline-flex items-center gap-2 font-mono text-sm font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                <Circle className="w-2.5 h-2.5 fill-current animate-pulse" />
                {formatTimer(elapsedSec)}
              </span>
            )}

            {!recording ? (
              <button
                type="button"
                onClick={startRecording}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-xl transition-colors"
              >
                <Monitor className="w-4 h-4" />
                <span>{tx('Начать запись экрана')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>{tx('Остановить запись')}</span>
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
            {tx(error)}
          </div>
        )}

        {recording && (
          <div className="rounded-xl overflow-hidden bg-black border border-zinc-800">
            <video ref={liveVideoRef} autoPlay muted playsInline className="w-full max-h-[360px] object-contain" />
          </div>
        )}

        {!recording && recordedUrl && recordedBlob && (
          <div className="space-y-4 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {tx('Запись готова')}
              </span>
              <span className="font-mono text-zinc-500 tabular-nums">
                {formatBytes(recordedBlob.size)} · WebM
              </span>
            </div>
            <video src={recordedUrl} controls className="w-full max-h-[380px] rounded-xl bg-black" />
            <button
              type="button"
              onClick={() => downloadBlob(recordedBlob, `octopus-screen-${Date.now()}.webm`)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 rounded-xl"
            >
              <Download className="w-4 h-4" />
              <span>{tx('Скачать видеозапись')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
