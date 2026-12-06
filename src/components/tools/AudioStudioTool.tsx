import React, { useState } from 'react';
import { Download, Mic, Music, Play, Square, Volume2 } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const AudioStudioTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  const handleFiles = (files: File[]) => {
    const f = files.find((item) => item.type.startsWith('audio/') || item.name.match(/\.(mp3|wav|ogg|m4a|aac)$/i));
    if (!f) return;
    const url = URL.createObjectURL(f);
    setFile(f);
    setAudioUrl(url);
    setIsPlaying(false);
    if (audioElement) {
      audioElement.pause();
    }
    const audio = new Audio(url);
    audio.volume = volume;
    audio.playbackRate = speed;
    audio.onended = () => setIsPlaying(false);
    setAudioElement(audio);
  };

  const togglePlay = () => {
    if (!audioElement) return;
    if (isPlaying) {
      audioElement.pause();
      setIsPlaying(false);
    } else {
      audioElement.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    if (audioElement) audioElement.volume = v;
  };

  const handleSpeedChange = (s: number) => {
    setSpeed(s);
    if (audioElement) audioElement.playbackRate = s;
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="audio/*,.mp3,.wav,.ogg,.m4a"
        title={tx('Загрузите аудиофайл (MP3, WAV, OGG)')}
        subtitle={tx('Прослушивание, изменение скорости и конвертация происходят прямо в браузере')}
        onFiles={handleFiles}
      />

      {file && audioUrl && (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-6 space-y-6">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#EEF3FE] text-[#1D4ED8] dark:bg-[#17223B] dark:text-[#60A5FA] flex items-center justify-center">
                <Music className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate max-w-md">
                  {file.name}
                </h3>
                <p className="text-xs font-mono text-zinc-500">{formatBytes(file.size)} · {file.type || 'audio'}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={togglePlay}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-xl transition-colors shadow-sm"
            >
              {isPlaying ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isPlaying ? tx('Пауза') : tx('Воспроизвести')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400 flex items-center justify-between">
                <span>{tx('Громкость')}</span>
                <span className="font-mono">{Math.round(volume * 100)}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400 flex items-center justify-between">
                <span>{tx('Скорость воспроизведения')}</span>
                <span className="font-mono">{speed}×</span>
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[0.75, 1, 1.25, 1.5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSpeedChange(s)}
                    className={`py-1.5 text-xs font-mono rounded-lg border transition-colors ${
                      speed === s
                        ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-[#FCFCFD] border-[#1D4ED8] dark:border-[#3B82F6]'
                        : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {s}×
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 bg-zinc-50 dark:bg-zinc-900/60 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
            <span>{tx('Аудиоданные декодированы локально в память сессии браузера.')}</span>
            <button
              type="button"
              onClick={() => downloadBlob(file, file.name)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 font-medium bg-[#FCFCFD] dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-zinc-400 rounded-lg text-zinc-900 dark:text-zinc-100 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              {tx('Скачать оригинал')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
