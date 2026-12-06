import React, { useEffect, useRef, useState } from 'react';
import { Camera, Download, Keyboard, Mic, Monitor, Square } from 'lucide-react';
import { downloadBlob } from '../../utils/format';
import { useLang } from '../../utils/langContext';

const SCREEN_COLORS = [
  { name: 'Красный', hex: '#EF4444' },
  { name: 'Зелёный', hex: '#22C55E' },
  { name: 'Синий', hex: '#3B82F6' },
  { name: 'Белый', hex: '#FFFFFF' },
  { name: 'Чёрный', hex: '#000000' },
  { name: 'Серый', hex: '#71717A' },
];

export const DeviceTestTool: React.FC = () => {
  const { tx } = useLang();
  const [tab, setTab] = useState<'screen' | 'mic' | 'cam' | 'keyboard'>('screen');

  // Screen test
  const [fullscreenColorIdx, setFullscreenColorIdx] = useState<number | null>(null);

  // Mic test
  const [micActive, setMicActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micError, setMicError] = useState('');
  const micStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  // Camera test
  const [camActive, setCamActive] = useState(false);
  const [camRes, setCamRes] = useState('');
  const [camError, setCamError] = useState('');
  const camVideoRef = useRef<HTMLVideoElement>(null);
  const camStreamRef = useRef<MediaStream | null>(null);

  // Keyboard test
  const [lastKey, setLastKey] = useState<{ key: string; code: string; modifiers: string[] } | null>(null);
  const [testedCodes, setTestedCodes] = useState<string[]>([]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      camStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (fullscreenColorIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreenColorIdx(null);
      } else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setFullscreenColorIdx((i) => (i === null ? 0 : (i + 1) % SCREEN_COLORS.length));
      } else if (e.key === 'ArrowLeft') {
        setFullscreenColorIdx((i) =>
          i === null ? 0 : (i - 1 + SCREEN_COLORS.length) % SCREEN_COLORS.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreenColorIdx]);

  useEffect(() => {
    if (tab !== 'keyboard') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      const mods: string[] = [];
      if (e.ctrlKey) mods.push('Ctrl');
      if (e.shiftKey) mods.push('Shift');
      if (e.altKey) mods.push('Alt');
      if (e.metaKey) mods.push('Meta');
      setLastKey({ key: e.key === ' ' ? 'Space' : e.key, code: e.code, modifiers: mods });
      setTestedCodes((prev) => (prev.includes(e.code) ? prev : [...prev.slice(-29), e.code]));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab]);

  const toggleMic = async () => {
    if (micActive) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
      setMicActive(false);
      setMicLevel(0);
      return;
    }

    setMicError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);

      const tick = () => {
        analyser.getByteFrequencyData(buf);
        const avg = buf.reduce((s, v) => s + v, 0) / buf.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      setMicError('Нет доступа к микрофону. Разрешите доступ в настройках браузера.');
    }
  };

  const toggleCam = async () => {
    if (camActive) {
      camStreamRef.current?.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
      if (camVideoRef.current) camVideoRef.current.srcObject = null;
      setCamActive(false);
      setCamRes('');
      return;
    }

    setCamError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
      camStreamRef.current = stream;
      setCamActive(true);
      requestAnimationFrame(() => {
        if (camVideoRef.current) {
          camVideoRef.current.srcObject = stream;
        }
      });
    } catch {
      setCamError('Нет доступа к веб-камере. Разрешите доступ в браузере.');
    }
  };

  const takeSnapshot = () => {
    const video = camVideoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'webcam-snapshot.png');
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 w-fit">
        {(
          [
            ['screen', 'Экран и пиксели', Monitor],
            ['mic', 'Микрофон', Mic],
            ['cam', 'Веб-камера', Camera],
            ['keyboard', 'Клавиатура', Keyboard],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors ${
              tab === id
                ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{tx(label)}</span>
          </button>
        ))}
      </div>

      {tab === 'screen' && (
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-4">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {tx('Нажмите на любой цвет, чтобы развернуть заливку на весь экран и проверить битые пиксели. Клик или стрелки переключают цвета, Esc закрывает тест.')}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {SCREEN_COLORS.map((c, idx) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => setFullscreenColorIdx(idx)}
                className="group rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden text-start hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors"
              >
                <div className="h-16 w-full" style={{ backgroundColor: c.hex }} />
                <div className="px-3 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 bg-zinc-50 dark:bg-[#101114]">
                  {tx(c.name)}
                </div>
              </button>
            ))}
          </div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums pt-2 border-t border-zinc-200 dark:border-zinc-800">
            {tx('Разрешение окна')}: {window.innerWidth}×{window.innerHeight} · DPR: {window.devicePixelRatio}×
          </div>
        </div>
      )}

      {tab === 'mic' && (
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={toggleMic}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white rounded-xl transition-colors ${
                micActive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]'
              }`}
            >
              {micActive ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-4 h-4" />}
              <span>{micActive ? tx('Остановить проверку') : tx('Проверить микрофон')}</span>
            </button>
            <span className="font-mono text-xs text-zinc-500 tabular-nums">
              {tx('Уровень сигнала')}: {micLevel}%
            </span>
          </div>

          {micError && (
            <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
              {tx(micError)}
            </div>
          )}

          <div className="h-5 w-full bg-zinc-100 dark:bg-[#101114] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 transition-all duration-75"
              style={{ width: `${micLevel}%` }}
            />
          </div>
        </div>
      )}

      {tab === 'cam' && (
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleCam}
                className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white rounded-xl transition-colors ${
                  camActive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]'
                }`}
              >
                {camActive ? <Square className="w-3.5 h-3.5 fill-current" /> : <Camera className="w-4 h-4" />}
                <span>{camActive ? tx('Выключить камеру') : tx('Включить камеру')}</span>
              </button>
              {camActive && (
                <button
                  type="button"
                  onClick={takeSnapshot}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tx('Сделать снимок')}</span>
                </button>
              )}
            </div>
            {camRes && <span className="font-mono text-xs text-zinc-500 tabular-nums">{camRes}</span>}
          </div>

          {camError && (
            <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
              {tx(camError)}
            </div>
          )}

          <div className="rounded-xl overflow-hidden bg-zinc-950 min-h-[260px] flex items-center justify-center border border-zinc-800">
            {camActive ? (
              <video
                ref={camVideoRef}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={(e) =>
                  setCamRes(`${e.currentTarget.videoWidth}×${e.currentTarget.videoHeight}`)
                }
                className="w-full max-h-[380px] object-contain -scale-x-100"
              />
            ) : (
              <p className="text-xs text-zinc-500">{tx('Нажмите «Включить камеру» для проверки изображения')}</p>
            )}
          </div>
        </div>
      )}

      {tab === 'keyboard' && (
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] p-5 space-y-5">
          <div className="p-8 rounded-xl bg-zinc-50 dark:bg-[#101114] border border-zinc-200 dark:border-zinc-800 text-center space-y-2">
            {lastKey ? (
              <>
                <p className="font-display text-3xl font-extrabold text-[#1D4ED8] dark:text-[#60A5FA]">{lastKey.key}</p>
                <p className="font-mono text-xs text-zinc-500">
                  code: {lastKey.code}
                  {lastKey.modifiers.length > 0 ? ` · ${lastKey.modifiers.join(' + ')}` : ''}
                </p>
              </>
            ) : (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {tx('Нажмите любую клавишу на клавиатуре для проверки отклика...')}
              </p>
            )}
          </div>

          {testedCodes.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>{tx('Нажатые клавиши')} ({testedCodes.length})</span>
                <button
                  type="button"
                  onClick={() => {
                    setLastKey(null);
                    setTestedCodes([]);
                  }}
                  className="hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  {tx('Очистить')}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {testedCodes.map((code) => (
                  <span
                    key={code}
                    className="px-2 py-1 text-[11px] font-mono bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md text-zinc-700 dark:text-zinc-300"
                  >
                    {code}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {fullscreenColorIdx !== null && (
        <div
          onClick={() =>
            setFullscreenColorIdx((i) => (i === null ? 0 : (i + 1) % SCREEN_COLORS.length))
          }
          style={{ backgroundColor: SCREEN_COLORS[fullscreenColorIdx].hex }}
          className="fixed inset-0 z-[100] cursor-pointer flex items-end justify-center pb-8"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFullscreenColorIdx(null);
            }}
            className="px-4 py-2 text-xs font-semibold bg-black/65 text-white rounded-xl backdrop-blur-xs"
          >
            {tx(SCREEN_COLORS[fullscreenColorIdx].name)} · Esc
          </button>
        </div>
      )}
    </div>
  );
};
