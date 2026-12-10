import {
  CATEGORY_LABELS,
  getToolFormats,
  getToolText,
  ToolCategory,
  ToolDefinition,
  ToolId,
  TOOLS,
} from '../types/tools.ts';
import { isSupportedLang, Lang, SUPPORTED_LANGS, T } from './i18n.ts';
import { SEO_TOOL_ALIASES } from './seoRoutes.ts';

export const DEFAULT_APP_URL = 'https://osminog.vercel.app';

export const CATEGORY_SET = new Set<string>([
  'images',
  'video',
  'audio',
  'pdf',
  'office',
  'business',
  'text',
  'security',
  'dev',
  'design',
]);

const TOOL_MAP = new Map<string, ToolDefinition>(TOOLS.map((t) => [t.id, t]));
const ALIAS_MAP = new Map(SEO_TOOL_ALIASES.map((a) => [a.path, a]));

const OG_LOCALE_MAP: Record<Lang, string> = {
  en: 'en_US',
  ru: 'ru_RU',
  ja: 'ja_JP',
  ko: 'ko_KR',
  ar: 'ar_SA',
  zh: 'zh_CN',
  fr: 'fr_FR',
};

const TOOL_FAQ_COPY: Record<
  Lang,
  {
    qPrivacy: (title: string) => string;
    aPrivacy: (title: string) => string;
    qFree: (title: string) => string;
    aFree: (title: string) => string;
  }
> = {
  en: {
    qPrivacy: (title) => `Are my files uploaded to a server when using ${title}?`,
    aPrivacy: (title) =>
      `No. ${title} runs 100% locally inside your browser. Your documents, images, and data never leave your device.`,
    qFree: (title) => `Is ${title} on InTab free without registration?`,
    aFree: () =>
      'Yes. All 100 InTab tools are completely free forever with no sign-ups, watermarks, or daily usage limits.',
  },
  ru: {
    qPrivacy: (title) => `Передаются ли файлы на сервер при работе с «${title}»?`,
    aPrivacy: (title) =>
      `Нет. Инструмент «${title}» работает на 100% локально в вашем браузере — документы и изображения не покидают ваше устройство.`,
    qFree: (title) => `Бесплатен ли «${title}» в InTab и нужна ли регистрация?`,
    aFree: () =>
      'Да, все 100 инструментов InTab полностью бесплатны без регистрации, подписок, лимитов и водяных знаков.',
  },
  ja: {
    qPrivacy: (title) => `${title}を使うとき、ファイルはサーバーに送信されますか？`,
    aPrivacy: (title) =>
      `いいえ。${title}はブラウザ内で100%ローカル処理されるため、ファイルや画像が外部サーバーに送信されることはありません。`,
    qFree: (title) => `InTabの${title}は登録不要・無料で使えますか？`,
    aFree: () =>
      'はい。InTabの全100ツールは会員登録不要・透かしなし・完全無料でご利用いただけます。',
  },
  ko: {
    qPrivacy: (title) => `${title} 사용 시 파일이 서버로 업로드되나요?`,
    aPrivacy: (title) =>
      `아니요. ${title}은(는) 브라우저 내에서 100% 로컬로 작동하며 문서와 이미지가 기기 외부로 전송되지 않습니다.`,
    qFree: (title) => `InTab의 ${title}은(는) 회원가입 없이 무료인가요?`,
    aFree: () =>
      '네. InTab의 100가지 도구는 모두 회원가입, 워터마크, 사용 제한 없이 영구 무료로 제공됩니다.',
  },
  ar: {
    qPrivacy: (title) => `هل يتم رفع ملفاتي إلى الخادم عند استخدام ${title}؟`,
    aPrivacy: (title) =>
      `لا. تعمل أداة ${title} محلياً بنسبة 100% داخل متصفحك، ولا تغادر ملفاتك أو صورك جهازك أبداً.`,
    qFree: (title) => `هل أداة ${title} في InTab مجانية وبدون تسجيل؟`,
    aFree: () =>
      'نعم، جميع أدوات InTab الـ 100 مجانية بالكامل للأبد بدون تسجيل أو علامات مائية أو قيود.',
  },
  zh: {
    qPrivacy: (title) => `使用「${title}」时文件会上传到服务器吗？`,
    aPrivacy: (title) =>
      `不会。「${title}」完全在您的浏览器本地运行，您的文档、照片与数据绝不会离开您的设备。`,
    qFree: (title) => `InTab 的「${title}」是免费且免注册的吗？`,
    aFree: () =>
      '是的。InTab 的全部 100 款工具永久免费，无需注册、无水印且无使用次数限制。',
  },
  fr: {
    qPrivacy: (title) => `Mes fichiers sont-ils envoyés sur un serveur avec ${title} ?`,
    aPrivacy: (title) =>
      `Non. ${title} s'exécute à 100 % localement dans votre navigateur : vos documents et images ne quittent jamais votre appareil.`,
    qFree: (title) => `${title} sur InTab est-il gratuit et sans inscription ?`,
    aFree: () =>
      'Oui. Les 100 outils InTab sont entièrement gratuits, sans compte requis, sans filigrane ni limite cachée.',
  },
};

