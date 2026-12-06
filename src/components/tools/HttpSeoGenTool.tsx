import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { CopyButton } from '../CopyButton';
import { downloadBlob } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type ToolTab = 'http' | 'ua' | 'seo';
type SeoSubTab = 'robots' | 'sitemap' | 'og';

const HTTP_CODES: { code: number; title: string; group: string; descRu: string }[] = [
  { code: 200, title: 'OK', group: '2xx', descRu: 'Успешный запрос' },
  { code: 201, title: 'Created', group: '2xx', descRu: 'Ресурс успешно создан' },
  { code: 204, title: 'No Content', group: '2xx', descRu: 'Успешно, тело ответа пустое' },
  { code: 301, title: 'Moved Permanently', group: '3xx', descRu: 'Постоянный редирект на новый URL' },
  { code: 302, title: 'Found', group: '3xx', descRu: 'Временный редирект' },
  { code: 304, title: 'Not Modified', group: '3xx', descRu: 'Данные в кэше браузера актуальны' },
  { code: 400, title: 'Bad Request', group: '4xx', descRu: 'Ошибка синтаксиса или параметров запроса' },
  { code: 401, title: 'Unauthorized', group: '4xx', descRu: 'Требуется авторизация / токен' },
  { code: 403, title: 'Forbidden', group: '4xx', descRu: 'Доступ к ресурсу запрещён' },
  { code: 404, title: 'Not Found', group: '4xx', descRu: 'Страница или ресурс не найдены' },
  { code: 409, title: 'Conflict', group: '4xx', descRu: 'Конфликт состояния или дубликат записи' },
  { code: 413, title: 'Payload Too Large', group: '4xx', descRu: 'Размер файла превышает лимит сервера' },
  { code: 422, title: 'Unprocessable Entity', group: '4xx', descRu: 'Ошибка валидации полей данных' },
  { code: 429, title: 'Too Many Requests', group: '4xx', descRu: 'Превышен лимит запросов (Rate Limit)' },
  { code: 500, title: 'Internal Server Error', group: '5xx', descRu: 'Внутренняя ошибка сервера' },
  { code: 502, title: 'Bad Gateway', group: '5xx', descRu: 'Некорректный ответ от апстрим-сервера' },
  { code: 503, title: 'Service Unavailable', group: '5xx', descRu: 'Сервер перегружен или на обслуживании' },
  { code: 504, title: 'Gateway Timeout', group: '5xx', descRu: 'Таймаут ожидания ответа от бэкенда' },
];

