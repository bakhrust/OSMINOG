import { CATEGORY_LABELS, getToolText, ToolCategory, ToolDefinition, ToolId, TOOLS } from '../types/tools';
import { SEO_TOOL_ALIASES } from './seoRoutes';
import { Lang, T } from './i18n';

const CATEGORY_SET = new Set<string>([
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
const TOOL_SET = new Set<string>(TOOLS.map((t) => t.id));

export function resolveRouteFromLocation(
  pathname: string,
  search: string
): { toolId: ToolId | null; category: 'all' | ToolCategory; aliasPath: string | null; isStats: boolean } {
  const cleanPath = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (cleanPath === 'stats') {
    return { toolId: null, category: 'all', aliasPath: null, isStats: true };
  }

  const params = new URLSearchParams(search);
  const queryTool = params.get('tool');
  if (queryTool && TOOL_SET.has(queryTool)) {
    return { toolId: queryTool as ToolId, category: 'all', aliasPath: null, isStats: false };
  }

  if (!cleanPath) {
    const queryCat = params.get('category');
    if (queryCat && CATEGORY_SET.has(queryCat)) {
      return { toolId: null, category: queryCat as ToolCategory, aliasPath: null, isStats: false };
    }
    return { toolId: null, category: 'all', aliasPath: null, isStats: false };
  }

  if (cleanPath.startsWith('category/')) {
    const cat = cleanPath.slice('category/'.length);
    if (CATEGORY_SET.has(cat)) {
      return { toolId: null, category: cat as ToolCategory, aliasPath: null, isStats: false };
    }
  }

  if (CATEGORY_SET.has(cleanPath)) {
    return { toolId: null, category: cleanPath as ToolCategory, aliasPath: null, isStats: false };
  }

  const alias = SEO_TOOL_ALIASES.find((a) => a.path === cleanPath);
  if (alias && TOOL_SET.has(alias.toolId)) {
    return { toolId: alias.toolId as ToolId, category: 'all', aliasPath: alias.path, isStats: false };
  }

  const cleanToolSlug = cleanPath.startsWith('tools/')
    ? cleanPath.slice('tools/'.length)
    : cleanPath;

  if (TOOL_SET.has(cleanToolSlug)) {
    return { toolId: cleanToolSlug as ToolId, category: 'all', aliasPath: null, isStats: false };
  }

  return { toolId: null, category: 'all', aliasPath: null, isStats: false };
}

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyPageSeo({
  activeDef,
  categoryFilter,
  lang,
  currentPath,
  isStats = false,
}: {
  activeDef: ToolDefinition | null;
  categoryFilter: 'all' | ToolCategory;
  lang: Lang;
  currentPath: string;
  isStats?: boolean;
}) {
  const origin = window.location.origin;
  const cleanCurrent = currentPath.replace(/^\/+|\/+$/g, '').toLowerCase();
  const alias = SEO_TOOL_ALIASES.find((a) => a.path === cleanCurrent);

  let title = '';
  let description = '';
  let canonicalUrl = `${origin}/`;
  let jsonLd: Record<string, unknown>;

  if (isStats) {
    title = `${T[lang]?.brand || 'Octopus'} — Stats`;
    description = '';
    canonicalUrl = `${origin}/stats`;
    upsertMeta('name', 'robots', 'noindex, nofollow');
    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertCanonical(canonicalUrl);
    return;
  }

  upsertMeta('name', 'robots', 'index, follow');

  if (activeDef) {
    const localized = getToolText(activeDef, lang);
    if (alias && alias.toolId === activeDef.id && lang === 'ru') {
      title = alias.title;
      description = alias.description;
      canonicalUrl = `${origin}/${alias.path}`;
    } else {
      const freeSuffix = T[lang]?.seoToolFreeSuffix || 'Online Free';
      title = `${localized.title} — ${freeSuffix} | Octopus`;
      description = `${localized.description} ${T[lang]?.footerNotice || ''}`;
      canonicalUrl = `${origin}/${activeDef.id}`;
    }

    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebApplication',
          name: `${localized.title} — Octopus`,
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'All',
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
              name: 'Octopus',
              item: `${origin}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: localized.categoryLabel,
              item: `${origin}/category/${activeDef.category}`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: localized.title,
              item: canonicalUrl,
            },
          ],
        },
      ],
    };
  } else if (categoryFilter !== 'all') {
    const catLabel = T[lang]?.[categoryFilter] || CATEGORY_LABELS[categoryFilter];
    const catTitleSuffix = T[lang]?.seoCatTitleSuffix || 'Free Online Tools';
    const catDescSuffix = T[lang]?.seoCatDescSuffix || '';
    title = `${catLabel} — ${catTitleSuffix} | Octopus`;
    description = `${catLabel}: ${catDescSuffix}`;
    canonicalUrl = `${origin}/category/${categoryFilter}`;

    jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${catLabel} — Octopus`,
      url: canonicalUrl,
      description,
    };
  } else {
    title =
      lang === 'ru'
        ? `Octopus — ${TOOLS.length} бесплатных онлайн-инструментов для PDF, Word, фото и кода`
        : `${T[lang]?.brand || 'Octopus'} — ${TOOLS.length} ${T[lang]?.toolsCount || 'tools'} | ${T[lang]?.free || 'Free'}`;
    description = T[lang]?.heroDesc || '';
    canonicalUrl = `${origin}/`;

    jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Octopus',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'All',
      url: canonicalUrl,
      description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: lang === 'ru' ? 'RUB' : 'USD',
      },
    };
  }

  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:site_name', 'Octopus');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertCanonical(canonicalUrl);

  let script = document.getElementById('octopus-ld-json') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'octopus-ld-json';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(jsonLd);
}
