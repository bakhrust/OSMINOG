import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Code2,
  Download,
  FileSpreadsheet,
  FileText,
  Film,
  Image as ImageIcon,
  Search,
  Smartphone,
} from 'lucide-react';
import { ToolCategory, ToolDefinition, ToolId, TOOLS, getToolFormats, getToolText } from '../types/tools';
import { Lang } from '../utils/i18n';
import { useLang } from '../utils/langContext';
import { preloadTool } from '../utils/toolLoaders';
import { usePWAInstall } from '../utils/usePWAInstall';
import { InstallGuideModal } from './PWAInstallButton';

type IconComponent = React.FC<{ className?: string }>;

interface LandingPageProps {
  lang: Lang;
  toolIcons: Record<ToolId, IconComponent>;
  categoryCounts: Record<ToolCategory, number>;
  onOpenTool: (id: ToolId, explicitPath?: string, handoffFiles?: File[]) => void;
  onSelectCategory: (cat: ToolCategory) => void;
  onOpenPalette: () => void;
  onScrollToCatalog: () => void;
}

interface LandingCopy {
  kicker: string;
  headlinePrimary: string;
  headlineMuted: string;
  ctaPrimary: string;
  ctaSearch: string;
  deckTitle: string;
  deckHint: string;
  deckTabs: { id: 'media' | 'docs' | 'dev' | 'files'; label: string }[];
  deckLocalStage: string;
  deckOutputStage: string;
  heroOfflineChip: string;
}

