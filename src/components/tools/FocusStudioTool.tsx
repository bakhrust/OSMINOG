import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useLang } from '../../utils/langContext';

export const FocusStudioTool: React.FC = () => {
  const { tx } = useLang();
  const [phase, setPhase] = useState<'focus' | 'shortBreak' | 'longBreak'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  // Web Audio ambient generator
  const [soundPlaying, setSoundPlaying] = useState(false);
  const [noiseType, setNoiseType] = useState<'white' | 'pink' | 'brown'>('brown');
  const [volume, setVolume] = useState(0.25);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const durations = { focus: 25 * 60, shortBreak: 5 * 60, longBreak: 15 * 60 };

  const playChime = () => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    } catch {
      // ignore audio autoplay block
    }
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = volume;
    }
  }, [volume]);

  const stopNoise = () => {
    try {
      sourceRef.current?.stop();
    } catch {
      // ignore
    }
    sourceRef.current = null;
    setSoundPlaying(false);
  };

  const startNoise = (type: 'white' | 'pink' | 'brown') => {
    stopNoise();
    const ctx = audioCtxRef.current || new AudioContext();
    audioCtxRef.current = ctx;
    if (ctx.state === 'suspended') ctx.resume();

    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const out = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < bufferSize; i++) out[i] = (Math.random() * 2 - 1) * 0.45;
    } else if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.08;
        b6 = w * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        out[i] = (lastOut + 0.02 * w) / 1.02;
        lastOut = out[i];
        out[i] *= 2.5;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    sourceRef.current = source;
    gainNodeRef.current = gain;
    setSoundPlaying(true);
  };

  useEffect(() => {
    return () => {
      stopNoise();
      audioCtxRef.current?.close();
    };
  }, []);

  const switchPhase = (next: 'focus' | 'shortBreak' | 'longBreak') => {
    setRunning(false);
    setPhase(next);
    setSecondsLeft(durations[next]);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Pomodoro Timer */}
      <div className="lg:col-span-7 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-6 flex flex-col items-center justify-center gap-6">
        <div className="inline-flex p-1 rounded-xl bg-zinc-100 dark:bg-[#101114] gap-1">
          {(
            [
              ['focus', 'Фокус · 25 мин'],
              ['shortBreak', 'Перерыв · 5 мин'],
              ['longBreak', 'Отдых · 15 мин'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => switchPhase(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                phase === id
                  ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {tx(label)}
            </button>
          ))}
        </div>

        <div className="font-mono text-6xl sm:text-7xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 tabular-nums">
          {mm}:{ss}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-xl transition-colors"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{running ? tx('Пауза') : tx('Старт')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(durations[phase]);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{tx('Сбросить')}</span>
          </button>
        </div>
      </div>

      {/* Procedural Ambient Sound Generator */}
      <div className="lg:col-span-5 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {tx('Генератор фонового шума')}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {tx('Синтезируется локально без аудиофайлов')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => (soundPlaying ? stopNoise() : startNoise(noiseType))}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
              soundPlaying
                ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-[#FCFCFD]'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
            }`}
          >
            {soundPlaying ? <Volume2 className="w-4.5 h-4.5" /> : <VolumeX className="w-4.5 h-4.5" />}
          </button>
        </div>

        <div className="space-y-2">
          {(
            [
              ['brown', 'Шум дождя / глубокий фон'],
              ['pink', 'Мягкий розовый шум'],
              ['white', 'Классический белый шум'],
            ] as const
          ).map(([type, label]) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                setNoiseType(type);
                if (soundPlaying) startNoise(type);
              }}
              className={`w-full px-3.5 py-2.5 text-xs font-medium rounded-xl border text-start transition-colors ${
                noiseType === type
                  ? 'bg-[#EEF3FE] border-[#1D4ED8] text-[#1D4ED8] dark:bg-[#17223B] dark:border-[#3B82F6] dark:text-[#60A5FA]'
                  : 'bg-zinc-50 dark:bg-[#101114] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
              }`}
            >
              {tx(label)}
            </button>
          ))}
        </div>

        <label className="block space-y-1.5 text-xs pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <div className="flex justify-between">
            <span className="text-zinc-500">{tx('Громкость')}</span>
            <span className="font-mono tabular-nums">{Math.round(volume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.02}
            max={0.8}
            step={0.02}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
          />
        </label>
      </div>
    </div>
  );
};
