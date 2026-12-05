import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {CATEGORY_LABELS, TOOLS, ToolCategory} from './src/types/tools.ts';
import {SEO_TOOL_ALIASES} from './src/utils/seoRoutes.ts';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildRouteHtml(
  templateHtml: string,
  {
    title,
    description,
    canonicalUrl,
    jsonLd,
  }: {
    title: string;
    description: string;
    canonicalUrl: string;
    jsonLd: Record<string, unknown>;
  }
): string {
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeUrl = escapeHtml(canonicalUrl);
  const safeLd = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

  return templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<link\s+rel="canonical"[\s\S]*?\/>/,
      `<link rel="canonical" href="${safeUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/,
      `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<script id="octopus-ld-json" type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="octopus-ld-json" type="application/ld+json">${safeLd}</script>`
    );
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          const indexHtmlPath = path.resolve(distDir, 'index.html');
          if (!fs.existsSync(indexHtmlPath)) {
            return;
          }
          const templateHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
          const baseUrl = (process.env.APP_URL || 'https://octopus.app').replace(/\/+$/, '');
          const makeUrl = (route: string) => (route ? `${baseUrl}/${route}` : `${baseUrl}/`);

          const emitRoute = (
            route: string,
            meta: {title: string; description: string; jsonLd: Record<string, unknown>}
          ) => {
            const cleanRoute = route.replace(/^\/+|\/+$/g, '');
            if (!cleanRoute) return;
            const outDir = path.resolve(distDir, cleanRoute);
            fs.mkdirSync(outDir, {recursive: true});
            const html = buildRouteHtml(templateHtml, {
              ...meta,
              canonicalUrl: makeUrl(cleanRoute),
            });
            fs.writeFileSync(path.resolve(outDir, 'index.html'), html, 'utf-8');
          };

          for (const tool of TOOLS) {
            const title = `${tool.title} — онлайн бесплатно без регистрации | Octopus`;
            const description = `${tool.description} 100% локально в браузере, без отправки файлов на сервер в Octopus.`;
            emitRoute(tool.id, {
              title,
              description,
              jsonLd: {
                '@context': 'https://schema.org',
                '@type': 'WebApplication',
                name: `${tool.title} — Octopus`,
                applicationCategory: 'UtilitiesApplication',
                operatingSystem: 'All',
                url: makeUrl(tool.id),
                description,
                offers: {'@type': 'Offer', price: '0', priceCurrency: 'RUB'},
              },
            });
          }

          for (const alias of SEO_TOOL_ALIASES) {
            emitRoute(alias.path, {
              title: alias.title,
              description: alias.description,
              jsonLd: {
                '@context': 'https://schema.org',
                '@type': 'WebApplication',
                name: alias.title,
                applicationCategory: 'UtilitiesApplication',
                operatingSystem: 'All',
                url: makeUrl(alias.path),
                description: alias.description,
                offers: {'@type': 'Offer', price: '0', priceCurrency: 'RUB'},
              },
            });
          }

          const categories = Object.keys(CATEGORY_LABELS) as ToolCategory[];
          for (const cat of categories) {
            const label = CATEGORY_LABELS[cat];
            const title = `${label} — онлайн-инструменты бесплатно | Octopus`;
            const description = `${label}: бесплатные локальные инструменты Octopus прямо в браузере без отправки файлов на сервер.`;
            emitRoute(`category/${cat}`, {
              title,
              description,
              jsonLd: {
                '@context': 'https://schema.org',
                '@type': 'CollectionPage',
                name: `${label} — Octopus`,
                url: makeUrl(`category/${cat}`),
                description,
              },
            });
          }

          if (baseUrl) {
            const sitemapEntries = [
              makeUrl(''),
              ...categories.map((c) => makeUrl(`category/${c}`)),
              ...SEO_TOOL_ALIASES.map((a) => makeUrl(a.path)),
              ...TOOLS.map((t) => makeUrl(t.id)),
            ];
            const xml = [
              '<?xml version="1.0" encoding="UTF-8"?>',
              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
              ...sitemapEntries.map((loc) => `  <url><loc>${escapeHtml(loc)}</loc></url>`),
              '</urlset>',
            ].join('\n');
            fs.writeFileSync(path.resolve(distDir, 'sitemap.xml'), xml, 'utf-8');
            fs.writeFileSync(
              path.resolve(distDir, 'robots.txt'),
              `User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`,
              'utf-8'
            );
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
      dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'lucide-react'],
    },
    server: {
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      allowedHosts: true as const,
    },
  };
});