export type LegalPageKind = 'privacy' | 'terms';

export interface ResolvedRoute {
  toolId: ToolId | null;
  category: 'all' | ToolCategory;
  aliasPath: string | null;
  legalPage: LegalPageKind | null;
  isStats: boolean;
  urlLang: Lang | null;
  barePath: string;
  isNotFound: boolean;
}

export interface HreflangEntry {
  hreflang: string;
  href: string;
}

export interface ResolvedSeoMeta {
  lang: Lang;
  dir: 'ltr' | 'rtl';
  title: string;
  description: string;
  robots: string;
  canonicalUrl: string;
  ogLocale: string;
  hreflangLinks: HreflangEntry[];
  jsonLd: Record<string, unknown> | null;
  route: ResolvedRoute;
  heading: string;
  leadText: string;
  formatsText: string;
  categoryLabel: string;
}

export function normalizeBaseUrl(raw?: string): string {
  const value = (raw || DEFAULT_APP_URL).trim().replace(/\/+$/, '');
  return value || DEFAULT_APP_URL;
}

export function extractLangAndPath(pathname: string): { pathLang: Lang | null; barePath: string } {
  const clean = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!clean) {
    return { pathLang: null, barePath: '' };
  }
  const segments = clean.split('/').filter(Boolean);
  if (segments.length > 0 && isSupportedLang(segments[0])) {
    return {
      pathLang: segments[0],
      barePath: segments.slice(1).join('/'),
    };
  }
  return { pathLang: null, barePath: clean };
}

export function buildRouteUrl(baseUrl: string, bareSlug: string, lang: Lang | null = null): string {
  const root = normalizeBaseUrl(baseUrl);
  const slug = bareSlug.replace(/^\/+|\/+$/g, '');
  if (!lang || lang === 'en') {
    return slug ? `${root}/${slug}` : `${root}/`;
  }
  return slug ? `${root}/${lang}/${slug}` : `${root}/${lang}`;
}

export function buildHreflangLinks(baseUrl: string, bareSlug: string): HreflangEntry[] {
  const root = normalizeBaseUrl(baseUrl);
  const defaultHref = buildRouteUrl(root, bareSlug, 'en');
  return [
    { hreflang: 'x-default', href: defaultHref },
    { hreflang: 'en', href: defaultHref },
    ...SUPPORTED_LANGS.filter((l) => l !== 'en').map((l) => ({
      hreflang: l,
      href: buildRouteUrl(root, bareSlug, l),
    })),
  ];
}

