import { ToolCategory, ToolDefinition } from '../types/tools';
import { Lang } from './i18n';
import {
  DEFAULT_APP_URL,
  HreflangEntry,
  resolvePageSeoMeta,
  resolveRouteFromLocation,
} from './seoMeta';

export { resolveRouteFromLocation };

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

function syncHreflangLinks(entries: HreflangEntry[]) {
  const existing = document.head.querySelectorAll('link[rel="alternate"][hreflang]');
  existing.forEach((node) => node.remove());

  for (const entry of entries) {
    const link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', entry.hreflang);
    link.setAttribute('href', entry.href);
    document.head.appendChild(link);
  }
}

export function applyPageSeo({
  activeDef,
  categoryFilter,
  lang,
  currentPath,
  isStats = false,
  legalPage = null,
}: {
  activeDef: ToolDefinition | null;
  categoryFilter: 'all' | ToolCategory;
  lang: Lang;
  currentPath: string;
  isStats?: boolean;
  legalPage?: 'privacy' | 'terms' | null;
}) {
  const origin = window.location.origin;

  // Preserve path prefix language if present, otherwise resolve based on active route & currentPath
  let targetPath = currentPath || '/';
  if (isStats) {
    targetPath = '/stats';
  } else if (legalPage && !targetPath.endsWith(`/${legalPage}`) && targetPath !== `/${legalPage}`) {
    targetPath = `/${legalPage}`;
  } else if (!legalPage && !activeDef && categoryFilter !== 'all' && !targetPath.includes('category/')) {
    targetPath = `/category/${categoryFilter}`;
  }

  const meta = resolvePageSeoMeta({
    pathname: targetPath,
    search: window.location.search,
    baseUrl: origin,
    langOverride: lang,
  });

  let ogImageUrl = `${DEFAULT_APP_URL}/og-preview.jpg`;
  try {
    const u = new URL(origin);
    const isPrivateHost =
      u.hostname === 'localhost' ||
      u.hostname === '127.0.0.1' ||
      u.hostname.startsWith('ais-dev-');
    if (!isPrivateHost && u.protocol === 'https:') {
      ogImageUrl = `${u.origin}/og-preview.jpg`;
    }
  } catch {
    ogImageUrl = `${DEFAULT_APP_URL}/og-preview.jpg`;
  }

  upsertMeta('name', 'robots', meta.robots);
  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:url', meta.canonicalUrl);
  upsertMeta('property', 'og:locale', meta.ogLocale);
  upsertMeta('property', 'og:site_name', 'InTab');
  upsertMeta('property', 'og:image', ogImageUrl);
  upsertMeta('property', 'og:image:url', ogImageUrl);
  upsertMeta('property', 'og:image:secure_url', ogImageUrl);
  upsertMeta('property', 'og:image:type', 'image/jpeg');
  upsertMeta('property', 'og:image:width', '1200');
  upsertMeta('property', 'og:image:height', '630');
  upsertMeta('property', 'og:image:alt', meta.title);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);
  upsertMeta('name', 'twitter:image', ogImageUrl);
  upsertMeta('name', 'twitter:image:alt', meta.title);
  upsertCanonical(meta.canonicalUrl);
  syncHreflangLinks(meta.hreflangLinks);

  const existingScript = document.getElementById('intab-ld-json') as HTMLScriptElement | null;
  if (meta.jsonLd) {
    let script = existingScript;
    if (!script) {
      script = document.createElement('script');
      script.id = 'intab-ld-json';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(meta.jsonLd);
  } else if (existingScript) {
    existingScript.remove();
  }
}
