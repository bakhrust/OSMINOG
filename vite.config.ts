import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {CATEGORY_LABELS, TOOLS, ToolCategory} from './src/types/tools.ts';
import {SUPPORTED_LANGS} from './src/utils/i18n.ts';
import {
  buildSitemapXml,
  DEFAULT_APP_URL,
  injectSeoIntoHtml,
  normalizeBaseUrl,
  resolvePageSeoMeta,
} from './src/utils/seoMeta.ts';
import {SEO_TOOL_ALIASES} from './src/utils/seoRoutes.ts';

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
          const envAppUrl = process.env.APP_URL && !process.env.APP_URL.includes('ais-dev-')
            ? process.env.APP_URL
            : '';
          const baseUrl = normalizeBaseUrl(envAppUrl || DEFAULT_APP_URL);

          const emitRoute = (routePath: string) => {
            const cleanRoute = routePath.replace(/^\/+|\/+$/g, '');
            const meta = resolvePageSeoMeta({
              pathname: cleanRoute ? `/${cleanRoute}` : '/',
              baseUrl,
            });
            const html = injectSeoIntoHtml(templateHtml, meta, {includeRootFallback: true});
            const outDir = cleanRoute ? path.resolve(distDir, cleanRoute) : distDir;
            fs.mkdirSync(outDir, {recursive: true});
            fs.writeFileSync(path.resolve(outDir, 'index.html'), html, 'utf-8');
          };

          const categories = Object.keys(CATEGORY_LABELS).filter((k) => k !== 'all') as ToolCategory[];
          const localizedLangs = SUPPORTED_LANGS.filter((l) => l !== 'en');

          // Emit English canonical root + routes
          emitRoute('');
          emitRoute('privacy');
          emitRoute('terms');
          for (const cat of categories) {
            emitRoute(`category/${cat}`);
          }
          for (const tool of TOOLS) {
            emitRoute(tool.id);
          }
          for (const alias of SEO_TOOL_ALIASES) {
            emitRoute(alias.path);
          }

          // Emit localized routes for all non-English languages
          for (const lang of localizedLangs) {
            emitRoute(lang);
            emitRoute(`${lang}/privacy`);
            emitRoute(`${lang}/terms`);
            for (const cat of categories) {
              emitRoute(`${lang}/category/${cat}`);
            }
            for (const tool of TOOLS) {
              emitRoute(`${lang}/${tool.id}`);
            }
            for (const alias of SEO_TOOL_ALIASES) {
              emitRoute(`${lang}/${alias.path}`);
            }
          }

          fs.writeFileSync(path.resolve(distDir, 'sitemap.xml'), buildSitemapXml(baseUrl), 'utf-8');
          fs.writeFileSync(
            path.resolve(distDir, 'robots.txt'),
            `User-agent: *\nAllow: /\nDisallow: /stats\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`,
            'utf-8'
          );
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
