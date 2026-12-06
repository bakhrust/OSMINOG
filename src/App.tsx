import React, { Component, Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Lang, LANGUAGES, T } from './utils/i18n';
import { LangContext, translateUiText, useLang } from './utils/langContext';
import { applyPageSeo, resolveRouteFromLocation } from './utils/seo';
import {
  fetchOnlineCount,
  trackHeartbeat,
  trackPageView,
  trackToolUsage,
} from './utils/analyticsClient';
import {
  Archive,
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
  Briefcase,
  Calculator,
  CalendarDays,
  Camera,
  Captions,
  CaseSensitive,
  Check,
  ChevronDown,
  ChevronRight,
  Clapperboard,
  Clock,
  Code2,
  Combine,
  Contrast,
  Crop,
  Database,
  Dices,
  Eraser,
  EyeOff,
  FileCode,
  FileDiff,
  FileOutput,
  FilePen,
  FilePlus2,
  FileSearch,
  FileSpreadsheet,
  FileText,
  Film,
  Frame,
  GitCompare,
  Globe,
  Grid2x2,
  Grid3X3,
  Hash,
  Headphones,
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
  Mic,
  Minimize2,
  MonitorCheck,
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
  RotateCw,
  Ruler,
  ScanLine,
  ScanText,
  Scissors,
  Search,
  Send,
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
  Timer,
  TrendingUp,
  Type,
  Upload,
  User,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { ToolCategory, ToolDefinition, ToolId, TOOLS, getToolFormats, getToolText } from './types/tools';

import { CommandPalette } from './components/CommandPalette';
import { DonateModal } from './components/DonateModal';
import { MobileServicesMenu } from './components/MobileServicesMenu';
import { MobileRecentSheet, MobileSettingsSheet } from './components/MobileSheets';

function lazyTool<K extends string>(
  loader: () => Promise<Record<K, React.ComponentType>>,
  name: K
): React.LazyExoticComponent<React.ComponentType> {
  return lazy(async () => {
    try {
      const mod = await loader();
      return { default: mod[name] };
    } catch {
      const mod = await loader();
      return { default: mod[name] };
    }
  });
}

const StatsPage = lazy(async () => {
  try {
    const m = await import('./components/StatsPage');
    return { default: m.StatsPage };
  } catch {
    const m = await import('./components/StatsPage');
    return { default: m.StatsPage };
  }
});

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
const VideoTrimTool = lazyTool(() => import('./components/tools/VideoTrimTool'), 'VideoTrimTool');
const VideoFramesTool = lazyTool(() => import('./components/tools/VideoFramesTool'), 'VideoFramesTool');
const VideoToAudioTool = lazyTool(() => import('./components/tools/VideoToAudioTool'), 'VideoToAudioTool');
const VideoTransformTool = lazyTool(() => import('./components/tools/VideoTransformTool'), 'VideoTransformTool');
const PdfDiffTool = lazyTool(() => import('./components/tools/PdfDiffTool'), 'PdfDiffTool');
const PdfCensorTool = lazyTool(() => import('./components/tools/PdfCensorTool'), 'PdfCensorTool');
const CodeMinifierTool = lazyTool(() => import('./components/tools/CodeMinifierTool'), 'CodeMinifierTool');
const ResumeBuilderTool = lazyTool(() => import('./components/tools/ResumeBuilderTool'), 'ResumeBuilderTool');
const HashCheckerTool = lazyTool(() => import('./components/tools/HashCheckerTool'), 'HashCheckerTool');
const OcrStudioTool = lazyTool(() => import('./components/tools/OcrStudioTool'), 'OcrStudioTool');
const IdPhotoTool = lazyTool(() => import('./components/tools/IdPhotoTool'), 'IdPhotoTool');
const GifStudioTool = lazyTool(() => import('./components/tools/GifStudioTool'), 'GifStudioTool');
const ScreenRecorderTool = lazyTool(() => import('./components/tools/ScreenRecorderTool'), 'ScreenRecorderTool');
const PdfProtectTool = lazyTool(() => import('./components/tools/PdfProtectTool'), 'PdfProtectTool');
const DeviceTestTool = lazyTool(() => import('./components/tools/DeviceTestTool'), 'DeviceTestTool');
const SubtitleEditorTool = lazyTool(() => import('./components/tools/SubtitleEditorTool'), 'SubtitleEditorTool');
const RandomWheelTool = lazyTool(() => import('./components/tools/RandomWheelTool'), 'RandomWheelTool');
const FocusStudioTool = lazyTool(() => import('./components/tools/FocusStudioTool'), 'FocusStudioTool');
const LifeCalculatorsTool = lazyTool(() => import('./components/tools/LifeCalculatorsTool'), 'LifeCalculatorsTool');
const AudioTrimTool = lazyTool(() => import('./components/tools/AudioTrimTool'), 'AudioTrimTool');
const VoiceRecorderTool = lazyTool(() => import('./components/tools/VoiceRecorderTool'), 'VoiceRecorderTool');
const TextCounterTool = lazyTool(() => import('./components/tools/TextCounterTool'), 'TextCounterTool');
const ListCleanerTool = lazyTool(() => import('./components/tools/ListCleanerTool'), 'ListCleanerTool');
const LoremGenTool = lazyTool(() => import('./components/tools/LoremGenTool'), 'LoremGenTool');
const FileCryptoTool = lazyTool(() => import('./components/tools/FileCryptoTool'), 'FileCryptoTool');
const FileInspectorTool = lazyTool(() => import('./components/tools/FileInspectorTool'), 'FileInspectorTool');
const CssEffectsTool = lazyTool(() => import('./components/tools/CssEffectsTool'), 'CssEffectsTool');
const CurlConverterTool = lazyTool(() => import('./components/tools/CurlConverterTool'), 'CurlConverterTool');
const HttpSeoGenTool = lazyTool(() => import('./components/tools/HttpSeoGenTool'), 'HttpSeoGenTool');
const ReceiptGenTool = lazyTool(() => import('./components/tools/ReceiptGenTool'), 'ReceiptGenTool');
const UnitEconomicsTool = lazyTool(() => import('./components/tools/UnitEconomicsTool'), 'UnitEconomicsTool');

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
        <div className="p-6 text-center border border-[#E3E6EC] dark:border-[#262934] rounded-[10px] bg-[#FCFCFD] dark:bg-[#16181E] space-y-3">
          <p className="text-sm text-[#575E6B] dark:text-[#98A0AF]">{this.props.errorText}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="px-4 min-h-[36px] text-xs font-medium text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors duration-150"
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

const OctopusMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M6.2 9.4a5.8 5.8 0 0 1 11.6 0c0 2.55-1.35 4.25-3.5 4.65H9.7C7.55 13.65 6.2 11.95 6.2 9.4Z"
      className="fill-[#1D4ED8] dark:fill-[#3B82F6]"
    />
    <path
      d="M7.5 12.8C6.4 15.3 4.9 16.5 3.3 15.8M9.7 13.7C9.4 16.5 8.5 18.6 7.3 19.8M12 13.9V20.4M14.3 13.7C14.6 16.5 15.5 18.6 16.7 19.8M16.5 12.8C17.6 15.3 19.1 16.5 20.7 15.8"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      className="text-[#14161B] dark:text-[#ECEEF2]"
    />
    <circle cx="9.8" cy="9.4" r="1.15" className="fill-[#FCFCFD] dark:fill-[#101114]" />
    <circle cx="14.2" cy="9.4" r="1.15" className="fill-[#FCFCFD] dark:fill-[#101114]" />
  </svg>
);

