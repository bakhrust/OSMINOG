import React, { Component, Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Lang, LANGUAGES, T } from './utils/i18n';
import { LangContext, translateUiText, useLang } from './utils/langContext';
import { applyPageSeo, resolveRouteFromLocation } from './utils/seo';
import {
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpDown,
  ArrowUpRight,
  BadgeCheck,
  Barcode,
  Binary,
  Blend,
  BookOpen,
  Braces,
  CalendarDays,
  CaseSensitive,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Combine,
  Contrast,
  Crop,
  Database,
  Eraser,
  EyeOff,
  FileCode,
  FileDiff,
  FileOutput,
  FilePen,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Film,
  Frame,
  GitCompare,
  Globe,
  Grid2x2,
  Grid3X3,
  HardDrive,
  Hash,
  Heart,
  History,
  Image as ImageIcon,
  Images,
  KeyRound,
  Layers,
  LayoutGrid,
  Link2,
  List,
  Lock,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  Music,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Percent,
  QrCode,
  Quote,
  Receipt,
  RefreshCw,
  Regex,
  Replace,
  Ruler,
  ScanLine,
  Scissors,
  Search,
  Settings,
  Shapes,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Split,
  Stamp,
  Star,
  Sun,
  Table2,
  User,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { ToolCategory, ToolDefinition, ToolId, TOOLS, getToolFormats, getToolText } from './types/tools';

function lazyTool<K extends string>(
  loader: () => Promise<Record<K, React.ComponentType>>,
  name: K
): React.LazyExoticComponent<React.ComponentType> {
  return lazy(() => loader().then((mod) => ({ default: mod[name] })));
}

const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const DonateModal = lazy(() =>
  import('./components/DonateModal').then((m) => ({ default: m.DonateModal }))
);
const MobileServicesMenu = lazy(() =>
  import('./components/MobileServicesMenu').then((m) => ({ default: m.MobileServicesMenu }))
);
const MobileRecentSheet = lazy(() =>
  import('./components/MobileSheets').then((m) => ({ default: m.MobileRecentSheet }))
);
const MobileSettingsSheet = lazy(() =>
  import('./components/MobileSheets').then((m) => ({ default: m.MobileSettingsSheet }))
);

const BarcodeGenTool = lazyTool(() => import('./components/tools/BarcodeGenTool'), 'BarcodeGenTool');
const Base64Tool = lazyTool(() => import('./components/tools/Base64Tool'), 'Base64Tool');
const ColorWcagTool = lazyTool(() => import('./components/tools/ColorWcagTool'), 'ColorWcagTool');
const ConfigConvertTool = lazyTool(() => import('./components/tools/ConfigConvertTool'), 'ConfigConvertTool');
const CronBuilderTool = lazyTool(() => import('./components/tools/CronBuilderTool'), 'CronBuilderTool');
const CssGradientTool = lazyTool(() => import('./components/tools/CssGradientTool'), 'CssGradientTool');
const CsvJsonTool = lazyTool(() => import('./components/tools/CsvJsonTool'), 'CsvJsonTool');
const DateCalcTool = lazyTool(() => import('./components/tools/DateCalcTool'), 'DateCalcTool');
const ExcelConvertTool = lazyTool(() => import('./components/tools/ExcelConvertTool'), 'ExcelConvertTool');
const ExcelMergeTool = lazyTool(() => import('./components/tools/ExcelMergeTool'), 'ExcelMergeTool');
const ExcelSplitTool = lazyTool(() => import('./components/tools/ExcelSplitTool'), 'ExcelSplitTool');
const ExcelViewerTool = lazyTool(() => import('./components/tools/ExcelViewerTool'), 'ExcelViewerTool');
const FaviconGenTool = lazyTool(() => import('./components/tools/FaviconGenTool'), 'FaviconGenTool');
const FinanceCalcTool = lazyTool(() => import('./components/tools/FinanceCalcTool'), 'FinanceCalcTool');
const ImageAnnotateTool = lazyTool(() => import('./components/tools/ImageAnnotateTool'), 'ImageAnnotateTool');
const ImageBgRemoveTool = lazyTool(() => import('./components/tools/ImageBgRemoveTool'), 'ImageBgRemoveTool');
const ImageBlurTool = lazyTool(() => import('./components/tools/ImageBlurTool'), 'ImageBlurTool');
const ImageCollageTool = lazyTool(() => import('./components/tools/ImageCollageTool'), 'ImageCollageTool');
const ImageCompressTool = lazyTool(() => import('./components/tools/ImageCompressTool'), 'ImageCompressTool');
const ImageConvertTool = lazyTool(() => import('./components/tools/ImageConvertTool'), 'ImageConvertTool');
const ImageEditTool = lazyTool(() => import('./components/tools/ImageEditTool'), 'ImageEditTool');
const ImageExifCleanTool = lazyTool(() => import('./components/tools/ImageExifCleanTool'), 'ImageExifCleanTool');
const ImagePaletteTool = lazyTool(() => import('./components/tools/ImagePaletteTool'), 'ImagePaletteTool');
const ImageResizeTool = lazyTool(() => import('./components/tools/ImageResizeTool'), 'ImageResizeTool');
const ImageSplitTool = lazyTool(() => import('./components/tools/ImageSplitTool'), 'ImageSplitTool');
const ImageWatermarkTool = lazyTool(() => import('./components/tools/ImageWatermarkTool'), 'ImageWatermarkTool');
const ImagesToPdfTool = lazyTool(() => import('./components/tools/ImagesToPdfTool'), 'ImagesToPdfTool');
const InvoiceGenTool = lazyTool(() => import('./components/tools/InvoiceGenTool'), 'InvoiceGenTool');
const JsonTool = lazyTool(() => import('./components/tools/JsonTool'), 'JsonTool');
const JwtTimestampTool = lazyTool(() => import('./components/tools/JwtTimestampTool'), 'JwtTimestampTool');
const MarkdownTool = lazyTool(() => import('./components/tools/MarkdownTool'), 'MarkdownTool');
const MockDataTool = lazyTool(() => import('./components/tools/MockDataTool'), 'MockDataTool');
const OfficeDiffTool = lazyTool(() => import('./components/tools/OfficeDiffTool'), 'OfficeDiffTool');
const PdfCompressTool = lazyTool(() => import('./components/tools/PdfCompressTool'), 'PdfCompressTool');
const PdfMergeTool = lazyTool(() => import('./components/tools/PdfMergeTool'), 'PdfMergeTool');
const PdfOrganizeTool = lazyTool(() => import('./components/tools/PdfOrganizeTool'), 'PdfOrganizeTool');
const PdfPageNumbersTool = lazyTool(() => import('./components/tools/PdfPageNumbersTool'), 'PdfPageNumbersTool');
const PdfSignTool = lazyTool(() => import('./components/tools/PdfSignTool'), 'PdfSignTool');
const PdfSplitTool = lazyTool(() => import('./components/tools/PdfSplitTool'), 'PdfSplitTool');
const PdfToImagesTool = lazyTool(() => import('./components/tools/PdfToImagesTool'), 'PdfToImagesTool');
const PdfToTextTool = lazyTool(() => import('./components/tools/PdfToTextTool'), 'PdfToTextTool');
const PdfWatermarkTool = lazyTool(() => import('./components/tools/PdfWatermarkTool'), 'PdfWatermarkTool');
const PixelStudioTool = lazyTool(() => import('./components/tools/PixelStudioTool'), 'PixelStudioTool');
const QrScannerTool = lazyTool(() => import('./components/tools/QrScannerTool'), 'QrScannerTool');
const QrTool = lazyTool(() => import('./components/tools/QrTool'), 'QrTool');
const RegexTool = lazyTool(() => import('./components/tools/RegexTool'), 'RegexTool');
const ScreenshotFrameTool = lazyTool(() => import('./components/tools/ScreenshotFrameTool'), 'ScreenshotFrameTool');
const SecurityGenTool = lazyTool(() => import('./components/tools/SecurityGenTool'), 'SecurityGenTool');
const SqlFormatterTool = lazyTool(() => import('./components/tools/SqlFormatterTool'), 'SqlFormatterTool');
const SvgToPngTool = lazyTool(() => import('./components/tools/SvgToPngTool'), 'SvgToPngTool');
const TextCaseSlugTool = lazyTool(() => import('./components/tools/TextCaseSlugTool'), 'TextCaseSlugTool');
const TextDiffTool = lazyTool(() => import('./components/tools/TextDiffTool'), 'TextDiffTool');
const TextToPdfTool = lazyTool(() => import('./components/tools/TextToPdfTool'), 'TextToPdfTool');
const TextToWordTool = lazyTool(() => import('./components/tools/TextToWordTool'), 'TextToWordTool');
const TextTypografTool = lazyTool(() => import('./components/tools/TextTypografTool'), 'TextTypografTool');
const TokenCounterTool = lazyTool(() => import('./components/tools/TokenCounterTool'), 'TokenCounterTool');
const UnitConverterTool = lazyTool(() => import('./components/tools/UnitConverterTool'), 'UnitConverterTool');
const UrlUtmTool = lazyTool(() => import('./components/tools/UrlUtmTool'), 'UrlUtmTool');
const WordBatchReplaceTool = lazyTool(() => import('./components/tools/WordBatchReplaceTool'), 'WordBatchReplaceTool');
const WordMergeTool = lazyTool(() => import('./components/tools/WordMergeTool'), 'WordMergeTool');
const WordReaderTool = lazyTool(() => import('./components/tools/WordReaderTool'), 'WordReaderTool');
const WordTablesToExcelTool = lazyTool(() => import('./components/tools/WordTablesToExcelTool'), 'WordTablesToExcelTool');
const WordTemplateTool = lazyTool(() => import('./components/tools/WordTemplateTool'), 'WordTemplateTool');
const WordToPdfTool = lazyTool(() => import('./components/tools/WordToPdfTool'), 'WordToPdfTool');
const ZipStudioTool = lazyTool(() => import('./components/tools/ZipStudioTool'), 'ZipStudioTool');
const HeicConverterTool = lazyTool(() => import('./components/tools/HeicConverterTool'), 'HeicConverterTool');
const SvgMinifierTool = lazyTool(() => import('./components/tools/SvgMinifierTool'), 'SvgMinifierTool');
const AudioStudioTool = lazyTool(() => import('./components/tools/AudioStudioTool'), 'AudioStudioTool');
const VideoStudioTool = lazyTool(() => import('./components/tools/VideoStudioTool'), 'VideoStudioTool');
const PdfDiffTool = lazyTool(() => import('./components/tools/PdfDiffTool'), 'PdfDiffTool');
const PdfCensorTool = lazyTool(() => import('./components/tools/PdfCensorTool'), 'PdfCensorTool');
const CodeMinifierTool = lazyTool(() => import('./components/tools/CodeMinifierTool'), 'CodeMinifierTool');
const ResumeBuilderTool = lazyTool(() => import('./components/tools/ResumeBuilderTool'), 'ResumeBuilderTool');
const HashCheckerTool = lazyTool(() => import('./components/tools/HashCheckerTool'), 'HashCheckerTool');

class ToolErrorBoundary extends Component<
  { resetKey: string; errorText: string; retryText: string; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 text-center border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-[#13151A] space-y-3">
          <p className="text-sm text-zinc-700 dark:text-zinc-300">{this.props.errorText}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="px-4 min-h-[38px] text-xs font-medium text-white bg-[#EA580C] hover:bg-[#DC4C06] rounded-lg transition-colors"
          >
            {this.props.retryText}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

type IconComponent = React.FC<{ className?: string }>;

const OsminogMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M6.2 9.4a5.8 5.8 0 0 1 11.6 0c0 2.55-1.35 4.25-3.5 4.65H9.7C7.55 13.65 6.2 11.95 6.2 9.4Z"
      className="fill-[#EA580C] dark:fill-orange-500"
    />
    <path
      d="M7.5 12.8C6.4 15.3 4.9 16.5 3.3 15.8M9.7 13.7C9.4 16.5 8.5 18.6 7.3 19.8M12 13.9V20.4M14.3 13.7C14.6 16.5 15.5 18.6 16.7 19.8M16.5 12.8C17.6 15.3 19.1 16.5 20.7 15.8"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      className="text-[#EA580C] dark:text-orange-500"
    />
    <circle cx="9.8" cy="9.4" r="1.15" className="fill-white dark:fill-[#0B0C0F]" />
    <circle cx="14.2" cy="9.4" r="1.15" className="fill-white dark:fill-[#0B0C0F]" />
  </svg>
);

const CATEGORY_ORDER: ToolCategory[] = ['images', 'pdf', 'office', 'dev', 'design'];

const CATEGORY_META: Record<
  ToolCategory,
  {
    icon: IconComponent;
    iconBox: string;
    hoverBorder: string;
    accentText: string;
    dotColor: string;
  }
> = {
  images: {
    icon: ImageIcon,
    iconBox: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    hoverBorder: 'hover:border-sky-500/70 dark:hover:border-sky-400/70',
    accentText: 'text-sky-600 dark:text-sky-400',
    dotColor: 'bg-sky-500',
  },
  pdf: {
    icon: FileText,
    iconBox: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    hoverBorder: 'hover:border-rose-500/70 dark:hover:border-rose-400/70',
    accentText: 'text-rose-600 dark:text-rose-400',
    dotColor: 'bg-rose-500',
  },
  office: {
    icon: FileSpreadsheet,
    iconBox: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    hoverBorder: 'hover:border-emerald-500/70 dark:hover:border-emerald-400/70',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    dotColor: 'bg-emerald-500',
  },
  dev: {
    icon: Code2,
    iconBox: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    hoverBorder: 'hover:border-amber-500/70 dark:hover:border-amber-400/70',
    accentText: 'text-amber-600 dark:text-amber-400',
    dotColor: 'bg-amber-500',
  },
  design: {
    icon: Palette,
    iconBox: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
    hoverBorder: 'hover:border-indigo-500/70 dark:hover:border-indigo-400/70',
    accentText: 'text-indigo-600 dark:text-indigo-400',
    dotColor: 'bg-indigo-500',
  },
};

const TOOL_ICONS: Record<ToolId, IconComponent> = {
  'image-compress': Minimize2,
  'image-convert': RefreshCw,
  'image-edit': Crop,
  'image-resize': Maximize2,
  'image-bg-remove': Eraser,
  'image-blur': EyeOff,
  'image-collage': LayoutGrid,
  'image-annotate': PenTool,
  'image-split': Grid3X3,
  'svg-to-png': Shapes,
  'screenshot-frame': Frame,
  'pixel-studio': Grid2x2,
  'favicon-gen': Sparkles,
  'image-exif': ShieldOff,
  'image-watermark': Stamp,
  'image-palette': Palette,
  'pdf-merge': Layers,
  'pdf-split': Scissors,
  'pdf-compress': Minimize2,
  'pdf-sign': PenTool,
  'pdf-to-text': FileText,
  'images-to-pdf': FilePlus2,
  'pdf-to-images': Images,
  'pdf-organize': ArrowUpDown,
  'pdf-watermark': BadgeCheck,
  'pdf-numbers': Hash,
  'text-to-pdf': FileText,
  'excel-viewer': FileSpreadsheet,
  'excel-convert': ArrowLeftRight,
  'excel-merge': Combine,
  'excel-split': Split,
  'word-reader': BookOpen,
  'text-to-word': FilePen,
  'word-to-pdf': FileOutput,
  'word-tables-to-excel': Table2,
  'word-template': FilePen,
  'word-merge': Combine,
  'word-batch-replace': Replace,
  'office-diff': FileDiff,
  'invoice-gen': Receipt,
  'finance-calc': Percent,
  'date-calc': CalendarDays,
  'json-studio': Braces,
  'csv-json': Table2,
  'config-convert': ArrowLeftRight,
  'sql-formatter': Database,
  'mock-data': Table2,
  'regex-tester': Regex,
  'base64-url': Binary,
  'jwt-timestamp': KeyRound,
  'token-counter': Code2,
  'security-gen': Lock,
  'zip-studio': Archive,
  'cron-builder': Clock,
  'url-utm': Link2,
  'qr-studio': QrCode,
  'qr-scanner': ScanLine,
  'barcode-gen': Barcode,
  'color-wcag': Contrast,
  'css-gradient': Blend,
  'text-diff': GitCompare,
  'text-slug': CaseSensitive,
  'text-typograf': Quote,
  'markdown-editor': FileCode,
  'unit-converter': Ruler,
  'heic-converter': ImageIcon,
  'svg-minifier': Sparkles,
  'audio-studio': Music,
  'video-studio': Film,
  'pdf-diff': FileDiff,
  'pdf-censor': ShieldAlert,
  'code-minifier': FileCode,
  'resume-builder': User,
  'hash-checker': KeyRound,
};

const RECENT_KEY = '5par_recent_tools';
const THEME_KEY = '5par_theme';
const SHOW_RECENT_KEY = '5par_show_recent';
const SIDEBAR_COLLAPSED_KEY = 'osminog_sidebar_collapsed';
const CATALOG_VIEW_KEY = 'osminog_catalog_view';

type MobileSheet = 'none' | 'services' | 'recent' | 'settings';
type CatalogFilter = 'all' | 'favorites' | ToolCategory;
type CatalogViewMode = 'grid' | 'list';

export default function App() {
  const initialRoute = useMemo(
    () => resolveRouteFromLocation(window.location.pathname, window.location.search),
    []
  );
  const [activeTool, setActiveTool] = useState<ToolId | null>(initialRoute.toolId);
  const [categoryFilter, setCategoryFilter] = useState<CatalogFilter>(initialRoute.category);
  const [currentPath, setCurrentPath] = useState<string>(window.location.pathname || '/');
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarFilter, setSidebarFilter] = useState('');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<MobileSheet>('none');
  const langMenuRef = useRef<HTMLDivElement>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [catalogView, setCatalogView] = useState<CatalogViewMode>(() => {
    try {
      return localStorage.getItem(CATALOG_VIEW_KEY) === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  const [expandedCats, setExpandedCats] = useState<Record<ToolCategory, boolean>>(() => {
    const initialToolCat = initialRoute.toolId
      ? TOOLS.find((t) => t.id === initialRoute.toolId)?.category
      : undefined;
    const focusCat =
      initialToolCat || (initialRoute.category !== 'all' ? initialRoute.category : 'images');
    return {
      images: focusCat === 'images',
      pdf: focusCat === 'pdf',
      office: focusCat === 'office',
      dev: focusCat === 'dev',
      design: focusCat === 'design',
    };
  });

  const [lang, setLang] = useState<Lang>(() => {
    try {
      return (localStorage.getItem('5par_lang') as Lang) || 'ru';
    } catch {
      return 'ru';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('5par_lang', lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    if (!langMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [langMenuOpen]);

  const t = (key: string) => T[lang]?.[key] || T['ru']?.[key] || key;
  const tx = (ruText: string) => translateUiText(ruText, lang);

  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [showRecentBar, setShowRecentBar] = useState(() => {
    try {
      return localStorage.getItem(SHOW_RECENT_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [recentIds, setRecentIds] = useState<ToolId[]>(() => {
    try {
      const saved = localStorage.getItem(RECENT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ToolId[];
        return parsed.filter((id) => TOOLS.some((tool) => tool.id === id)).slice(0, 6);
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [favoriteIds, setFavoriteIds] = useState<ToolId[]>(() => {
    try {
      const saved = localStorage.getItem('5par_favorite_tools');
      if (saved) {
        const parsed = JSON.parse(saved) as ToolId[];
        return parsed.filter((id) => TOOLS.some((tool) => tool.id === id));
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const toggleFavorite = (id: ToolId, e?: React.MouseEvent) => {
    e?.stopPropagation();
    e?.preventDefault();
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('5par_favorite_tools', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const favoriteTools = useMemo(
    () => favoriteIds.map((id) => TOOLS.find((tool) => tool.id === id)).filter(Boolean) as ToolDefinition[],
    [favoriteIds]
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [dark]);

  useEffect(() => {
    try {
      localStorage.setItem(SHOW_RECENT_KEY, String(showRecentBar));
    } catch {
      // ignore storage errors
    }
  }, [showRecentBar]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(sidebarCollapsed));
    } catch {
      // ignore storage errors
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    try {
      localStorage.setItem(CATALOG_VIEW_KEY, catalogView);
    } catch {
      // ignore storage errors
    }
  }, [catalogView]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigateTo = (targetPath: string) => {
    if (window.location.pathname !== targetPath || window.location.search) {
      window.history.pushState({}, '', targetPath);
    }
    setCurrentPath(targetPath);
  };

  useEffect(() => {
    const onPopState = () => {
      const resolved = resolveRouteFromLocation(window.location.pathname, window.location.search);
      setActiveTool(resolved.toolId);
      setCategoryFilter(resolved.category);
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openTool = (id: ToolId, explicitPath?: string) => {
    const found = TOOLS.find((tool) => tool.id === id);
    if (found) {
      setExpandedCats((prev) => ({ ...prev, [found.category]: true }));
    }
    setActiveTool(id);
    setMobileSheet('none');
    navigateTo(explicitPath || `/${id}`);
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((item) => item !== id)].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectCategory = (cat: CatalogFilter, scrollCatalog = true) => {
    setActiveTool(null);
    setMobileSheet('none');
    setCategoryFilter(cat);
    if (cat !== 'all' && cat !== 'favorites') {
      setExpandedCats((prev) => ({ ...prev, [cat]: true }));
    }
    navigateTo(cat === 'all' || cat === 'favorites' ? '/' : `/category/${cat}`);
    if (cat === 'all' && !scrollCatalog) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (cat === 'all') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      requestAnimationFrame(() => {
        document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  };

  const clearHistory = () => {
    setRecentIds([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<ToolCategory, number> = {
      images: 0,
      pdf: 0,
      office: 0,
      dev: 0,
      design: 0,
    };
    TOOLS.forEach((tool) => {
      counts[tool.category] += 1;
    });
    return counts;
  }, []);

  const groupedCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (categoryFilter === 'favorites') {
      const favItems = favoriteTools.filter((tool) => {
        if (!q) return true;
        const localized = getToolText(tool, lang);
        return (
          tool.title.toLowerCase().includes(q) ||
          tool.description.toLowerCase().includes(q) ||
          localized.title.toLowerCase().includes(q) ||
          localized.description.toLowerCase().includes(q) ||
          tool.formats.toLowerCase().includes(q) ||
          tool.keywords.some((k) => k.toLowerCase().includes(q))
        );
      });
      return CATEGORY_ORDER.map((cat) => ({
        category: cat,
        items: favItems.filter((item) => item.category === cat),
      })).filter((group) => group.items.length > 0);
    }

    const cats = categoryFilter === 'all' ? CATEGORY_ORDER : [categoryFilter];
    return cats
      .map((cat) => {
        const items = TOOLS.filter((tool) => {
          if (tool.category !== cat) return false;
          if (!q) return true;
          const localized = getToolText(tool, lang);
          return (
            tool.title.toLowerCase().includes(q) ||
            tool.description.toLowerCase().includes(q) ||
            localized.title.toLowerCase().includes(q) ||
            localized.description.toLowerCase().includes(q) ||
            tool.formats.toLowerCase().includes(q) ||
            tool.keywords.some((k) => k.toLowerCase().includes(q))
          );
        });
        return { category: cat, items };
      })
      .filter((group) => group.items.length > 0);
  }, [categoryFilter, searchQuery, lang, favoriteTools]);

  const recentTools = useMemo(
    () => recentIds.map((id) => TOOLS.find((tool) => tool.id === id)).filter(Boolean) as ToolDefinition[],
    [recentIds]
  );

  const activeDef = activeTool ? TOOLS.find((tool) => tool.id === activeTool) ?? null : null;
  const siblingTools = activeDef ? TOOLS.filter((tool) => tool.category === activeDef.category) : [];

  useEffect(() => {
    applyPageSeo({
      activeDef,
      categoryFilter: categoryFilter === 'favorites' ? 'all' : categoryFilter,
      lang,
      currentPath,
    });
  }, [activeDef, categoryFilter, lang, currentPath]);

  const renderActiveTool = (id: ToolId) => {
    switch (id) {
      case 'image-compress':
        return <ImageCompressTool />;
      case 'image-convert':
        return <ImageConvertTool />;
      case 'image-edit':
        return <ImageEditTool />;
      case 'image-resize':
        return <ImageResizeTool />;
      case 'image-bg-remove':
        return <ImageBgRemoveTool />;
      case 'image-blur':
        return <ImageBlurTool />;
      case 'image-collage':
        return <ImageCollageTool />;
      case 'image-annotate':
        return <ImageAnnotateTool />;
      case 'image-split':
        return <ImageSplitTool />;
      case 'svg-to-png':
        return <SvgToPngTool />;
      case 'screenshot-frame':
        return <ScreenshotFrameTool />;
      case 'pixel-studio':
        return <PixelStudioTool />;
      case 'favicon-gen':
        return <FaviconGenTool />;
      case 'image-exif':
        return <ImageExifCleanTool />;
      case 'image-watermark':
        return <ImageWatermarkTool />;
      case 'image-palette':
        return <ImagePaletteTool />;
      case 'pdf-merge':
        return <PdfMergeTool />;
      case 'pdf-split':
        return <PdfSplitTool />;
      case 'pdf-compress':
        return <PdfCompressTool />;
      case 'pdf-sign':
        return <PdfSignTool />;
      case 'pdf-to-text':
        return <PdfToTextTool />;
      case 'images-to-pdf':
        return <ImagesToPdfTool />;
      case 'pdf-to-images':
        return <PdfToImagesTool />;
      case 'pdf-organize':
        return <PdfOrganizeTool />;
      case 'pdf-watermark':
        return <PdfWatermarkTool />;
      case 'pdf-numbers':
        return <PdfPageNumbersTool />;
      case 'text-to-pdf':
        return <TextToPdfTool />;
      case 'excel-viewer':
        return <ExcelViewerTool />;
      case 'excel-convert':
        return <ExcelConvertTool />;
      case 'excel-merge':
        return <ExcelMergeTool />;
      case 'excel-split':
        return <ExcelSplitTool />;
      case 'word-reader':
        return <WordReaderTool />;
      case 'text-to-word':
        return <TextToWordTool />;
      case 'word-to-pdf':
        return <WordToPdfTool />;
      case 'word-tables-to-excel':
        return <WordTablesToExcelTool />;
      case 'word-template':
        return <WordTemplateTool />;
      case 'word-merge':
        return <WordMergeTool />;
      case 'word-batch-replace':
        return <WordBatchReplaceTool />;
      case 'office-diff':
        return <OfficeDiffTool />;
      case 'invoice-gen':
        return <InvoiceGenTool />;
      case 'finance-calc':
        return <FinanceCalcTool />;
      case 'date-calc':
        return <DateCalcTool />;
      case 'json-studio':
        return <JsonTool />;
      case 'csv-json':
        return <CsvJsonTool />;
      case 'config-convert':
        return <ConfigConvertTool />;
      case 'sql-formatter':
        return <SqlFormatterTool />;
      case 'mock-data':
        return <MockDataTool />;
      case 'regex-tester':
        return <RegexTool />;
      case 'base64-url':
        return <Base64Tool />;
      case 'jwt-timestamp':
        return <JwtTimestampTool />;
      case 'token-counter':
        return <TokenCounterTool />;
      case 'security-gen':
        return <SecurityGenTool />;
      case 'zip-studio':
        return <ZipStudioTool />;
      case 'cron-builder':
        return <CronBuilderTool />;
      case 'url-utm':
        return <UrlUtmTool />;
      case 'qr-studio':
        return <QrTool />;
      case 'qr-scanner':
        return <QrScannerTool />;
      case 'barcode-gen':
        return <BarcodeGenTool />;
      case 'color-wcag':
        return <ColorWcagTool />;
      case 'css-gradient':
        return <CssGradientTool />;
      case 'text-diff':
        return <TextDiffTool />;
      case 'text-slug':
        return <TextCaseSlugTool />;
      case 'text-typograf':
        return <TextTypografTool />;
      case 'markdown-editor':
        return <MarkdownTool />;
      case 'unit-converter':
        return <UnitConverterTool />;
      case 'heic-converter':
        return <HeicConverterTool />;
      case 'svg-minifier':
        return <SvgMinifierTool />;
      case 'audio-studio':
        return <AudioStudioTool />;
      case 'video-studio':
        return <VideoStudioTool />;
      case 'pdf-diff':
        return <PdfDiffTool />;
      case 'pdf-censor':
        return <PdfCensorTool />;
      case 'code-minifier':
        return <CodeMinifierTool />;
      case 'resume-builder':
        return <ResumeBuilderTool />;
      case 'hash-checker':
        return <HashCheckerTool />;
    }
  };

  const currentLangInfo = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const sidebarQ = sidebarFilter.trim().toLowerCase();

  return (
    <LangContext.Provider value={{ lang, setLang, t, tx }}>
      <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAFAFB] text-zinc-950 dark:bg-[#0B0C0F] dark:text-zinc-50 transition-colors duration-150">
        {/* Desktop Collapsible Workspace Rail (lg+) */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 border-e border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-[#13151A] sticky top-0 h-screen z-30 transition-all duration-200 ${
            sidebarCollapsed ? 'w-[72px]' : 'w-[268px]'
          }`}
        >
          {/* Rail Brand Header (matches Top Header h-16) */}
          <div
            className={`h-16 px-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center shrink-0 ${
              sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'
            }`}
          >
            <a
              href="/"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  selectCategory('all', false);
                }
              }}
              className="font-display text-lg font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50 inline-flex items-center gap-2.5 hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
              title={t('brand')}
            >
              <span className="w-8 h-8 rounded-xl bg-orange-50 dark:bg-orange-950/50 border border-orange-200/70 dark:border-orange-900/50 flex items-center justify-center shrink-0">
                <OsminogMark className="w-5 h-5" />
              </span>
              {!sidebarCollapsed && <span>{t('brand')}</span>}
            </a>
          </div>

          {sidebarCollapsed ? (
            /* Compact Icon Rail */
            <div className="flex-1 py-4 px-2 flex flex-col items-center gap-2 overflow-y-auto no-scrollbar">
              <button
                type="button"
                onClick={() => selectCategory('all', false)}
                title={t('allTools')}
                className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                  !activeTool && categoryFilter === 'all'
                    ? 'bg-[#EA580C] text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <LayoutGrid className="w-4.5 h-4.5" />
              </button>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                title={`${t('quickSearch')} (⌘K)`}
                className="w-11 h-11 rounded-xl flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <Search className="w-4.5 h-4.5" />
              </button>

              <div className="w-7 h-px bg-zinc-200 dark:bg-zinc-800 my-1" />

              {CATEGORY_ORDER.map((cat) => {
                const meta = CATEGORY_META[cat];
                const CatIcon = meta.icon;
                const isActive = activeDef?.category === cat || (!activeDef && categoryFilter === cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => selectCategory(cat)}
                    title={`${t(cat)} (${categoryCounts[cat]})`}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                      isActive
                        ? `${meta.iconBox} ring-1 ring-inset ring-current/25`
                        : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <CatIcon className="w-4.5 h-4.5" />
                  </button>
                );
              })}

              {favoriteTools.length > 0 && (
                <>
                  <div className="w-7 h-px bg-zinc-200 dark:bg-zinc-800 my-1" />
                  <button
                    type="button"
                    onClick={() => selectCategory('favorites')}
                    title={`${t('favorites')} (${favoriteTools.length})`}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                      !activeDef && categoryFilter === 'favorites'
                        ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
                        : 'text-amber-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Star className="w-4.5 h-4.5 fill-amber-400" />
                  </button>
                </>
              )}
            </div>
          ) : (
            /* Expanded Accordion Navigation Tree */
            <>
              <div className="p-3 border-b border-zinc-200/80 dark:border-zinc-800/80 shrink-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={sidebarFilter}
                    onChange={(e) => setSidebarFilter(e.target.value)}
                    placeholder={t('toolsFilterPlaceholder')}
                    className="w-full min-h-[36px] ps-8 pe-7 py-1.5 text-xs bg-zinc-100/80 dark:bg-[#0B0C0F] border border-zinc-200/80 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-[#EA580C] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
                  />
                  {sidebarFilter && (
                    <button
                      type="button"
                      onClick={() => setSidebarFilter('')}
                      aria-label={t('clear')}
                      className="absolute end-1.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <nav className="flex-1 p-3 space-y-4 overflow-y-auto thin-scrollbar" aria-label={t('categories')}>
                {/* Home / All Link */}
                <a
                  href="/"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      selectCategory('all', false);
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    !activeTool && categoryFilter === 'all'
                      ? 'bg-[#EA580C] text-white shadow-xs'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <LayoutGrid className="w-4 h-4 shrink-0" />
                    <span className="truncate">{t('allTools')}</span>
                  </span>
                  <span className="font-mono text-[11px] opacity-80 tabular-nums shrink-0">
                    {TOOLS.length}
                  </span>
                </a>

                {/* Favorites Quick Block */}
                {favoriteTools.length > 0 && !sidebarQ && (
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => selectCategory('favorites')}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                        !activeTool && categoryFilter === 'favorites'
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                          : 'text-amber-600 dark:text-amber-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Star className="w-3.5 h-3.5 fill-amber-400 shrink-0" />
                        <span className="truncate">{t('favorites')}</span>
                      </span>
                      <span className="font-mono tabular-nums">{favoriteTools.length}</span>
                    </button>
                    <div className="space-y-0.5 ps-2 border-s border-zinc-200 dark:border-zinc-800 ms-2.5">
                      {favoriteTools.slice(0, 6).map((tool) => {
                        const ToolIcon = TOOL_ICONS[tool.id];
                        const isActiveTool = activeTool === tool.id;
                        return (
                          <a
                            key={tool.id}
                            href={`/${tool.id}`}
                            onClick={(e) => {
                              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                e.preventDefault();
                                openTool(tool.id);
                              }
                            }}
                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                              isActiveTool
                                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-medium'
                                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                            }`}
                          >
                            <ToolIcon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                            <span className="truncate">{getToolText(tool, lang).shortTitle}</span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Accordion Categories */}
                <div className="space-y-1.5">
                  {CATEGORY_ORDER.map((cat) => {
                    const meta = CATEGORY_META[cat];
                    const CatIcon = meta.icon;
                    const catTools = TOOLS.filter((tool) => {
                      if (tool.category !== cat) return false;
                      if (!sidebarQ) return true;
                      const loc = getToolText(tool, lang);
                      return (
                        tool.title.toLowerCase().includes(sidebarQ) ||
                        loc.title.toLowerCase().includes(sidebarQ) ||
                        loc.shortTitle.toLowerCase().includes(sidebarQ) ||
                        tool.formats.toLowerCase().includes(sidebarQ)
                      );
                    });

                    if (sidebarQ && catTools.length === 0) return null;

                    const isExpanded = Boolean(sidebarQ) || expandedCats[cat];
                    const isCatSelected = !activeDef && categoryFilter === cat;

                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCats((prev) => ({ ...prev, [cat]: !prev[cat] }))
                            }
                            aria-expanded={isExpanded}
                            className={`flex-1 flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors min-w-0 ${
                              isCatSelected
                                ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50'
                                : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${meta.iconBox}`}
                              >
                                <CatIcon className="w-3.5 h-3.5" />
                              </span>
                              <span className="truncate">{t(`short${cat.charAt(0).toUpperCase()}${cat.slice(1)}`)}</span>
                            </span>
                            <span className="flex items-center gap-1.5 shrink-0">
                              <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                                {catTools.length}
                              </span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-150 ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </span>
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="space-y-0.5 ps-2.5 border-s border-zinc-200 dark:border-zinc-800 ms-5">
                            {catTools.map((tool) => {
                              const ToolIcon = TOOL_ICONS[tool.id];
                              const isActiveTool = activeTool === tool.id;
                              return (
                                <a
                                  key={tool.id}
                                  href={`/${tool.id}`}
                                  onClick={(e) => {
                                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                      e.preventDefault();
                                      openTool(tool.id);
                                    }
                                  }}
                                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                                    isActiveTool
                                      ? 'bg-orange-50 text-[#EA580C] dark:bg-orange-950/35 dark:text-orange-400 font-semibold'
                                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50'
                                  }`}
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    <ToolIcon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                                    <span className="truncate">{getToolText(tool, lang).shortTitle}</span>
                                  </span>
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </nav>
            </>
          )}

          {/* Rail Privacy Footer */}
          <div className="p-3 border-t border-zinc-200/80 dark:border-zinc-800/80 shrink-0">
            {sidebarCollapsed ? (
              <div
                className="flex justify-center text-emerald-600 dark:text-emerald-400"
                title={t('privacyBadge')}
              >
                <ShieldCheck className="w-4 h-4" />
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 px-1">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium truncate">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t('zeroBytes')}</span>
                </span>
                <span className="font-mono text-[10px] opacity-70 shrink-0">Local</span>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Unified Responsive Top Header Bar */}
          <header className="sticky top-0 z-30 h-14 md:h-16 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-[#0B0C0F]/85 backdrop-blur-md">
            <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
              {/* Left Zone: Brand on mobile/tablet OR Sidebar Toggle + Breadcrumbs/Categories on Desktop */}
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed((c) => !c)}
                  aria-label={sidebarCollapsed ? t('expandSidebar') : t('collapseSidebar')}
                  title={sidebarCollapsed ? t('expandSidebar') : t('collapseSidebar')}
                  className="hidden lg:inline-flex w-9 h-9 items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors shrink-0"
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen className="w-4.5 h-4.5" />
                  ) : (
                    <PanelLeftClose className="w-4.5 h-4.5" />
                  )}
                </button>

                {/* Mobile & Tablet Brand Mark */}
                <a
                  href="/"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      selectCategory('all', false);
                    }
                  }}
                  className="lg:hidden font-display text-lg font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span className="w-7 h-7 rounded-lg bg-orange-50 dark:bg-orange-950/50 border border-orange-200/70 dark:border-orange-900/50 flex items-center justify-center shrink-0">
                    <OsminogMark className="w-4 h-4" />
                  </span>
                  <span>{t('brand')}</span>
                </a>

                {/* Desktop Contextual Breadcrumbs (when tool active) OR Clean Single-Line Nav Links */}
                {activeDef ? (
                  <nav
                    aria-label="Breadcrumb"
                    className="hidden lg:flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 min-w-0"
                  >
                    <a
                      href="/"
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                          e.preventDefault();
                          selectCategory('all', false);
                        }
                      }}
                      className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
                    >
                      {t('allTools')}
                    </a>
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-400 shrink-0 rtl:rotate-180" />
                    <a
                      href={`/category/${activeDef.category}`}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                          e.preventDefault();
                          selectCategory(activeDef.category);
                        }
                      }}
                      className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
                    >
                      {t(activeDef.category)}
                    </a>
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-400 shrink-0 rtl:rotate-180" />
                    <span className="font-semibold text-zinc-950 dark:text-zinc-50 truncate max-w-[260px]">
                      {getToolText(activeDef, lang).title}
                    </span>
                  </nav>
                ) : (
                  <nav
                    aria-label={t('categories')}
                    className="hidden md:flex items-center gap-5 text-xs font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    {CATEGORY_ORDER.map((cat) => {
                      const isActive = categoryFilter === cat;
                      const shortKey = `short${cat.charAt(0).toUpperCase()}${cat.slice(1)}`;
                      return (
                        <a
                          key={cat}
                          href={`/category/${cat}`}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              selectCategory(isActive ? 'all' : cat);
                            }
                          }}
                          className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                            isActive
                              ? 'border-[#EA580C] text-zinc-950 dark:text-zinc-50 font-semibold'
                              : 'border-transparent hover:text-zinc-950 dark:hover:text-zinc-100'
                          }`}
                        >
                          {t(shortKey)}
                        </a>
                      );
                    })}
                  </nav>
                )}
              </div>

              {/* Right Zone: Search Trigger, Language Dropdown, Theme Switch, Donate CTA */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* Command Search Trigger */}
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label={t('quickSearch')}
                  className="inline-flex items-center gap-2 px-2.5 sm:px-3 min-h-[36px] text-xs text-zinc-600 dark:text-zinc-300 bg-zinc-100/90 dark:bg-[#13151A] hover:bg-zinc-200/80 dark:hover:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <Search className="w-3.5 h-3.5 text-zinc-500" />
                  <span className="hidden sm:inline">{t('quickSearch')}</span>
                  <span className="hidden md:inline font-mono text-[10px] text-zinc-400 bg-white dark:bg-[#0B0C0F] px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
                    ⌘K
                  </span>
                </button>

                {/* Tablet Services Menu Trigger (md only) */}
                <button
                  type="button"
                  onClick={() => setMobileSheet((prev) => (prev === 'services' ? 'none' : 'services'))}
                  className="hidden md:inline-flex lg:hidden items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-[#13151A] border border-zinc-200 dark:border-zinc-800 rounded-xl whitespace-nowrap shrink-0"
                >
                  <Menu className="w-3.5 h-3.5" />
                  <span>{t('services')}</span>
                </button>

                {/* Desktop/Tablet Language Dropdown */}
                <div className="relative hidden md:block" ref={langMenuRef}>
                  <button
                    type="button"
                    onClick={() => setLangMenuOpen((v) => !v)}
                    aria-expanded={langMenuOpen}
                    aria-label={t('languageLabel')}
                    className="inline-flex items-center gap-1.5 px-2.5 min-h-[36px] text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    <Globe className="w-3.5 h-3.5 text-zinc-500" />
                    <span className="uppercase font-mono text-[11px]">{currentLangInfo.code}</span>
                    <ChevronDown className="w-3 h-3 text-zinc-400" />
                  </button>

                  {langMenuOpen && (
                    <div
                      role="menu"
                      className="absolute end-0 mt-2 w-44 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13151A] shadow-xl py-1.5 z-50"
                    >
                      {LANGUAGES.map((l) => (
                        <button
                          key={l.code}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setLang(l.code);
                            setLangMenuOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                            lang === l.code
                              ? 'bg-orange-50/80 dark:bg-orange-950/30 text-[#EA580C] dark:text-orange-400 font-semibold'
                              : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/60'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span>{l.flag}</span>
                            <span className="truncate">{l.label}</span>
                          </span>
                          {lang === l.code && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Desktop/Tablet Theme Switch */}
                <button
                  type="button"
                  onClick={() => setDark((d) => !d)}
                  aria-label={dark ? t('toggleLightTheme') : t('toggleDarkTheme')}
                  title={dark ? t('toggleLightTheme') : t('toggleDarkTheme')}
                  className="hidden md:inline-flex w-9 h-9 items-center justify-center rounded-xl border border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors shrink-0"
                >
                  {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-zinc-700" />}
                </button>

                {/* Primary Donate CTA */}
                <button
                  type="button"
                  onClick={() => setDonateOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 min-h-[36px] text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#DC4C06] rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  <span>{t('donateBtn')}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Main Viewport */}
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-24 md:pt-8 md:pb-14">
            {!activeDef ? (
              <div className="space-y-10">
                {/* Redesigned Hero Section */}
                <section className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
                    <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
                      <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          {t('privacyBadge')}
                        </span>{' '}
                        <span aria-hidden="true">·</span> {TOOLS.length} {t('servicesCountSuffix')}
                      </p>

                      <h1 className="font-display text-3xl sm:text-4xl xl:text-[46px] font-extrabold tracking-tight leading-[1.12] text-balance text-zinc-950 dark:text-zinc-50">
                        {lang === 'ru' ? (
                          <>
                            Работайте с{' '}
                            <span className="bg-gradient-to-r from-[#EA580C] via-amber-500 to-rose-500 bg-clip-text text-transparent">
                              файлами, фото и кодом
                            </span>{' '}
                            прямо в браузере
                          </>
                        ) : lang === 'en' ? (
                          <>
                            Work with{' '}
                            <span className="bg-gradient-to-r from-[#EA580C] via-amber-500 to-rose-500 bg-clip-text text-transparent">
                              files, photos & code
                            </span>{' '}
                            right in your browser
                          </>
                        ) : lang === 'ja' ? (
                          <>
                            ブラウザだけで{' '}
                            <span className="bg-gradient-to-r from-[#EA580C] via-amber-500 to-rose-500 bg-clip-text text-transparent">
                              ファイル・写真・コード
                            </span>{' '}
                            を処理
                          </>
                        ) : lang === 'ko' ? (
                          <>
                            브라우저에서 바로{' '}
                            <span className="bg-gradient-to-r from-[#EA580C] via-amber-500 to-rose-500 bg-clip-text text-transparent">
                              파일, 사진, 코드
                            </span>{' '}
                            작업
                          </>
                        ) : lang === 'ar' ? (
                          <>
                            اعمل على{' '}
                            <span className="bg-gradient-to-r from-[#EA580C] via-amber-500 to-rose-500 bg-clip-text text-transparent">
                              الملفات والصور والبرمجة
                            </span>{' '}
                            مباشرة في متصفحك
                          </>
                        ) : lang === 'zh' ? (
                          <>
                            在浏览器中直接处理{' '}
                            <span className="bg-gradient-to-r from-[#EA580C] via-amber-500 to-rose-500 bg-clip-text text-transparent">
                              文件、照片与代码
                            </span>
                          </>
                        ) : (
                          <>
                            Travaillez avec{' '}
                            <span className="bg-gradient-to-r from-[#EA580C] via-amber-500 to-rose-500 bg-clip-text text-transparent">
                              fichiers, photos et code
                            </span>{' '}
                            dans le navigateur
                          </>
                        )}
                      </h1>

                      <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
                        {t('heroDesc')}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <a
                          href="#catalog"
                          className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#DC4C06] rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-xs"
                        >
                          <span>{t('selectToolBtn')}</span>
                          <ArrowDown className="w-4 h-4" />
                        </a>

                        <button
                          type="button"
                          onClick={() => setPaletteOpen(true)}
                          className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] text-sm font-medium text-zinc-800 dark:text-zinc-200 bg-white dark:bg-[#13151A] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 rounded-xl transition-colors whitespace-nowrap shrink-0"
                        >
                          <Search className="w-4 h-4 text-zinc-500" />
                          <span>{t('quickSearch')}</span>
                          <span className="hidden sm:inline font-mono text-xs text-zinc-400">⌘K</span>
                        </button>
                      </div>

                      {/* Quick Popular Shortcuts — Clean Unboxed Text Links */}
                      <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <span className="font-medium text-zinc-400 dark:text-zinc-500">
                          {t('popularTools')}:
                        </span>
                        {(
                          [
                            { id: 'pdf-to-text', path: '/pdf-to-word', label: t('aliasPdfToWord') },
                            { id: 'image-compress', path: '/compress-image', label: t('aliasCompressImg') },
                            { id: 'image-bg-remove', path: '/remove-background', label: t('aliasRemoveBg') },
                            { id: 'pdf-merge', path: '/merge-pdf', label: t('aliasMergePdf') },
                            { id: 'qr-studio', path: '/qr-generator', label: t('aliasQrGen') },
                          ] as const
                        ).map((item) => (
                          <a
                            key={item.id}
                            href={item.path}
                            onClick={(e) => {
                              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                e.preventDefault();
                                openTool(item.id, item.path);
                              }
                            }}
                            className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300 hover:text-[#EA580C] dark:hover:text-orange-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap"
                          >
                            <span>{item.label}</span>
                            <ArrowUpRight className="w-3 h-3 opacity-60" />
                          </a>
                        ))}
                      </div>
                    </div>

                    {/* Interactive Local Workbench Card */}
                    <div className="lg:col-span-5">
                      <div className="h-full rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#13151A] studio-grid-bg p-5 flex flex-col justify-between gap-4">
                        <div className="flex items-center justify-between gap-3 border-b border-zinc-200/80 dark:border-zinc-800/80 pb-3.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center shrink-0">
                              <HardDrive className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                                {t('localFirst')}
                              </p>
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                                {t('localFirstSub')}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0 tabular-nums">
                            {t('zeroBytes')}
                          </span>
                        </div>

                        {/* Interactive 5-Category Matrix */}
                        <div className="space-y-1.5">
                          {CATEGORY_ORDER.map((cat) => {
                            const meta = CATEGORY_META[cat];
                            const CatIcon = meta.icon;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => selectCategory(cat)}
                                className="w-full px-3 py-2.5 rounded-xl bg-white/90 dark:bg-[#0B0C0F]/80 hover:bg-zinc-50 dark:hover:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700 flex items-center justify-between gap-3 text-start transition-colors group"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${meta.iconBox}`}
                                  >
                                    <CatIcon className="w-3.5 h-3.5" />
                                  </span>
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100 truncate">
                                      {t(cat)}
                                    </p>
                                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                                      {t(`${cat}Sub`)}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="font-mono text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                                    {categoryCounts[cat]}
                                  </span>
                                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-300 dark:text-zinc-600 group-hover:text-[#EA580C] transition-colors" />
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                            {t('heroBytesZero')}
                          </span>
                          <span className="font-mono tabular-nums">WebAssembly · Canvas</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3 Core Guarantees Strip */}
                  <div className="grid grid-cols-1 md:grid-cols-3 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#13151A] divide-y md:divide-y-0 md:divide-x divide-zinc-200/80 dark:divide-zinc-800 overflow-hidden">
                    <div className="p-4 sm:p-5 flex items-start gap-3.5">
                      <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                        <ShieldCheck className="w-5 h-5" />
                      </span>
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                            {t('noServer')}
                          </h2>
                          <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                            {t('zeroBytes')}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                          {t('noServerDesc')}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 flex items-start gap-3.5">
                      <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                        <Wallet className="w-5 h-5" />
                      </span>
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                            {t('free')}
                          </h2>
                          <span className="font-mono text-xs font-semibold text-sky-600 dark:text-sky-400 tabular-nums shrink-0">
                            {t('freePrice')}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                          {t('freeDesc')}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 flex items-start gap-3.5">
                      <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                        <Zap className="w-5 h-5" />
                      </span>
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                            {t('noReg')}
                          </h2>
                          <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                            {t('noRegTime')}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                          {t('noRegDesc')}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Catalog Controls: Search, Category Tabs, Grid/List View Toggle */}
                <section id="catalog" className="scroll-mt-24 space-y-4 pt-4 border-t border-zinc-200/80 dark:border-zinc-800/80">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                        {t('catalogTitle')}
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                        {t('footerNotice')}
                      </p>
                    </div>

                    {/* Grid / List View Switcher */}
                    <div className="inline-flex items-center p-1 bg-zinc-100 dark:bg-[#13151A] border border-zinc-200/80 dark:border-zinc-800 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setCatalogView('grid')}
                        aria-label={t('viewGrid')}
                        title={t('viewGrid')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                          catalogView === 'grid'
                            ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                            : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{t('viewGrid')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCatalogView('list')}
                        aria-label={t('viewList')}
                        title={t('viewList')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                          catalogView === 'list'
                            ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
                            : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                        }`}
                      >
                        <List className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{t('viewList')}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-zinc-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t('searchPlaceholder')}
                        className="w-full min-h-[42px] ps-10 pe-9 py-2 text-base sm:text-sm bg-white dark:bg-[#13151A] border border-zinc-200 dark:border-zinc-800 rounded-xl focus:outline-none focus:border-[#EA580C]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label={t('clear')}
                          className="absolute end-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      <button
                        type="button"
                        onClick={() => selectCategory('all', false)}
                        className={`inline-flex items-center px-3.5 min-h-[40px] text-xs font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors ${
                          categoryFilter === 'all'
                            ? 'bg-[#EA580C] text-white shadow-xs'
                            : 'bg-white dark:bg-[#13151A] text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-100'
                        }`}
                      >
                        {t('all')}{' '}
                        <span className="font-mono opacity-80 ms-1.5 tabular-nums">{TOOLS.length}</span>
                      </button>

                      {favoriteTools.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCategoryFilter((prev) => (prev === 'favorites' ? 'all' : 'favorites'))
                          }
                          className={`inline-flex items-center gap-1.5 px-3.5 min-h-[40px] text-xs font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors ${
                            categoryFilter === 'favorites'
                              ? 'bg-amber-500 text-white shadow-xs'
                              : 'bg-white dark:bg-[#13151A] text-amber-600 dark:text-amber-400 border border-zinc-200 dark:border-zinc-800 hover:border-amber-400'
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              categoryFilter === 'favorites' ? 'fill-white' : 'fill-amber-400'
                            }`}
                          />
                          <span>{t('favorites')}</span>
                          <span className="font-mono opacity-80 tabular-nums">
                            {favoriteTools.length}
                          </span>
                        </button>
                      )}

                      {CATEGORY_ORDER.map((cat) => {
                        const isActive = categoryFilter === cat;
                        const shortKey = `short${cat.charAt(0).toUpperCase()}${cat.slice(1)}`;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => selectCategory(isActive ? 'all' : cat)}
                            className={`inline-flex items-center px-3.5 min-h-[40px] text-xs font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors ${
                              isActive
                                ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                                : 'bg-white dark:bg-[#13151A] text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-100'
                            }`}
                          >
                            {t(shortKey)}
                            <span className="font-mono opacity-70 ms-1.5 tabular-nums">
                              {categoryCounts[cat]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Recently Opened Tools Quick Bar */}
                {showRecentBar && recentTools.length > 0 && !searchQuery && (
                  <section className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 me-1">
                      <History className="w-3.5 h-3.5" />
                      {t('recent')}:
                    </span>
                    {recentTools.map((tool) => {
                      const ToolIcon = TOOL_ICONS[tool.id];
                      return (
                        <a
                          key={tool.id}
                          href={`/${tool.id}`}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              openTool(tool.id);
                            }
                          }}
                          className="inline-flex items-center gap-2 px-3 min-h-[36px] bg-white dark:bg-[#13151A] border border-zinc-200 dark:border-zinc-800 hover:border-[#EA580C] dark:hover:border-orange-500 rounded-xl text-xs font-medium text-zinc-800 dark:text-zinc-200 whitespace-nowrap shrink-0 transition-colors"
                        >
                          <ToolIcon className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                          <span>{getToolText(tool, lang).shortTitle}</span>
                        </a>
                      );
                    })}
                  </section>
                )}

                {/* Directory Sections */}
                {groupedCategories.length === 0 ? (
                  <div className="py-16 px-4 text-center border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-[#13151A]">
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {t('noResults')} «{searchQuery}».
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        selectCategory('all', false);
                      }}
                      className="mt-4 px-5 min-h-[40px] text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#DC4C06] rounded-xl transition-colors"
                    >
                      {t('showAllCategories')}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-10">
                    {groupedCategories.map(({ category, items }, sectionIdx) => {
                      const meta = CATEGORY_META[category];
                      const CatIcon = meta.icon;

                      return (
                        <section key={category} className="space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-zinc-200/80 dark:border-zinc-800/80">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${meta.iconBox}`}
                              >
                                <CatIcon className="w-4 h-4" />
                              </span>
                              <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500 tabular-nums">
                                {String(sectionIdx + 1).padStart(2, '0')}.
                              </span>
                              <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50 truncate">
                                <a
                                  href={`/category/${category}`}
                                  onClick={(e) => {
                                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                      e.preventDefault();
                                      selectCategory(category);
                                    }
                                  }}
                                  className="hover:text-[#EA580C] dark:hover:text-orange-400 transition-colors"
                                >
                                  {t(category)}
                                </a>
                              </h2>
                            </div>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                              {t(`${category}Sub`)}{' '}
                              <span aria-hidden="true">·</span>{' '}
                              <span className="font-mono tabular-nums">{items.length}</span>
                            </p>
                          </div>

                          {catalogView === 'grid' ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                              {items.map((tool: ToolDefinition) => {
                                const ToolIcon = TOOL_ICONS[tool.id];
                                const isFav = favoriteIds.includes(tool.id);
                                const loc = getToolText(tool, lang);

                                return (
                                  <div
                                    key={tool.id}
                                    className={`relative group rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#13151A] ${meta.hoverBorder} transition-all duration-150`}
                                  >
                                    <a
                                      href={`/${tool.id}`}
                                      onClick={(e) => {
                                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                          e.preventDefault();
                                          openTool(tool.id);
                                        }
                                      }}
                                      className="p-4.5 text-start flex flex-col justify-between gap-3.5 h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
                                    >
                                      <div className="flex items-center justify-between gap-2 w-full pe-7">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                          <span
                                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${meta.iconBox}`}
                                          >
                                            <ToolIcon className="w-4 h-4" />
                                          </span>
                                          <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500 truncate">
                                            {getToolFormats(tool, lang)}
                                          </span>
                                        </div>
                                        <ArrowUpRight
                                          className={`w-4 h-4 text-zinc-300 dark:text-zinc-600 transition-transform duration-150 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${meta.accentText} opacity-65 group-hover:opacity-100`}
                                        />
                                      </div>

                                      <div className="space-y-1">
                                        <h3 className="font-display text-[15px] font-bold text-zinc-950 dark:text-zinc-50 truncate">
                                          {loc.title}
                                        </h3>
                                        <p className="text-[13px] text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-snug">
                                          {loc.description}
                                        </p>
                                      </div>
                                    </a>

                                    <button
                                      type="button"
                                      onClick={(e) => toggleFavorite(tool.id, e)}
                                      aria-label={isFav ? t('removeFavorite') : t('addFavorite')}
                                      title={isFav ? t('removeFavorite') : t('addFavorite')}
                                      className={`absolute top-4 end-3.5 p-1.5 rounded-lg transition-colors ${
                                        isFav
                                          ? 'text-amber-500 hover:text-amber-600'
                                          : 'text-zinc-300 dark:text-zinc-600 hover:text-amber-500 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
                                      }`}
                                    >
                                      <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            /* Compact High-Density List View */
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {items.map((tool: ToolDefinition) => {
                                const ToolIcon = TOOL_ICONS[tool.id];
                                const isFav = favoriteIds.includes(tool.id);
                                const loc = getToolText(tool, lang);

                                return (
                                  <div
                                    key={tool.id}
                                    className={`group flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#13151A] ${meta.hoverBorder} transition-colors`}
                                  >
                                    <a
                                      href={`/${tool.id}`}
                                      onClick={(e) => {
                                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                          e.preventDefault();
                                          openTool(tool.id);
                                        }
                                      }}
                                      className="flex items-center gap-3 min-w-0 flex-1"
                                    >
                                      <span
                                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${meta.iconBox}`}
                                      >
                                        <ToolIcon className="w-3.5 h-3.5" />
                                      </span>
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                                          {loc.title}
                                        </p>
                                        <p className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500 truncate">
                                          {getToolFormats(tool, lang)}
                                        </p>
                                      </div>
                                    </a>

                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={(e) => toggleFavorite(tool.id, e)}
                                        aria-label={isFav ? t('removeFavorite') : t('addFavorite')}
                                        className={`p-1.5 rounded-lg transition-colors ${
                                          isFav
                                            ? 'text-amber-500'
                                            : 'text-zinc-300 dark:text-zinc-600 hover:text-amber-500'
                                        }`}
                                      >
                                        <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
                                      </button>
                                      <ArrowUpRight className="w-3.5 h-3.5 text-zinc-300 dark:text-zinc-600 group-hover:text-[#EA580C] transition-colors" />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* Redesigned Focused Tool Workspace */
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <a
                    href="/"
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        selectCategory('all', false);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-3 -ms-3 min-h-[40px] text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 rounded-xl transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                    {t('backToAll')}
                  </a>

                  <button
                    type="button"
                    onClick={(e) => toggleFavorite(activeDef.id, e)}
                    className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium rounded-xl border transition-colors ${
                      favoriteIds.includes(activeDef.id)
                        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60'
                        : 'bg-white dark:bg-[#13151A] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-amber-400'
                    }`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        favoriteIds.includes(activeDef.id) ? 'fill-amber-400 text-amber-500' : ''
                      }`}
                    />
                    <span>
                      {favoriteIds.includes(activeDef.id) ? t('removeFavorite') : t('addFavorite')}
                    </span>
                  </button>
                </div>

                {/* Horizontal scrollable sibling switcher */}
                <div className="flex items-center gap-1 p-1 bg-zinc-100/90 dark:bg-[#13151A] border border-zinc-200/80 dark:border-zinc-800 rounded-xl overflow-x-auto no-scrollbar max-w-full">
                  {siblingTools.map((sib) => {
                    const SiblingIcon = TOOL_ICONS[sib.id];
                    const active = sib.id === activeDef.id;
                    return (
                      <a
                        key={sib.id}
                        href={`/${sib.id}`}
                        onClick={(e) => {
                          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                            e.preventDefault();
                            openTool(sib.id);
                          }
                        }}
                        className={`inline-flex items-center gap-2 px-3 min-h-[36px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200/80 dark:border-zinc-700 shadow-xs'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                        }`}
                      >
                        <SiblingIcon className={`w-3.5 h-3.5 ${active ? 'text-[#EA580C]' : 'opacity-75'}`} />
                        <span>{getToolText(sib, lang).shortTitle}</span>
                      </a>
                    );
                  })}
                </div>

                {(() => {
                  const ActiveIcon = TOOL_ICONS[activeDef.id];
                  const meta = CATEGORY_META[activeDef.category];
                  const loc = getToolText(activeDef, lang);
                  return (
                    <div className="p-5 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#13151A] flex items-start gap-4">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${meta.iconBox}`}
                      >
                        <ActiveIcon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {loc.categoryLabel} <span aria-hidden="true">·</span>{' '}
                          <span className="font-mono">{getToolFormats(activeDef, lang)}</span>
                        </p>
                        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-0.5 text-balance">
                          {loc.title}
                        </h1>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                          {loc.description}
                        </p>
                      </div>
                    </div>
                  );
                })()}

                <ToolErrorBoundary
                  resetKey={activeDef.id}
                  errorText={t('toolLoadError')}
                  retryText={t('retry')}
                >
                  <Suspense
                    fallback={
                      <div className="p-10 text-center border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-[#13151A] text-xs text-zinc-500">
                        {t('loading')}
                      </div>
                    }
                  >
                    {renderActiveTool(activeDef.id)}
                  </Suspense>
                </ToolErrorBoundary>

                {/* SEO Info & Related Links Section */}
                <section
                  aria-label={getToolText(activeDef, lang).title}
                  className="mt-8 pt-6 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-5"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-4 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#13151A]">
                      <h2 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                        {t('noServer')}
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                        {t('noServerDesc')}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#13151A]">
                      <h2 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                        {t('free')}
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                        {t('freeDesc')}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#13151A]">
                      <h2 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                        {getToolFormats(activeDef, lang)}
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                        {getToolText(activeDef, lang).description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                    <span className="text-zinc-500 dark:text-zinc-400 font-medium">{t('popularTools')}:</span>
                    {(
                      [
                        { id: 'pdf-to-text', path: '/pdf-to-word', label: t('aliasPdfToWord') },
                        { id: 'word-to-pdf', path: '/word-to-pdf', label: t('aliasWordToPdf') },
                        { id: 'pdf-merge', path: '/merge-pdf', label: t('aliasMergePdf') },
                        { id: 'pdf-compress', path: '/compress-pdf', label: t('aliasCompressPdf') },
                        { id: 'pdf-to-images', path: '/pdf-to-jpg', label: t('aliasPdfToJpg') },
                        { id: 'image-bg-remove', path: '/remove-background', label: t('aliasRemoveBg') },
                      ] as const
                    ).map((link) => (
                      <a
                        key={link.id}
                        href={link.path}
                        onClick={(e) => {
                          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                            e.preventDefault();
                            openTool(link.id, link.path);
                          }
                        }}
                        className="text-zinc-600 dark:text-zinc-300 hover:text-[#EA580C] dark:hover:text-orange-400 hover:underline underline-offset-4 transition-colors"
                      >
                        {link.label}
                      </a>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </main>

          {/* Clean Footer */}
          <footer className="hidden md:block border-t border-zinc-200/80 dark:border-zinc-800/80 py-7 mt-auto bg-white/60 dark:bg-[#13151A]/40">
            <div className="max-w-6xl mx-auto px-6 lg:px-10 space-y-3 text-xs text-zinc-500 dark:text-zinc-400">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 font-semibold text-zinc-950 dark:text-zinc-100">
                  <OsminogMark className="w-4 h-4" />
                  <span>
                    {t('brand')} · {t('localFirst')}
                  </span>
                </span>
                <span>{t('footerNotice')}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                {(
                  [
                    { id: 'pdf-to-text', path: '/pdf-to-word', label: t('aliasPdfToWord') },
                    { id: 'pdf-to-images', path: '/pdf-to-jpg', label: t('aliasPdfToJpg') },
                    { id: 'images-to-pdf', path: '/jpg-to-pdf', label: t('aliasJpgToPdf') },
                    { id: 'pdf-merge', path: '/merge-pdf', label: t('aliasMergePdf') },
                    { id: 'pdf-compress', path: '/compress-pdf', label: t('aliasCompressPdf') },
                    { id: 'image-bg-remove', path: '/remove-background', label: t('aliasRemoveBg') },
                    { id: 'image-compress', path: '/compress-image', label: t('aliasCompressImg') },
                    { id: 'qr-studio', path: '/qr-generator', label: t('aliasQrGen') },
                  ] as const
                ).map((item) => (
                  <a
                    key={item.id}
                    href={item.path}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        openTool(item.id, item.path);
                      }
                    }}
                    className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            </div>
          </footer>
        </div>

        {/* Mobile Fixed Bottom Navigation Bar */}
        <nav
          aria-label={t('mobileNavAria')}
          className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 dark:bg-[#13151A]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 pb-safe"
        >
          <div className="grid grid-cols-5 h-14 items-center">
            {(
              [
                { id: 'home', label: t('homeShort'), icon: LayoutGrid },
                { id: 'services', label: t('services'), icon: Menu },
                { id: 'search', label: t('search'), icon: Search },
                { id: 'recent', label: t('recent'), icon: History },
                { id: 'settings', label: t('settings'), icon: Settings },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active =
                (id === 'home' && mobileSheet === 'none' && !paletteOpen && !activeTool) ||
                (id === 'services' && mobileSheet === 'services') ||
                (id === 'search' && paletteOpen) ||
                (id === 'recent' && mobileSheet === 'recent') ||
                (id === 'settings' && mobileSheet === 'settings');

              const handleClick = () => {
                if (id === 'home') {
                  setPaletteOpen(false);
                  selectCategory('all', false);
                } else if (id === 'services') {
                  setPaletteOpen(false);
                  setMobileSheet((prev) => (prev === 'services' ? 'none' : 'services'));
                } else if (id === 'search') {
                  setMobileSheet('none');
                  setPaletteOpen((prev) => !prev);
                } else if (id === 'recent') {
                  setPaletteOpen(false);
                  setMobileSheet((prev) => (prev === 'recent' ? 'none' : 'recent'));
                } else if (id === 'settings') {
                  setPaletteOpen(false);
                  setMobileSheet((prev) => (prev === 'settings' ? 'none' : 'settings'));
                }
              };

              return (
                <button
                  key={id}
                  type="button"
                  onClick={handleClick}
                  className={`relative h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    active
                      ? 'text-[#EA580C] dark:text-[#FB923C]'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {active && (
                    <span className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-[#EA580C] dark:bg-[#FB923C]" />
                  )}
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium leading-none truncate max-w-full px-1">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <Suspense fallback={null}>
          {mobileSheet === 'services' && (
            <MobileServicesMenu
              open={true}
              onClose={() => setMobileSheet('none')}
              activeTool={activeTool}
              onSelectTool={(id) => openTool(id)}
              onSelectCategory={(cat) => selectCategory(cat)}
              categories={CATEGORY_ORDER.map((id) => ({
                id,
                title: t(id),
                subtitle: t(`${id}Sub`),
                icon: CATEGORY_META[id].icon,
                iconBox: CATEGORY_META[id].iconBox,
              }))}
              toolIcons={TOOL_ICONS}
            />
          )}

          {mobileSheet === 'recent' && (
            <MobileRecentSheet
              open={true}
              onClose={() => setMobileSheet('none')}
              recentTools={recentTools}
              onSelectTool={(id) => openTool(id)}
              onOpenServices={() => setMobileSheet('services')}
              onClearHistory={clearHistory}
              toolIcons={TOOL_ICONS}
            />
          )}

          {mobileSheet === 'settings' && (
            <MobileSettingsSheet
              open={true}
              onClose={() => setMobileSheet('none')}
              dark={dark}
              onToggleDark={setDark}
              showRecentBar={showRecentBar}
              onToggleShowRecentBar={setShowRecentBar}
              recentCount={recentIds.length}
              onClearHistory={clearHistory}
              lang={lang}
              onSelectLang={setLang}
            />
          )}

          {paletteOpen && (
            <CommandPalette
              open={true}
              onClose={() => setPaletteOpen(false)}
              onSelect={(id) => openTool(id)}
            />
          )}

          {donateOpen && (
            <DonateModal
              open={true}
              onClose={() => setDonateOpen(false)}
            />
          )}
        </Suspense>
      </div>
    </LangContext.Provider>
  );
}