export function resolveRouteFromLocation(pathname: string, search: string): ResolvedRoute {
  const { pathLang, barePath } = extractLangAndPath(pathname);

  if (barePath === 'stats') {
    return {
      toolId: null,
      category: 'all',
      aliasPath: null,
      legalPage: null,
      isStats: true,
      urlLang: pathLang,
      barePath,
      isNotFound: false,
    };
  }

  if (barePath === 'privacy' || barePath === 'privacy-policy') {
    return {
      toolId: null,
      category: 'all',
      aliasPath: null,
      legalPage: 'privacy',
      isStats: false,
      urlLang: pathLang,
      barePath: 'privacy',
      isNotFound: false,
    };
  }

  if (barePath === 'terms' || barePath === 'terms-of-use') {
    return {
      toolId: null,
      category: 'all',
      aliasPath: null,
      legalPage: 'terms',
      isStats: false,
      urlLang: pathLang,
      barePath: 'terms',
      isNotFound: false,
    };
  }

  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const queryTool = params.get('tool')?.toLowerCase();
  if (queryTool && TOOL_MAP.has(queryTool)) {
    return {
      toolId: queryTool as ToolId,
      category: 'all',
      aliasPath: null,
      legalPage: null,
      isStats: false,
      urlLang: pathLang,
      barePath: queryTool,
      isNotFound: false,
    };
  }

  if (!barePath) {
    const queryCat = params.get('category')?.toLowerCase();
    if (queryCat && CATEGORY_SET.has(queryCat)) {
      return {
        toolId: null,
        category: queryCat as ToolCategory,
        aliasPath: null,
        legalPage: null,
        isStats: false,
        urlLang: pathLang,
        barePath: `category/${queryCat}`,
        isNotFound: false,
      };
    }
    return {
      toolId: null,
      category: 'all',
      aliasPath: null,
      legalPage: null,
      isStats: false,
      urlLang: pathLang,
      barePath: '',
      isNotFound: false,
    };
  }

  if (barePath.startsWith('category/')) {
    const cat = barePath.slice('category/'.length);
    if (CATEGORY_SET.has(cat)) {
      return {
        toolId: null,
        category: cat as ToolCategory,
        aliasPath: null,
        legalPage: null,
        isStats: false,
        urlLang: pathLang,
        barePath: `category/${cat}`,
        isNotFound: false,
      };
    }
  }

  if (CATEGORY_SET.has(barePath)) {
    return {
      toolId: null,
      category: barePath as ToolCategory,
      aliasPath: null,
      legalPage: null,
      isStats: false,
      urlLang: pathLang,
      barePath: `category/${barePath}`,
      isNotFound: false,
    };
  }

  const alias = ALIAS_MAP.get(barePath);
  if (alias && TOOL_MAP.has(alias.toolId)) {
    return {
      toolId: alias.toolId as ToolId,
      category: 'all',
      aliasPath: alias.path,
      legalPage: null,
      isStats: false,
      urlLang: pathLang,
      barePath: alias.path,
      isNotFound: false,
    };
  }

  const cleanToolSlug = barePath.startsWith('tools/') ? barePath.slice('tools/'.length) : barePath;
  if (TOOL_MAP.has(cleanToolSlug)) {
    return {
      toolId: cleanToolSlug as ToolId,
      category: 'all',
      aliasPath: null,
      legalPage: null,
      isStats: false,
      urlLang: pathLang,
      barePath: cleanToolSlug,
      isNotFound: false,
    };
  }

  return {
    toolId: null,
    category: 'all',
    aliasPath: null,
    legalPage: null,
    isStats: false,
    urlLang: pathLang,
    barePath,
    isNotFound: true,
  };
}

