import { ToolCategory, ToolDefinition } from '../types/tools';
import { Lang } from './i18n';
import {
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

  upsertMeta('name', 'robots', meta.robots);
  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:url', meta.canonicalUrl);
  upsertMeta('property', 'og:locale', meta.ogLocale);
  upsertMeta('property', 'og:site_name', 'InTab');
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);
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