const CATEGORY_ORDER: ToolCategory[] = [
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
];

const CATEGORY_META: Record<ToolCategory, { icon: IconComponent }> = {
  images: { icon: ImageIcon },
  video: { icon: Film },
  audio: { icon: Headphones },
  pdf: { icon: FileText },
  office: { icon: FileSpreadsheet },
  business: { icon: Briefcase },
  text: { icon: Type },
  security: { icon: ShieldCheck },
  dev: { icon: Code2 },
  design: { icon: Palette },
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
  'favicon-gen': Globe,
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
  'svg-minifier': Minimize2,
  'audio-studio': Music,
  'video-studio': Film,
  'video-trim': Scissors,
  'video-frames': Camera,
  'video-to-audio': Music,
  'video-transform': RotateCw,
  'pdf-diff': FileDiff,
  'pdf-censor': ShieldAlert,
  'code-minifier': FileCode,
  'resume-builder': User,
  'hash-checker': KeyRound,
  'ocr-studio': ScanText,
  'id-photo': UserCheck,
  'gif-studio': Clapperboard,
  'screen-recorder': Video,
  'pdf-protect': ShieldCheck,
  'device-test': MonitorCheck,
  'subtitle-editor': Captions,
  'random-wheel': Dices,
  'focus-studio': Timer,
  'life-calculators': Calculator,
  'audio-trim': Scissors,
  'voice-recorder': Mic,
  'text-counter': FileText,
  'list-cleaner': List,
  'lorem-gen': Type,
  'file-crypto': Lock,
  'file-inspector': FileSearch,
  'css-effects': Sparkles,
  'curl-converter': Send,
  'http-seo-gen': Globe,
  'receipt-gen': Receipt,
  'unit-economics': TrendingUp,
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
  const [isStatsRoute, setIsStatsRoute] = useState<boolean>(initialRoute.isStats);
  const [categoryFilter, setCategoryFilter] = useState<CatalogFilter>(initialRoute.category);
  const [currentPath, setCurrentPath] = useState<string>(window.location.pathname || '/');
  const [onlineCount, setOnlineCount] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarFilter, setSidebarFilter] = useState('');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<MobileSheet>('none');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [routedFile, setRoutedFile] = useState<{
    name: string;
    sizeLabel: string;
    ext: string;
    matchedIds: ToolId[];
  } | null>(null);
  const routerFileInputRef = useRef<HTMLInputElement>(null);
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
      video: focusCat === 'video',
      audio: focusCat === 'audio',
      pdf: focusCat === 'pdf',
      office: focusCat === 'office',
      business: focusCat === 'business',
      text: focusCat === 'text',
      security: focusCat === 'security',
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

  const refreshOnlineCount = async () => {
    const count = await fetchOnlineCount();
    if (typeof count === 'number') {
      setOnlineCount(count);
    }
  };

  useEffect(() => {
    if (!initialRoute.isStats) {
      trackPageView(lang);
      if (initialRoute.toolId) {
        trackToolUsage(initialRoute.toolId, lang);
      }
    }
    void refreshOnlineCount();

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        trackHeartbeat(lang);
        void refreshOnlineCount();
      }
    }, 35000);

    return () => window.clearInterval(timer);
    // Track initial visit and poll header online indicator once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const resolved = resolveRouteFromLocation(window.location.pathname, window.location.search);
      setActiveTool(resolved.toolId);
      setIsStatsRoute(resolved.isStats);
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
    setIsStatsRoute(false);
    setActiveTool(id);
    setMobileSheet('none');
    navigateTo(explicitPath || `/${id}`);
    trackToolUsage(id, lang);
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
    setIsStatsRoute(false);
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

  const matchToolsForFile = (fileName: string, mimeType = ''): ToolId[] => {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    if (ext === 'pdf' || mimeType === 'application/pdf') {
      return ['pdf-compress', 'pdf-merge', 'pdf-split', 'pdf-to-text', 'pdf-to-images', 'pdf-sign'];
    }
    if (ext === 'heic' || ext === 'heif') {
      return ['heic-converter', 'image-compress', 'image-resize', 'image-exif'];
    }
    if (ext === 'svg' || mimeType === 'image/svg+xml') {
      return ['svg-minifier', 'svg-to-png', 'favicon-gen', 'image-palette'];
    }
    if (['png', 'jpg', 'jpeg', 'webp', 'avif', 'bmp'].includes(ext) || mimeType.startsWith('image/')) {
      return ['image-compress', 'image-bg-remove', 'image-convert', 'image-resize', 'image-exif', 'ocr-studio'];
    }
    if (['xlsx', 'xls', 'ods', 'csv', 'tsv'].includes(ext)) {
      return ['excel-viewer', 'excel-convert', 'excel-merge', 'csv-json', 'excel-split'];
    }
    if (['docx', 'doc', 'rtf'].includes(ext)) {
      return ['word-reader', 'word-to-pdf', 'word-tables-to-excel', 'word-template', 'office-diff'];
    }
    if (['json', 'yaml', 'yml', 'xml', 'toml', 'sql', 'js', 'ts', 'css', 'html', 'md'].includes(ext)) {
      return ['json-studio', 'config-convert', 'code-minifier', 'sql-formatter', 'text-diff', 'markdown-editor'];
    }
    if (['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'].includes(ext) || mimeType.startsWith('audio/')) {
      return ['audio-trim', 'audio-studio', 'subtitle-editor', 'file-crypto'];
    }
    if (['mp4', 'mov', 'webm', 'mkv', 'avi'].includes(ext) || mimeType.startsWith('video/')) {
      return [
        'video-studio',
        'video-trim',
        'video-frames',
        'video-to-audio',
        'video-transform',
        'gif-studio',
        'subtitle-editor',
      ];
    }
    if (ext === 'gif') {
      return ['gif-studio', 'image-compress', 'image-resize'];
    }
    if (ext === 'oct') {
      return ['file-crypto', 'file-inspector'];
    }
    if (ext === 'zip') {
      return ['zip-studio', 'hash-checker', 'file-crypto', 'file-inspector'];
    }
    return ['file-inspector', 'hash-checker', 'file-crypto', 'zip-studio', 'base64-url', 'text-diff'];
  };

  const handleRouteFile = (file: File) => {
    const ext = (file.name.split('.').pop() || 'FILE').toUpperCase();
    const kb = file.size / 1024;
    const sizeLabel = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(kb))} KB`;
    setRoutedFile({
      name: file.name,
      sizeLabel,
      ext,
      matchedIds: matchToolsForFile(file.name, file.type),
    });
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<ToolCategory, number> = {
      images: 0,
      video: 0,
      audio: 0,
      pdf: 0,
      office: 0,
      business: 0,
      text: 0,
      security: 0,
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
      isStats: isStatsRoute,
    });
  }, [activeDef, categoryFilter, lang, currentPath, isStatsRoute]);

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
      case 'video-trim':
        return <VideoTrimTool />;
      case 'video-frames':
        return <VideoFramesTool />;
      case 'video-to-audio':
        return <VideoToAudioTool />;
      case 'video-transform':
        return <VideoTransformTool />;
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
      case 'ocr-studio':
        return <OcrStudioTool />;
      case 'id-photo':
        return <IdPhotoTool />;
      case 'gif-studio':
        return <GifStudioTool />;
      case 'screen-recorder':
        return <ScreenRecorderTool />;
      case 'pdf-protect':
        return <PdfProtectTool />;
      case 'device-test':
        return <DeviceTestTool />;
      case 'subtitle-editor':
        return <SubtitleEditorTool />;
      case 'random-wheel':
        return <RandomWheelTool />;
      case 'focus-studio':
        return <FocusStudioTool />;
      case 'life-calculators':
        return <LifeCalculatorsTool />;
      case 'audio-trim':
        return <AudioTrimTool />;
      case 'voice-recorder':
        return <VoiceRecorderTool />;
      case 'text-counter':
        return <TextCounterTool />;
      case 'list-cleaner':
        return <ListCleanerTool />;
      case 'lorem-gen':
        return <LoremGenTool />;
      case 'file-crypto':
        return <FileCryptoTool />;
      case 'file-inspector':
        return <FileInspectorTool />;
      case 'css-effects':
        return <CssEffectsTool />;
      case 'curl-converter':
        return <CurlConverterTool />;
      case 'http-seo-gen':
        return <HttpSeoGenTool />;
      case 'receipt-gen':
        return <ReceiptGenTool />;
      case 'unit-economics':
        return <UnitEconomicsTool />;
    }
  };

  const currentLangInfo = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const sidebarQ = sidebarFilter.trim().toLowerCase();

  return (
    <LangContext.Provider value={{ lang, setLang, t, tx }}>
      <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F7F9] text-[#14161B] dark:bg-[#101114] dark:text-[#ECEEF2]">
        {/* Desktop Collapsible Instrument Sidebar (lg+) */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 border-e border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E] sticky top-0 h-screen z-30 transition-[width] duration-150 ${
            sidebarCollapsed ? 'w-[56px]' : 'w-[248px]'
          }`}
        >
          {/* Sidebar Brand Header */}
          <div
            className={`h-12 px-3 border-b border-[#E3E6EC] dark:border-[#262934] flex items-center shrink-0 ${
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
              className="font-display text-sm font-bold tracking-tight text-[#14161B] dark:text-[#ECEEF2] inline-flex items-center gap-2.5 hover:opacity-85 transition-opacity duration-150 whitespace-nowrap shrink-0"
              title={t('brand')}
            >
              <span className="w-7 h-7 rounded-lg border border-[#E3E6EC] dark:border-[#262934] bg-[#EFF1F5] dark:bg-[#1D2028] flex items-center justify-center shrink-0">
                <OctopusMark className="w-4 h-4" />
              </span>
              {!sidebarCollapsed && (
                <span className="flex items-baseline gap-1.5">
                  <span>{t('brand')}</span>
                  <span className="font-mono text-[10px] font-medium text-[#767E8C] dark:text-[#6C7484] tabular-nums">
                    {TOOLS.length}
                  </span>
                </span>
              )}
            </a>
          </div>

          {sidebarCollapsed ? (
            /* Compact Monochrome Icon Rail */
            <div className="flex-1 py-3 px-1.5 flex flex-col items-center gap-1 overflow-y-auto no-scrollbar">
              <button
                type="button"
                onClick={() => selectCategory('all', false)}
                title={t('allTools')}
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors duration-150 ${
                  !activeTool && !isStatsRoute && categoryFilter === 'all'
                    ? 'bg-[#EEF3FE] text-[#1D4ED8] dark:bg-[#17223B] dark:text-[#60A5FA]'
                    : 'text-[#575E6B] dark:text-[#98A0AF] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                title={`${t('quickSearch')} (⌘K)`}
                className="w-10 h-10 rounded-lg flex items-center justify-center text-[#575E6B] dark:text-[#98A0AF] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028] transition-colors duration-150"
              >
                <Search className="w-4 h-4" />
              </button>

              <div className="w-6 h-px bg-[#E3E6EC] dark:bg-[#262934] my-1" />

              {CATEGORY_ORDER.map((cat) => {
                const CatIcon = CATEGORY_META[cat].icon;
                const isActive = activeDef?.category === cat || (!activeDef && !isStatsRoute && categoryFilter === cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => selectCategory(cat)}
                    title={`${t(cat)} (${categoryCounts[cat]})`}
                    className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors duration-150 ${
                      isActive
                        ? 'bg-[#EEF3FE] text-[#1D4ED8] dark:bg-[#17223B] dark:text-[#60A5FA]'
                        : 'text-[#575E6B] dark:text-[#98A0AF] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028]'
                    }`}
                  >
                    <CatIcon className="w-4 h-4" />
                  </button>
                );
              })}

              {favoriteTools.length > 0 && (
                <>
                  <div className="w-6 h-px bg-[#E3E6EC] dark:bg-[#262934] my-1" />
                  <button
                    type="button"
                    onClick={() => selectCategory('favorites')}
                    title={`${t('favorites')} (${favoriteTools.length})`}
                    className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors duration-150 ${
                      !activeDef && !isStatsRoute && categoryFilter === 'favorites'
                        ? 'bg-[#EEF3FE] text-[#1D4ED8] dark:bg-[#17223B] dark:text-[#60A5FA]'
                        : 'text-[#575E6B] dark:text-[#98A0AF] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028]'
                    }`}
                  >
                    <Star className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          ) : (
            /* Expanded Clean Instrument Tree */
            <>
              <div className="p-2.5 border-b border-[#E3E6EC] dark:border-[#262934] shrink-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#767E8C] dark:text-[#6C7484] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={sidebarFilter}
                    onChange={(e) => setSidebarFilter(e.target.value)}
                    placeholder={t('toolsFilterPlaceholder')}
                    className="w-full h-8 ps-8 pe-6 text-xs bg-[#F6F7F9] dark:bg-[#101114] border border-[#E3E6EC] dark:border-[#262934] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] text-[#14161B] dark:text-[#ECEEF2] placeholder:text-[#767E8C]"
                  />
                  {sidebarFilter && (
                    <button
                      type="button"
                      onClick={() => setSidebarFilter('')}
                      aria-label={t('clear')}
                      className="absolute end-1.5 top-1/2 -translate-y-1/2 p-0.5 text-[#767E8C] hover:text-[#14161B] dark:hover:text-[#ECEEF2]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <nav className="flex-1 p-2 space-y-2 overflow-y-auto thin-scrollbar" aria-label={t('categories')}>
                <a
                  href="/"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      selectCategory('all', false);
                    }
                  }}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 ${
                    !activeTool && !isStatsRoute && categoryFilter === 'all'
                      ? 'bg-[#EEF3FE] text-[#1D4ED8] dark:bg-[#17223B] dark:text-[#60A5FA] font-semibold'
                      : 'text-[#575E6B] dark:text-[#98A0AF] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028] hover:text-[#14161B] dark:hover:text-[#ECEEF2]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t('allTools')}</span>
                  </span>
                  <span className="font-mono text-[11px] opacity-75 tabular-nums shrink-0">
                    {TOOLS.length}
                  </span>
                </a>

                {favoriteTools.length > 0 && !sidebarQ && (
                  <div className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => selectCategory('favorites')}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 ${
                        !activeTool && !isStatsRoute && categoryFilter === 'favorites'
                          ? 'bg-[#EEF3FE] text-[#1D4ED8] dark:bg-[#17223B] dark:text-[#60A5FA]'
                          : 'text-[#575E6B] dark:text-[#98A0AF] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028] hover:text-[#14161B] dark:hover:text-[#ECEEF2]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Star className="w-3.5 h-3.5 shrink-0 text-[#D97706] fill-[#D97706]" />
                        <span className="truncate">{t('favorites')}</span>
                      </span>
                      <span className="font-mono text-[11px] opacity-75 tabular-nums">{favoriteTools.length}</span>
                    </button>
                    <div className="space-y-0.5 ps-2 border-s border-[#E3E6EC] dark:border-[#262934] ms-3">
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
                            className={`w-full flex items-center gap-2 px-2 py-1 rounded-md text-xs transition-colors duration-150 ${
                              isActiveTool
                                ? 'bg-[#EEF3FE] text-[#1D4ED8] dark:bg-[#17223B] dark:text-[#60A5FA] font-medium'
                                : 'text-[#575E6B] dark:text-[#98A0AF] hover:text-[#14161B] dark:hover:text-[#ECEEF2] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028]'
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

                <div className="space-y-1">
                  {CATEGORY_ORDER.map((cat) => {
                    const CatIcon = CATEGORY_META[cat].icon;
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
                    const isCatSelected =
                      activeDef?.category === cat || (!activeDef && !isStatsRoute && categoryFilter === cat);

                    return (
                      <div key={cat} className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCats((prev) => ({ ...prev, [cat]: !prev[cat] }))
                          }
                          aria-expanded={isExpanded}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 min-w-0 ${
                            isCatSelected
                              ? 'bg-[#EFF1F5] dark:bg-[#1D2028] text-[#14161B] dark:text-[#ECEEF2]'
                              : 'text-[#575E6B] dark:text-[#98A0AF] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028] hover:text-[#14161B] dark:hover:text-[#ECEEF2]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <CatIcon
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isCatSelected ? 'text-[#1D4ED8] dark:text-[#60A5FA]' : 'text-[#767E8C] dark:text-[#6C7484]'
                              }`}
                            />
                            <span className="truncate">
                              {t(`short${cat.charAt(0).toUpperCase()}${cat.slice(1)}`)}
                            </span>
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono text-[11px] text-[#767E8C] dark:text-[#6C7484] tabular-nums">
                              {catTools.length}
                            </span>
                            <ChevronDown
                              className={`w-3 h-3 text-[#767E8C] transition-transform duration-150 ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="space-y-0.5 ps-2 border-s border-[#E3E6EC] dark:border-[#262934] ms-3.5">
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
                                  className={`w-full flex items-center gap-2 px-2 py-1 rounded-md text-xs transition-colors duration-150 ${
                                    isActiveTool
                                      ? 'bg-[#EEF3FE] text-[#1D4ED8] dark:bg-[#17223B] dark:text-[#60A5FA] font-semibold'
                                      : 'text-[#575E6B] dark:text-[#98A0AF] hover:text-[#14161B] dark:hover:text-[#ECEEF2] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028]'
                                  }`}
                                >
                                  <ToolIcon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                                  <span className="truncate">{getToolText(tool, lang).shortTitle}</span>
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

          {/* Sidebar Privacy Footer */}
          <div className="px-3 py-2.5 border-t border-[#E3E6EC] dark:border-[#262934] shrink-0">
            {sidebarCollapsed ? (
              <div
                className="flex justify-center text-[#575E6B] dark:text-[#98A0AF]"
                title={t('privacyBadge')}
              >
                <ShieldCheck className="w-4 h-4" />
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#575E6B] dark:text-[#98A0AF]">
                <span className="inline-flex items-center gap-1.5 font-medium truncate">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  <span className="truncate">{t('zeroBytes')}</span>
                </span>
                <span className="font-mono text-[10px] text-[#767E8C] dark:text-[#6C7484] shrink-0">Local</span>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Compact Top Bar (48px) */}
          <header className="sticky top-0 z-30 h-12 border-b border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E]">
            <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
              {/* Left Zone: Sidebar Toggle + Breadcrumbs or Category Links */}
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed((c) => !c)}
                  aria-label={sidebarCollapsed ? t('expandSidebar') : t('collapseSidebar')}
                  title={sidebarCollapsed ? t('expandSidebar') : t('collapseSidebar')}
                  className="hidden lg:inline-flex w-8 h-8 items-center justify-center rounded-lg text-[#575E6B] hover:text-[#14161B] dark:text-[#98A0AF] dark:hover:text-[#ECEEF2] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028] transition-colors duration-150 shrink-0"
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen className="w-4 h-4" />
                  ) : (
                    <PanelLeftClose className="w-4 h-4" />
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
                  className="lg:hidden font-display text-sm font-bold tracking-tight text-[#14161B] dark:text-[#ECEEF2] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span className="w-6 h-6 rounded-md border border-[#E3E6EC] dark:border-[#262934] bg-[#EFF1F5] dark:bg-[#1D2028] flex items-center justify-center shrink-0">
                    <OctopusMark className="w-3.5 h-3.5" />
                  </span>
                  <span>{t('brand')}</span>
                </a>

                {activeDef ? (
                  <nav
                    aria-label="Breadcrumb"
                    className="hidden lg:flex items-center gap-1.5 text-xs text-[#575E6B] dark:text-[#98A0AF] min-w-0"
                  >
                    <a
                      href="/"
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                          e.preventDefault();
                          selectCategory('all', false);
                        }
                      }}
                      className="hover:text-[#14161B] dark:hover:text-[#ECEEF2] transition-colors duration-150 whitespace-nowrap shrink-0"
                    >
                      {t('allTools')}
                    </a>
                    <ChevronRight className="w-3.5 h-3.5 opacity-55 shrink-0 rtl:rotate-180" />
                    <a
                      href={`/category/${activeDef.category}`}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                          e.preventDefault();
                          selectCategory(activeDef.category);
                        }
                      }}
                      className="font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
                    >
                      {t(activeDef.category)}
                    </a>
                    <ChevronRight className="w-3.5 h-3.5 opacity-55 shrink-0 rtl:rotate-180" />
                    <span className="font-semibold text-[#14161B] dark:text-[#ECEEF2] truncate max-w-[260px]">
                      {getToolText(activeDef, lang).title}
                    </span>
                  </nav>
                ) : (
                  <nav
                    aria-label={t('categories')}
                    className="hidden xl:flex items-center gap-3.5 text-xs font-medium text-[#575E6B] dark:text-[#98A0AF] overflow-x-auto no-scrollbar"
                  >
                    {CATEGORY_ORDER.map((cat) => {
                      const isActive = !isStatsRoute && categoryFilter === cat;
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
                          className={`h-12 inline-flex items-center border-b-2 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                            isActive
                              ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#14161B] dark:text-[#ECEEF2] font-semibold'
                              : 'border-transparent hover:text-[#14161B] dark:hover:text-[#ECEEF2]'
                          }`}
                        >
                          <span>{t(shortKey)}</span>
                        </a>
                      );
                    })}
                  </nav>
                )}
              </div>

              {/* Right Zone: Live Online Widget, ⌘K Search, Language, Theme, Donate */}
              <div className="flex items-center gap-1.5 shrink-0">
                <div
                  title={tx('Сейчас на сайте')}
                  aria-label={tx('Сейчас на сайте')}
                  className="inline-flex items-center gap-1.5 px-2.5 h-8 text-xs font-mono font-medium text-[#14161B] dark:text-[#ECEEF2] bg-[#EFF1F5] dark:bg-[#1D2028] border border-[#E3E6EC] dark:border-[#262934] rounded-lg whitespace-nowrap shrink-0 tabular-nums select-none"
                >
                  <span className="relative flex h-1.5 w-1.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#15803D] dark:bg-[#4ADE80] opacity-65" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#15803D] dark:bg-[#4ADE80]" />
                  </span>
                  <span>{onlineCount !== null ? onlineCount : '—'}</span>
                  <span className="hidden sm:inline font-sans text-[11px] text-[#575E6B] dark:text-[#98A0AF]">{tx('онлайн')}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label={t('quickSearch')}
                  className="inline-flex items-center justify-center gap-2 px-2.5 h-8 text-xs text-[#575E6B] dark:text-[#98A0AF] bg-[#F6F7F9] dark:bg-[#101114] hover:border-[#CFD5DF] dark:hover:border-[#353A48] hover:text-[#14161B] dark:hover:text-[#ECEEF2] border border-[#E3E6EC] dark:border-[#262934] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <Search className="w-3.5 h-3.5 text-[#767E8C]" />
                  <span className="hidden sm:inline">{t('quickSearch')}</span>
                  <span className="hidden md:inline font-mono text-[10px] text-[#767E8C] bg-[#FCFCFD] dark:bg-[#16181E] px-1 py-0.5 rounded border border-[#E3E6EC] dark:border-[#262934]">
                    ⌘K
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileSheet((prev) => (prev === 'services' ? 'none' : 'services'))}
                  className="hidden md:inline-flex lg:hidden items-center gap-1.5 px-2.5 h-8 text-xs font-medium text-[#575E6B] dark:text-[#98A0AF] bg-[#F6F7F9] dark:bg-[#101114] border border-[#E3E6EC] dark:border-[#262934] rounded-lg whitespace-nowrap shrink-0"
                >
                  <Menu className="w-3.5 h-3.5" />
                  <span>{t('services')}</span>
                </button>

                {/* Language Dropdown */}
                <div className="relative" ref={langMenuRef}>
                  <button
                    type="button"
                    onClick={() => setLangMenuOpen((v) => !v)}
                    aria-expanded={langMenuOpen}
                    aria-label={t('languageLabel')}
                    className="inline-flex items-center gap-1 px-2 h-8 text-xs font-medium text-[#575E6B] dark:text-[#98A0AF] hover:border-[#CFD5DF] dark:hover:border-[#353A48] hover:text-[#14161B] dark:hover:text-[#ECEEF2] border border-[#E3E6EC] dark:border-[#262934] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#767E8C] shrink-0" />
                    <span className="uppercase font-mono text-[11px]">{currentLangInfo.code}</span>
                    <ChevronDown className="w-3 h-3 text-[#767E8C] shrink-0" />
                  </button>

                  {langMenuOpen && (
                    <div
                      role="menu"
                      className="animate-modal-in absolute end-0 mt-1.5 w-44 rounded-[10px] border border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E] py-1 z-50 shadow-sm"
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
                          className={`w-full px-3 py-1.5 text-xs flex items-center justify-between gap-2 transition-colors duration-150 ${
                            lang === l.code
                              ? 'bg-[#EEF3FE] dark:bg-[#17223B] text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
                              : 'text-[#575E6B] dark:text-[#98A0AF] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028] hover:text-[#14161B] dark:hover:text-[#ECEEF2]'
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
                  className="hidden md:inline-flex w-8 h-8 items-center justify-center rounded-lg border border-[#E3E6EC] dark:border-[#262934] text-[#575E6B] dark:text-[#98A0AF] hover:text-[#14161B] dark:hover:text-[#ECEEF2] hover:bg-[#EFF1F5] dark:hover:bg-[#1D2028] transition-colors duration-150 shrink-0"
                >
                  {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>

                {/* Primary Cobalt Donate CTA */}
                <button
                  type="button"
                  onClick={() => setDonateOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-8 text-xs font-medium text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <Heart className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden min-[380px]:inline">{t('donateBtn')}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Main Viewport */}
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 md:py-6">
            {isStatsRoute ? (
              <Suspense
                fallback={
                  <div className="p-8 text-center border border-[#E3E6EC] dark:border-[#262934] rounded-[10px] bg-[#FCFCFD] dark:bg-[#16181E] text-xs text-[#575E6B] dark:text-[#98A0AF]">
                    {t('loading')}
                  </div>
                }
              >
                <StatsPage
                  onBackHome={() => selectCategory('all', false)}
                  onOpenTool={(id) => openTool(id)}
                  toolIcons={TOOL_ICONS}
                />
              </Suspense>
            ) : !activeDef ? (
              <div className="space-y-5 animate-panel-in">
                {/* Straight-to-Work Launch Header + Unified Search & File Router */}
                <section className="rounded-[10px] border border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E] p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <h1 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] leading-[1.2] text-balance text-[#14161B] dark:text-[#ECEEF2]">
                        {lang === 'ru'
                          ? 'Работайте с файлами, фото и кодом прямо в браузере'
                          : lang === 'en'
                          ? 'Work with files, photos & code right in your browser'
                          : lang === 'ja'
                          ? 'ブラウザだけでファイル・写真・コードを処理'
                          : lang === 'ko'
                          ? '브라우저에서 바로 파일, 사진, 코드 작업'
                          : lang === 'ar'
                          ? 'اعمل على الملفات والصور والبرمجة مباشرة في متصفحك'
                          : lang === 'zh'
                          ? '在浏览器中直接处理文件、照片与代码'
                          : 'Travaillez avec fichiers, photos et code dans le navigateur'}
                      </h1>
                      <p className="text-xs sm:text-[13px] text-[#575E6B] dark:text-[#98A0AF] leading-relaxed">
                        {t('heroDesc')}
                      </p>
                    </div>
                    <p className="font-mono text-[11px] text-[#767E8C] dark:text-[#6C7484] tabular-nums sm:whitespace-nowrap shrink-0">
                      {TOOLS.length} {t('servicesCountSuffix')} · {t('freePrice')} · {t('noServer')}
                    </p>
                  </div>

                  {/* Unified Search + Compact File Drop Strip */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
                    {/* Inline Live Filter + ⌘K Trigger */}
                    <div className="lg:col-span-6 relative flex items-center">
                      <Search className="w-4 h-4 text-[#767E8C] dark:text-[#6C7484] absolute start-3 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t('searchPlaceholder')}
                        className="w-full h-10 ps-9 pe-20 text-sm sm:text-xs bg-[#F6F7F9] dark:bg-[#101114] border border-[#E3E6EC] dark:border-[#262934] rounded-lg focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] text-[#14161B] dark:text-[#ECEEF2] placeholder:text-[#767E8C] transition-colors duration-150"
                      />
                      <div className="absolute end-1.5 flex items-center gap-1">
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label={t('clear')}
                            className="p-1.5 text-[#767E8C] hover:text-[#14161B] dark:hover:text-[#ECEEF2] rounded"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPaletteOpen(true)}
                          className="hidden sm:inline-flex items-center px-1.5 py-0.5 font-mono text-[10px] text-[#767E8C] bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] hover:border-[#CFD5DF] dark:hover:border-[#353A48] rounded transition-colors duration-150"
                          title={t('quickSearch')}
                        >
                          ⌘K
                        </button>
                      </div>
                    </div>

                    {/* Compact Smart File Drop Router */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(true);
                      }}
                      onDragLeave={() => setIsDraggingFile(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingFile(false);
                        const dropped = e.dataTransfer.files?.[0];
                        if (dropped) handleRouteFile(dropped);
                      }}
                      className={`lg:col-span-6 rounded-lg border border-dashed transition-colors duration-150 px-3 py-2 flex flex-col justify-center ${
                        isDraggingFile
                          ? 'border-[#1D4ED8] bg-[#EEF3FE] dark:border-[#3B82F6] dark:bg-[#17223B]'
                          : 'border-[#CFD5DF] dark:border-[#323746] bg-[#F6F7F9] dark:bg-[#101114]'
                      }`}
                    >
                      <input
                        ref={routerFileInputRef}
                        type="file"
                        className="sr-only"
                        onChange={(e) => {
                          const picked = e.target.files?.[0];
                          if (picked) handleRouteFile(picked);
                          e.target.value = '';
                        }}
                      />

                      {!routedFile ? (
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <Upload className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                            <p className="text-xs text-[#575E6B] dark:text-[#98A0AF] leading-snug">
                              {tx('Перетащите файл сюда — подберём нужный инструмент')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => routerFileInputRef.current?.click()}
                            className="px-2.5 h-7 text-[11px] font-medium text-[#14161B] dark:text-[#ECEEF2] bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0"
                          >
                            {tx('Выбрать файл')}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#1D4ED8] text-[#FCFCFD] dark:bg-[#3B82F6]">
                                {routedFile.ext}
                              </span>
                              <span className="font-medium text-[#14161B] dark:text-[#ECEEF2] truncate">
                                {routedFile.name}
                              </span>
                              <span className="font-mono text-[11px] text-[#767E8C] tabular-nums shrink-0">
                                {routedFile.sizeLabel}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setRoutedFile(null)}
                              className="text-[11px] font-medium text-[#575E6B] hover:text-[#14161B] dark:text-[#98A0AF] dark:hover:text-[#ECEEF2] shrink-0"
                            >
                              {tx('Сбросить')}
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {routedFile.matchedIds.slice(0, 4).map((mId) => {
                              const def = TOOLS.find((item) => item.id === mId);
                              if (!def) return null;
                              const MIcon = TOOL_ICONS[def.id];
                              return (
                                <button
                                  key={def.id}
                                  type="button"
                                  onClick={() => openTool(def.id)}
                                  className="px-2.5 h-7 rounded-md border border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] inline-flex items-center gap-1.5 text-[11px] font-medium text-[#14161B] dark:text-[#ECEEF2] transition-colors duration-150"
                                >
                                  <MIcon className="w-3 h-3 text-[#1D4ED8] dark:text-[#60A5FA]" />
                                  <span>{getToolText(def, lang).shortTitle}</span>
                                  <ArrowUpRight className="w-3 h-3 text-[#767E8C]" />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                {/* Favorites & Recent Quick-Access Strip */}
                {(favoriteTools.length > 0 || (showRecentBar && recentTools.length > 0)) && !searchQuery && (
                  <section className="space-y-2">
                    {favoriteTools.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#575E6B] dark:text-[#98A0AF] me-1">
                          <Star className="w-3 h-3 fill-[#D97706] text-[#D97706]" />
                          {t('favorites')}:
                        </span>
                        {favoriteTools.slice(0, 6).map((tool) => {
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
                              className="inline-flex items-center gap-1.5 px-2.5 h-7 bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] rounded-lg text-xs font-medium text-[#14161B] dark:text-[#ECEEF2] whitespace-nowrap shrink-0 transition-colors duration-150"
                            >
                              <ToolIcon className="w-3 h-3 text-[#1D4ED8] dark:text-[#60A5FA]" />
                              <span>{getToolText(tool, lang).shortTitle}</span>
                            </a>
                          );
                        })}
                      </div>
                    )}

                    {showRecentBar && recentTools.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#575E6B] dark:text-[#98A0AF] me-1">
                          <History className="w-3 h-3" />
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
                              className="inline-flex items-center gap-1.5 px-2.5 h-7 bg-[#FCFCFD] dark:bg-[#16181E] border border-[#E3E6EC] dark:border-[#262934] hover:border-[#CFD5DF] dark:hover:border-[#353A48] rounded-lg text-xs font-medium text-[#14161B] dark:text-[#ECEEF2] whitespace-nowrap shrink-0 transition-colors duration-150"
                            >
                              <ToolIcon className="w-3 h-3 text-[#767E8C]" />
                              <span>{getToolText(tool, lang).shortTitle}</span>
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}

                {/* Catalog Filter Bar & Grid/List Switcher */}
                <section id="catalog" className="scroll-mt-16 flex flex-wrap items-center justify-between gap-2.5 pt-1">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
                    <button
                      type="button"
                      onClick={() => selectCategory('all', false)}
                      className={`inline-flex items-center px-3 h-8 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors duration-150 ${
                        categoryFilter === 'all'
                          ? 'bg-[#1D4ED8] text-[#FCFCFD] dark:bg-[#3B82F6]'
                          : 'bg-[#FCFCFD] dark:bg-[#16181E] text-[#575E6B] dark:text-[#98A0AF] border border-[#E3E6EC] dark:border-[#262934] hover:text-[#14161B] dark:hover:text-[#ECEEF2]'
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
                        className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors duration-150 ${
                          categoryFilter === 'favorites'
                            ? 'bg-[#1D4ED8] text-[#FCFCFD] dark:bg-[#3B82F6]'
                            : 'bg-[#FCFCFD] dark:bg-[#16181E] text-[#575E6B] dark:text-[#98A0AF] border border-[#E3E6EC] dark:border-[#262934] hover:text-[#14161B] dark:hover:text-[#ECEEF2]'
                        }`}
                      >
                        <Star className="w-3 h-3" />
                        <span>{t('favorites')}</span>
                        <span className="font-mono opacity-75 tabular-nums">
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
                          className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors duration-150 ${
                            isActive
                              ? 'bg-[#1D4ED8] text-[#FCFCFD] dark:bg-[#3B82F6]'
                              : 'bg-[#FCFCFD] dark:bg-[#16181E] text-[#575E6B] dark:text-[#98A0AF] border border-[#E3E6EC] dark:border-[#262934] hover:text-[#14161B] dark:hover:text-[#ECEEF2]'
                          }`}
                        >
                          <span>{t(shortKey)}</span>
                          <span className="font-mono opacity-75 tabular-nums">
                            {categoryCounts[cat]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* View Mode Switcher */}
                  <div className="inline-flex items-center p-0.5 bg-[#EFF1F5] dark:bg-[#1D2028] border border-[#E3E6EC] dark:border-[#262934] rounded-lg shrink-0">
                    <button
                      type="button"
                      onClick={() => setCatalogView('grid')}
                      aria-label={t('viewGrid')}
                      title={t('viewGrid')}
                      className={`inline-flex items-center gap-1.5 px-2.5 h-7 text-xs font-medium rounded-md transition-colors duration-150 ${
                        catalogView === 'grid'
                          ? 'bg-[#FCFCFD] dark:bg-[#16181E] text-[#14161B] dark:text-[#ECEEF2]'
                          : 'text-[#575E6B] dark:text-[#98A0AF] hover:text-[#14161B] dark:hover:text-[#ECEEF2]'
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
                      className={`inline-flex items-center gap-1.5 px-2.5 h-7 text-xs font-medium rounded-md transition-colors duration-150 ${
                        catalogView === 'list'
                          ? 'bg-[#FCFCFD] dark:bg-[#16181E] text-[#14161B] dark:text-[#ECEEF2]'
                          : 'text-[#575E6B] dark:text-[#98A0AF] hover:text-[#14161B] dark:hover:text-[#ECEEF2]'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{t('viewList')}</span>
                    </button>
                  </div>
                </section>

                {/* Directory Sections */}
                {groupedCategories.length === 0 ? (
                  <div className="py-12 px-4 text-center border border-[#E3E6EC] dark:border-[#262934] rounded-[10px] bg-[#FCFCFD] dark:bg-[#16181E]">
                    <p className="text-sm text-[#575E6B] dark:text-[#98A0AF]">
                      {t('noResults')} «{searchQuery}».
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        selectCategory('all', false);
                      }}
                      className="mt-3 px-4 min-h-[36px] text-xs font-medium text-[#FCFCFD] bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-lg transition-colors duration-150"
                    >
                      {t('showAllCategories')}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {groupedCategories.map(({ category, items }) => {
                      const CatIcon = CATEGORY_META[category].icon;

                      return (
                        <section key={category} className="space-y-2.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1 border-b border-[#E3E6EC] dark:border-[#262934]">
                            <div className="flex items-center gap-2 min-w-0">
                              <CatIcon className="w-3.5 h-3.5 shrink-0 text-[#575E6B] dark:text-[#98A0AF]" />
                              <h2 className="font-display text-sm font-semibold text-[#14161B] dark:text-[#ECEEF2] truncate">
                                <a
                                  href={`/category/${category}`}
                                  onClick={(e) => {
                                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                      e.preventDefault();
                                      selectCategory(category);
                                    }
                                  }}
                                  className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors duration-150"
                                >
                                  {t(category)}
                                </a>
                              </h2>
                            </div>
                            <p className="text-xs text-[#767E8C] dark:text-[#6C7484]">
                              {t(`${category}Sub`)}{' '}
                              <span aria-hidden="true">·</span>{' '}
                              <span className="font-mono tabular-nums">{items.length}</span>
                            </p>
                          </div>

                          {catalogView === 'list' ? (
                            /* Clean Hairlined List View */
                            <div className="border border-[#E3E6EC] dark:border-[#262934] rounded-[10px] bg-[#FCFCFD] dark:bg-[#16181E] overflow-hidden divide-y divide-[#E3E6EC] dark:divide-[#262934]">
                              {items.map((tool: ToolDefinition) => {
                                const ToolIcon = TOOL_ICONS[tool.id];
                                const isFav = favoriteIds.includes(tool.id);
                                const loc = getToolText(tool, lang);

                                return (
                                  <div
                                    key={tool.id}
                                    className="group flex items-center justify-between gap-3 px-3.5 min-h-[44px] py-2 hover:bg-[#F2F4F7] dark:hover:bg-[#1C1F27] transition-colors duration-150"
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
                                      <ToolIcon className="w-3.5 h-3.5 shrink-0 text-[#767E8C] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors duration-150" />
                                      <span className="text-[13px] font-medium text-[#14161B] dark:text-[#ECEEF2] truncate sm:w-56 shrink-0">
                                        {loc.title}
                                      </span>
                                      <span className="hidden md:block text-xs text-[#575E6B] dark:text-[#98A0AF] truncate flex-1">
                                        {loc.description}
                                      </span>
                                    </a>

                                    <div className="flex items-center gap-3 shrink-0">
                                      <span className="hidden sm:inline font-mono text-[11px] text-[#767E8C] dark:text-[#6C7484] tabular-nums">
                                        {getToolFormats(tool, lang)}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={(e) => toggleFavorite(tool.id, e)}
                                        aria-label={isFav ? t('removeFavorite') : t('addFavorite')}
                                        className={`p-1 rounded transition-colors duration-150 ${
                                          isFav
                                            ? 'text-[#D97706]'
                                            : 'text-[#CFD5DF] dark:text-[#353A48] hover:text-[#D97706]'
                                        }`}
                                      >
                                        <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#D97706]' : ''}`} />
                                      </button>
                                      <a
                                        href={`/${tool.id}`}
                                        aria-label={loc.title}
                                        onClick={(e) => {
                                          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                            e.preventDefault();
                                            openTool(tool.id);
                                          }
                                        }}
                                        className="text-[#767E8C] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors duration-150"
                                      >
                                        <ArrowUpRight className="w-3.5 h-3.5" />
                                      </a>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            /* Compact Clean Tool Cards Grid (10px radius, no colored icon squares) */
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                              {items.map((tool: ToolDefinition) => {
                                const isFav = favoriteIds.includes(tool.id);
                                const loc = getToolText(tool, lang);

                                return (
                                  <div
                                    key={tool.id}
                                    className="relative group rounded-[10px] border border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E] hover:bg-[#F2F4F7] dark:hover:bg-[#1C1F27] hover:border-[#CFD5DF] dark:hover:border-[#353A48] transition-colors duration-150"
                                  >
                                    <a
                                      href={`/${tool.id}`}
                                      onClick={(e) => {
                                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                          e.preventDefault();
                                          openTool(tool.id);
                                        }
                                      }}
                                      className="p-3.5 text-start flex flex-col justify-between gap-2 h-full rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] dark:focus-visible:ring-[#3B82F6]"
                                    >
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between gap-2 pe-6 font-mono text-[11px] text-[#767E8C] dark:text-[#6C7484]">
                                          <span className="truncate">
                                            {loc.categoryLabel} · {getToolFormats(tool, lang)}
                                          </span>
                                        </div>

                                        <h3 className="text-[13px] font-semibold text-[#14161B] dark:text-[#ECEEF2] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] truncate transition-colors duration-150">
                                          {loc.title}
                                        </h3>

                                        <p className="text-xs text-[#575E6B] dark:text-[#98A0AF] truncate">
                                          {loc.description}
                                        </p>
                                      </div>
                                    </a>

                                    <button
                                      type="button"
                                      onClick={(e) => toggleFavorite(tool.id, e)}
                                      aria-label={isFav ? t('removeFavorite') : t('addFavorite')}
                                      title={isFav ? t('removeFavorite') : t('addFavorite')}
                                      className={`absolute top-3 end-2.5 p-1 rounded-md transition-colors duration-150 ${
                                        isFav
                                          ? 'text-[#D97706]'
                                          : 'text-[#CFD5DF] dark:text-[#353A48] hover:text-[#D97706] sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
                                      }`}
                                    >
                                      <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#D97706]' : ''}`} />
                                    </button>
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
              /* Focused Distraction-Free Tool Workspace */
              <div key={activeDef.id} className="space-y-4 animate-panel-in">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <a
                    href="/"
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        selectCategory('all', false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#575E6B] dark:text-[#98A0AF] hover:text-[#14161B] dark:hover:text-[#ECEEF2] transition-colors duration-150"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                    {t('backToAll')}
                  </a>

                  <button
                    type="button"
                    onClick={(e) => toggleFavorite(activeDef.id, e)}
                    className={`inline-flex items-center gap-1.5 px-2.5 h-8 text-xs font-medium rounded-lg border transition-colors duration-150 ${
                      favoriteIds.includes(activeDef.id)
                        ? 'bg-[#FEF6E8] text-[#B45309] border-[#FDE68A] dark:bg-[#271F0E] dark:text-[#FBBF24] dark:border-[#453214]'
                        : 'bg-[#FCFCFD] dark:bg-[#16181E] text-[#575E6B] dark:text-[#98A0AF] border-[#E3E6EC] dark:border-[#262934] hover:border-[#CFD5DF] dark:hover:border-[#353A48]'
                    }`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        favoriteIds.includes(activeDef.id) ? 'fill-[#D97706] text-[#D97706]' : ''
                      }`}
                    />
                    <span>
                      {favoriteIds.includes(activeDef.id) ? t('removeFavorite') : t('addFavorite')}
                    </span>
                  </button>
                </div>

                {/* Horizontal Sibling Quick Switcher */}
                <div className="flex items-center gap-1 p-1 bg-[#EFF1F5] dark:bg-[#1D2028] border border-[#E3E6EC] dark:border-[#262934] rounded-[10px] overflow-x-auto no-scrollbar max-w-full">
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
                        className={`inline-flex items-center gap-1.5 px-2.5 h-7 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#FCFCFD] dark:bg-[#16181E] text-[#1D4ED8] dark:text-[#60A5FA] border border-[#E3E6EC] dark:border-[#262934]'
                            : 'text-[#575E6B] dark:text-[#98A0AF] hover:text-[#14161B] dark:hover:text-[#ECEEF2]'
                        }`}
                      >
                        <SiblingIcon className="w-3.5 h-3.5 opacity-80" />
                        <span>{getToolText(sib, lang).shortTitle}</span>
                      </a>
                    );
                  })}
                </div>

                {(() => {
                  const ActiveIcon = TOOL_ICONS[activeDef.id];
                  const loc = getToolText(activeDef, lang);
                  return (
                    <div className="px-4 py-3.5 rounded-[10px] border border-[#E3E6EC] dark:border-[#262934] bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[#EFF1F5] dark:bg-[#1D2028] border border-[#E3E6EC] dark:border-[#262934] text-[#575E6B] dark:text-[#98A0AF] flex items-center justify-center shrink-0 mt-0.5">
                          <ActiveIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] text-[#767E8C] dark:text-[#6C7484]">
                            <span className="font-medium text-[#1D4ED8] dark:text-[#60A5FA]">{loc.categoryLabel}</span>{' '}
                            <span aria-hidden="true">·</span>{' '}
                            <span className="font-mono">{getToolFormats(activeDef, lang)}</span>
                          </p>
                          <h1 className="font-display text-lg sm:text-xl font-bold tracking-[-0.02em] text-[#14161B] dark:text-[#ECEEF2] text-balance">
                            {loc.title}
                          </h1>
                          <p className="text-xs text-[#575E6B] dark:text-[#98A0AF] mt-0.5">
                            {loc.description}
                          </p>
                        </div>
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
                      <div className="p-8 text-center border border-[#E3E6EC] dark:border-[#262934] rounded-[10px] bg-[#FCFCFD] dark:bg-[#16181E] text-xs text-[#575E6B] dark:text-[#98A0AF]">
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
                  className="mt-6 pt-5 border-t border-[#E3E6EC] dark:border-[#262934] space-y-4"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 border border-[#E3E6EC] dark:border-[#262934] rounded-[10px] bg-[#FCFCFD] dark:bg-[#16181E] divide-y md:divide-y-0 md:divide-x divide-[#E3E6EC] dark:divide-[#262934]">
                    <div className="p-3.5">
                      <h2 className="text-xs font-semibold text-[#14161B] dark:text-[#ECEEF2]">
                        {t('noServer')}
                      </h2>
                      <p className="text-xs text-[#575E6B] dark:text-[#98A0AF] mt-1 leading-relaxed">
                        {t('noServerDesc')}
                      </p>
                    </div>
                    <div className="p-3.5">
                      <h2 className="text-xs font-semibold text-[#14161B] dark:text-[#ECEEF2]">
                        {t('free')}
                      </h2>
                      <p className="text-xs text-[#575E6B] dark:text-[#98A0AF] mt-1 leading-relaxed">
                        {t('freeDesc')}
                      </p>
                    </div>
                    <div className="p-3.5">
                      <h2 className="text-xs font-semibold font-mono text-[#14161B] dark:text-[#ECEEF2]">
                        {getToolFormats(activeDef, lang)}
                      </h2>
                      <p className="text-xs text-[#575E6B] dark:text-[#98A0AF] mt-1 leading-relaxed">
                        {getToolText(activeDef, lang).description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                    <span className="text-[#575E6B] dark:text-[#98A0AF] font-medium">{t('popularTools')}:</span>
                    {(
                      [
                        { id: 'pdf-to-text', path: '/pdf-to-word', label: t('aliasPdfToWord') },
                        { id: 'word-to-pdf', path: '/word-to-pdf', label: t('aliasWordToPdf') },
                        { id: 'pdf-merge', path: '/merge-pdf', label: t('aliasMergePdf') },
                        { id: 'pdf-compress', path: '/compress-pdf', label: t('aliasCompressPdf') },
                        { id: 'pdf-to-images', path: '/pdf-to-jpg', label: t('aliasPdfToJpg') },
                        { id: 'image-bg-remove', path: '/remove-background', label: t('aliasRemoveBg') },
                      ] as const
                    ).map((link, idx) => (
                      <React.Fragment key={link.id}>
                        {idx > 0 && <span className="text-[#CFD5DF] dark:text-[#353A48]" aria-hidden="true">·</span>}
                        <a
                          href={link.path}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              openTool(link.id, link.path);
                            }
                          }}
                          className="text-[#14161B] dark:text-[#ECEEF2] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline underline-offset-4 transition-colors duration-150"
                        >
                          {link.label}
                        </a>
                      </React.Fragment>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </main>

          {/* Clean Footer */}
          <footer className="hidden md:block border-t border-[#E3E6EC] dark:border-[#262934] py-5 mt-auto bg-[#FCFCFD] dark:bg-[#16181E]">
            <div className="max-w-6xl mx-auto px-6 lg:px-8 space-y-2.5 text-xs text-[#575E6B] dark:text-[#98A0AF]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 font-semibold text-[#14161B] dark:text-[#ECEEF2]">
                  <OctopusMark className="w-4 h-4" />
                  <span>
                    {t('brand')} · {t('localFirst')}
                  </span>
                </span>
                <span>{t('footerNotice')}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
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
                    className="hover:text-[#14161B] dark:hover:text-[#ECEEF2] transition-colors duration-150"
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
          className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#FCFCFD] dark:bg-[#16181E] border-t border-[#E3E6EC] dark:border-[#262934] pb-safe"
        >
          <div className="grid grid-cols-5 h-13 items-center">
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
                (id === 'home' && mobileSheet === 'none' && !paletteOpen && !activeTool && !isStatsRoute) ||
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
                  className={`relative h-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 ${
                    active
                      ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                      : 'text-[#575E6B] dark:text-[#98A0AF]'
                  }`}
                >
                  {active && (
                    <span className="absolute top-0 inset-x-3 h-0.5 bg-[#1D4ED8] dark:bg-[#3B82F6]" />
                  )}
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] font-medium leading-none truncate max-w-full px-1">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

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
      </div>
    </LangContext.Provider>
  );
}