function clampMetaDescription(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 165) return clean;
  const sliced = clean.slice(0, 162);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 110 ? sliced.slice(0, lastSpace) : sliced).trim()}...`;
}

export function resolvePageSeoMeta({
  pathname,
  search = '',
  baseUrl = DEFAULT_APP_URL,
  langOverride,
}: {
  pathname: string;
  search?: string;
  baseUrl?: string;
  langOverride?: Lang;
}): ResolvedSeoMeta {
  const root = normalizeBaseUrl(baseUrl);
  const route = resolveRouteFromLocation(pathname, search);

  let lang: Lang = 'en';
  if (langOverride && isSupportedLang(langOverride)) {
    lang = langOverride;
  } else if (route.urlLang) {
    lang = route.urlLang;
  } else {
    const queryLang = new URLSearchParams(search.startsWith('?') ? search : `?${search}`)
      .get('lang')
      ?.toLowerCase();
    if (isSupportedLang(queryLang)) {
      lang = queryLang;
    }
  }

  const dir: 'ltr' | 'rtl' = lang === 'ar' ? 'rtl' : 'ltr';
  const ogLocale = OG_LOCALE_MAP[lang] || 'en_US';
  const dict = T[lang] || T.en;

  if (route.isStats) {
    return {
      lang,
      dir,
      title: `${dict.brand || 'InTab'} — Stats`,
      description: '',
      robots: 'noindex, nofollow',
      canonicalUrl: buildRouteUrl(root, 'stats', null),
      ogLocale,
      hreflangLinks: [],
      jsonLd: null,
      route,
      heading: 'InTab Stats',
      leadText: '',
      formatsText: '',
      categoryLabel: 'Stats',
    };
  }

  const canonicalLang = route.urlLang && route.urlLang !== 'en' ? route.urlLang : null;

  if (route.legalPage) {
    const isPrivacy = route.legalPage === 'privacy';
    const label = isPrivacy
      ? dict.privacyPolicy || 'Privacy Policy'
      : dict.termsOfUse || 'Terms of Use';
    const title = `${label} — InTab`;
    const description = isPrivacy
      ? dict.privacyMetaDesc ||
        'Learn how InTab processes files 100% locally in your browser with zero uploads, minimal anonymous analytics, and local preferences.'
      : dict.termsMetaDesc ||
        'Read InTab Terms of Use covering free local browser tools, user content responsibility, no warranty, and voluntary donations.';
    const slug = isPrivacy ? 'privacy' : 'terms';
    const canonicalUrl = buildRouteUrl(root, slug, canonicalLang);
    const hreflangLinks = buildHreflangLinks(root, slug);

    return {
      lang,
      dir,
      title,
      description: clampMetaDescription(description),
      robots: 'index, follow',
      canonicalUrl,
      ogLocale,
      hreflangLinks,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: title,
            inLanguage: lang,
            url: canonicalUrl,
            description: clampMetaDescription(description),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'InTab',
                item: buildRouteUrl(root, '', canonicalLang),
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: label,
                item: canonicalUrl,
              },
            ],
          },
        ],
      },
      route,
      heading: label,
      leadText: clampMetaDescription(description),
      formatsText: 'InTab',
      categoryLabel: label,
    };
  }

  if (route.toolId) {
    const tool = TOOL_MAP.get(route.toolId)!;
    const localized = getToolText(tool, lang);
    const alias = route.aliasPath ? ALIAS_MAP.get(route.aliasPath) : undefined;
    const canonicalSlug = alias ? alias.path : tool.id;
    const canonicalUrl = buildRouteUrl(root, canonicalSlug, canonicalLang);
    const hreflangLinks = buildHreflangLinks(root, canonicalSlug);

    let title = '';
    let description = '';

    if (alias && alias.toolId === tool.id && (lang === 'en' || lang === 'ru')) {
      title = lang === 'en' ? alias.enTitle : alias.title;
      description = lang === 'en' ? alias.enDescription : alias.description;
    } else {
      const freeSuffix = dict.seoToolFreeSuffix || 'Online Free';
      title = `${localized.title} — ${freeSuffix} | InTab`;
      description = clampMetaDescription(`${localized.description} ${dict.footerNotice || ''}`);
    }

    const faqCopy = TOOL_FAQ_COPY[lang] || TOOL_FAQ_COPY.en;
    const homeLabel = 'InTab';
    const catUrl = buildRouteUrl(root, `category/${tool.category}`, canonicalLang);

    const jsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebApplication',
          name: `${localized.title} — InTab`,
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'All',
          inLanguage: lang,
          browserRequirements: 'Requires JavaScript. Modern HTML5 browser.',
          url: canonicalUrl,
          description,
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: lang === 'ru' ? 'RUB' : 'USD',
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: homeLabel,
              item: buildRouteUrl(root, '', canonicalLang),
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: localized.categoryLabel,
              item: catUrl,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: localized.title,
              item: canonicalUrl,
            },
          ],
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: faqCopy.qPrivacy(localized.title),
              acceptedAnswer: {
                '@type': 'Answer',
                text: faqCopy.aPrivacy(localized.title),
              },
            },
            {
              '@type': 'Question',
              name: faqCopy.qFree(localized.title),
              acceptedAnswer: {
                '@type': 'Answer',
                text: faqCopy.aFree(localized.title),
              },
            },
          ],
        },
      ],
    };

    return {
      lang,
      dir,
      title,
      description,
      robots: 'index, follow',
      canonicalUrl,
      ogLocale,
      hreflangLinks,
      jsonLd,
      route,
      heading: localized.title,
      leadText: localized.description,
      formatsText: getToolFormats(tool, lang),
      categoryLabel: localized.categoryLabel,
    };
  }

  if (route.category !== 'all') {
    const cat = route.category;
    const catLabel = dict[cat] || CATEGORY_LABELS[cat];
    const catTitleSuffix = dict.seoCatTitleSuffix || 'Free Online Tools';
    const catDescSuffix = dict.seoCatDescSuffix || '';
    const title = `${catLabel} — ${catTitleSuffix} | InTab`;
    const description = clampMetaDescription(`${catLabel}: ${catDescSuffix}`);
    const canonicalSlug = `category/${cat}`;
    const canonicalUrl = buildRouteUrl(root, canonicalSlug, canonicalLang);
    const hreflangLinks = buildHreflangLinks(root, canonicalSlug);

    const jsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: `${catLabel} — InTab`,
          inLanguage: lang,
          url: canonicalUrl,
          description,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'InTab',
              item: buildRouteUrl(root, '', canonicalLang),
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: catLabel,
              item: canonicalUrl,
            },
          ],
        },
      ],
    };

    return {
      lang,
      dir,
      title,
      description,
      robots: 'index, follow',
      canonicalUrl,
      ogLocale,
      hreflangLinks,
      jsonLd,
      route,
      heading: catLabel,
      leadText: description,
      formatsText: `${TOOLS.filter((t) => t.category === cat).length} ${dict.toolsCount || 'tools'}`,
      categoryLabel: catLabel,
    };
  }

  const canonicalUrl = buildRouteUrl(root, '', canonicalLang);
  const hreflangLinks = route.isNotFound ? [] : buildHreflangLinks(root, '');
  const title =
    lang === 'en'
      ? `InTab — ${TOOLS.length} Free Browser Tools for PDF, Word, Photo & Code`
      : lang === 'ru'
        ? `InTab — ${TOOLS.length} бесплатных онлайн-инструментов для PDF, Word, фото и кода`
        : `${dict.brand || 'InTab'} — ${TOOLS.length} ${dict.toolsCount || 'tools'} | ${dict.free || 'Free'}`;
  const description = clampMetaDescription(dict.heroDesc || '');

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'InTab',
        inLanguage: lang,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        url: canonicalUrl,
        description,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: lang === 'ru' ? 'RUB' : 'USD',
        },
      },
      {
        '@type': 'WebSite',
        name: 'InTab',
        url: root,
        inLanguage: lang,
      },
    ],
  };

  return {
    lang,
    dir,
    title,
    description,
    robots: route.isNotFound ? 'noindex, follow' : 'index, follow',
    canonicalUrl,
    ogLocale,
    hreflangLinks,
    jsonLd,
    route,
    heading: dict.heroTitle || 'InTab',
    leadText: description,
    formatsText: `${TOOLS.length} ${dict.toolsCount || 'tools'}`,
    categoryLabel: dict.all || 'All',
  };
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildSsrBodySnippet(meta: ResolvedSeoMeta): string {
  const safeHeading = escapeHtml(meta.heading);
  const safeLead = escapeHtml(meta.leadText);
  const safeCategory = escapeHtml(meta.categoryLabel);
  const safeFormats = escapeHtml(meta.formatsText);

  return `<main data-ssr-seo="true" style="max-width:760px;margin:48px auto;padding:0 24px;font-family:system-ui,-apple-system,sans-serif;line-height:1.5">