const MIME_LIST: { ext: string; mime: string }[] = [
  { ext: '.json', mime: 'application/json' },
  { ext: '.pdf', mime: 'application/pdf' },
  { ext: '.html', mime: 'text/html; charset=utf-8' },
  { ext: '.css', mime: 'text/css' },
  { ext: '.js', mime: 'application/javascript' },
  { ext: '.svg', mime: 'image/svg+xml' },
  { ext: '.png', mime: 'image/png' },
  { ext: '.webp', mime: 'image/webp' },
  { ext: '.mp4', mime: 'video/mp4' },
  { ext: '.webm', mime: 'video/webm' },
  { ext: '.wav', mime: 'audio/wav' },
  { ext: '.zip', mime: 'application/zip' },
  { ext: '.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  { ext: '.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  { ext: 'Form Data', mime: 'multipart/form-data' },
];

function parseUserAgent(ua: string) {
  let browser = 'Unknown';
  let os = 'Unknown';
  let engine = 'Unknown';
  let device = 'Desktop';

  if (/bot|crawler|spider|slurp|googlebot/i.test(ua)) device = 'Bot / Crawler';
  else if (/iPad|Tablet/i.test(ua)) device = 'Tablet';
  else if (/Mobile|Android|iPhone|iPod/i.test(ua)) device = 'Mobile';

  if (/Windows NT 10\.0/i.test(ua)) os = 'Windows 10/11';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X ([\d_]+)/i.test(ua)) os = `macOS ${ua.match(/Mac OS X ([\d_]+)/i)?.[1].replace(/_/g, '.')}`;
  else if (/Android ([\d.]+)/i.test(ua)) os = `Android ${ua.match(/Android ([\d.]+)/i)?.[1]}`;
  else if (/iPhone OS ([\d_]+)|CPU OS ([\d_]+)/i.test(ua)) {
    const m = ua.match(/(?:iPhone OS|CPU OS) ([\d_]+)/i);
    os = `iOS ${m?.[1]?.replace(/_/g, '.') || ''}`;
  } else if (/Linux/i.test(ua)) os = 'Linux';

  if (/Edg\/([\d.]+)/.test(ua)) browser = `Edge ${ua.match(/Edg\/([\d.]+)/)?.[1]}`;
  else if (/OPR\/([\d.]+)/.test(ua)) browser = `Opera ${ua.match(/OPR\/([\d.]+)/)?.[1]}`;
  else if (/YaBrowser\/([\d.]+)/.test(ua)) browser = `Yandex Browser ${ua.match(/YaBrowser\/([\d.]+)/)?.[1]}`;
  else if (/Chrome\/([\d.]+)/.test(ua)) browser = `Chrome ${ua.match(/Chrome\/([\d.]+)/)?.[1]}`;
  else if (/Firefox\/([\d.]+)/.test(ua)) browser = `Firefox ${ua.match(/Firefox\/([\d.]+)/)?.[1]}`;
  else if (/Version\/([\d.]+).*Safari/.test(ua)) browser = `Safari ${ua.match(/Version\/([\d.]+)/)?.[1]}`;

  if (/AppleWebKit/i.test(ua)) engine = /Chrome|Edg|OPR/.test(ua) ? 'Blink' : 'WebKit';
  else if (/Gecko\//i.test(ua)) engine = 'Gecko';

  return { browser, os, engine, device };
}

export const HttpSeoGenTool: React.FC = () => {
  const { tx } = useLang();
  const [tab, setTab] = useState<ToolTab>('http');
  const [search, setSearch] = useState('');

  // UA state
  const [uaInput, setUaInput] = useState(() => (typeof navigator !== 'undefined' ? navigator.userAgent : ''));

  // SEO state
  const [seoTab, setSeoTab] = useState<SeoSubTab>('robots');
  const [userAgentRule, setUserAgentRule] = useState('*');
  const [disallowPaths, setDisallowPaths] = useState('/admin\n/api/\n/tmp/');
  const [allowPaths, setAllowPaths] = useState('/');
  const [sitemapLink, setSitemapLink] = useState('https://example.com/sitemap.xml');

  const [sitemapUrls, setSitemapUrls] = useState(
    'https://example.com/\nhttps://example.com/tools\nhttps://example.com/about'
  );
  const [changefreq, setChangefreq] = useState('weekly');
  const [priority, setPriority] = useState('0.8');

  const [ogTitle, setOgTitle] = useState('Octopus — Local Browser Utilities');
  const [ogDesc, setOgDesc] = useState('Fast local file, image, video and developer tools in your browser.');
  const [ogUrl, setOgUrl] = useState('https://example.com/');
  const [ogImage, setOgImage] = useState('https://example.com/og-preview.png');

  const filteredCodes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return HTTP_CODES;
    return HTTP_CODES.filter(
      (c) => String(c.code).includes(q) || c.title.toLowerCase().includes(q) || c.descRu.toLowerCase().includes(q)
    );
  }, [search]);

  const filteredMimes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return MIME_LIST;
    return MIME_LIST.filter((m) => m.ext.toLowerCase().includes(q) || m.mime.toLowerCase().includes(q));
  }, [search]);

  const uaParsed = useMemo(() => parseUserAgent(uaInput), [uaInput]);

  const robotsOutput = useMemo(() => {
    const lines = [`User-agent: ${userAgentRule.trim() || '*'}`];
    allowPaths
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((p) => lines.push(`Allow: ${p}`));
    disallowPaths
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((p) => lines.push(`Disallow: ${p}`));
    if (sitemapLink.trim()) {
      lines.push('');
      lines.push(`Sitemap: ${sitemapLink.trim()}`);
    }
    return lines.join('\n');
  }, [userAgentRule, allowPaths, disallowPaths, sitemapLink]);

  const sitemapOutput = useMemo(() => {
    const urls = sitemapUrls
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const today = new Date().toISOString().slice(0, 10);
    const body = urls
      .map(
        (u) =>
          `  <url>\n    <loc>${u}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
      )
      .join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`;
  }, [sitemapUrls, changefreq, priority]);

  const ogOutput = useMemo(() => {
    return [
      `<title>${ogTitle}</title>`,
      `<meta name="description" content="${ogDesc}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:url" content="${ogUrl}" />`,
      `<meta property="og:title" content="${ogTitle}" />`,
      `<meta property="og:description" content="${ogDesc}" />`,
      `<meta property="og:image" content="${ogImage}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${ogTitle}" />`,
      `<meta name="twitter:description" content="${ogDesc}" />`,
      `<meta name="twitter:image" content="${ogImage}" />`,
    ].join('\n');
  }, [ogTitle, ogDesc, ogUrl, ogImage]);

  return (
    <div className="space-y-5">
      <div className="inline-flex flex-wrap rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-1">
        {(
          [
            ['http', tx('HTTP коды и MIME')],
            ['ua', tx('Анализатор User-Agent')],
            ['seo', 'robots.txt / sitemap / OG'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              tab === id
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'http' && (
        <div className="space-y-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tx('Поиск по коду (404, 502), статусу или MIME (json, pdf)...')}
            className="w-full rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-2.5">
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{tx('Коды состояния HTTP')}</p>
              <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                {filteredCodes.map((c) => (
                  <div
                    key={c.code}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-blue-600 dark:text-blue-400 mr-2">{c.code}</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">{c.title}</span>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{tx(c.descRu)}</p>
                    </div>
                    <CopyButton text={`${c.code} ${c.title}`} />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-2.5">
              <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{tx('Популярные MIME-типы')}</p>
              <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                {filteredMimes.map((m) => (
                  <div
                    key={m.ext}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100 mr-2">{m.ext}</span>
                      <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 break-all">{m.mime}</span>
                    </div>
                    <CopyButton text={m.mime} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'ua' && (
        <div className="space-y-4">
          <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">{tx('Строка User-Agent')}</span>
              <button
                type="button"
                onClick={() => setUaInput(navigator.userAgent)}
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                {tx('Мой браузер')}
              </button>
            </div>
            <textarea
              value={uaInput}
              onChange={(e) => setUaInput(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: tx('Браузер'), value: uaParsed.browser },
              { label: tx('Система (OS)'), value: uaParsed.os },
              { label: tx('Движок'), value: uaParsed.engine },
              { label: tx('Устройство'), value: uaParsed.device },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-3.5"
              >
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{item.label}</p>
                <p className="text-sm font-mono font-medium text-zinc-900 dark:text-zinc-100 mt-1 break-words">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'seo' && (
        <div className="space-y-4">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-0.5 text-xs">
            {(
              [
                ['robots', 'robots.txt'],
                ['sitemap', 'sitemap.xml'],
                ['og', 'OpenGraph'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSeoTab(id)}
                className={`px-3 py-1 rounded-md font-mono font-medium transition-colors ${
                  seoTab === id
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {seoTab === 'robots' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3 text-xs">
                <div>
                  <label className="block text-zinc-500 mb-1">User-agent</label>
                  <input
                    type="text"
                    value={userAgentRule}
                    onChange={(e) => setUserAgentRule(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Allow ({tx('по одному в строке')})</label>
                  <textarea
                    rows={2}
                    value={allowPaths}
                    onChange={(e) => setAllowPaths(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Disallow ({tx('по одному в строке')})</label>
                  <textarea
                    rows={3}
                    value={disallowPaths}
                    onChange={(e) => setDisallowPaths(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Sitemap URL</label>
                  <input
                    type="text"
                    value={sitemapLink}
                    onChange={(e) => setSitemapLink(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 font-mono"
                  />
                </div>
              </div>

              <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-medium">robots.txt</span>
                  <div className="flex gap-2">
                    <CopyButton text={robotsOutput} />
                    <button
                      type="button"
                      onClick={() => downloadBlob(new Blob([robotsOutput], { type: 'text/plain' }), 'robots.txt')}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {tx('Скачать')}
                    </button>
                  </div>
                </div>
                <pre className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs font-mono whitespace-pre-wrap">
                  {robotsOutput}
                </pre>
              </div>
            </div>
          )}

          {seoTab === 'sitemap' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3 text-xs">
                <div>
                  <label className="block text-zinc-500 mb-1">{tx('Список URL (по одному на строке)')}</label>
                  <textarea
                    rows={6}
                    value={sitemapUrls}
                    onChange={(e) => setSitemapUrls(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-500 mb-1">changefreq</label>
                    <select
                      value={changefreq}
                      onChange={(e) => setChangefreq(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
                    >
                      <option value="daily">daily</option>
                      <option value="weekly">weekly</option>
                      <option value="monthly">monthly</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-zinc-500 mb-1">priority</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
                    >
                      <option value="1.0">1.0</option>
                      <option value="0.8">0.8</option>
                      <option value="0.5">0.5</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-medium">sitemap.xml</span>
                  <div className="flex gap-2">
                    <CopyButton text={sitemapOutput} />
                    <button
                      type="button"
                      onClick={() => downloadBlob(new Blob([sitemapOutput], { type: 'application/xml' }), 'sitemap.xml')}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {tx('Скачать')}
                    </button>
                  </div>
                </div>
                <pre className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs font-mono overflow-x-auto max-h-[280px]">
                  {sitemapOutput}
                </pre>
              </div>
            </div>
          )}

          {seoTab === 'og' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-3 text-xs">
                <div>
                  <label className="block text-zinc-500 mb-1">{tx('Заголовок (og:title)')}</label>
                  <input
                    type="text"
                    value={ogTitle}
                    onChange={(e) => setOgTitle(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">{tx('Описание (og:description)')}</label>
                  <textarea
                    rows={2}
                    value={ogDesc}
                    onChange={(e) => setOgDesc(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">URL (og:url)</label>
                  <input
                    type="text"
                    value={ogUrl}
                    onChange={(e) => setOgUrl(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">{tx('Картинка превью (og:image)')}</label>
                  <input
                    type="text"
                    value={ogImage}
                    onChange={(e) => setOgImage(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-1.5 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-2">
                  <p className="text-[11px] text-zinc-400 font-mono">{ogUrl}</p>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{ogTitle || 'Title'}</p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">{ogDesc}</p>
                </div>

                <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">HTML Meta Tags</span>
                    <CopyButton text={ogOutput} />
                  </div>
                  <pre className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 text-[11px] font-mono overflow-x-auto max-h-[220px]">
                    {ogOutput}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