const LANDING_COPY: Record<Lang, LandingCopy> = {
  ru: {
    kicker: '111 инструментов · Локально в браузере · 0 байт на сервер',
    headlinePrimary: 'Один сервис для файлов, медиа и кода.',
    headlineMuted: 'Прямо у вас в браузере.',
    ctaPrimary: 'Каталог 111 утилит',
    ctaSearch: 'Быстрый поиск',
    deckTitle: 'Популярные сценарии',
    deckHint: 'Выберите вкладку и нажмите на задачу для быстрого старта',
    deckTabs: [
      { id: 'media', label: 'Медиа' },
      { id: 'docs', label: 'Документы' },
      { id: 'dev', label: 'Код и API' },
      { id: 'files', label: 'Защита' },
    ],
    deckLocalStage: 'В памяти браузера',
    deckOutputStage: '0 байт в сеть',
    heroOfflineChip: 'Установить приложение',
  },
  en: {
    kicker: '111 tools · Local in browser · 0 bytes uploaded',
    headlinePrimary: 'One workspace for files, media & code.',
    headlineMuted: 'Running right in your browser.',
    ctaPrimary: 'Browse 111 Tools',
    ctaSearch: 'Quick Search',
    deckTitle: 'Instant Workflows',
    deckHint: 'Pick a track and click any task to launch immediately',
    deckTabs: [
      { id: 'media', label: 'Media' },
      { id: 'docs', label: 'Documents' },
      { id: 'dev', label: 'Code' },
      { id: 'files', label: 'Security' },
    ],
    deckLocalStage: 'In-browser engine',
    deckOutputStage: '0 B uploaded',
    heroOfflineChip: 'Install app',
  },
  ja: {
    kicker: '111 ツール · ブラウザ内で完結 · サーバー送信 0 バイト',
    headlinePrimary: 'ファイル、メディア、コードを一つの画面で。',
    headlineMuted: 'すべてブラウザ上で直接処理。',
    ctaPrimary: '111個のツールを見る',
    ctaSearch: 'クイック検索',
    deckTitle: 'よく使われるワークフロー',
    deckHint: 'タブを選んでタスクをクリックするとすぐに開始できます',
    deckTabs: [
      { id: 'media', label: 'メディア' },
      { id: 'docs', label: 'ドキュメント' },
      { id: 'dev', label: 'コード' },
      { id: 'files', label: '保護' },
    ],
    deckLocalStage: 'ローカル実行エンジン',
    deckOutputStage: '送信データ 0 B',
    heroOfflineChip: 'アプリをインストール',
  },
  ko: {
    kicker: '111개 도구 · 브라우저 로컬 처리 · 서버 전송 0바이트',
    headlinePrimary: '파일, 미디어, 코드를 하나의 워크스페이스에서.',
    headlineMuted: '브라우저 안에서 바로 실행됩니다.',
    ctaPrimary: '111개 도구 보기',
    ctaSearch: '빠른 검색',
    deckTitle: '자주 쓰는 작업',
    deckHint: '카테고리를 선택하고 작업을 클릭해 바로 시작하세요',
    deckTabs: [
      { id: 'media', label: '미디어' },
      { id: 'docs', label: '문서' },
      { id: 'dev', label: '코드' },
      { id: 'files', label: '보안' },
    ],
    deckLocalStage: '브라우저 로컬 엔진',
    deckOutputStage: '전송 0 B',
    heroOfflineChip: '앱 설치하기',
  },
  ar: {
    kicker: '111 أداة · محلياً في المتصفح · 0 بايت مرفوعة',
    headlinePrimary: 'مساحة عمل واحدة للملفات والوسائط والأكواد.',
    headlineMuted: 'تعمل مباشرة داخل متصفحك.',
    ctaPrimary: 'استعرض 111 أداة',
    ctaSearch: 'بحث سريع',
    deckTitle: 'مهام شائعة فورية',
    deckHint: 'اختر التصنيف واضغط على المهمة للبدء فوراً',
    deckTabs: [
      { id: 'media', label: 'وسائط' },
      { id: 'docs', label: 'مستندات' },
      { id: 'dev', label: 'أكواد' },
      { id: 'files', label: 'حماية' },
    ],
    deckLocalStage: 'معالجة محلية',
    deckOutputStage: '0 بايت للشبكة',
    heroOfflineChip: 'تثبيت التطبيق',
  },
  zh: {
    kicker: '111 款工具 · 浏览器本地处理 · 0 字节上传',
    headlinePrimary: '文件、媒体与代码的一站式工作台。',
    headlineMuted: '直接在浏览器中运行。',
    ctaPrimary: '浏览 111 款工具',
    ctaSearch: '快速搜索',
    deckTitle: '常用快捷任务',
    deckHint: '切换分组并点击任意任务即可立即开始',
    deckTabs: [
      { id: 'media', label: '媒体' },
      { id: 'docs', label: '文档' },
      { id: 'dev', label: '代码' },
      { id: 'files', label: '安全' },
    ],
    deckLocalStage: '浏览器本地引擎',
    deckOutputStage: '0 字节上传',
    heroOfflineChip: '安装应用',
  },
  fr: {
    kicker: '111 outils · Local dans le navigateur · 0 octet envoyé',
    headlinePrimary: 'Un seul espace pour fichiers, médias et code.',
    headlineMuted: 'Directement dans votre navigateur.',
    ctaPrimary: 'Voir les 111 outils',
    ctaSearch: 'Recherche rapide',
    deckTitle: 'Tâches rapides',
    deckHint: 'Choisissez un onglet puis cliquez pour lancer',
    deckTabs: [
      { id: 'media', label: 'Média' },
      { id: 'docs', label: 'Documents' },
      { id: 'dev', label: 'Code' },
      { id: 'files', label: 'Sécurité' },
    ],
    deckLocalStage: 'Moteur local navigateur',
    deckOutputStage: '0 octet envoyé',
    heroOfflineChip: 'Installer l’app',
  },
};

const DECK_GROUPS: Record<'media' | 'docs' | 'dev' | 'files', ToolId[]> = {
  media: ['image-compress', 'image-bg-remove', 'video-trim', 'gif-studio'],
  docs: ['pdf-merge', 'word-to-pdf', 'excel-viewer', 'invoice-gen'],
  dev: ['json-studio', 'curl-converter', 'regex-tester', 'qr-studio'],
  files: ['file-crypto', 'image-exif', 'hash-checker', 'zip-studio'],
};

