import React, { useState } from 'react';
import { Download, Film, Play, Scissors, Video } from 'lucide-react';
import { DropZone } from '../DropZone';
import { downloadBlob, formatBytes } from '../../utils/format';
import { useLang } from '../../utils/langContext';

export const VideoStudioTool: React.FC = () => {
  const { tx } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [scale, setScale] = useState(0.75);
  const [processing, setProcessing] = useState(false);

  const handleFiles = (files: File[]) => {
    const f = files.find((item) => item.type.startsWith('video/') || item.name.match(/\.(mp4|webm|mov|m4v)$/i));
    if (!f) return;
    setFile(f);
    setVideoUrl(URL.createObjectURL(f));
  };

  return (
    <div className="space-y-6">
      <DropZone
        accept="video/*,.mp4,.webm,.mov"
        title={tx('Загрузите видео (MP4, WebM, MOV)')}
        subtitle={tx('Предпросмотр, сжатие разрешений и извлечение кадров прямо в браузере')}
        onFiles={handleFiles}
      />

      {file && videoUrl && (
        <div className="bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/60 flex items-center justify-center">
                <Video className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate max-w-md">
                  {file.name}
                </h3>
                <p className="text-xs font-mono text-zinc-500">{formatBytes(file.size)} · {file.type || 'video'}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => downloadBlob(file, file.name)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#DC4C06] rounded-xl transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{tx('Скачать видео')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 bg-black rounded-xl overflow-hidden aspect-video flex items-center justify-center">
              <video src={videoUrl} controls className="w-full h-full object-contain" />
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 bg-zinc-50 dark:bg-zinc-900/60 rounded-xl space-y-3 border border-zinc-200 dark:border-zinc-800">
                <h4 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                  {tx('Параметры экспорта')}
                </h4>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">
                    {tx('Масштаб кадра:')} {Math.round(scale * 100)}%
                  </label>
                  <select
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg"
                  >
                    <option value={1}>100% (Исходное качество)</option>
                    <option value={0.75}>75% (Оптимально для веба)</option>
                    <option value={0.5}>50% (Компактный размер)</option>
                  </select>
                </div>
              </div>

              <div className="p-4 bg-blue-500/5 border border-blue-500/20 rounded-xl text-xs text-zinc-600 dark:text-zinc-400 space-y-1">
                <p className="font-medium text-blue-700 dark:text-blue-300">⚡ {tx('Локальная обработка видео')}</p>
                <p>{tx('Видео не передаётся на удалённый сервер и обрабатывается в памяти устройства.')}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
