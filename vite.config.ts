import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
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

export default defineConfig(({command}) => {
  const isBuild = command === 'build';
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
          const vercelHost =
            process.env.VERCEL_ENV === 'production'
              ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
              : process.env.VERCEL_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
          const envAppUrl =
            process.env.APP_URL && !process.env.APP_URL.includes('ais-dev-')
              ? process.env.APP_URL
              : vercelHost
                ? `https://${vercelHost.replace(/^https?:\/\//, '')}`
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
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'og-claus-v1.jpg',
          'sw-share.js',
          'assets/aistudio/_________-2_08216a0f.png',
        ],
        manifest: {
          id: '/',
          name: 'Claus — 111 Browser Tools',
          short_name: 'Claus',
          description:
            '111 free local browser tools for PDF, Word, Excel, images, video, audio, and code with zero server uploads.',
          theme_color: '#131316',
          background_color: '#FFFFFF',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'Compress Images',
              short_name: 'Compress',
              url: '/image-compress',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Merge PDF',
              short_name: 'Merge PDF',
              url: '/pdf-merge',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Word to PDF',
              short_name: 'Word → PDF',
              url: '/word-to-pdf',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Remove Background',
              short_name: 'Cutout BG',
              url: '/image-bg-remove',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
          file_handlers: [
            {
              action: '/',
              accept: {
                'application/pdf': ['.pdf'],
                'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.svg', '.heic', '.heif', '.gif'],
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx', '.xls'],
                'text/csv': ['.csv'],
                'application/json': ['.json'],
              },
            },
          ],
          share_target: {
            action: '/share-target',
            method: 'POST',
            enctype: 'multipart/form-data',
            params: {
              title: 'title',
              text: 'text',
              url: 'url',
              files: [
                {
                  name: 'files',
                  accept: ['image/*', 'application/pdf', 'video/*', 'audio/*', 'text/*', '.docx', '.xlsx', '.csv', '.json', '.heic'],
                },
              ],
            },
          },
        },
        workbox: {
          importScripts: ['/sw-share.js'],
          globPatterns: [
            'index.html',
            'assets/**/*.{js,mjs,css,woff,woff2,wasm}',
            'assets/aistudio/*.png',
            'pwa-*.png',
            'apple-touch-icon.png',
            'icon.svg',
            'og-claus-v1.jpg',
            'sw-share.js',
          ],
          globIgnores: ['**/node_modules/**/*', 'sw.js', 'workbox-*.js', '**/ort-wasm*'],
          maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
          navigateFallback: isBuild ? '/index.html' : undefined,
          navigateFallbackDenylist: isBuild ? [/^\/api\//, /^\/share-target$/] : undefined,
          runtimeCaching: [
            {
              urlPattern: ({sameOrigin, request, url}) =>
                sameOrigin &&
                request.method === 'GET' &&
                request.mode === 'navigate' &&
                !url.pathname.startsWith('/api/'),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'pages-cache',
                networkTimeoutSeconds: 3,
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: ({sameOrigin, request, url}) =>
                sameOrigin &&
                request.method === 'GET' &&
                request.mode !== 'navigate' &&
                !url.pathname.startsWith('/api/') &&
                !url.pathname.endsWith('/sw.js') &&
                !url.pathname.endsWith('/dev-sw.js'),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'app-runtime-assets',
                networkTimeoutSeconds: 3,
                expiration: {
                  maxEntries: 2500,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 16,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'classic',
          navigateFallback: undefined,
          navigateFallbackAllowlist: [/^\/(?!api\/|@|src\/|node_modules\/).*$/],
        },
      }),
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