export const LandingPage: React.FC<LandingPageProps> = ({
  lang,
  toolIcons,
  categoryCounts,
  onOpenTool,
  onSelectCategory,
  onOpenPalette,
  onScrollToCatalog,
}) => {
  const { t } = useLang();
  const copy = LANDING_COPY[lang] || LANDING_COPY.ru;
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  const handleInstallApp = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowInstallGuide(true);
  };

  const [deckGroup, setDeckGroup] = useState<'media' | 'docs' | 'dev' | 'files'>('media');
  const [selectedDeckIdx, setSelectedDeckIdx] = useState(0);

  const deckTools = useMemo(
    () =>
      DECK_GROUPS[deckGroup]
        .map((id) => TOOLS.find((item) => item.id === id))
        .filter(Boolean) as ToolDefinition[],
    [deckGroup]
  );

  const focusedDeckTool = deckTools[selectedDeckIdx] || deckTools[0];
  const focusedToolLoc = getToolText(focusedDeckTool, lang);
  const FocusedIcon = toolIcons[focusedDeckTool.id];

  return (
    <div className="animate-panel-in">
      {/* Focused Hero Split: Clear Value Proposition + Instant Workflow Deck */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        {/* Left: Dominant Value Proposition & Primary Actions */}
        <div className="lg:col-span-6 rounded-[24px] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3.5">
            <p className="font-mono text-[11px] font-medium text-[#4A6E16] dark:text-[#B8F25C] tracking-tight tabular-nums">
              {copy.kicker}
            </p>

            <h1 className="font-display text-[30px] sm:text-[38px] xl:text-[42px] font-bold tracking-[-0.036em] leading-[1.08] text-balance text-[#131316] dark:text-[#F5F5F7]">
              {copy.headlinePrimary}{' '}
              <span className="font-light text-[#4A4A55] dark:text-[#71717A] block sm:inline">
                {copy.headlineMuted}
              </span>
            </h1>

            <p className="text-sm text-[#3A3A44] dark:text-[#9A9AA4] leading-relaxed max-w-xl">
              {t('heroDesc')}
            </p>
          </div>

          <div className="space-y-4 pt-1">
            {/* Primary + Secondary CTA Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onScrollToCatalog}
                className="inline-flex items-center gap-2 px-5 h-10.5 text-[13px] font-semibold luma-btn-dark rounded-[12px] whitespace-nowrap shrink-0"
              >
                <span>{copy.ctaPrimary}</span>
                <ArrowUpRight className="w-4 h-4 text-[#B8F25C] dark:text-[#131316]" />
              </button>

              <button
                type="button"
                onClick={onOpenPalette}
                className="inline-flex items-center gap-2 px-4 h-10.5 text-[13px] font-medium text-[#131316] dark:text-[#F5F5F7] bg-white dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/12 hover:border-[#131316]/24 dark:hover:border-white/24 rounded-[12px] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                <Search className="w-3.5 h-3.5 text-[#3A3A44] dark:text-[#9A9AA4]" />
                <span>{copy.ctaSearch}</span>
                <kbd className="luma-kbd">⌘K</kbd>
              </button>

              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => void handleInstallApp()}
                  className="inline-flex items-center gap-1.5 px-3.5 h-10.5 text-xs font-semibold text-[#4A6E16] dark:text-[#B8F25C] bg-[#B8F25C]/22 dark:bg-[#B8F25C]/12 border border-[#4A6E16]/25 dark:border-[#B8F25C]/30 hover:bg-[#B8F25C]/35 dark:hover:bg-[#B8F25C]/20 rounded-[12px] transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  {isIOS ? <Smartphone className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                  <span>{copy.heroOfflineChip}</span>
                </button>
              )}
            </div>

            {/* Quiet Category Shortcuts */}
            <div className="pt-3 border-t border-[#131316]/8 dark:border-white/10 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#3A3A44] dark:text-[#9A9AA4]">
              {(
                [
                  { id: 'images', icon: ImageIcon },
                  { id: 'video', icon: Film },
                  { id: 'pdf', icon: FileText },
                  { id: 'office', icon: FileSpreadsheet },
                  { id: 'dev', icon: Code2 },
                ] as const
              ).map(({ id, icon: CatIcon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectCategory(id)}
                  className="inline-flex items-center gap-1.5 hover:text-[#131316] dark:hover:text-[#F5F5F7] transition-colors duration-150 whitespace-nowrap"
                >
                  <CatIcon className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                  <span>{t(`short${id.charAt(0).toUpperCase()}${id.slice(1)}`)}</span>
                  <span className="font-mono text-[10px] opacity-60 tabular-nums">{categoryCounts[id]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Signature Dark Obsidian Workflow Deck */}
        <div className="lg:col-span-6 rounded-[24px] border border-[#131316]/12 dark:border-white/10 bg-[#131316] dark:bg-[#161718] text-[#F5F5F7] p-5 sm:p-6 flex flex-col justify-between gap-4 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -end-24 w-64 h-64 rounded-full bg-[#B8F25C]/12 blur-3xl"
          />

          {/* Top Header & Category Switcher */}
          <div className="relative space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  {copy.deckTitle}
                </h2>
                <p className="text-[11px] text-[#9A9AA4] mt-0.5">
                  {copy.deckHint}
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#B8F25C] tabular-nums whitespace-nowrap shrink-0">
                0{selectedDeckIdx + 1} / 0{deckTools.length}
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-[12px] bg-white/[0.06] border border-white/8 overflow-x-auto no-scrollbar">
              {copy.deckTabs.map((tab) => {
                const active = deckGroup === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setDeckGroup(tab.id);
                      setSelectedDeckIdx(0);
                    }}
                    className={`flex-1 min-w-fit px-3 h-8 rounded-[9px] text-xs font-medium transition-colors duration-150 whitespace-nowrap ${
                      active
                        ? 'bg-[#B8F25C] text-[#131316] font-semibold'
                        : 'text-[#9A9AA4] hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Local Pipeline Strip */}
          <div className="relative flex flex-wrap items-center justify-between gap-2 py-2 border-y border-white/10 text-[11px] font-mono">
            <span className="inline-flex items-center gap-1.5 text-white min-w-0">
              <FocusedIcon className="w-3.5 h-3.5 text-[#B8F25C] shrink-0" />
              <span className="truncate">{getToolFormats(focusedDeckTool, lang)}</span>
            </span>
            <span className="text-white/25" aria-hidden="true">→</span>
            <span className="text-[#9A9AA4] whitespace-nowrap">{copy.deckLocalStage}</span>
            <span className="text-white/25" aria-hidden="true">→</span>
            <span className="text-[#B8F25C] whitespace-nowrap">{copy.deckOutputStage}</span>
          </div>

          {/* Interactive 4-Row Tool Selector */}
          <div className="relative divide-y divide-white/8">
            {deckTools.map((tool, idx) => {
              const Icon = toolIcons[tool.id];
              const isSelected = idx === selectedDeckIdx;
              const loc = getToolText(tool, lang);

              return (
                <button
                  key={tool.id}
                  type="button"
                  onMouseEnter={() => {
                    setSelectedDeckIdx(idx);
                    preloadTool(tool.id);
                  }}
                  onFocus={() => {
                    setSelectedDeckIdx(idx);
                    preloadTool(tool.id);
                  }}
                  onClick={() => onOpenTool(tool.id)}
                  className={`w-full py-2 px-3 rounded-[10px] text-start flex items-center justify-between gap-3 transition-colors duration-150 group ${
                    isSelected ? 'bg-white/[0.06]' : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-mono text-[11px] tabular-nums w-5 shrink-0 ${
                        isSelected ? 'text-[#B8F25C] font-semibold' : 'text-[#71717A]'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
                        isSelected ? 'text-[#B8F25C]' : 'text-[#9A9AA4] group-hover:text-white'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-white truncate">
                        {loc.shortTitle}
                      </p>
                      <p className="text-[11px] text-[#9A9AA4] truncate">
                        {loc.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline font-mono text-[10px] text-[#71717A]">
                      {getToolFormats(tool, lang)}
                    </span>
                    <ArrowUpRight
                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                        isSelected
                          ? 'text-[#B8F25C] translate-x-0.5 -translate-y-0.5'
                          : 'text-[#71717A]'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Tool Live Launch Bar */}
          <div className="relative flex items-center justify-between gap-3 pt-2.5 border-t border-white/10 text-xs">
            <div className="min-w-0">
              <p className="font-semibold text-white truncate">{focusedToolLoc.title}</p>
              <p className="text-[11px] text-[#9A9AA4] truncate">{focusedToolLoc.categoryLabel}</p>
            </div>
            <button
              type="button"
              onMouseEnter={() => preloadTool(focusedDeckTool.id)}
              onFocus={() => preloadTool(focusedDeckTool.id)}
              onClick={() => onOpenTool(focusedDeckTool.id)}
              className="px-3.5 h-8.5 rounded-[10px] bg-[#B8F25C] hover:bg-[#C6F676] text-[#131316] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors duration-150"
            >
              <span>{t('openTool')}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      <InstallGuideModal
        open={showInstallGuide}
        isIOS={isIOS}
        onClose={() => setShowInstallGuide(false)}
      />
    </div>
  );
};
