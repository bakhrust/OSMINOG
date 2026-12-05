import React, { Component, Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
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
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  BadgeCheck,
  Barcode,
  Binary,
  Blend,
  BookOpen,
  Braces,
  Calculator,
  CalendarDays,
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
  FileSpreadsheet,
  FileText,
  Film,
  Frame,
  GitCompare,
  Globe,
  Grid2x2,
  Grid3X3,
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
  Ruler,
  ScanLine,
  ScanText,
  Scissors,
  Search,
  Settings,
  Shapes,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Split,
  Stamp,
  Star,
  Sun,
  Table2,
  Timer,
  Upload,
  User,
  UserCheck,
  Video,
  X,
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
const StatsPage = lazy(() =>
  import('./components/StatsPage').then((m) => ({ default: m.StatsPage }))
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
        <div className="p-6 text-center border border-[#E4E5E9] dark:border-[#22252E] rounded-md bg-white dark:bg-[#121419] space-y-3">
          <p className="text-sm text-[#454952] dark:text-[#A1A7B3]">{this.props.errorText}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="px-4 min-h-[36px] text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-md transition-colors"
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
      className="fill-[#D9481F] dark:fill-[#FB7147]"
    />
    <path
      d="M7.5 12.8C6.4 15.3 4.9 16.5 3.3 15.8M9.7 13.7C9.4 16.5 8.5 18.6 7.3 19.8M12 13.9V20.4M14.3 13.7C14.6 16.5 15.5 18.6 16.7 19.8M16.5 12.8C17.6 15.3 19.1 16.5 20.7 15.8"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      className="text-[#111215] dark:text-[#EDEDEF]"
    />
    <circle cx="9.8" cy="9.4" r="1.15" className="fill-white dark:fill-[#0D0E12]" />
    <circle cx="14.2" cy="9.4" r="1.15" className="fill-white dark:fill-[#0D0E12]" />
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
    groupHoverText: string;
    dotColor: string;
    borderTop: string;
    borderBottom: string;
    softBg: string;
  }
> = {
  images: {
    icon: ImageIcon,
    iconBox: 'bg-[#FDF1ED] text-[#D9481F] dark:bg-[#2A140F] dark:text-[#FB7147]',
    hoverBorder: 'hover:border-[#D9481F]/50 dark:hover:border-[#FB7147]/50',
    accentText: 'text-[#D9481F] dark:text-[#FB7147]',
    groupHoverText: 'group-hover:text-[#D9481F] dark:group-hover:text-[#FB7147]',
    dotColor: 'bg-[#D9481F] dark:bg-[#FB7147]',
    borderTop: 'border-t-[#D9481F] dark:border-t-[#FB7147]',
    borderBottom: 'border-b-[#D9481F] dark:border-b-[#FB7147]',
    softBg: 'bg-[#FDF1ED] dark:bg-[#2A140F]',
  },
  pdf: {
    icon: FileText,
    iconBox: 'bg-[#FDF0F2] text-[#C81E3A] dark:bg-[#2B1218] dark:text-[#F43F5E]',
    hoverBorder: 'hover:border-[#C81E3A]/50 dark:hover:border-[#F43F5E]/50',
    accentText: 'text-[#C81E3A] dark:text-[#F43F5E]',
    groupHoverText: 'group-hover:text-[#C81E3A] dark:group-hover:text-[#F43F5E]',
    dotColor: 'bg-[#C81E3A] dark:bg-[#F43F5E]',
    borderTop: 'border-t-[#C81E3A] dark:border-t-[#F43F5E]',
    borderBottom: 'border-b-[#C81E3A] dark:border-b-[#F43F5E]',
    softBg: 'bg-[#FDF0F2] dark:bg-[#2B1218]',
  },
  office: {
    icon: FileSpreadsheet,
    iconBox: 'bg-[#EDF8F7] text-[#0F766E] dark:bg-[#0E2624] dark:text-[#2DD4BF]',
    hoverBorder: 'hover:border-[#0F766E]/50 dark:hover:border-[#2DD4BF]/50',
    accentText: 'text-[#0F766E] dark:text-[#2DD4BF]',
    groupHoverText: 'group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF]',
    dotColor: 'bg-[#0F766E] dark:bg-[#2DD4BF]',
    borderTop: 'border-t-[#0F766E] dark:border-t-[#2DD4BF]',
    borderBottom: 'border-b-[#0F766E] dark:border-b-[#2DD4BF]',
    softBg: 'bg-[#EDF8F7] dark:bg-[#0E2624]',
  },
  dev: {
    icon: Code2,
    iconBox: 'bg-[#EEF3FE] text-[#1D4ED8] dark:bg-[#131F36] dark:text-[#60A5FA]',
    hoverBorder: 'hover:border-[#1D4ED8]/50 dark:hover:border-[#60A5FA]/50',
    accentText: 'text-[#1D4ED8] dark:text-[#60A5FA]',
    groupHoverText: 'group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA]',
    dotColor: 'bg-[#1D4ED8] dark:bg-[#60A5FA]',
    borderTop: 'border-t-[#1D4ED8] dark:border-t-[#60A5FA]',
    borderBottom: 'border-b-[#1D4ED8] dark:border-b-[#60A5FA]',
    softBg: 'bg-[#EEF3FE] dark:bg-[#131F36]',
  },
  design: {
    icon: Palette,
    iconBox: 'bg-[#FEF6E8] text-[#B45309] dark:bg-[#291E0B] dark:text-[#FBBF24]',
    hoverBorder: 'hover:border-[#B45309]/50 dark:hover:border-[#FBBF24]/50',
    accentText: 'text-[#B45309] dark:text-[#FBBF24]',
    groupHoverText: 'group-hover:text-[#B45309] dark:group-hover:text-[#FBBF24]',
    dotColor: 'bg-[#B45309] dark:bg-[#FBBF24]',
    borderTop: 'border-t-[#B45309] dark:border-t-[#FBBF24]',
    borderBottom: 'border-b-[#B45309] dark:border-b-[#FBBF24]',
    softBg: 'bg-[#FEF6E8] dark:bg-[#291E0B]',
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
  const [deckCategory, setDeckCategory] = useState<ToolCategory>('images');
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
      return localStorage.getItem(CATALOG_VIEW_KEY) === 'grid' ? 'grid' : 'list';
    } catch {
      return 'list';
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
      return ['audio-studio', 'subtitle-editor', 'hash-checker'];
    }
    if (['mp4', 'mov', 'webm', 'mkv', 'avi'].includes(ext) || mimeType.startsWith('video/')) {
      return ['video-studio', 'gif-studio', 'subtitle-editor'];
    }
    if (ext === 'gif') {
      return ['gif-studio', 'image-compress', 'image-resize'];
    }
    if (ext === 'zip') {
      return ['zip-studio', 'hash-checker'];
    }
    return ['hash-checker', 'base64-url', 'zip-studio', 'text-diff'];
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
    }
  };

  const currentLangInfo = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const sidebarQ = sidebarFilter.trim().toLowerCase();

  return (
    <LangContext.Provider value={{ lang, setLang, t, tx }}>
      <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F3EE] text-[#111215] dark:bg-[#0D0E12] dark:text-[#EDEDEF]">
        {/* Desktop Collapsible Studio Instrument Rail (lg+) */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 border-e border-[#E1DDD4] dark:border-[#242731] bg-white dark:bg-[#14161D] sticky top-0 h-screen z-30 transition-[width] duration-150 ${
            sidebarCollapsed ? 'w-[58px]' : 'w-[254px]'
          }`}
        >
          {/* Rail Brand Header */}
          <div
            className={`h-12 px-3 border-b border-[#E1DDD4] dark:border-[#242731] flex items-center shrink-0 ${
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
              className="font-display text-sm font-bold tracking-tight text-[#111215] dark:text-[#EDEDEF] inline-flex items-center gap-2.5 hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
              title={t('brand')}
            >
              <span className="w-7 h-7 rounded-md border border-[#E1DDD4] dark:border-[#242731] bg-[#FDF1ED] dark:bg-[#231410] flex items-center justify-center shrink-0">
                <OctopusMark className="w-4 h-4" />
              </span>
              {!sidebarCollapsed && (
                <span className="flex items-baseline gap-1.5">
                  <span>{t('brand')}</span>
                  <span className="font-mono text-[10px] font-medium text-[#8C887F] dark:text-[#787E8C]">
                    {TOOLS.length}
                  </span>
                </span>
              )}
            </a>
          </div>

          {sidebarCollapsed ? (
            /* Compact Pigment-Indexed Icon Rail */
            <div className="flex-1 py-3 px-1.5 flex flex-col items-center gap-1 overflow-y-auto no-scrollbar">
              <button
                type="button"
                onClick={() => selectCategory('all', false)}
                title={t('allTools')}
                className={`w-10 h-10 rounded-md flex items-center justify-center transition-colors ${
                  !activeTool && !isStatsRoute && categoryFilter === 'all'
                    ? 'bg-[#111215] text-white dark:bg-[#EDEDEF] dark:text-[#111215]'
                    : 'text-[#5E5B55] dark:text-[#8E95A4] hover:bg-[#F5F3EE] dark:hover:bg-[#1C1F29]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                title={`${t('quickSearch')} (⌘K)`}
                className="w-10 h-10 rounded-md flex items-center justify-center text-[#5E5B55] dark:text-[#8E95A4] hover:bg-[#F5F3EE] dark:hover:bg-[#1C1F29] transition-colors"
              >
                <Search className="w-4 h-4" />
              </button>

              <div className="w-6 h-px bg-[#E1DDD4] dark:bg-[#242731] my-1" />

              {CATEGORY_ORDER.map((cat) => {
                const meta = CATEGORY_META[cat];
                const CatIcon = meta.icon;
                const isActive = activeDef?.category === cat || (!activeDef && !isStatsRoute && categoryFilter === cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => selectCategory(cat)}
                    title={`${t(cat)} (${categoryCounts[cat]})`}
                    className={`relative w-10 h-10 rounded-md flex items-center justify-center transition-colors ${
                      isActive
                        ? `${meta.softBg} ${meta.accentText}`
                        : 'text-[#5E5B55] dark:text-[#8E95A4] hover:bg-[#F5F3EE] dark:hover:bg-[#1C1F29]'
                    }`}
                  >
                    <CatIcon className="w-4 h-4" />
                    <span className={`absolute top-1.5 end-1.5 w-1.5 h-1.5 rounded-full ${meta.dotColor}`} />
                  </button>
                );
              })}

              {favoriteTools.length > 0 && (
                <>
                  <div className="w-6 h-px bg-[#E1DDD4] dark:bg-[#242731] my-1" />
                  <button
                    type="button"
                    onClick={() => selectCategory('favorites')}
                    title={`${t('favorites')} (${favoriteTools.length})`}
                    className={`w-10 h-10 rounded-md flex items-center justify-center transition-colors ${
                      !activeDef && !isStatsRoute && categoryFilter === 'favorites'
                        ? 'bg-[#FEF6E8] text-[#B45309] dark:bg-[#291E0B] dark:text-[#FBBF24]'
                        : 'text-[#5E5B55] dark:text-[#8E95A4] hover:bg-[#F5F3EE] dark:hover:bg-[#1C1F29]'
                    }`}
                  >
                    <Star className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          ) : (
            /* Expanded Expressive Instrument Tree */
            <>
              <div className="p-2.5 border-b border-[#E1DDD4] dark:border-[#242731] shrink-0 space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#8C887F] dark:text-[#787E8C] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={sidebarFilter}
                    onChange={(e) => setSidebarFilter(e.target.value)}
                    placeholder={t('toolsFilterPlaceholder')}
                    className="w-full min-h-[32px] ps-8 pe-6 py-1 text-xs bg-[#F5F3EE] dark:bg-[#0D0E12] border border-[#E1DDD4] dark:border-[#242731] rounded-md focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] text-[#111215] dark:text-[#EDEDEF] placeholder:text-[#8C887F]"
                  />
                  {sidebarFilter && (
                    <button
                      type="button"
                      onClick={() => setSidebarFilter('')}
                      aria-label={t('clear')}
                      className="absolute end-1.5 top-1/2 -translate-y-1/2 p-0.5 text-[#8C887F] hover:text-[#111215] dark:hover:text-[#EDEDEF]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <nav className="flex-1 p-2 space-y-2.5 overflow-y-auto thin-scrollbar" aria-label={t('categories')}>
                <a
                  href="/"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      selectCategory('all', false);
                    }
                  }}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    !activeTool && !isStatsRoute && categoryFilter === 'all'
                      ? 'bg-[#111215] text-white dark:bg-[#EDEDEF] dark:text-[#111215] font-semibold'
                      : 'text-[#454952] dark:text-[#A1A7B3] hover:bg-[#F5F3EE] dark:hover:bg-[#1C1F29]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t('allTools')}</span>
                  </span>
                  <span className="font-mono text-[11px] opacity-80 tabular-nums shrink-0">
                    {TOOLS.length}
                  </span>
                </a>

                {favoriteTools.length > 0 && !sidebarQ && (
                  <div className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => selectCategory('favorites')}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                        !activeTool && !isStatsRoute && categoryFilter === 'favorites'
                          ? 'bg-[#FEF6E8] text-[#B45309] dark:bg-[#291E0B] dark:text-[#FBBF24]'
                          : 'text-[#454952] dark:text-[#A1A7B3] hover:bg-[#F5F3EE] dark:hover:bg-[#1C1F29]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Star className="w-3.5 h-3.5 shrink-0 text-[#D97706]" />
                        <span className="truncate">{t('favorites')}</span>
                      </span>
                      <span className="font-mono text-[11px] opacity-75 tabular-nums">{favoriteTools.length}</span>
                    </button>
                    <div className="space-y-0.5 ps-2 border-s border-[#E1DDD4] dark:border-[#242731] ms-3">
                      {favoriteTools.slice(0, 6).map((tool) => {
                        const ToolIcon = TOOL_ICONS[tool.id];
                        const isActiveTool = activeTool === tool.id;
                        const catMeta = CATEGORY_META[tool.category];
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
                            className={`w-full flex items-center gap-2 px-2 py-1 rounded text-xs transition-colors ${
                              isActiveTool
                                ? `${catMeta.softBg} ${catMeta.accentText} font-medium`
                                : 'text-[#5E5B55] dark:text-[#8E95A4] hover:text-[#111215] dark:hover:text-[#EDEDEF] hover:bg-[#F5F3EE] dark:hover:bg-[#1C1F29]'
                            }`}
                          >
                            <ToolIcon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                            <span className="truncate">{getToolText(tool, lang).shortTitle}</span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  {CATEGORY_ORDER.map((cat, catIdx) => {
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
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors min-w-0 ${
                            isCatSelected
                              ? `${meta.softBg} text-[#111215] dark:text-[#EDEDEF]`
                              : 'text-[#454952] dark:text-[#A1A7B3] hover:bg-[#F5F3EE] dark:hover:bg-[#1C1F29]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className={`w-1.5 h-3.5 rounded-[1px] shrink-0 ${meta.dotColor}`} />
                            <CatIcon
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isCatSelected ? meta.accentText : 'text-[#5E5B55] dark:text-[#8E95A4]'
                              }`}
                            />
                            <span className="truncate">
                              <span className="font-mono text-[10px] opacity-60 me-1">
                                0{catIdx + 1}
                              </span>
                              {t(`short${cat.charAt(0).toUpperCase()}${cat.slice(1)}`)}
                            </span>
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono text-[11px] text-[#8C887F] dark:text-[#787E8C] tabular-nums">
                              {catTools.length}
                            </span>
                            <ChevronDown
                              className={`w-3 h-3 text-[#8C887F] transition-transform duration-150 ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="space-y-0.5 ps-2 border-s border-[#E1DDD4] dark:border-[#242731] ms-3.5">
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
                                  className={`w-full flex items-center gap-2 px-2 py-1 rounded text-xs transition-colors ${
                                    isActiveTool
                                      ? `${meta.softBg} ${meta.accentText} font-semibold`
                                      : 'text-[#5E5B55] dark:text-[#8E95A4] hover:text-[#111215] dark:hover:text-[#EDEDEF] hover:bg-[#F5F3EE] dark:hover:bg-[#1C1F29]'
                                  }`}
                                >
                                  <ToolIcon className="w-3.5 h-3.5 shrink-0 opacity-80" />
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

          {/* Rail Privacy Footer */}
          <div className="px-3 py-2.5 border-t border-[#E1DDD4] dark:border-[#242731] shrink-0">
            {sidebarCollapsed ? (
              <div
                className="flex justify-center text-[#0F766E] dark:text-[#2DD4BF]"
                title={t('privacyBadge')}
              >
                <ShieldCheck className="w-4 h-4" />
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#5E5B55] dark:text-[#8E95A4]">
                <span className="inline-flex items-center gap-1.5 text-[#0F766E] dark:text-[#2DD4BF] font-medium truncate">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t('zeroBytes')}</span>
                </span>
                <span className="font-mono text-[10px] opacity-80 shrink-0">Local</span>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar (48px) with Department Pigment Indicators */}
          <header className="sticky top-0 z-30 h-12 border-b border-[#E1DDD4] dark:border-[#242731] bg-white dark:bg-[#14161D]">
            <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
              {/* Left Zone: Sidebar Toggle + Breadcrumbs or Colored Department Links */}
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed((c) => !c)}
                  aria-label={sidebarCollapsed ? t('expandSidebar') : t('collapseSidebar')}
                  title={sidebarCollapsed ? t('expandSidebar') : t('collapseSidebar')}
                  className="hidden lg:inline-flex w-8 h-8 items-center justify-center rounded-md text-[#5E5B55] hover:text-[#111215] dark:text-[#8E95A4] dark:hover:text-[#EDEDEF] hover:bg-[#F5F3EE] dark:hover:bg-[#1C1F29] transition-colors shrink-0"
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
                  className="lg:hidden font-display text-sm font-bold tracking-tight text-[#111215] dark:text-[#EDEDEF] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span className="w-6 h-6 rounded border border-[#E1DDD4] dark:border-[#242731] bg-[#FDF1ED] dark:bg-[#231410] flex items-center justify-center shrink-0">
                    <OctopusMark className="w-3.5 h-3.5" />
                  </span>
                  <span>{t('brand')}</span>
                </a>

                {activeDef ? (
                  <nav
                    aria-label="Breadcrumb"
                    className="hidden lg:flex items-center gap-1.5 text-xs text-[#5E5B55] dark:text-[#8E95A4] min-w-0"
                  >
                    <a
                      href="/"
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                          e.preventDefault();
                          selectCategory('all', false);
                        }
                      }}
                      className="hover:text-[#111215] dark:hover:text-[#EDEDEF] transition-colors whitespace-nowrap shrink-0"
                    >
                      {t('allTools')}
                    </a>
                    <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0 rtl:rotate-180" />
                    <a
                      href={`/category/${activeDef.category}`}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                          e.preventDefault();
                          selectCategory(activeDef.category);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 font-medium transition-colors whitespace-nowrap shrink-0 ${CATEGORY_META[activeDef.category].accentText}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${CATEGORY_META[activeDef.category].dotColor}`} />
                      {t(activeDef.category)}
                    </a>
                    <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0 rtl:rotate-180" />
                    <span className="font-semibold text-[#111215] dark:text-[#EDEDEF] truncate max-w-[260px]">
                      {getToolText(activeDef, lang).title}
                    </span>
                  </nav>
                ) : (
                  <nav
                    aria-label={t('categories')}
                    className="hidden md:flex items-center gap-5 text-xs font-medium text-[#5E5B55] dark:text-[#8E95A4]"
                  >
                    {CATEGORY_ORDER.map((cat) => {
                      const meta = CATEGORY_META[cat];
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
                          className={`h-12 inline-flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                            isActive
                              ? `${meta.borderBottom} text-[#111215] dark:text-[#EDEDEF] font-semibold`
                              : 'border-transparent hover:text-[#111215] dark:hover:text-[#EDEDEF]'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dotColor}`} />
                          <span>{t(shortKey)}</span>
                        </a>
                      );
                    })}
                  </nav>
                )}
              </div>

              {/* Right Zone: Live Online Widget, Search Trigger, Language Dropdown, Theme Switch, Donate CTA */}
              <div className="flex items-center gap-1.5 shrink-0">
                <div
                  title={tx('Сейчас на сайте')}
                  aria-label={tx('Сейчас на сайте')}
                  className="inline-flex items-center gap-1.5 px-2.5 h-8 text-xs font-mono font-medium text-[#0F766E] dark:text-[#2DD4BF] bg-[#EDF8F7] dark:bg-[#0E2624] border border-[#0F766E]/20 dark:border-[#2DD4BF]/25 rounded-md whitespace-nowrap shrink-0 tabular-nums select-none"
                >
                  <span className="relative flex h-1.5 w-1.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] opacity-65" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#0F766E] dark:bg-[#2DD4BF]" />
                  </span>
                  <span>{onlineCount !== null ? onlineCount : '—'}</span>
                  <span className="hidden sm:inline font-sans text-[11px]">{tx('онлайн')}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label={t('quickSearch')}
                  className="inline-flex items-center justify-center gap-2 px-2.5 h-8 text-xs text-[#454952] dark:text-[#A1A7B3] bg-[#F7F7F8] dark:bg-[#0C0D10] hover:border-[#B9BDC7] dark:hover:border-[#363B47] border border-[#E4E5E9] dark:border-[#22252E] rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Search className="w-3.5 h-3.5 text-[#8E95A4]" />
                  <span className="hidden sm:inline">{t('quickSearch')}</span>
                  <span className="hidden md:inline font-mono text-[10px] text-[#8E95A4] bg-white dark:bg-[#121419] px-1 py-0.5 rounded border border-[#E4E5E9] dark:border-[#22252E]">
                    ⌘K
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileSheet((prev) => (prev === 'services' ? 'none' : 'services'))}
                  className="hidden md:inline-flex lg:hidden items-center gap-1.5 px-2.5 h-8 text-xs font-medium text-[#454952] dark:text-[#A1A7B3] bg-[#F7F7F8] dark:bg-[#0C0D10] border border-[#E4E5E9] dark:border-[#22252E] rounded-md whitespace-nowrap shrink-0"
                >
                  <Menu className="w-3.5 h-3.5" />
                  <span>{t('services')}</span>
                </button>

                {/* Language Dropdown (Mobile & Desktop) */}
                <div className="relative" ref={langMenuRef}>
                  <button
                    type="button"
                    onClick={() => setLangMenuOpen((v) => !v)}
                    aria-expanded={langMenuOpen}
                    aria-label={t('languageLabel')}
                    className="inline-flex items-center gap-1 px-2 h-8 text-xs font-medium text-[#454952] dark:text-[#A1A7B3] hover:border-[#B9BDC7] dark:hover:border-[#363B47] border border-[#E4E5E9] dark:border-[#22252E] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#8E95A4] shrink-0" />
                    <span className="uppercase font-mono text-[11px]">{currentLangInfo.code}</span>
                    <ChevronDown className="w-3 h-3 text-[#8E95A4] shrink-0" />
                  </button>

                  {langMenuOpen && (
                    <div
                      role="menu"
                      className="absolute end-0 mt-1.5 w-44 rounded-md border border-[#E4E5E9] dark:border-[#22252E] bg-white dark:bg-[#121419] py-1 z-50"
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
                          className={`w-full px-3 py-1.5 text-xs flex items-center justify-between gap-2 transition-colors ${
                            lang === l.code
                              ? 'bg-[#EFF4FF] dark:bg-[#182238] text-[#1D4ED8] dark:text-[#60A5FA] font-semibold'
                              : 'text-[#454952] dark:text-[#A1A7B3] hover:bg-[#F7F7F8] dark:hover:bg-[#191C22]'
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
                  className="hidden md:inline-flex w-8 h-8 items-center justify-center rounded-md border border-[#E4E5E9] dark:border-[#22252E] text-[#646975] dark:text-[#A1A7B3] hover:bg-[#F2F3F5] dark:hover:bg-[#191C22] transition-colors shrink-0"
                >
                  {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>

                {/* Primary Donate CTA */}
                <button
                  type="button"
                  onClick={() => setDonateOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-8 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-md transition-colors whitespace-nowrap shrink-0"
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
                  <div className="p-8 text-center border border-[#E1DDD4] dark:border-[#242731] rounded-md bg-white dark:bg-[#14161D] text-xs text-[#5E5B55]">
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
              <div className="space-y-6">
                {/* Creative Asymmetric Studio Launchpad: Smart File Router + 5-Station Switchboard */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  {/* Left Panel (7 cols): Editorial Launchpad + Live Smart File Drop Router */}
                  <div className="lg:col-span-7 bg-white dark:bg-[#14161D] border border-[#E1DDD4] dark:border-[#242731] rounded-md overflow-hidden flex flex-col justify-between">
                    {/* 5-Pigment Architectural Studio Bar (No Gradients) */}
                    <div className="grid grid-cols-5 h-1">
                      <span className="bg-[#D9481F]" />
                      <span className="bg-[#C81E3A]" />
                      <span className="bg-[#0F766E]" />
                      <span className="bg-[#1D4ED8]" />
                      <span className="bg-[#B45309]" />
                    </div>

                    <div className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col justify-between">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                          <span className="inline-flex items-center gap-1.5 text-[#0F766E] dark:text-[#2DD4BF] font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF]" />
                            {t('privacyBadge')}
                          </span>
                          <span className="text-[#8C887F] dark:text-[#787E8C] tabular-nums">
                            {TOOLS.length} {t('servicesCountSuffix')} · {t('freePrice')}
                          </span>
                        </div>

                        <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight leading-[1.15] text-balance text-[#111215] dark:text-[#EDEDEF]">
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

                        <p className="text-xs sm:text-[13px] text-[#5E5B55] dark:text-[#8E95A4] leading-relaxed max-w-xl">
                          {t('heroDesc')}
                        </p>
                      </div>

                      {/* Interactive Smart File Router Dropzone */}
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
                        className={`rounded-md border border-dashed transition-colors p-3.5 ${
                          isDraggingFile
                            ? 'border-[#D9481F] bg-[#FDF1ED] dark:border-[#FB7147] dark:bg-[#2A140F]'
                            : 'border-[#CFCAC0] dark:border-[#2F3340] bg-[#FAF8F4] dark:bg-[#0D0E12]'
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
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span className="w-8 h-8 rounded bg-[#FDF1ED] dark:bg-[#2A140F] text-[#D9481F] dark:text-[#FB7147] flex items-center justify-center shrink-0">
                                <Upload className="w-4 h-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#111215] dark:text-[#EDEDEF]">
                                  {tx('Перетащите файл сюда — подберём нужный инструмент')}
                                </p>
                                <p className="text-[11px] text-[#5E5B55] dark:text-[#8E95A4] truncate mt-0.5">
                                  {tx('Или выберите файл с устройства (.pdf, .png, .xlsx, .docx, .json...)')}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => routerFileInputRef.current?.click()}
                              className="px-3 h-8 text-xs font-medium text-[#111215] dark:text-[#EDEDEF] bg-white dark:bg-[#14161D] border border-[#E1DDD4] dark:border-[#242731] hover:border-[#D9481F] dark:hover:border-[#FB7147] rounded-md transition-colors whitespace-nowrap shrink-0"
                            >
                              {tx('Выбрать файл')}
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0 text-xs">
                                <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#111215] text-white dark:bg-[#EDEDEF] dark:text-[#111215]">
                                  {routedFile.ext}
                                </span>
                                <span className="font-medium text-[#111215] dark:text-[#EDEDEF] truncate">
                                  {routedFile.name}
                                </span>
                                <span className="font-mono text-[11px] text-[#8C887F] shrink-0">
                                  {routedFile.sizeLabel}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setRoutedFile(null)}
                                className="text-[11px] font-medium text-[#5E5B55] hover:text-[#111215] dark:text-[#8E95A4] dark:hover:text-[#EDEDEF] shrink-0"
                              >
                                {tx('Сбросить')}
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {routedFile.matchedIds.slice(0, 4).map((mId) => {
                                const def = TOOLS.find((item) => item.id === mId);
                                if (!def) return null;
                                const MIcon = TOOL_ICONS[def.id];
                                const mMeta = CATEGORY_META[def.category];
                                return (
                                  <button
                                    key={def.id}
                                    type="button"
                                    onClick={() => openTool(def.id)}
                                    className="px-2.5 py-2 rounded border border-[#E1DDD4] dark:border-[#242731] bg-white dark:bg-[#14161D] hover:border-[#111215] dark:hover:border-[#EDEDEF] flex items-center justify-between gap-2 text-start transition-colors"
                                  >
                                    <span className="inline-flex items-center gap-2 min-w-0">
                                      <MIcon className={`w-3.5 h-3.5 shrink-0 ${mMeta.accentText}`} />
                                      <span className="text-xs font-medium text-[#111215] dark:text-[#EDEDEF] truncate">
                                        {getToolText(def, lang).shortTitle}
                                      </span>
                                    </span>
                                    <ArrowUpRight className="w-3 h-3 text-[#8C887F] shrink-0" />
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Launchpad Action Row */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <a
                          href="#catalog"
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 text-xs font-semibold text-white bg-[#111215] hover:bg-[#272A30] dark:bg-[#EDEDEF] dark:text-[#111215] dark:hover:bg-white rounded-md transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>{t('selectToolBtn')}</span>
                          <ArrowDown className="w-3.5 h-3.5" />
                        </a>

                        <button
                          type="button"
                          onClick={() => setPaletteOpen(true)}
                          className="inline-flex items-center justify-center gap-2 px-3 h-9 text-xs font-medium text-[#111215] dark:text-[#EDEDEF] bg-[#F5F3EE] dark:bg-[#0D0E12] border border-[#E1DDD4] dark:border-[#242731] hover:border-[#8C887F] dark:hover:border-[#4B5563] rounded-md transition-colors whitespace-nowrap shrink-0"
                        >
                          <Search className="w-3.5 h-3.5 text-[#5E5B55] dark:text-[#8E95A4]" />
                          <span>{t('quickSearch')}</span>
                          <span className="hidden sm:inline font-mono text-[10px] text-[#8C887F]">⌘K</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right Panel (5 cols): Interactive 5-Station Department Switchboard */}
                  {(() => {
                    const activeMeta = CATEGORY_META[deckCategory];
                    const ActiveCatIcon = activeMeta.icon;
                    const deckTools = TOOLS.filter((tool) => tool.category === deckCategory).slice(0, 5);
                    return (
                      <div className="lg:col-span-5 bg-white dark:bg-[#14161D] border border-[#E1DDD4] dark:border-[#242731] rounded-md overflow-hidden flex flex-col justify-between">
                        {/* 5 Numbered Station Selector Tabs */}
                        <div className="grid grid-cols-5 border-b border-[#E1DDD4] dark:border-[#242731] bg-[#FAF8F4] dark:bg-[#0D0E12] divide-x divide-[#E1DDD4] dark:divide-[#242731]">
                          {CATEGORY_ORDER.map((cat, idx) => {
                            const cMeta = CATEGORY_META[cat];
                            const isSelected = deckCategory === cat;
                            const shortKey = `short${cat.charAt(0).toUpperCase()}${cat.slice(1)}`;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onMouseEnter={() => setDeckCategory(cat)}
                                onClick={() => setDeckCategory(cat)}
                                className={`relative py-2.5 px-1.5 text-center transition-colors ${
                                  isSelected
                                    ? 'bg-white dark:bg-[#14161D] text-[#111215] dark:text-[#EDEDEF]'
                                    : 'text-[#5E5B55] dark:text-[#8E95A4] hover:text-[#111215] dark:hover:text-[#EDEDEF]'
                                }`}
                              >
                                {isSelected && (
                                  <span className={`absolute top-0 inset-x-0 h-[3px] ${cMeta.dotColor}`} />
                                )}
                                <span
                                  className={`block font-mono text-[10px] font-semibold ${
                                    isSelected ? cMeta.accentText : 'opacity-65'
                                  }`}
                                >
                                  0{idx + 1}
                                </span>
                                <span className="block text-[11px] font-medium truncate mt-0.5">
                                  {t(shortKey)}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Active Department Banner */}
                        <div className={`px-4 py-3 border-b border-[#E1DDD4] dark:border-[#242731] flex items-center justify-between gap-3 ${activeMeta.softBg}`}>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ActiveCatIcon className={`w-4 h-4 shrink-0 ${activeMeta.accentText}`} />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#111215] dark:text-[#EDEDEF] truncate">
                                {t(deckCategory)}
                              </p>
                              <p className="text-[11px] text-[#5E5B55] dark:text-[#8E95A4] truncate">
                                {t(`${deckCategory}Sub`)}
                              </p>
                            </div>
                          </div>
                          <span className={`font-mono text-xs font-bold tabular-nums shrink-0 ${activeMeta.accentText}`}>
                            {categoryCounts[deckCategory]}
                          </span>
                        </div>

                        {/* Live 5-Tool Patch List */}
                        <div className="flex-1 divide-y divide-[#E1DDD4] dark:divide-[#242731]">
                          {deckTools.map((tool) => {
                            const ToolIcon = TOOL_ICONS[tool.id];
                            const loc = getToolText(tool, lang);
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
                                className="group px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#FAF8F4] dark:hover:bg-[#191C24] transition-colors"
                              >
                                <span className="inline-flex items-center gap-2.5 min-w-0">
                                  <ToolIcon className={`w-3.5 h-3.5 shrink-0 transition-colors text-[#5E5B55] dark:text-[#8E95A4] ${activeMeta.groupHoverText}`} />
                                  <span className="text-xs font-medium text-[#111215] dark:text-[#EDEDEF] truncate">
                                    {loc.shortTitle}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-2 shrink-0">
                                  <span className="font-mono text-[10px] text-[#8C887F] dark:text-[#787E8C]">
                                    {getToolFormats(tool, lang).split('·')[0].trim()}
                                  </span>
                                  <ArrowUpRight className={`w-3.5 h-3.5 opacity-45 group-hover:opacity-100 transition-opacity ${activeMeta.accentText}`} />
                                </span>
                              </a>
                            );
                          })}
                        </div>

                        {/* Deck Footer Action */}
                        <button
                          type="button"
                          onClick={() => selectCategory(deckCategory)}
                          className="w-full px-4 py-2.5 border-t border-[#E1DDD4] dark:border-[#242731] bg-[#FAF8F4] dark:bg-[#0D0E12] hover:bg-[#F0ECE4] dark:hover:bg-[#191C24] flex items-center justify-between text-xs font-medium text-[#111215] dark:text-[#EDEDEF] transition-colors"
                        >
                          <span>{tx('Открыть весь раздел')}</span>
                          <ArrowRight className={`w-3.5 h-3.5 rtl:rotate-180 ${activeMeta.accentText}`} />
                        </button>
                      </div>
                    );
                  })()}
                </section>

                {/* Quick Workflows Strip — Pigment-Topped Studio Task Cards */}
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#5E5B55] dark:text-[#8E95A4]">
                      {tx('Готовые сценарии')}
                    </span>
                    <span className="text-[11px] font-mono text-[#8C887F] dark:text-[#787E8C]">
                      {t('noServer')} · {t('noRegTime')}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    {(
                      [
                        {
                          id: 'image-compress',
                          cat: 'images',
                          path: '/compress-image',
                          label: t('aliasCompressImg'),
                          flow: 'JPG / PNG → -80%',
                        },
                        {
                          id: 'pdf-to-text',
                          cat: 'pdf',
                          path: '/pdf-to-word',
                          label: t('aliasPdfToWord'),
                          flow: 'PDF → DOCX / TXT',
                        },
                        {
                          id: 'excel-convert',
                          cat: 'office',
                          path: '/excel-convert',
                          label: getToolText(TOOLS.find((x) => x.id === 'excel-convert')!, lang).shortTitle,
                          flow: 'XLSX ⇄ JSON / CSV',
                        },
                        {
                          id: 'image-bg-remove',
                          cat: 'images',
                          path: '/remove-background',
                          label: t('aliasRemoveBg'),
                          flow: 'BG → Alpha PNG',
                        },
                        {
                          id: 'qr-studio',
                          cat: 'design',
                          path: '/qr-generator',
                          label: t('aliasQrGen'),
                          flow: 'URL → SVG / PNG',
                        },
                      ] as const
                    ).map((wf, idx) => {
                      const wMeta = CATEGORY_META[wf.cat];
                      const WIcon = TOOL_ICONS[wf.id];
                      return (
                        <a
                          key={wf.id}
                          href={wf.path}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              openTool(wf.id, wf.path);
                            }
                          }}
                          className={`group p-3 bg-white dark:bg-[#14161D] border border-[#E1DDD4] dark:border-[#242731] border-t-2 ${wMeta.borderTop} rounded-md hover:bg-[#FAF8F4] dark:hover:bg-[#191C24] transition-colors flex flex-col justify-between gap-2`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`font-mono text-[10px] font-semibold ${wMeta.accentText}`}>
                              0{idx + 1} · {wf.flow}
                            </span>
                            <WIcon className="w-3.5 h-3.5 text-[#8C887F] group-hover:text-[#111215] dark:group-hover:text-[#EDEDEF] transition-colors shrink-0" />
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#111215] dark:text-[#EDEDEF] truncate">
                              {wf.label}
                            </span>
                            <ArrowUpRight className={`w-3.5 h-3.5 shrink-0 opacity-40 group-hover:opacity-100 ${wMeta.accentText} transition-opacity`} />
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </section>

                {/* Catalog Controls: Search, Pigment Category Tabs, List/Matrix View Toggle */}
                <section id="catalog" className="scroll-mt-16 space-y-3 pt-4 border-t border-[#E1DDD4] dark:border-[#242731]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-baseline gap-2.5">
                      <h2 className="font-display text-base sm:text-lg font-semibold tracking-tight text-[#111215] dark:text-[#EDEDEF]">
                        {t('catalogTitle')}
                      </h2>
                      <span className="font-mono text-xs text-[#8C887F] tabular-nums">
                        {TOOLS.length}
                      </span>
                    </div>

                    {/* Table / Matrix View Switcher */}
                    <div className="inline-flex items-center p-0.5 bg-[#EAE6DD] dark:bg-[#191C24] border border-[#E1DDD4] dark:border-[#242731] rounded-md">
                      <button
                        type="button"
                        onClick={() => setCatalogView('list')}
                        aria-label={t('viewList')}
                        title={t('viewList')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                          catalogView === 'list'
                            ? 'bg-white dark:bg-[#14161D] text-[#111215] dark:text-[#EDEDEF]'
                            : 'text-[#5E5B55] dark:text-[#8E95A4] hover:text-[#111215] dark:hover:text-[#EDEDEF]'
                        }`}
                      >
                        <List className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{t('viewList')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCatalogView('grid')}
                        aria-label={t('viewGrid')}
                        title={t('viewGrid')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                          catalogView === 'grid'
                            ? 'bg-white dark:bg-[#14161D] text-[#111215] dark:text-[#EDEDEF]'
                            : 'text-[#5E5B55] dark:text-[#8E95A4] hover:text-[#111215] dark:hover:text-[#EDEDEF]'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{t('viewGrid')}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-3.5 h-3.5 text-[#8C887F] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t('searchPlaceholder')}
                        className="w-full min-h-[36px] ps-9 pe-8 py-1.5 text-sm sm:text-xs bg-white dark:bg-[#14161D] border border-[#E1DDD4] dark:border-[#242731] rounded-md focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label={t('clear')}
                          className="absolute end-1 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center text-[#8C887F] hover:text-[#111215] dark:hover:text-[#EDEDEF]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      <button
                        type="button"
                        onClick={() => selectCategory('all', false)}
                        className={`inline-flex items-center px-3 min-h-[36px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                          categoryFilter === 'all'
                            ? 'bg-[#111215] text-white dark:bg-[#EDEDEF] dark:text-[#111215]'
                            : 'bg-white dark:bg-[#14161D] text-[#454952] dark:text-[#A1A7B3] border border-[#E1DDD4] dark:border-[#242731] hover:text-[#111215] dark:hover:text-[#EDEDEF]'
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
                          className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                            categoryFilter === 'favorites'
                              ? 'bg-[#B45309] text-white dark:bg-[#FBBF24] dark:text-[#111215]'
                              : 'bg-white dark:bg-[#14161D] text-[#454952] dark:text-[#A1A7B3] border border-[#E1DDD4] dark:border-[#242731] hover:text-[#111215] dark:hover:text-[#EDEDEF]'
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
                        const meta = CATEGORY_META[cat];
                        const isActive = categoryFilter === cat;
                        const shortKey = `short${cat.charAt(0).toUpperCase()}${cat.slice(1)}`;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => selectCategory(isActive ? 'all' : cat)}
                            className={`inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                              isActive
                                ? `${meta.softBg} ${meta.accentText} border border-current`
                                : 'bg-white dark:bg-[#14161D] text-[#454952] dark:text-[#A1A7B3] border border-[#E1DDD4] dark:border-[#242731] hover:text-[#111215] dark:hover:text-[#EDEDEF]'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${meta.dotColor}`} />
                            <span>{t(shortKey)}</span>
                            <span className="font-mono opacity-70 tabular-nums">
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
                  <section className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E5B55] dark:text-[#8E95A4] me-1">
                      <History className="w-3.5 h-3.5" />
                      {t('recent')}:
                    </span>
                    {recentTools.map((tool) => {
                      const ToolIcon = TOOL_ICONS[tool.id];
                      const rMeta = CATEGORY_META[tool.category];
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
                          className="inline-flex items-center gap-1.5 px-2.5 min-h-[30px] bg-white dark:bg-[#14161D] border border-[#E1DDD4] dark:border-[#242731] hover:border-[#111215] dark:hover:border-[#EDEDEF] rounded-md text-xs font-medium text-[#111215] dark:text-[#EDEDEF] whitespace-nowrap shrink-0 transition-colors"
                        >
                          <ToolIcon className={`w-3 h-3 ${rMeta.accentText}`} />
                          <span>{getToolText(tool, lang).shortTitle}</span>
                        </a>
                      );
                    })}
                  </section>
                )}

                {/* Directory Sections */}
                {groupedCategories.length === 0 ? (
                  <div className="py-12 px-4 text-center border border-[#E1DDD4] dark:border-[#242731] rounded-md bg-white dark:bg-[#14161D]">
                    <p className="text-sm text-[#5E5B55] dark:text-[#8E95A4]">
                      {t('noResults')} «{searchQuery}».
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        selectCategory('all', false);
                      }}
                      className="mt-3 px-4 min-h-[36px] text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] rounded-md transition-colors"
                    >
                      {t('showAllCategories')}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {groupedCategories.map(({ category, items }, sectionIdx) => {
                      const meta = CATEGORY_META[category];
                      const CatIcon = meta.icon;

                      return (
                        <section key={category} className="space-y-2">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`w-1 h-4 rounded-[1px] shrink-0 ${meta.dotColor}`} />
                              <span className={`font-mono text-xs font-semibold tabular-nums ${meta.accentText}`}>
                                {String(sectionIdx + 1).padStart(2, '0')}
                              </span>
                              <CatIcon className={`w-3.5 h-3.5 shrink-0 ${meta.accentText}`} />
                              <h2 className="font-display text-sm font-bold text-[#111215] dark:text-[#EDEDEF] truncate">
                                <a
                                  href={`/category/${category}`}
                                  onClick={(e) => {
                                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                      e.preventDefault();
                                      selectCategory(category);
                                    }
                                  }}
                                  className="hover:underline underline-offset-4 transition-colors"
                                >
                                  {t(category)}
                                </a>
                              </h2>
                            </div>
                            <p className="text-xs text-[#5E5B55] dark:text-[#8E95A4]">
                              {t(`${category}Sub`)}{' '}
                              <span aria-hidden="true">·</span>{' '}
                              <span className="font-mono tabular-nums">{items.length}</span>
                            </p>
                          </div>

                          {catalogView === 'list' ? (
                            /* Pigment-Tagged Dense Tabular Directory */
                            <div className="border border-[#E1DDD4] dark:border-[#242731] rounded-md bg-white dark:bg-[#14161D] overflow-hidden divide-y divide-[#E1DDD4] dark:divide-[#242731]">
                              {items.map((tool: ToolDefinition) => {
                                const ToolIcon = TOOL_ICONS[tool.id];
                                const isFav = favoriteIds.includes(tool.id);
                                const loc = getToolText(tool, lang);

                                return (
                                  <div
                                    key={tool.id}
                                    className="group flex items-center justify-between gap-3 px-3.5 min-h-[44px] py-2 hover:bg-[#FAF8F4] dark:hover:bg-[#191C24] transition-colors"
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
                                      <span className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${meta.iconBox}`}>
                                        <ToolIcon className="w-3.5 h-3.5" />
                                      </span>
                                      <span className="text-[13px] font-medium text-[#111215] dark:text-[#EDEDEF] truncate sm:w-56 shrink-0">
                                        {loc.title}
                                      </span>
                                      <span className="hidden md:block text-xs text-[#5E5B55] dark:text-[#8E95A4] truncate flex-1">
                                        {loc.description}
                                      </span>
                                    </a>

                                    <div className="flex items-center gap-3 shrink-0">
                                      <span className="hidden sm:inline font-mono text-[11px] text-[#8C887F] dark:text-[#787E8C] tabular-nums">
                                        {getToolFormats(tool, lang)}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={(e) => toggleFavorite(tool.id, e)}
                                        aria-label={isFav ? t('removeFavorite') : t('addFavorite')}
                                        className={`p-1 rounded transition-colors ${
                                          isFav
                                            ? 'text-[#D97706]'
                                            : 'text-[#CFCAC0] dark:text-[#343946] hover:text-[#D97706]'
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
                                        className={`text-[#8C887F] ${meta.groupHoverText} transition-colors`}
                                      >
                                        <ArrowUpRight className="w-3.5 h-3.5" />
                                      </a>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            /* Architectural Hairlined Matrix View with Pigment Icon Tiles */
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-px bg-[#E1DDD4] dark:bg-[#242731] border border-[#E1DDD4] dark:border-[#242731] rounded-md overflow-hidden">
                              {items.map((tool: ToolDefinition) => {
                                const ToolIcon = TOOL_ICONS[tool.id];
                                const isFav = favoriteIds.includes(tool.id);
                                const loc = getToolText(tool, lang);

                                return (
                                  <div
                                    key={tool.id}
                                    className="relative group bg-white dark:bg-[#14161D] hover:bg-[#FAF8F4] dark:hover:bg-[#191C24] transition-colors"
                                  >
                                    <a
                                      href={`/${tool.id}`}
                                      onClick={(e) => {
                                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                          e.preventDefault();
                                          openTool(tool.id);
                                        }
                                      }}
                                      className="p-3.5 text-start flex flex-col justify-between gap-2.5 h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                                    >
                                      <div className="flex items-center justify-between gap-2 pe-6">
                                        <span className="inline-flex items-center gap-2.5 min-w-0">
                                          <span className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${meta.iconBox}`}>
                                            <ToolIcon className="w-3.5 h-3.5" />
                                          </span>
                                          <h3 className="text-[13px] font-semibold text-[#111215] dark:text-[#EDEDEF] truncate">
                                            {loc.title}
                                          </h3>
                                        </span>
                                      </div>

                                      <p className="text-xs text-[#5E5B55] dark:text-[#8E95A4] line-clamp-2 leading-snug">
                                        {loc.description}
                                      </p>

                                      <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-mono text-[#8C887F] dark:text-[#787E8C]">
                                        <span className="truncate">{getToolFormats(tool, lang)}</span>
                                        <ArrowUpRight className={`w-3.5 h-3.5 shrink-0 opacity-50 group-hover:opacity-100 ${meta.groupHoverText} transition-opacity`} />
                                      </div>
                                    </a>

                                    <button
                                      type="button"
                                      onClick={(e) => toggleFavorite(tool.id, e)}
                                      aria-label={isFav ? t('removeFavorite') : t('addFavorite')}
                                      title={isFav ? t('removeFavorite') : t('addFavorite')}
                                      className={`absolute top-3 end-2.5 p-1 rounded transition-colors ${
                                        isFav
                                          ? 'text-[#D97706]'
                                          : 'text-[#CFCAC0] dark:text-[#343946] hover:text-[#D97706] sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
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
              /* Focused Precision Tool Workspace */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <a
                    href="/"
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        selectCategory('all', false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#646975] dark:text-[#8E95A4] hover:text-[#111215] dark:hover:text-[#EDEDEF] transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                    {t('backToAll')}
                  </a>

                  <button
                    type="button"
                    onClick={(e) => toggleFavorite(activeDef.id, e)}
                    className={`inline-flex items-center gap-1.5 px-2.5 min-h-[32px] text-xs font-medium rounded-md border transition-colors ${
                      favoriteIds.includes(activeDef.id)
                        ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-[#271F0E] dark:text-[#FBBF24] dark:border-[#453214]'
                        : 'bg-white dark:bg-[#121419] text-[#646975] dark:text-[#8E95A4] border-[#E4E5E9] dark:border-[#22252E] hover:border-[#B9BDC7]'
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

                {/* Horizontal Sibling Switcher Strip */}
                <div className="flex items-center gap-1 p-1 bg-[#EAE6DD] dark:bg-[#191C24] border border-[#E1DDD4] dark:border-[#242731] rounded-md overflow-x-auto no-scrollbar max-w-full">
                  {siblingTools.map((sib) => {
                    const SiblingIcon = TOOL_ICONS[sib.id];
                    const active = sib.id === activeDef.id;
                    const sibMeta = CATEGORY_META[sib.category];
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
                        className={`inline-flex items-center gap-1.5 px-2.5 min-h-[30px] text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white dark:bg-[#14161D] text-[#111215] dark:text-[#EDEDEF] border border-[#E1DDD4] dark:border-[#242731]'
                            : 'text-[#5E5B55] dark:text-[#8E95A4] hover:text-[#111215] dark:hover:text-[#EDEDEF]'
                        }`}
                      >
                        <SiblingIcon className={`w-3.5 h-3.5 ${active ? sibMeta.accentText : 'opacity-75'}`} />
                        <span>{getToolText(sib, lang).shortTitle}</span>
                      </a>
                    );
                  })}
                </div>

                {(() => {
                  const ActiveIcon = TOOL_ICONS[activeDef.id];
                  const loc = getToolText(activeDef, lang);
                  const activeToolMeta = CATEGORY_META[activeDef.category];
                  return (
                    <div className={`px-4 py-3.5 rounded-md border border-[#E1DDD4] dark:border-[#242731] border-t-2 ${activeToolMeta.borderTop} bg-white dark:bg-[#14161D] flex flex-wrap items-center justify-between gap-3`}>
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={`w-8 h-8 rounded flex items-center justify-center shrink-0 mt-0.5 ${activeToolMeta.iconBox}`}>
                          <ActiveIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] text-[#5E5B55] dark:text-[#8E95A4]">
                            <span className={`font-medium ${activeToolMeta.accentText}`}>{loc.categoryLabel}</span>{' '}
                            <span aria-hidden="true">·</span>{' '}
                            <span className="font-mono">{getToolFormats(activeDef, lang)}</span>
                          </p>
                          <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#111215] dark:text-[#EDEDEF] text-balance">
                            {loc.title}
                          </h1>
                          <p className="text-xs text-[#5E5B55] dark:text-[#8E95A4] mt-0.5">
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
                      <div className="p-8 text-center border border-[#E4E5E9] dark:border-[#22252E] rounded-md bg-white dark:bg-[#121419] text-xs text-[#646975]">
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
                  className="mt-6 pt-5 border-t border-[#E4E5E9] dark:border-[#22252E] space-y-4"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 border border-[#E4E5E9] dark:border-[#22252E] rounded-md bg-white dark:bg-[#121419] divide-y md:divide-y-0 md:divide-x divide-[#E4E5E9] dark:divide-[#22252E]">
                    <div className="p-3.5">
                      <h2 className="text-xs font-semibold text-[#111215] dark:text-[#EDEDEF]">
                        {t('noServer')}
                      </h2>
                      <p className="text-xs text-[#646975] dark:text-[#8E95A4] mt-1 leading-relaxed">
                        {t('noServerDesc')}
                      </p>
                    </div>
                    <div className="p-3.5">
                      <h2 className="text-xs font-semibold text-[#111215] dark:text-[#EDEDEF]">
                        {t('free')}
                      </h2>
                      <p className="text-xs text-[#646975] dark:text-[#8E95A4] mt-1 leading-relaxed">
                        {t('freeDesc')}
                      </p>
                    </div>
                    <div className="p-3.5">
                      <h2 className="text-xs font-semibold font-mono text-[#111215] dark:text-[#EDEDEF]">
                        {getToolFormats(activeDef, lang)}
                      </h2>
                      <p className="text-xs text-[#646975] dark:text-[#8E95A4] mt-1 leading-relaxed">
                        {getToolText(activeDef, lang).description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                    <span className="text-[#646975] dark:text-[#8E95A4] font-medium">{t('popularTools')}:</span>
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
                        {idx > 0 && <span className="text-[#C5C8D1] dark:text-[#343946]" aria-hidden="true">·</span>}
                        <a
                          href={link.path}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              openTool(link.id, link.path);
                            }
                          }}
                          className="text-[#111215] dark:text-[#EDEDEF] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline underline-offset-4 transition-colors"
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
          <footer className="hidden md:block border-t border-[#E1DDD4] dark:border-[#242731] py-5 mt-auto bg-white dark:bg-[#14161D]">
            <div className="max-w-6xl mx-auto px-6 lg:px-8 space-y-2.5 text-xs text-[#5E5B55] dark:text-[#8E95A4]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 font-semibold text-[#111215] dark:text-[#EDEDEF]">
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
                    className="hover:text-[#111215] dark:hover:text-[#EDEDEF] transition-colors"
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
          className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white dark:bg-[#121419] border-t border-[#E4E5E9] dark:border-[#22252E] pb-safe"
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
                  className={`relative h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    active
                      ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                      : 'text-[#646975] dark:text-[#8E95A4]'
                  }`}
                >
                  {active && (
                    <span className="absolute top-0 inset-x-3 h-0.5 bg-[#1D4ED8] dark:bg-[#60A5FA]" />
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
      <Analytics />
    </LangContext.Provider>
  );
}