<p style="font-size:12px;opacity:.65;margin:0 0 8px">InTab · ${safeCategory}${safeFormats ? ` · ${safeFormats}` : ''}</p>
<h1 style="font-size:28px;font-weight:700;margin:0 0 12px">${safeHeading}</h1>
${safeLead ? `<p style="font-size:15px;opacity:.82;margin:0 0 20px">${safeLead}</p>` : ''}
</main>`;
}

export function injectSeoIntoHtml(
  templateHtml: string,
  meta: ResolvedSeoMeta,
  options: { includeRootFallback?: boolean } = {}
): string {
  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeUrl = escapeHtml(meta.canonicalUrl);
  const safeRobots = escapeHtml(meta.robots);
  const safeLocale = escapeHtml(meta.ogLocale);

  const hreflangTags = meta.hreflangLinks
    .map(
      (entry) =>
        `<link rel="alternate" hreflang="${escapeHtml(entry.hreflang)}" href="${escapeHtml(entry.href)}" />`
    )
    .join('\n    ');

  const safeLd = meta.jsonLd
    ? JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')
    : '';

  let html = templateHtml.replace(
    /<html\b[^>]*>/i,
    `<html lang="${escapeHtml(meta.lang)}" dir="${escapeHtml(meta.dir)}" prefix="og: https://ogp.me/ns#">`
  );

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);

  if (/<meta\s+name="description"[^>]*>/i.test(html)) {
    html = html.replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${safeDesc}" />`
    );
  }
  if (/<meta\s+name="robots"[^>]*>/i.test(html)) {
    html = html.replace(
      /<meta\s+name="robots"[\s\S]*?\/>/i,
      `<meta name="robots" content="${safeRobots}" />`
    );
  }
  if (/<link\s+rel="canonical"[^>]*>/i.test(html)) {
    html = html.replace(
      /<link\s+rel="canonical"[\s\S]*?\/>/i,
      `<link rel="canonical" href="${safeUrl}" />`
    );
  }

  // Replace or inject hreflang alternate block
  html = html.replace(/\s*<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/?>/gi, '');
  if (hreflangTags) {
    html = html.replace(
      /(<link\s+rel="canonical"[^>]*\/?>)/i,
      `$1\n    ${hreflangTags}`
    );
  }

  html = html
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    );

  // Upsert og:url, og:locale, og:image, and twitter:image cleanly
  html = html.replace(/\s*<meta\s+property="og:url"[^>]*\/?>/gi, '');
  html = html.replace(/\s*<meta\s+property="og:locale"[^>]*\/?>/gi, '');
  html = html.replace(/\s*<meta\s+property="og:image"[^>]*\/?>/gi, '');
  html = html.replace(/\s*<meta\s+property="og:image:secure_url"[^>]*\/?>/gi, '');
  html = html.replace(/\s*<meta\s+property="og:image:type"[^>]*\/?>/gi, '');
  html = html.replace(/\s*<meta\s+property="og:image:width"[^>]*\/?>/gi, '');
  html = html.replace(/\s*<meta\s+property="og:image:height"[^>]*\/?>/gi, '');
  html = html.replace(/\s*<meta\s+property="og:image:alt"[^>]*\/?>/gi, '');
  html = html.replace(/\s*<meta\s+name="twitter:image"[^>]*\/?>/gi, '');
  html = html.replace(/\s*<meta\s+name="twitter:image:alt"[^>]*\/?>/gi, '');
  let ogImageUrl = `${DEFAULT_APP_URL}/og-banner.jpg`;
  try {
    const u = new URL(meta.canonicalUrl);
    const isPrivateHost =
      u.hostname === 'localhost' ||
      u.hostname === '127.0.0.1' ||
      u.hostname.startsWith('ais-dev-');
    if (!isPrivateHost && u.protocol === 'https:') {
      ogImageUrl = `${u.origin}/og-banner.jpg`;
    }
  } catch {
    ogImageUrl = `${DEFAULT_APP_URL}/og-banner.jpg`;
  }
  const safeImgAlt = escapeHtml(meta.title);
  html = html.replace(
    /(<meta\s+property="og:site_name"[^>]*\/?>)/i,
    `$1\n    <meta property="og:url" content="${safeUrl}" />\n    <meta property="og:locale" content="${safeLocale}" />\n    <meta property="og:image" content="${ogImageUrl}" />\n    <meta property="og:image:secure_url" content="${ogImageUrl}" />\n    <meta property="og:image:type" content="image/jpeg" />\n    <meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />\n    <meta property="og:image:alt" content="${safeImgAlt}" />\n    <meta name="twitter:image" content="${ogImageUrl}" />\n    <meta name="twitter:image:alt" content="${safeImgAlt}" />`
  );

  if (safeLd) {
    if (/<script id="intab-ld-json" type="application\/ld\+json">[\s\S]*?<\/script>/i.test(html)) {
      html = html.replace(
        /<script id="intab-ld-json" type="application\/ld\+json">[\s\S]*?<\/script>/i,
        `<script id="intab-ld-json" type="application/ld+json">${safeLd}</script>`
      );
    } else {
      html = html.replace(
        '</head>',
        `    <script id="intab-ld-json" type="application/ld+json">${safeLd}</script>\n  </head>`
      );
    }
  } else {
    html = html.replace(
      /<script id="intab-ld-json" type="application\/ld\+json">[\s\S]*?<\/script>/i,
      ''
    );
  }

  if (options.includeRootFallback && !meta.route.isStats && !meta.route.isNotFound) {
    html = html.replace('<div id="root"></div>', `<div id="root">${buildSsrBodySnippet(meta)}</div>`);
  }

  return html;
}

