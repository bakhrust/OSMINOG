import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Eye, Globe, ImagePlus, RotateCcw } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type PreviewPlatform = 'telegram' | 'twitter' | 'facebook' | 'google';

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export const OgPreviewerTool: React.FC = () => {
  const { tx } = useLang();
  const [title, setTitle] = useState(() => tx('InTab — Бесплатные инструменты прямо в браузере'));
  const [description, setDescription] = useState(() =>
    tx('111 локальных инструментов для PDF, изображений, аудио, кода и конвертации без регистрации и загрузки на сервер.')
  );
  const [url, setUrl] = useState('https://osminog.vercel.app/pdf-merge');
  const [siteName, setSiteName] = useState('InTab');
  const [imageUrl, setImageUrl] = useState('/og-intab-v3.jpg');
  const [uploadedObjectUrl, setUploadedObjectUrl] = useState('');
  const [imgDims, setImgDims] = useState<{ w: number; h: number } | null>(null);
  const [twitterCard, setTwitterCard] = useState<'summary_large_image' | 'summary'>('summary_large_image');
  const [platform, setPlatform] = useState<PreviewPlatform>('telegram');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (uploadedObjectUrl) URL.revokeObjectURL(uploadedObjectUrl);
    };
  }, [uploadedObjectUrl]);

  const activeImage = uploadedObjectUrl || imageUrl;

  const domain = useMemo(() => {
    try {
      const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
      return parsed.hostname.replace(/^www\./, '');
    } catch {
      return 'osminog.vercel.app';
    }
  }, [url]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (uploadedObjectUrl) URL.revokeObjectURL(uploadedObjectUrl);
    const objUrl = URL.createObjectURL(f);
    setUploadedObjectUrl(objUrl);

    const img = new Image();
    img.onload = () => setImgDims({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = objUrl;
  };

  const resetImage = () => {
    if (uploadedObjectUrl) URL.revokeObjectURL(uploadedObjectUrl);
    setUploadedObjectUrl('');
    setImgDims(null);
    setImageUrl('/og-intab-v3.jpg');
  };

  const metaSnippet = useMemo(() => {
    const safeTitle = escapeAttr(title.trim());
    const safeDesc = escapeAttr(description.trim());
    const safeUrl = escapeAttr(url.trim());
    const safeSite = escapeAttr(siteName.trim());
    const rawImg = imageUrl.trim();
    const resolvedImg = rawImg.startsWith('/') ? `https://osminog.vercel.app${rawImg}` : rawImg;
    const safeImg = escapeAttr(
      uploadedObjectUrl ? 'https://osminog.vercel.app/og-intab-v3.jpg' : resolvedImg
    );

    return `<!-- Primary Meta Tags -->
<title>${safeTitle}</title>
<meta name="description" content="${safeDesc}" />

<!-- Open Graph / Facebook / Telegram -->
<meta property="og:type" content="website" />
<meta property="og:url" content="${safeUrl}" />
<meta property="og:site_name" content="${safeSite}" />
<meta property="og:title" content="${safeTitle}" />
<meta property="og:description" content="${safeDesc}" />
<meta property="og:image" content="${safeImg}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />

<!-- Twitter / X -->
<meta name="twitter:card" content="${twitterCard}" />
<meta name="twitter:url" content="${safeUrl}" />
<meta name="twitter:title" content="${safeTitle}" />
<meta name="twitter:description" content="${safeDesc}" />
<meta name="twitter:image" content="${safeImg}" />`;
  }, [title, description, url, siteName, imageUrl, uploadedObjectUrl, twitterCard]);

  const titleOk = title.trim().length >= 25 && title.trim().length <= 65;
  const descOk = description.trim().length >= 80 && description.trim().length <= 165;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Form Inputs */}
        <div className="lg:col-span-5 p-4 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718] space-y-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                og:title
              </label>
              <span
                className={`font-mono text-[11px] ${
                  titleOk ? 'text-[#4A6E16] dark:text-[#B8F25C]' : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {title.length} / 60
              </span>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                og:description
              </label>
              <span
                className={`font-mono text-[11px] ${
                  descOk ? 'text-[#4A6E16] dark:text-[#B8F25C]' : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {description.length} / 160
              </span>
            </div>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-2.5 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                og:site_name
              </label>
              <input
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="w-full h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                twitter:card
              </label>
              <select
                value={twitterCard}
                onChange={(e) => setTwitterCard(e.target.value as 'summary_large_image' | 'summary')}
                className="w-full h-9 px-2.5 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs"
              >
                <option value="summary_large_image">summary_large_image</option>
                <option value="summary">summary</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              og:url
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                og:image (1200×630)
              </label>
              {imgDims && (
                <span className="font-mono text-[11px] text-zinc-500">
                  {imgDims.w}×{imgDims.h}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={uploadedObjectUrl ? tx('Локальное изображение') : imageUrl}
                disabled={Boolean(uploadedObjectUrl)}
                onChange={(e) => setImageUrl(e.target.value)}
                className="flex-1 h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-mono disabled:opacity-60"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3 rounded-[10px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1F211F] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800 shrink-0"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{tx('Файл')}</span>
              </button>
              {uploadedObjectUrl && (
                <button
                  type="button"
                  onClick={resetImage}
                  title={tx('Сбросить')}
                  className="h-9 w-9 rounded-[10px] border border-zinc-200 dark:border-zinc-700 inline-flex items-center justify-center text-zinc-500 hover:text-zinc-900"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Visual Previews */}
        <div className="lg:col-span-7 p-4 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#161718] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C]" />
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {tx('Предпросмотр карточки')}
              </span>
            </div>

            <div className="inline-flex flex-wrap gap-1.5">
              {(['telegram', 'twitter', 'facebook', 'google'] as PreviewPlatform[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={`h-8 px-3 rounded-[9px] text-xs font-medium border transition-colors ${
                    platform === p
                      ? 'border-[#4A6E16] dark:border-[#B8F25C] bg-[#B8F25C]/15 text-zinc-900 dark:text-zinc-100'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {p === 'telegram'
                    ? 'Telegram'
                    : p === 'twitter'
                      ? 'X (Twitter)'
                      : p === 'facebook'
                        ? 'Facebook / LinkedIn'
                        : 'Google SERP'}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-[14px] bg-[#F2F3F5] dark:bg-[#0F1012] border border-zinc-200/80 dark:border-zinc-800 min-h-[300px] flex items-center justify-center">
            {platform === 'telegram' && (
              <div className="w-full max-w-[440px] rounded-[14px] bg-white dark:bg-[#182533] p-3 shadow-sm border border-zinc-200/70 dark:border-zinc-700/60">
                <p className="text-xs text-[#2481CC] dark:text-[#64B5F6] underline mb-2 truncate">{url}</p>
                <div className="border-s-[3px] border-[#2481CC] dark:border-[#64B5F6] ps-2.5 space-y-1">
                  <p className="text-[11px] font-semibold text-[#2481CC] dark:text-[#64B5F6]">
                    {siteName || domain}
                  </p>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 leading-snug line-clamp-2">
                    {title}
                  </p>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-300 leading-snug line-clamp-2">
                    {description}
                  </p>
                  {activeImage && (
                    <div className="pt-1">
                      <img
                        src={activeImage}
                        alt=""
                        className="w-full aspect-[1200/630] object-cover rounded-[8px] border border-zinc-200/50 dark:border-zinc-700/50"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {platform === 'twitter' && (
              twitterCard === 'summary_large_image' ? (
                <div className="w-full max-w-[460px] rounded-[16px] overflow-hidden border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-black">
                  {activeImage && (
                    <div className="relative aspect-[1200/630] bg-zinc-100 dark:bg-zinc-900">
                      <img src={activeImage} alt="" className="w-full h-full object-cover" />
                      <span className="absolute bottom-2.5 start-2.5 px-2 py-0.5 rounded bg-black/75 text-white text-[11px] font-medium max-w-[85%] truncate">
                        {title}
                      </span>
                    </div>
                  )}
                  <div className="px-3 py-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {domain}
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-[460px] rounded-[16px] overflow-hidden border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-black flex items-stretch">
                  {activeImage && (
                    <img src={activeImage} alt="" className="w-28 h-28 object-cover shrink-0 bg-zinc-100" />
                  )}
                  <div className="p-3 min-w-0 flex flex-col justify-center space-y-0.5">
                    <span className="text-[11px] text-zinc-500">{domain}</span>
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 line-clamp-1">{title}</p>
                    <p className="text-[11px] text-zinc-500 line-clamp-2">{description}</p>
                  </div>
                </div>
              )
            )}

            {platform === 'facebook' && (
              <div className="w-full max-w-[480px] border border-zinc-300 dark:border-zinc-700 bg-[#F0F2F5] dark:bg-[#242526] overflow-hidden">
                {activeImage && (
                  <img
                    src={activeImage}
                    alt=""
                    className="w-full aspect-[1200/630] object-cover border-b border-zinc-300/70 dark:border-zinc-700"
                  />
                )}
                <div className="p-3 space-y-1">
                  <p className="text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{domain}</p>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-snug line-clamp-1">{title}</p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 line-clamp-1">{description}</p>
                </div>
              </div>
            )}

            {platform === 'google' && (
              <div className="w-full max-w-[520px] rounded-[14px] bg-white dark:bg-[#1A1B1E] p-4 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                  <div className="w-6 h-6 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                    <Globe className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-900 dark:text-zinc-100 leading-none">{siteName || domain}</p>
                    <p className="text-[11px] text-zinc-500 truncate mt-0.5">{url}</p>
                  </div>
                </div>
                <p className="text-base font-medium text-[#1A0DAB] dark:text-[#8AB4F8] leading-snug line-clamp-1">
                  {title}
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed line-clamp-2">
                  {description}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Generated HTML snippet */}
      <div className="p-4 rounded-[18px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141518] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            {tx('Готовые HTML мета-теги')}
          </span>
          <div className="flex items-center gap-2">
            <CopyButton text={metaSnippet} label={tx('Копировать мета-теги')} />
            <button
              type="button"
              onClick={() => downloadText(metaSnippet, 'og-meta-tags.html', 'text/html')}
              className="h-8 px-3 rounded-[9px] border border-zinc-200 dark:border-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <Download className="w-3.5 h-3.5" />
              <span>.html</span>
            </button>
          </div>
        </div>
        <pre className="p-3 rounded-[12px] border border-zinc-200 dark:border-zinc-800 bg-[#F8F9FA] dark:bg-[#0F1012] font-mono text-[11px] leading-relaxed text-zinc-800 dark:text-zinc-200 overflow-x-auto">
          {metaSnippet}
        </pre>
      </div>
    </div>
  );
};
