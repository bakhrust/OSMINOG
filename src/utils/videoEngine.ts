export interface VideoRenderOptions {
  file: File;
  startSec?: number;
  endSec?: number;
  scale?: number;
  fps?: number;
  videoBitsPerSecond?: number;
  mute?: boolean;
  playbackRate?: number;
  rotateDeg?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
  onProgress?: (pct: number) => void;
  signal?: AbortSignal;
}

export interface VideoRenderResult {
  blob: Blob;
  mimeType: string;
  ext: string;
  width: number;
  height: number;
  durationSec: number;
}

export function pickSupportedVideoMime(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
    { mimeType: 'video/mp4', ext: 'mp4' },
  ];
  for (const item of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(item.mimeType)) {
      return item;
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

export function formatVideoTime(sec: number, showMs = false): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = Math.floor(sec % 60);
  const ms = Math.floor((sec - Math.floor(sec)) * 100);
  const base =
    hrs > 0
      ? `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return showMs ? `${base}.${String(ms).padStart(2, '0')}` : base;
}

export async function renderVideoLocally(opts: VideoRenderOptions): Promise<VideoRenderResult> {
  const {
    file,
    startSec = 0,
    endSec,
    scale = 1,
    fps = 30,
    videoBitsPerSecond = 2_500_000,
    mute = false,
    playbackRate = 1,
    rotateDeg = 0,
    flipH = false,
    flipV = false,
    onProgress,
    signal,
  } = opts;

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.src = objectUrl;
  video.playsInline = true;
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';

  let audioCtx: AudioContext | null = null;
  let rafId = 0;
  let recorder: MediaRecorder | null = null;

  const cleanup = () => {
    if (rafId) cancelAnimationFrame(rafId);
    try {
      video.pause();
      video.removeAttribute('src');
      video.load();
    } catch {
      // ignore
    }
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
    URL.revokeObjectURL(objectUrl);
  };

  try {
    await new Promise<void>((resolve, reject) => {
      const onLoaded = () => {
        video.removeEventListener('loadedmetadata', onLoaded);
        video.removeEventListener('error', onErr);
        resolve();
      };
      const onErr = () => {
        video.removeEventListener('loadedmetadata', onLoaded);
        video.removeEventListener('error', onErr);
        reject(new Error('Не удалось загрузить видеофайл.'));
      };
      video.addEventListener('loadedmetadata', onLoaded);
      video.addEventListener('error', onErr);
    });

    if (signal?.aborted) throw new Error('Обработка отменена.');

    const rawEnd = endSec && endSec > 0 ? Math.min(endSec, video.duration) : video.duration;
    const safeStart = Math.max(0, Math.min(startSec, Math.max(0, rawEnd - 0.1)));
    const clipDuration = Math.max(0.1, rawEnd - safeStart);

    const srcW = Math.max(2, Math.round(video.videoWidth * scale));
    const srcH = Math.max(2, Math.round(video.videoHeight * scale));
    const swapped = rotateDeg === 90 || rotateDeg === 270;
    const outW = (swapped ? srcH : srcW) & ~1 || 2;
    const outH = (swapped ? srcW : srcH) & ~1 || 2;

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D недоступен.');

    // Seek to start time first
    await new Promise<void>((resolve) => {
      const onSeeked = () => {
        video.removeEventListener('seeked', onSeeked);
        resolve();
      };
      video.addEventListener('seeked', onSeeked);
      video.currentTime = safeStart;
    });

    if (signal?.aborted) throw new Error('Обработка отменена.');

    const tracks: MediaStreamTrack[] = [];
    const canvasStream = canvas.captureStream(fps);
    tracks.push(...canvasStream.getVideoTracks());

    if (!mute) {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtx = new AudioCtx();
        const source = audioCtx.createMediaElementSource(video);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        // Do NOT connect to audioCtx.destination so it renders silently
        const audioTracks = dest.stream.getAudioTracks();
        if (audioTracks.length > 0) {
          tracks.push(...audioTracks);
        }
      } catch {
        video.muted = true;
      }
    } else {
      video.muted = true;
    }

    const combinedStream = new MediaStream(tracks);
    const { mimeType, ext } = pickSupportedVideoMime();
    const chunks: BlobPart[] = [];

    recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond,
    });

    const resultPromise = new Promise<VideoRenderResult>((resolve, reject) => {
      if (!recorder) return reject(new Error('MediaRecorder недоступен.'));

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onerror = () => {
        reject(new Error('Ошибка записи видеопотока.'));
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        resolve({
          blob,
          mimeType,
          ext,
          width: outW,
          height: outH,
          durationSec: clipDuration / playbackRate,
        });
      };
    });

    const drawFrame = () => {
      ctx.save();
      ctx.clearRect(0, 0, outW, outH);
      ctx.translate(outW / 2, outH / 2);
      if (rotateDeg !== 0) {
        ctx.rotate((rotateDeg * Math.PI) / 180);
      }
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      ctx.drawImage(video, -srcW / 2, -srcH / 2, srcW, srcH);
      ctx.restore();
    };

    const onAbort = () => {
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop();
      }
    };
    signal?.addEventListener('abort', onAbort, { once: true });

    video.playbackRate = playbackRate;
    drawFrame();
    recorder.start(250);
    await video.play();

    await new Promise<void>((resolve) => {
      const tick = () => {
        if (signal?.aborted) {
          resolve();
          return;
        }
        drawFrame();
        const progress = Math.min(100, Math.max(0, ((video.currentTime - safeStart) / clipDuration) * 100));
        onProgress?.(Math.round(progress));

        if (video.ended || video.currentTime >= rawEnd - 0.03) {
          onProgress?.(100);
          resolve();
          return;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    });

    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    const output = await resultPromise;
    if (signal?.aborted) throw new Error('Обработка отменена.');
    return output;
  } finally {
    cleanup();
  }
}

export function encodeAudioBufferToWav(
  audioBuffer: AudioBuffer,
  startSec = 0,
  endSec?: number
): Blob {
  const sampleRate = audioBuffer.sampleRate;
  const numChannels = Math.min(2, audioBuffer.numberOfChannels);
  const startSample = Math.max(0, Math.floor(startSec * sampleRate));
  const endSample = endSec
    ? Math.min(audioBuffer.length, Math.floor(endSec * sampleRate))
    : audioBuffer.length;
  const frameCount = Math.max(1, endSample - startSample);

  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = frameCount * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(audioBuffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < frameCount; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][startSample + i] || 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([buffer], { type: 'audio/wav' });
}