export function buildSitemapXml(baseUrl = DEFAULT_APP_URL): string {
  const root = normalizeBaseUrl(baseUrl);
  const categories = Object.keys(CATEGORY_LABELS).filter((k) => k !== 'all') as ToolCategory[];

  const slugDefs: { slug: string; priority: string; changefreq: string }[] = [
    { slug: '', priority: '1.0', changefreq: 'weekly' },
    ...SEO_TOOL_ALIASES.map((a) => ({ slug: a.path, priority: '0.95', changefreq: 'weekly' })),
    ...categories.map((c) => ({ slug: `category/${c}`, priority: '0.9', changefreq: 'weekly' })),
    ...TOOLS.map((t) => ({ slug: t.id, priority: '0.85', changefreq: 'monthly' })),
    { slug: 'privacy', priority: '0.4', changefreq: 'monthly' },
    { slug: 'terms', priority: '0.4', changefreq: 'monthly' },
  ];

  // Deduplicate slugs keeping highest-priority first appearance
  const seenSlugs = new Set<string>();
  const uniqueSlugs = slugDefs.filter((entry) => {
    if (seenSlugs.has(entry.slug)) return false;
    seenSlugs.add(entry.slug);
    return true;
  });

  const urlBlocks: string[] = [];

  for (const entry of uniqueSlugs) {
    const alternates = buildHreflangLinks(root, entry.slug)
      .map(
        (alt) =>
          `    <xhtml:link rel="alternate" hreflang="${escapeHtml(alt.hreflang)}" href="${escapeHtml(alt.href)}" />`
      )
      .join('\n');

    for (const lang of ['en', ...SUPPORTED_LANGS.filter((l) => l !== 'en')] as Lang[]) {
      const loc = buildRouteUrl(root, entry.slug, lang === 'en' ? null : lang);
      urlBlocks.push(
        `  <url>\n    <loc>${escapeHtml(loc)}</loc>\n${alternates}\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
      );
    }
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urlBlocks,
    '</urlset>',
  ].join('\n');
}
