import React, { Component, Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { detectInitialLang, LANG_STORAGE_KEY, Lang, LANGUAGES, T } from './utils/i18n';
import { LangContext, translateUiText, useLang } from './utils/langContext';
import { applyPageSeo, resolveRouteFromLocation } from './utils/seo';
import { extractLangAndPath, LegalPageKind } from './utils/seoMeta';
import {
  trackHeartbeat,
  trackPageView,
  trackToolUsage,
} from './utils/analyticsClient';
import {
  Archive,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  AudioLines,
  BadgeCheck,
  BarChart3,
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
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Clock,
  Code2,
  Combine,
  Contrast,
  Crop,
  Database,
  Dices,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileCheck2,
  FileCode,
  FileDiff,
  FileOutput,
  FilePen,
  FilePlus2,
  FileSearch,
  FileSpreadsheet,
  FileText,
  Film,
  FolderArchive,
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
  Keyboard,
  Layers,
  LayoutGrid,
  Lightbulb,
  Link2,
  List,
  Loader2,
  Lock,
  Mail,
  Maximize2,
  Menu,
  MessageSquare,
  Mic,
  Minimize2,
  MonitorCheck,
  Moon,
  Music,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PanelTopClose,
  PanelTopOpen,
  PenTool,
  Percent,
  Pin,
  PinOff,
  Plus,
  Presentation,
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
  Share2,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Spline,
  Split,
  Stamp,
  Star,
  Sun,
  Table2,
  Timer,
  Trash2,
  TrendingUp,
  Type,
  Upload,
  User,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { ToolCategory, ToolDefinition, ToolId, TOOLS, getToolFormats, getToolText } from './types/tools';

import JSZip from 'jszip';
import { CommandPalette, CommandPaletteAction } from './components/CommandPalette';
import { DonateModal } from './components/DonateModal';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { LandingPage } from './components/LandingPage';
import { MobileServicesMenu } from './components/MobileServicesMenu';
import { MobileRecentSheet, MobileSettingsSheet } from './components/MobileSheets';
import { PipelineId, WorkflowPipelines } from './components/WorkflowPipelines';
import { SupportPopupModal } from './components/SupportPopupModal';
import { ToolShareModal } from './components/ToolShareModal';
import {
  DesktopSettingsModal,
  FeedbackModal,
  FeedbackMode,
  FOUNDER_EMAIL,
  FOUNDER_TG_HANDLE,
  FOUNDER_TG_URL,
  FOUNDER_X_HANDLE,
  FOUNDER_X_URL,
  FounderSpotlightCard,
  TelegramIcon,
  XLogoIcon,
} from './components/FounderFeedback';
import { LegalPage } from './components/LegalPage';
import {
  OfflineIndicator,
  PWAInstallButton,
  PWAInstallNotification,
} from './components/PWAInstallButton';
import {
  clearLastOutput,
  clearSessionOutputs,
  consumePendingHandoffFiles,
  dispatchPasteFiles,
  setPendingHandoffFiles,
  setPendingHandoffText,
  subscribeLastOutput,
  subscribeSessionOutputs,
  ToolOutputRecord,
} from './utils/fileHandoff';
import { inferTextFileFromClipboard, matchToolsForFile } from './utils/fileMatch';
import { downloadBlob } from './utils/format';
import { matchesToolSearch } from './utils/smartSearch';
import { preloadTool, TOOL_IMPORTERS } from './utils/toolLoaders';

function lazyTool<K extends string>(
  id: ToolId,
  name: K
): React.LazyExoticComponent<React.ComponentType> {
  const loader = TOOL_IMPORTERS[id] as () => Promise<Record<K, React.ComponentType>>;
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

const BarcodeGenTool = lazyTool('barcode-gen', 'BarcodeGenTool');
const Base64Tool = lazyTool('base64-url', 'Base64Tool');
const ColorWcagTool = lazyTool('color-wcag', 'ColorWcagTool');
const ConfigConvertTool = lazyTool('config-convert', 'ConfigConvertTool');
const CronBuilderTool = lazyTool('cron-builder', 'CronBuilderTool');
const CssGradientTool = lazyTool('css-gradient', 'CssGradientTool');
const CsvJsonTool = lazyTool('csv-json', 'CsvJsonTool');
const DateCalcTool = lazyTool('date-calc', 'DateCalcTool');
const ExcelConvertTool = lazyTool('excel-convert', 'ExcelConvertTool');
const ExcelMergeTool = lazyTool('excel-merge', 'ExcelMergeTool');
const ExcelSplitTool = lazyTool('excel-split', 'ExcelSplitTool');
const ExcelViewerTool = lazyTool('excel-viewer', 'ExcelViewerTool');
const FaviconGenTool = lazyTool('favicon-gen', 'FaviconGenTool');
const FinanceCalcTool = lazyTool('finance-calc', 'FinanceCalcTool');
const ImageAnnotateTool = lazyTool('image-annotate', 'ImageAnnotateTool');
const ImageBgRemoveTool = lazyTool('image-bg-remove', 'ImageBgRemoveTool');
const ImageBlurTool = lazyTool('image-blur', 'ImageBlurTool');
const ImageCollageTool = lazyTool('image-collage', 'ImageCollageTool');
const ImageCompressTool = lazyTool('image-compress', 'ImageCompressTool');
const ImageConvertTool = lazyTool('image-convert', 'ImageConvertTool');
const ImageEditTool = lazyTool('image-edit', 'ImageEditTool');
const ImageExifCleanTool = lazyTool('image-exif', 'ImageExifCleanTool');
const ImagePaletteTool = lazyTool('image-palette', 'ImagePaletteTool');
const ImageResizeTool = lazyTool('image-resize', 'ImageResizeTool');
const ImageSplitTool = lazyTool('image-split', 'ImageSplitTool');
const ImageWatermarkTool = lazyTool('image-watermark', 'ImageWatermarkTool');
const ImagesToPdfTool = lazyTool('images-to-pdf', 'ImagesToPdfTool');
const InvoiceGenTool = lazyTool('invoice-gen', 'InvoiceGenTool');
const JsonTool = lazyTool('json-studio', 'JsonTool');
const JwtTimestampTool = lazyTool('jwt-timestamp', 'JwtTimestampTool');
const MarkdownTool = lazyTool('markdown-editor', 'MarkdownTool');
const MockDataTool = lazyTool('mock-data', 'MockDataTool');
const OfficeDiffTool = lazyTool('office-diff', 'OfficeDiffTool');
const PdfCompressTool = lazyTool('pdf-compress', 'PdfCompressTool');
const PdfMergeTool = lazyTool('pdf-merge', 'PdfMergeTool');
const PdfOrganizeTool = lazyTool('pdf-organize', 'PdfOrganizeTool');
const PdfPageNumbersTool = lazyTool('pdf-numbers', 'PdfPageNumbersTool');
const PdfSignTool = lazyTool('pdf-sign', 'PdfSignTool');
const PdfSplitTool = lazyTool('pdf-split', 'PdfSplitTool');
const PdfToImagesTool = lazyTool('pdf-to-images', 'PdfToImagesTool');
const PdfToTextTool = lazyTool('pdf-to-text', 'PdfToTextTool');
const PdfWatermarkTool = lazyTool('pdf-watermark', 'PdfWatermarkTool');
const PixelStudioTool = lazyTool('pixel-studio', 'PixelStudioTool');
const QrScannerTool = lazyTool('qr-scanner', 'QrScannerTool');
const QrTool = lazyTool('qr-studio', 'QrTool');
const RegexTool = lazyTool('regex-tester', 'RegexTool');
const ScreenshotFrameTool = lazyTool('screenshot-frame', 'ScreenshotFrameTool');
const SecurityGenTool = lazyTool('security-gen', 'SecurityGenTool');
const SqlFormatterTool = lazyTool('sql-formatter', 'SqlFormatterTool');
const SvgToPngTool = lazyTool('svg-to-png', 'SvgToPngTool');
const TextCaseSlugTool = lazyTool('text-slug', 'TextCaseSlugTool');
const TextDiffTool = lazyTool('text-diff', 'TextDiffTool');
const TextToPdfTool = lazyTool('text-to-pdf', 'TextToPdfTool');
const TextToWordTool = lazyTool('text-to-word', 'TextToWordTool');
const TextTypografTool = lazyTool('text-typograf', 'TextTypografTool');
const TokenCounterTool = lazyTool('token-counter', 'TokenCounterTool');
const UnitConverterTool = lazyTool('unit-converter', 'UnitConverterTool');
const UrlUtmTool = lazyTool('url-utm', 'UrlUtmTool');
const WordBatchReplaceTool = lazyTool('word-batch-replace', 'WordBatchReplaceTool');
const WordMergeTool = lazyTool('word-merge', 'WordMergeTool');
const WordReaderTool = lazyTool('word-reader', 'WordReaderTool');
const WordTablesToExcelTool = lazyTool('word-tables-to-excel', 'WordTablesToExcelTool');
const WordTemplateTool = lazyTool('word-template', 'WordTemplateTool');
const WordToPdfTool = lazyTool('word-to-pdf', 'WordToPdfTool');
const ZipStudioTool = lazyTool('zip-studio', 'ZipStudioTool');
const HeicConverterTool = lazyTool('heic-converter', 'HeicConverterTool');
const SvgMinifierTool = lazyTool('svg-minifier', 'SvgMinifierTool');
const AudioStudioTool = lazyTool('audio-studio', 'AudioStudioTool');
const VideoStudioTool = lazyTool('video-studio', 'VideoStudioTool');
const VideoTrimTool = lazyTool('video-trim', 'VideoTrimTool');
const VideoFramesTool = lazyTool('video-frames', 'VideoFramesTool');
const VideoToAudioTool = lazyTool('video-to-audio', 'VideoToAudioTool');
const VideoTransformTool = lazyTool('video-transform', 'VideoTransformTool');
const PdfDiffTool = lazyTool('pdf-diff', 'PdfDiffTool');
const PdfCensorTool = lazyTool('pdf-censor', 'PdfCensorTool');
const CodeMinifierTool = lazyTool('code-minifier', 'CodeMinifierTool');
const ResumeBuilderTool = lazyTool('resume-builder', 'ResumeBuilderTool');
const HashCheckerTool = lazyTool('hash-checker', 'HashCheckerTool');
const OcrStudioTool = lazyTool('ocr-studio', 'OcrStudioTool');
const IdPhotoTool = lazyTool('id-photo', 'IdPhotoTool');
const GifStudioTool = lazyTool('gif-studio', 'GifStudioTool');
const ScreenRecorderTool = lazyTool('screen-recorder', 'ScreenRecorderTool');
const PdfProtectTool = lazyTool('pdf-protect', 'PdfProtectTool');
const DeviceTestTool = lazyTool('device-test', 'DeviceTestTool');
const SubtitleEditorTool = lazyTool('subtitle-editor', 'SubtitleEditorTool');
const RandomWheelTool = lazyTool('random-wheel', 'RandomWheelTool');
const FocusStudioTool = lazyTool('focus-studio', 'FocusStudioTool');
const LifeCalculatorsTool = lazyTool('life-calculators', 'LifeCalculatorsTool');
const AudioTrimTool = lazyTool('audio-trim', 'AudioTrimTool');
const VoiceRecorderTool = lazyTool('voice-recorder', 'VoiceRecorderTool');
const TextCounterTool = lazyTool('text-counter', 'TextCounterTool');
const ListCleanerTool = lazyTool('list-cleaner', 'ListCleanerTool');
const LoremGenTool = lazyTool('lorem-gen', 'LoremGenTool');
const FileCryptoTool = lazyTool('file-crypto', 'FileCryptoTool');
const FileInspectorTool = lazyTool('file-inspector', 'FileInspectorTool');
const CssEffectsTool = lazyTool('css-effects', 'CssEffectsTool');
const CurlConverterTool = lazyTool('curl-converter', 'CurlConverterTool');
const HttpSeoGenTool = lazyTool('http-seo-gen', 'HttpSeoGenTool');
const ReceiptGenTool = lazyTool('receipt-gen', 'ReceiptGenTool');
const UnitEconomicsTool = lazyTool('unit-economics', 'UnitEconomicsTool');
const PptxViewerTool = lazyTool('pptx-viewer', 'PptxViewerTool');
const PdfToExcelTool = lazyTool('pdf-to-excel', 'PdfToExcelTool');
const PdfFormFillTool = lazyTool('pdf-form-fill', 'PdfFormFillTool');
const AudioConvertTool = lazyTool('audio-convert', 'AudioConvertTool');
const ImageToSvgTool = lazyTool('image-to-svg', 'ImageToSvgTool');
const SshKeyGenTool = lazyTool('ssh-key-gen', 'SshKeyGenTool');
const OgPreviewerTool = lazyTool('og-previewer', 'OgPreviewerTool');
const EbookReaderTool = lazyTool('ebook-reader', 'EbookReaderTool');
const ChartMakerTool = lazyTool('chart-maker', 'ChartMakerTool');
const BatchRenameTool = lazyTool('batch-rename', 'BatchRenameTool');
const FontInspectorTool = lazyTool('font-inspector', 'FontInspectorTool');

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
        <div className="p-6 text-center border border-[#131316]/10 dark:border-white/10 rounded-[20px] bg-[#F5F5F7] dark:bg-[#161718] space-y-3">
          <p className="text-sm text-[#3A3A44] dark:text-[#9A9AA4]">{this.props.errorText}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="px-4 min-h-[38px] text-xs font-medium luma-btn-dark rounded-[12px]"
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

const InTabMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect
      x="3.2"
      y="4.5"
      width="17.6"
      height="15"
      rx="4.2"
      stroke="currentColor"
      strokeWidth="2"
      className="text-[#131316] dark:text-[#F5F5F7]"
    />
    <rect
      x="6.5"
      y="7.6"
      width="6.5"
      height="2.8"
      rx="1.4"
      className="fill-[#4A6E16] dark:fill-[#B8F25C]"
    />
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
  'pptx-viewer': Presentation,
  'pdf-to-excel': FileSpreadsheet,
  'pdf-form-fill': FileCheck2,
  'audio-convert': AudioLines,
  'image-to-svg': Spline,
  'ssh-key-gen': KeyRound,
  'og-previewer': Eye,
  'ebook-reader': BookOpen,
  'chart-maker': BarChart3,
  'batch-rename': FolderArchive,
  'font-inspector': Type,
};

const RECENT_KEY = '5par_recent_tools';
const OPEN_TABS_KEY = 'intab_open_tabs_v1';
const PINNED_TABS_KEY = 'intab_pinned_tabs_v1';
const THEME_KEY = '5par_theme';
const SHOW_RECENT_KEY = '5par_show_recent';
const SIDEBAR_COLLAPSED_KEY = 'osminog_sidebar_collapsed';
const CATALOG_VIEW_KEY = 'osminog_catalog_view';
const COMPACT_HEADER_KEY = 'intab_compact_tool_header';
const SUPPORT_POPUP_SEEN_KEY = 'intab_support_popup_seen_at';
const SUPPORT_POPUP_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

const PRESET_KEY_TO_TOOL: Record<string, ToolId> = {
  intab_preset_v1_image_compress: 'image-compress',
  intab_preset_v1_image_convert: 'image-convert',
  intab_preset_v1_image_resize: 'image-resize',
  intab_preset_v1_image_watermark: 'image-watermark',
  intab_preset_v1_pdf_compress: 'pdf-compress',
  intab_preset_v1_pdf_numbers: 'pdf-numbers',
};

function readSavedPresetTools(): ToolId[] {
  if (typeof window === 'undefined') return [];
  const found: ToolId[] = [];
  try {
    Object.entries(PRESET_KEY_TO_TOOL).forEach(([storageKey, toolId]) => {
      if (localStorage.getItem(storageKey) !== null) {
        found.push(toolId);
      }
    });
  } catch {
    // ignore storage errors
  }
  return found;
}

const FORMAT_FILTERS = [
  {
    id: 'pdf',
    label: 'PDF',
    tokens: ['pdf'],
  },
  {
    id: 'image',
    label: 'PNG · JPG · SVG',
    tokens: ['png', 'jpg', 'jpeg', 'webp', 'heic', 'svg', 'ico', 'avif', 'gif'],
  },
  {
    id: 'office',
    label: 'DOCX · XLSX · PPTX',
    tokens: ['docx', 'xlsx', 'xls', 'pptx', 'csv', 'tsv', 'epub', 'fb2', 'ods'],
  },
  {
    id: 'media',
    label: 'MP4 · MP3 · WAV',
    tokens: ['mp4', 'webm', 'mov', 'mp3', 'wav', 'm4a', 'ogg', 'flac', 'srt', 'vtt'],
  },
  {
    id: 'dev',
    label: 'JSON · SQL · YAML',
    tokens: ['json', 'sql', 'yaml', 'yml', 'toml', 'xml', 'jwt', 'regex', 'cron', 'base64', 'sha', 'ssh', 'zip', 'markdown', 'md', 'curl', 'css', 'html'],
  },
] as const;

function matchesToolFormat(tool: ToolDefinition, formatId: string | null): boolean {
  if (!formatId) return true;
  const def = FORMAT_FILTERS.find((f) => f.id === formatId);
  if (!def) return true;
  const hay = `${tool.formats} ${tool.id} ${tool.keywords.join(' ')}`.toLowerCase();
  return def.tokens.some((tok) => hay.includes(tok));
}

type MobileSheet = 'none' | 'services' | 'recent' | 'settings';
type CatalogFilter = 'all' | 'favorites' | ToolCategory;
type CatalogViewMode = 'grid' | 'list';

export default function App() {
  const initialRoute = useMemo(
    () => resolveRouteFromLocation(window.location.pathname, window.location.search),
    []
  );
  const [activeTool, setActiveTool] = useState<ToolId | null>(initialRoute.toolId);
  const [pinnedTabs, setPinnedTabs] = useState<ToolId[]>(() => {
    try {
      const raw = localStorage.getItem(PINNED_TABS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ToolId[];
        return Array.isArray(parsed)
          ? parsed.filter((id) => TOOLS.some((tool) => tool.id === id))
          : [];
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [openTabs, setOpenTabs] = useState<ToolId[]>(() => {
    let savedTabs: ToolId[] = [];
    try {
      const raw = localStorage.getItem(OPEN_TABS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ToolId[];
        savedTabs = Array.isArray(parsed)
          ? parsed.filter((id) => TOOLS.some((tool) => tool.id === id)).slice(0, 6)
          : [];
      }
      const rawPinned = localStorage.getItem(PINNED_TABS_KEY);
      if (rawPinned) {
        const parsedPinned = JSON.parse(rawPinned) as ToolId[];
        if (Array.isArray(parsedPinned)) {
          parsedPinned.forEach((pId) => {
            if (TOOLS.some((t) => t.id === pId) && !savedTabs.includes(pId)) {
              savedTabs.unshift(pId);
            }
          });
        }
      }
    } catch {
      savedTabs = [];
    }
    if (initialRoute.toolId && !savedTabs.includes(initialRoute.toolId)) {
      return [...savedTabs, initialRoute.toolId].slice(-8);
    }
    return savedTabs;
  });
  const [isStatsRoute, setIsStatsRoute] = useState<boolean>(initialRoute.isStats);
  const [legalPage, setLegalPage] = useState<LegalPageKind | null>(initialRoute.legalPage);
  const [categoryFilter, setCategoryFilter] = useState<CatalogFilter>(initialRoute.category);
  const [visibleCatalogCat, setVisibleCatalogCat] = useState<ToolCategory | null>(null);
  const [currentPath, setCurrentPath] = useState<string>(window.location.pathname || '/');
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<string | null>(null);
  const [sidebarFilter, setSidebarFilter] = useState('');
  const [savedPresetTools, setSavedPresetTools] = useState<ToolId[]>(() => readSavedPresetTools());
  const [siblingMenuOpen, setSiblingMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const [toolShareOpen, setToolShareOpen] = useState(false);
  const [desktopSettingsOpen, setDesktopSettingsOpen] = useState(false);
  const [feedbackModalMode, setFeedbackModalMode] = useState<FeedbackMode | null>(null);
  const [supportPopupOpen, setSupportPopupOpen] = useState(false);
  const [dwellReady, setDwellReady] = useState(false);
  const [userInteracted, setUserInteracted] = useState(false);
  const [supportPopupDismissed, setSupportPopupDismissed] = useState(() => {
    try {
      const raw = localStorage.getItem(SUPPORT_POPUP_SEEN_KEY);
      if (!raw) return false;
      const ts = Number(raw);
      return Number.isFinite(ts) && Date.now() - ts < SUPPORT_POPUP_COOLDOWN_MS;
    } catch {
      return false;
    }
  });
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<MobileSheet>('none');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [globalFileDrag, setGlobalFileDrag] = useState(false);
  const [routedFile, setRoutedFile] = useState<{
    name: string;
    sizeLabel: string;
    ext: string;
    matchedIds: ToolId[];
    file?: File;
  } | null>(null);
  const [lastOutput, setLastOutput] = useState<ToolOutputRecord | null>(null);
  const [sessionOutputs, setSessionOutputs] = useState<ToolOutputRecord[]>([]);
  const [sessionTrayOpen, setSessionTrayOpen] = useState(false);
  const [sessionZipBusy, setSessionZipBusy] = useState(false);
  const [collapsedCatPopover, setCollapsedCatPopover] = useState<ToolCategory | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [collapsedCatalogCats, setCollapsedCatalogCats] = useState<Partial<Record<ToolCategory, boolean>>>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      const initialCollapsed: Partial<Record<ToolCategory, boolean>> = {};
      CATEGORY_ORDER.slice(2).forEach((cat) => {
        initialCollapsed[cat] = true;
      });
      return initialCollapsed;
    }
    return {};
  });
  const [pasteToast, setPasteToast] = useState<{
    title: string;
    file?: File;
    matchedIds?: ToolId[];
  } | null>(null);
  const routerFileInputRef = useRef<HTMLInputElement>(null);
  const catalogSearchRef = useRef<HTMLInputElement>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const siblingMenuRef = useRef<HTMLDivElement>(null);
  const collapsedPopoverRef = useRef<HTMLDivElement>(null);
  const siblingStripRef = useRef<HTMLDivElement>(null);
  const catalogCatStripRef = useRef<HTMLDivElement>(null);
  const globalDragCounterRef = useRef(0);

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

  const [compactToolHeader, setCompactToolHeader] = useState(() => {
    try {
      return localStorage.getItem(COMPACT_HEADER_KEY) === 'true';
    } catch {
      return false;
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

  const [lang, setLangState] = useState<Lang>(() => detectInitialLang());

  const setLang = (nextLang: Lang) => {
    setLangState(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // ignore storage errors
    }
    const { pathLang, barePath } = extractLangAndPath(window.location.pathname);
    if (pathLang && pathLang !== nextLang) {
      const nextUrl =
        nextLang === 'en'
          ? barePath
            ? `/${barePath}`
            : '/'
          : barePath
            ? `/${nextLang}/${barePath}`
            : `/${nextLang}`;
      window.history.replaceState({}, '', nextUrl);
      setCurrentPath(nextUrl);
    }
  };

  useEffect(() => {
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
    try {
      localStorage.setItem(OPEN_TABS_KEY, JSON.stringify(openTabs));
    } catch {
      // ignore storage errors
    }
  }, [openTabs]);

  useEffect(() => {
    try {
      localStorage.setItem(PINNED_TABS_KEY, JSON.stringify(pinnedTabs));
    } catch {
      // ignore storage errors
    }
  }, [pinnedTabs]);

  useEffect(() => {
    setSavedPresetTools(readSavedPresetTools());
  }, [activeTool, paletteOpen]);

  useEffect(() => {
    setSiblingMenuOpen(false);
  }, [activeTool]);

  useEffect(() => {
    if (!siblingMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (siblingMenuRef.current && !siblingMenuRef.current.contains(e.target as Node)) {
        setSiblingMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSiblingMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [siblingMenuOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPACT_HEADER_KEY, String(compactToolHeader));
    } catch {
      // ignore storage errors
    }
  }, [compactToolHeader]);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 460);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!collapsedCatPopover) return;
    const handleOutside = (e: MouseEvent) => {
      if (collapsedPopoverRef.current && !collapsedPopoverRef.current.contains(e.target as Node)) {
        setCollapsedCatPopover(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCollapsedCatPopover(null);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [collapsedCatPopover]);

  useEffect(() => {
    if (!sidebarCollapsed) {
      setCollapsedCatPopover(null);
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    if (!activeTool || sidebarCollapsed) return;
    const timer = window.setTimeout(() => {
      const el = document.querySelector(`[data-sidebar-tool="${activeTool}"]`) as HTMLElement | null;
      el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeTool, sidebarCollapsed]);

  useEffect(() => subscribeLastOutput(setLastOutput), []);
  useEffect(() => subscribeSessionOutputs(setSessionOutputs), []);

  useEffect(() => {
    const winWithLaunch = window as unknown as {
      launchQueue?: {
        setConsumer: (
          consumer: (launchParams: {
            files?: Array<{ getFile: () => Promise<File> }>;
          }) => void | Promise<void>
        ) => void;
      };
    };

    if (winWithLaunch.launchQueue?.setConsumer) {
      winWithLaunch.launchQueue.setConsumer(async (launchParams) => {
        const handles = launchParams.files || [];
        if (handles.length === 0) return;
        const files: File[] = [];
        for (const h of handles) {
          try {
            files.push(await h.getFile());
          } catch {
            // ignore inaccessible file handle
          }
        }
        if (files.length === 0) return;
        const matched = matchToolsForFile(files[0].name, files[0].type);
        if (files.length > 1 && matched[0]) {
          void openToolWithFiles(matched[0], files);
        } else {
          handleRouteFile(files[0], matched);
          setPasteToast({
            title: files[0].name,
            file: files[0],
            matchedIds: matched,
          });
        }
      });
    }

    if (window.location.search.includes('shared=1') && 'caches' in window) {
      (async () => {
        try {
          const cache = await caches.open('intab-share-target');
          const metaRes = await cache.match('/__shared_meta__');
          if (!metaRes) return;
          const meta = (await metaRes.json()) as {
            title?: string;
            text?: string;
            url?: string;
            files?: { cacheKey: string; name: string; type: string }[];
          };

          const sharedFiles: File[] = [];
          for (const item of meta.files || []) {
            const fRes = await cache.match(item.cacheKey);
            if (fRes) {
              const blob = await fRes.blob();
              sharedFiles.push(new File([blob], item.name, { type: item.type || blob.type }));
            }
          }

          await caches.delete('intab-share-target');
          window.history.replaceState({}, '', window.location.pathname || '/');

          if (sharedFiles.length > 0) {
            const matched = matchToolsForFile(sharedFiles[0].name, sharedFiles[0].type);
            handleRouteFile(sharedFiles[0], matched);
            setPasteToast({
              title: sharedFiles[0].name,
              file: sharedFiles[0],
              matchedIds: matched,
            });
          } else {
            const combined = [meta.title, meta.text, meta.url].filter(Boolean).join('\n').trim();
            if (combined) {
              const { file, matchedIds } = inferTextFileFromClipboard(combined);
              handleRouteFile(file, matchedIds);
              setPasteToast({
                title: file.name,
                file,
                matchedIds,
              });
            }
          }
        } catch {
          // ignore cache read errors
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (!isEditable && e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (!activeTool && !isStatsRoute && !legalPage && catalogSearchRef.current) {
          catalogSearchRef.current.focus();
          catalogSearchRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          setPaletteOpen(true);
        }
        return;
      }

      if (!isEditable && e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      } else if (!isEditable && e.altKey && e.key === 'ArrowLeft' && activeTool) {
        e.preventDefault();
        selectCategory('all', false);
      } else if (!isEditable && e.altKey && (e.key === '[' || e.code === 'BracketLeft') && activeTool) {
        const curDef = TOOLS.find((item) => item.id === activeTool);
        if (curDef) {
          const sibs = TOOLS.filter((item) => item.category === curDef.category);
          const idx = sibs.findIndex((item) => item.id === activeTool);
          if (sibs.length > 1 && idx !== -1) {
            e.preventDefault();
            openTool(sibs[(idx - 1 + sibs.length) % sibs.length].id);
          }
        }
      } else if (!isEditable && e.altKey && (e.key === ']' || e.code === 'BracketRight') && activeTool) {
        const curDef = TOOLS.find((item) => item.id === activeTool);
        if (curDef) {
          const sibs = TOOLS.filter((item) => item.category === curDef.category);
          const idx = sibs.findIndex((item) => item.id === activeTool);
          if (sibs.length > 1 && idx !== -1) {
            e.preventDefault();
            openTool(sibs[(idx + 1) % sibs.length].id);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTool, isStatsRoute, legalPage]);

  const dismissSupportPopup = () => {
    setSupportPopupOpen(false);
    setSupportPopupDismissed(true);
    try {
      localStorage.setItem(SUPPORT_POPUP_SEEN_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (supportPopupDismissed) return;
    const timer = window.setTimeout(() => setDwellReady(true), 11000);
    const markInteracted = () => setUserInteracted(true);
    window.addEventListener('pointerdown', markInteracted, { once: true, passive: true });
    window.addEventListener('keydown', markInteracted, { once: true });
    window.addEventListener('scroll', markInteracted, { once: true, passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', markInteracted);
      window.removeEventListener('keydown', markInteracted);
      window.removeEventListener('scroll', markInteracted);
    };
  }, [supportPopupDismissed]);

  useEffect(() => {
    if (
      !supportPopupDismissed &&
      dwellReady &&
      userInteracted &&
      !donateOpen &&
      !paletteOpen &&
      !desktopSettingsOpen &&
      feedbackModalMode === null &&
      mobileSheet === 'none' &&
      !isStatsRoute
    ) {
      setSupportPopupOpen(true);
    }
  }, [
    supportPopupDismissed,
    dwellReady,
    userInteracted,
    donateOpen,
    paletteOpen,
    desktopSettingsOpen,
    feedbackModalMode,
    mobileSheet,
    isStatsRoute,
  ]);

  const navigateTo = (targetPath: string) => {
    if (window.location.pathname !== targetPath || window.location.search) {
      window.history.pushState({}, '', targetPath);
    }
    setCurrentPath(targetPath);
  };

  useEffect(() => {
    if (!initialRoute.isStats) {
      trackPageView(lang);
      if (initialRoute.toolId) {
        trackToolUsage(initialRoute.toolId, lang);
      }
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        trackHeartbeat(lang);
      }
    }, 35000);

    return () => window.clearInterval(timer);
    // Track initial visit and send heartbeat on visibility
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formatLocalizedRoute = (bareTarget: string) => {
    const cleanBare = bareTarget.replace(/^\/+|\/+$/g, '');
    const { pathLang } = extractLangAndPath(window.location.pathname);
    if (pathLang && pathLang !== 'en') {
      return cleanBare ? `/${pathLang}/${cleanBare}` : `/${pathLang}`;
    }
    return cleanBare ? `/${cleanBare}` : '/';
  };

  useEffect(() => {
    const onPopState = () => {
      const resolved = resolveRouteFromLocation(window.location.pathname, window.location.search);
      setActiveTool(resolved.toolId);
      setIsStatsRoute(resolved.isStats);
      setLegalPage(resolved.legalPage);
      setCategoryFilter(resolved.category);
      if (resolved.urlLang) {
        setLangState(resolved.urlLang);
      }
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openLegalPage = (kind: LegalPageKind) => {
    setIsStatsRoute(false);
    setActiveTool(null);
    setLegalPage(kind);
    setMobileSheet('none');
    setDesktopSettingsOpen(false);
    navigateTo(formatLocalizedRoute(kind));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openTool = (id: ToolId, explicitPath?: string) => {
    clearLastOutput();
    const found = TOOLS.find((tool) => tool.id === id);
    if (found) {
      setExpandedCats((prev) => ({ ...prev, [found.category]: true }));
    }
    setOpenTabs((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      const unpinnedCount = next.filter((item) => !pinnedTabs.includes(item)).length;
      if (unpinnedCount > 6) {
        const dropIndex = next.findIndex(
          (item) => item !== activeTool && item !== id && !pinnedTabs.includes(item)
        );
        if (dropIndex !== -1) next.splice(dropIndex, 1);
      }
      return next;
    });
    setIsStatsRoute(false);
    setLegalPage(null);
    setActiveTool(id);
    setMobileSheet('none');
    navigateTo(formatLocalizedRoute(explicitPath || id));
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

  const togglePinTab = (id: ToolId, e?: React.MouseEvent) => {
    e?.stopPropagation();
    e?.preventDefault();
    setPinnedTabs((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        return prev.filter((item) => item !== id);
      }
      setOpenTabs((tabs) => (tabs.includes(id) ? tabs : [id, ...tabs]));
      return [...prev, id];
    });
  };

  const closeTab = (id: ToolId, e?: React.MouseEvent) => {
    e?.stopPropagation();
    e?.preventDefault();
    const remaining = openTabs.filter((tId) => tId !== id);
    setOpenTabs(remaining);
    setPinnedTabs((prev) => prev.filter((pId) => pId !== id));
    if (activeTool === id) {
      const fallbackId = remaining[remaining.length - 1] ?? null;
      if (fallbackId) {
        openTool(fallbackId);
      } else {
        selectCategory('all', false);
      }
    }
  };

  const closeAllTabs = () => {
    const kept = openTabs.filter((id) => pinnedTabs.includes(id));
    setOpenTabs(kept);
    if (activeTool && !kept.includes(activeTool)) {
      if (kept.length > 0) {
        openTool(kept[0]);
      } else {
        selectCategory('all', false);
      }
    }
  };

  const openToolWithFiles = async (id: ToolId, handoffFiles?: File[], explicitPath?: string) => {
    const alreadyOpen = openTabs.includes(id);
    setPendingHandoffFiles(handoffFiles || []);
    setPendingHandoffText(null);
    if (handoffFiles && handoffFiles.length === 1) {
      const f = handoffFiles[0];
      const isTextLike =
        f.type.startsWith('text/') ||
        f.type === 'application/json' ||
        f.type === 'image/svg+xml' ||
        /\.(txt|json|csv|tsv|md|markdown|sql|yaml|yml|xml|toml|svg)$/i.test(f.name);
      if (isTextLike && f.size <= 2 * 1024 * 1024) {
        try {
          setPendingHandoffText(await f.text());
        } catch {
          // ignore read error
        }
      }
    }
    setPasteToast(null);
    openTool(id, explicitPath);
    if (alreadyOpen && handoffFiles && handoffFiles.length > 0) {
      window.setTimeout(() => {
        if (dispatchPasteFiles(handoffFiles)) {
          consumePendingHandoffFiles();
        }
      }, 50);
    }
  };

  const selectCategory = (cat: CatalogFilter, scrollCatalog = true) => {
    clearLastOutput();
    setIsStatsRoute(false);
    setLegalPage(null);
    setActiveTool(null);
    setMobileSheet('none');
    setCategoryFilter(cat);
    if (cat !== 'all' && cat !== 'favorites') {
      setExpandedCats((prev) => ({ ...prev, [cat]: true }));
    }
    navigateTo(formatLocalizedRoute(cat === 'all' || cat === 'favorites' ? '' : `category/${cat}`));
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

  const resetAllUserData = () => {
    try {
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('intab_preset_v1_')) {
          localStorage.removeItem(key);
        }
      });
      [
        RECENT_KEY,
        '5par_favorite_tools',
        OPEN_TABS_KEY,
        PINNED_TABS_KEY,
        SHOW_RECENT_KEY,
        SIDEBAR_COLLAPSED_KEY,
        CATALOG_VIEW_KEY,
        COMPACT_HEADER_KEY,
      ].forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore storage errors
    }
    setRecentIds([]);
    setFavoriteIds([]);
    setPinnedTabs([]);
    setSavedPresetTools([]);
    setOpenTabs(activeTool ? [activeTool] : []);
    setShowRecentBar(true);
    setSidebarCollapsed(false);
    setCatalogView('grid');
    setCompactToolHeader(false);
    setFormatFilter(null);
    setSearchQuery('');
    clearLastOutput();
    clearSessionOutputs();
  };

  const handleRunPipelineFromPalette = (pipelineId: PipelineId) => {
    const onHomeCatalog = !activeTool && !isStatsRoute && !legalPage;
    if (onHomeCatalog) {
      window.dispatchEvent(
        new CustomEvent('intab-trigger-pipeline', { detail: { id: pipelineId, openPicker: true } })
      );
      return;
    }
    selectCategory('all', false);
    window.setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent('intab-trigger-pipeline', { detail: { id: pipelineId, openPicker: false } })
      );
    }, 180);
  };

  const handleRouteFile = (file: File, customMatchedIds?: ToolId[]) => {
    const ext = (file.name.split('.').pop() || 'FILE').toUpperCase();
    const kb = file.size / 1024;
    const sizeLabel = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(kb))} KB`;
    setRoutedFile({
      name: file.name,
      sizeLabel,
      ext,
      matchedIds: customMatchedIds || matchToolsForFile(file.name, file.type),
      file,
    });
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      const pastedFiles = Array.from(e.clipboardData?.files || []);
      if (pastedFiles.length > 0) {
        if (isEditable && !pastedFiles[0].type.startsWith('image/')) return;
        e.preventDefault();
        if (activeTool) {
          const handled = dispatchPasteFiles(pastedFiles);
          if (handled) {
            setPasteToast({ title: tx('Файлы вставлены из буфера обмена') });
            return;
          }
        }
        const matched = matchToolsForFile(pastedFiles[0].name, pastedFiles[0].type);
        handleRouteFile(pastedFiles[0], matched);
        setPasteToast({
          title: `${pastedFiles[0].name || tx('Файл из буфера обмена')}`,
          file: pastedFiles[0],
          matchedIds: matched,
        });
        return;
      }

      if (isEditable || activeTool) return;
      const text = e.clipboardData?.getData('text') || '';
      if (text.trim().length > 0) {
        const { file, matchedIds } = inferTextFileFromClipboard(text);
        handleRouteFile(file, matchedIds);
        setPasteToast({
          title: tx('Текст из буфера распознан'),
          file,
          matchedIds,
        });
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTool, lang]);

  useEffect(() => {
    if (!pasteToast) return;
    const timeout = window.setTimeout(
      () => setPasteToast(null),
      pasteToast.matchedIds ? 7000 : 2800
    );
    return () => window.clearTimeout(timeout);
  }, [pasteToast]);

  useEffect(() => {
    const hasFiles = (dt: DataTransfer | null) =>
      Boolean(dt && Array.from(dt.types || []).includes('Files'));

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e.dataTransfer)) return;
      globalDragCounterRef.current += 1;
      setGlobalFileDrag(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e.dataTransfer)) return;
      e.preventDefault();
    };

    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e.dataTransfer)) return;
      globalDragCounterRef.current = Math.max(0, globalDragCounterRef.current - 1);
      if (globalDragCounterRef.current === 0) {
        setGlobalFileDrag(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      globalDragCounterRef.current = 0;
      setGlobalFileDrag(false);
      setIsDraggingFile(false);
      if (e.defaultPrevented) return;
      const dropped = Array.from(e.dataTransfer?.files || []);
      if (dropped.length === 0) return;

      e.preventDefault();
      const matched = matchToolsForFile(dropped[0].name, dropped[0].type);
      if (activeTool && matched.includes(activeTool)) {
        const handled = dispatchPasteFiles(dropped);
        if (handled) {
          setPasteToast({ title: tx('Файлы добавлены в инструмент') });
          return;
        }
      }
      handleRouteFile(dropped[0], matched);
      setPasteToast({
        title: dropped[0].name,
        file: dropped[0],
        matchedIds: matched,
      });
    };

    const resetDrag = () => {
      globalDragCounterRef.current = 0;
      setGlobalFileDrag(false);
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    window.addEventListener('dragend', resetDrag);
    window.addEventListener('blur', resetDrag);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('dragend', resetDrag);
      window.removeEventListener('blur', resetDrag);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTool, lang]);

  const handleDownloadAllSessionZip = async () => {
    if (sessionOutputs.length === 0 || sessionZipBusy) return;
    setSessionZipBusy(true);
    try {
      const zip = new JSZip();
      const nameCounts = new Map<string, number>();
      for (const rec of sessionOutputs) {
        const prev = nameCounts.get(rec.name) || 0;
        nameCounts.set(rec.name, prev + 1);
        let entryName = rec.name;
        if (prev > 0) {
          const dotIdx = rec.name.lastIndexOf('.');
          entryName =
            dotIdx > 0
              ? `${rec.name.slice(0, dotIdx)} (${prev + 1})${rec.name.slice(dotIdx)}`
              : `${rec.name} (${prev + 1})`;
        }
        zip.file(entryName, rec.file);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, 'intab-session-files.zip');
    } finally {
      setSessionZipBusy(false);
    }
  };

  const canWebShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  const handleShareSessionFile = async (file: File) => {
    if (!canWebShareFiles) return;
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: file.name });
      }
    } catch {
      // ignore user cancel or share abort
    }
  };

  const paletteActions = useMemo<CommandPaletteAction[]>(
    () => [
      {
        id: 'act-theme',
        label: dark ? t('toggleLightTheme') : t('toggleDarkTheme'),
        hint: dark ? t('lightTheme') : t('darkTheme'),
        keywords: ['тема', 'theme', 'dark', 'light', 'ночь', 'день'],
        icon: dark ? Sun : Moon,
        onRun: () => setDark((d) => !d),
      },
      {
        id: 'act-session',
        label: tx('Файлы сессии'),
        hint: `${sessionOutputs.length}`,
        keywords: ['сессия', 'файлы', 'zip', 'скачать', 'session', 'files'],
        icon: FolderArchive,
        onRun: () => setSessionTrayOpen(true),
      },
      {
        id: 'act-workflows',
        label: tx('Готовые сценарии в 1 клик'),
        hint: 'IMG → WEBP · SCAN → PDF',
        keywords: ['цепочки', 'сценарии', 'авто', 'скан', 'логотип', 'workflow', 'pipeline'],
        icon: Sparkles,
        onRun: () => {
          selectCategory('all', false);
          window.setTimeout(() => {
            document.getElementById('workflow-pipelines')?.scrollIntoView({ behavior: 'smooth' });
          }, 90);
        },
      },
      {
        id: 'act-home',
        label: t('allTools'),
        hint: `${TOOLS.length}`,
        keywords: ['каталог', 'все', 'домой', 'catalog', 'home'],
        icon: LayoutGrid,
        onRun: () => selectCategory('all', false),
      },
      {
        id: 'act-shortcuts',
        label: tx('Горячие клавиши'),
        hint: '?',
        keywords: ['клавиши', 'шпаргалка', 'shortcuts', 'hotkeys', 'help'],
        icon: Keyboard,
        onRun: () => setShortcutsOpen(true),
      },
      ...(activeTool
        ? [
            {
              id: 'act-compact-header',
              label: compactToolHeader ? tx('Показать полную шапку') : tx('Компактная шапка'),
              keywords: ['шапка', 'компакт', 'режим', 'compact', 'header', 'focus'],
              icon: compactToolHeader ? PanelTopOpen : PanelTopClose,
              onRun: () => setCompactToolHeader((prev) => !prev),
            },
            {
              id: 'act-share-tool',
              label: tx('Поделиться инструментом'),
              hint: 'QR',
              keywords: ['qr', 'ссылка', 'поделиться', 'share', 'link'],
              icon: QrCode,
              onRun: () => setToolShareOpen(true),
            },
          ]
        : []),
      {
        id: 'act-settings',
        label: t('settings'),
        keywords: ['настройки', 'язык', 'settings', 'language'],
        icon: Settings,
        onRun: () => setDesktopSettingsOpen(true),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dark, sessionOutputs.length, lang, activeTool, compactToolHeader]
  );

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
    const q = searchQuery.trim();
    if (categoryFilter === 'favorites') {
      const favItems = favoriteTools.filter(
        (tool) => matchesToolSearch(tool, q, lang) && matchesToolFormat(tool, formatFilter)
      );
      return CATEGORY_ORDER.map((cat) => ({
        category: cat,
        items: favItems.filter((item) => item.category === cat),
      })).filter((group) => group.items.length > 0);
    }

    const cats = categoryFilter === 'all' ? CATEGORY_ORDER : [categoryFilter];
    return cats
      .map((cat) => {
        const items = TOOLS.filter(
          (tool) =>
            tool.category === cat &&
            matchesToolSearch(tool, q, lang) &&
            matchesToolFormat(tool, formatFilter)
        );
        return { category: cat, items };
      })
      .filter((group) => group.items.length > 0);
  }, [categoryFilter, searchQuery, formatFilter, lang, favoriteTools]);

  const recentTools = useMemo(
    () => recentIds.map((id) => TOOLS.find((tool) => tool.id === id)).filter(Boolean) as ToolDefinition[],
    [recentIds]
  );

  const activeDef = activeTool ? TOOLS.find((tool) => tool.id === activeTool) ?? null : null;
  const siblingTools = activeDef ? TOOLS.filter((tool) => tool.category === activeDef.category) : [];
  const activeSiblingIdx = activeDef ? siblingTools.findIndex((item) => item.id === activeDef.id) : -1;
  const prevSiblingTool =
    siblingTools.length > 1 && activeSiblingIdx !== -1
      ? siblingTools[(activeSiblingIdx - 1 + siblingTools.length) % siblingTools.length]
      : null;
  const nextSiblingTool =
    siblingTools.length > 1 && activeSiblingIdx !== -1
      ? siblingTools[(activeSiblingIdx + 1) % siblingTools.length]
      : null;

  const sortedOpenTabs = useMemo(
    () => [
      ...openTabs.filter((id) => pinnedTabs.includes(id)),
      ...openTabs.filter((id) => !pinnedTabs.includes(id)),
    ],
    [openTabs, pinnedTabs]
  );

  useEffect(() => {
    if (activeDef || isStatsRoute || legalPage || categoryFilter !== 'all' || searchQuery.trim() || formatFilter) {
      setVisibleCatalogCat(null);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const catAttr = visible[0].target.getAttribute('data-catalog-cat') as ToolCategory | null;
          if (catAttr) setVisibleCatalogCat(catAttr);
        }
      },
      { rootMargin: '-120px 0px -65% 0px', threshold: 0.05 }
    );

    CATEGORY_ORDER.forEach((cat) => {
      const el = document.getElementById(`cat-section-${cat}`);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [activeDef, isStatsRoute, legalPage, categoryFilter, searchQuery, formatFilter, collapsedCatalogCats]);

  useEffect(() => {
    applyPageSeo({
      activeDef,
      categoryFilter: categoryFilter === 'favorites' ? 'all' : categoryFilter,
      lang,
      currentPath,
      isStats: isStatsRoute,
      legalPage,
    });
  }, [activeDef, categoryFilter, lang, currentPath, isStatsRoute, legalPage]);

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
      case 'pptx-viewer':
        return <PptxViewerTool />;
      case 'pdf-to-excel':
        return <PdfToExcelTool />;
      case 'pdf-form-fill':
        return <PdfFormFillTool />;
      case 'audio-convert':
        return <AudioConvertTool />;
      case 'image-to-svg':
        return <ImageToSvgTool />;
      case 'ssh-key-gen':
        return <SshKeyGenTool />;
      case 'og-previewer':
        return <OgPreviewerTool />;
      case 'ebook-reader':
        return <EbookReaderTool />;
      case 'chart-maker':
        return <ChartMakerTool />;
      case 'batch-rename':
        return <BatchRenameTool />;
      case 'font-inspector':
        return <FontInspectorTool />;
    }
  };

  const currentLangInfo = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const sidebarQ = sidebarFilter.trim().toLowerCase();

  return (
    <LangContext.Provider value={{ lang, setLang, t, tx }}>
      <div className="min-h-screen flex flex-col lg:flex-row bg-white text-[#131316] dark:bg-[#0E0F0E] dark:text-[#F5F5F7]">
        {/* Desktop Collapsible Instrument Sidebar (lg+) */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 border-e border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] sticky top-0 h-screen z-30 transition-[width] duration-150 ${
            sidebarCollapsed ? 'w-[58px]' : 'w-[252px]'
          }`}
        >
          {/* Sidebar Brand Header */}
          <div
            className={`h-13 px-3.5 border-b border-[#131316]/8 dark:border-white/8 flex items-center shrink-0 ${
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
              className="font-display text-sm font-bold tracking-tight text-[#131316] dark:text-[#F5F5F7] inline-flex items-center gap-2.5 hover:opacity-85 transition-opacity duration-150 whitespace-nowrap shrink-0"
              title={t('brand')}
            >
              <span className="w-8 h-8 rounded-full border border-[#131316]/10 dark:border-white/12 bg-white dark:bg-[#1F211F] shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center justify-center shrink-0">
                <InTabMark className="w-4.5 h-4.5" />
              </span>
              {!sidebarCollapsed && (
                <span className="flex items-baseline gap-1.5">
                  <span className="text-[15px]">{t('brand')}</span>
                  <span className="font-mono text-[10px] font-medium text-[#3A3A44] dark:text-[#9A9AA4] tabular-nums">
                    {TOOLS.length}
                  </span>
                </span>
              )}
            </a>
          </div>

          {sidebarCollapsed ? (
            /* Compact Monochrome Icon Rail with Graphite + Lime Floating Category Popover */
            <div ref={collapsedPopoverRef} className="relative flex-1 py-3 px-1.5 flex flex-col items-center gap-1 overflow-y-auto no-scrollbar">
              <button
                type="button"
                onClick={() => {
                  setCollapsedCatPopover(null);
                  selectCategory('all', false);
                }}
                title={t('allTools')}
                className={`w-10 h-10 rounded-[12px] flex items-center justify-center transition-colors duration-150 ${
                  !activeTool && !isStatsRoute && categoryFilter === 'all'
                    ? 'bg-white dark:bg-[#1F211F] text-[#4A6E16] dark:text-[#B8F25C] border border-[#131316]/10 dark:border-white/12 shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-[#ECECEF] dark:hover:bg-[#1F211F]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setCollapsedCatPopover(null);
                  setPaletteOpen(true);
                }}
                title={`${t('quickSearch')} (⌘K)`}
                className="w-10 h-10 rounded-[12px] flex items-center justify-center text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-[#ECECEF] dark:hover:bg-[#1F211F] transition-colors duration-150"
              >
                <Search className="w-4 h-4" />
              </button>

              <div className="w-6 h-px bg-[#131316]/8 dark:bg-white/8 my-1" />

              {CATEGORY_ORDER.map((cat) => {
                const CatIcon = CATEGORY_META[cat].icon;
                const isActive =
                  collapsedCatPopover === cat ||
                  activeDef?.category === cat ||
                  (!activeDef && !isStatsRoute && categoryFilter === cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setCollapsedCatPopover((prev) => (prev === cat ? null : cat))
                    }
                    title={`${t(cat)} (${categoryCounts[cat]})`}
                    aria-expanded={collapsedCatPopover === cat}
                    className={`w-10 h-10 rounded-[12px] flex items-center justify-center transition-colors duration-150 ${
                      isActive
                        ? 'bg-white dark:bg-[#1F211F] text-[#4A6E16] dark:text-[#B8F25C] border border-[#131316]/10 dark:border-white/12 shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                        : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-[#ECECEF] dark:hover:bg-[#1F211F]'
                    }`}
                  >
                    <CatIcon className="w-4 h-4" />
                  </button>
                );
              })}

              {favoriteTools.length > 0 && (
                <>
                  <div className="w-6 h-px bg-[#131316]/8 dark:bg-white/8 my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setCollapsedCatPopover(null);
                      selectCategory('favorites');
                    }}
                    title={`${t('favorites')} (${favoriteTools.length})`}
                    className={`w-10 h-10 rounded-[12px] flex items-center justify-center transition-colors duration-150 ${
                      !activeDef && !isStatsRoute && categoryFilter === 'favorites'
                        ? 'bg-white dark:bg-[#1F211F] text-[#4A6E16] dark:text-[#B8F25C] border border-[#131316]/10 dark:border-white/12 shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                        : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-[#ECECEF] dark:hover:bg-[#1F211F]'
                    }`}
                  >
                    <Star className="w-4 h-4" />
                  </button>
                </>
              )}

              {collapsedCatPopover && (
                <div className="animate-modal-in fixed top-15 start-[66px] z-50 w-64 max-h-[calc(100vh-5rem)] rounded-[18px] border border-[#131316]/12 dark:border-white/12 bg-white dark:bg-[#161718] shadow-[0_22px_54px_-16px_rgba(19,19,22,0.34)] flex flex-col overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#121314] flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#131316] dark:text-[#F5F5F7] truncate">
                      {t(collapsedCatPopover)}
                    </span>
                    <span className="font-mono text-[10px] text-[#4A6E16] dark:text-[#B8F25C] tabular-nums">
                      {categoryCounts[collapsedCatPopover]}
                    </span>
                  </div>
                  <div className="p-1.5 overflow-y-auto thin-scrollbar space-y-0.5">
                    {TOOLS.filter((item) => item.category === collapsedCatPopover).map((item) => {
                      const ItemIcon = TOOL_ICONS[item.id];
                      const isCurrent = activeTool === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => preloadTool(item.id)}
                          onClick={() => {
                            setCollapsedCatPopover(null);
                            openTool(item.id);
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-[10px] flex items-center gap-2 text-xs text-start transition-colors ${
                            isCurrent
                              ? 'bg-[#B8F25C]/25 dark:bg-[#B8F25C]/15 text-[#4A6E16] dark:text-[#B8F25C] font-semibold'
                              : 'text-[#3A3A44] dark:text-[#D4D4D8] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] hover:text-[#131316] dark:hover:text-white'
                          }`}
                        >
                          <ItemIcon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                          <span className="truncate">{getToolText(item, lang).shortTitle}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const cat = collapsedCatPopover;
                      setCollapsedCatPopover(null);
                      selectCategory(cat);
                    }}
                    className="px-3.5 py-2 border-t border-[#131316]/8 dark:border-white/8 text-[11px] font-semibold text-[#4A6E16] dark:text-[#B8F25C] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] flex items-center justify-between"
                  >
                    <span>{t('showAllCategories')}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Expanded Clean Instrument Tree */
            <>
              <div className="p-2.5 border-b border-[#131316]/8 dark:border-white/8 shrink-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#52525E] dark:text-[#71717A] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={sidebarFilter}
                    onChange={(e) => setSidebarFilter(e.target.value)}
                    placeholder={t('toolsFilterPlaceholder')}
                    className="w-full h-8.5 ps-8 pe-6 text-xs bg-white dark:bg-[#0E0F0E] border border-[#131316]/10 dark:border-white/10 rounded-[10px] focus:outline-none focus:border-[#131316]/40 dark:focus:border-[#B8F25C]/60 text-[#131316] dark:text-[#F5F5F7] placeholder:text-[#52525E]"
                  />
                  {sidebarFilter && (
                    <button
                      type="button"
                      onClick={() => setSidebarFilter('')}
                      aria-label={t('clear')}
                      className="absolute end-1.5 top-1/2 -translate-y-1/2 p-0.5 text-[#52525E] hover:text-[#131316] dark:hover:text-[#F5F5F7]"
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
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-[10px] text-xs font-medium transition-colors duration-150 ${
                    !activeTool && !isStatsRoute && !legalPage && categoryFilter === 'all'
                      ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] border border-[#131316]/8 dark:border-white/10 shadow-[0_1px_2px_rgba(0,0,0,0.04)] font-semibold'
                      : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-[#ECECEF] dark:hover:bg-[#1F211F] hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <LayoutGrid className={`w-3.5 h-3.5 shrink-0 ${!activeTool && !isStatsRoute && !legalPage && categoryFilter === 'all' ? 'text-[#4A6E16] dark:text-[#B8F25C]' : ''}`} />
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
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[10px] text-xs font-medium transition-colors duration-150 ${
                        !activeTool && !isStatsRoute && categoryFilter === 'favorites'
                          ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] border border-[#131316]/8 dark:border-white/10 shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                          : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-[#ECECEF] dark:hover:bg-[#1F211F] hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Star className="w-3.5 h-3.5 shrink-0 text-[#4A6E16] dark:text-[#B8F25C] fill-[#B8F25C]" />
                        <span className="truncate">{t('favorites')}</span>
                      </span>
                      <span className="font-mono text-[11px] opacity-75 tabular-nums">{favoriteTools.length}</span>
                    </button>
                    <div className="space-y-0.5 ps-2 border-s border-[#131316]/10 dark:border-white/10 ms-3">
                      {favoriteTools.slice(0, 6).map((tool) => {
                        const ToolIcon = TOOL_ICONS[tool.id];
                        const isActiveTool = activeTool === tool.id;
                        return (
                          <a
                            key={tool.id}
                            href={`/${tool.id}`}
                            onMouseEnter={() => preloadTool(tool.id)}
                            onFocus={() => preloadTool(tool.id)}
                            onClick={(e) => {
                              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                e.preventDefault();
                                openTool(tool.id);
                              }
                            }}
                            className={`w-full flex items-center gap-2 px-2 py-1 rounded-[8px] text-xs transition-colors duration-150 ${
                              isActiveTool
                                ? 'bg-white dark:bg-[#1F211F] text-[#4A6E16] dark:text-[#B8F25C] font-semibold'
                                : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] hover:bg-[#ECECEF] dark:hover:bg-[#1F211F]'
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
                    const catTools = TOOLS.filter(
                      (tool) => tool.category === cat && matchesToolSearch(tool, sidebarFilter, lang)
                    );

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
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[10px] text-xs font-medium transition-colors duration-150 min-w-0 ${
                            isCatSelected
                              ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                              : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-[#ECECEF] dark:hover:bg-[#1F211F] hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <CatIcon
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isCatSelected ? 'text-[#4A6E16] dark:text-[#B8F25C]' : 'text-[#52525E] dark:text-[#71717A]'
                              }`}
                            />
                            <span className="truncate">
                              {t(`short${cat.charAt(0).toUpperCase()}${cat.slice(1)}`)}
                            </span>
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono text-[11px] text-[#52525E] dark:text-[#71717A] tabular-nums">
                              {catTools.length}
                            </span>
                            <ChevronDown
                              className={`w-3 h-3 text-[#52525E] transition-transform duration-150 ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="space-y-0.5 ps-2 border-s border-[#131316]/10 dark:border-white/10 ms-3.5">
                            {catTools.map((tool) => {
                              const ToolIcon = TOOL_ICONS[tool.id];
                              const isActiveTool = activeTool === tool.id;
                              return (
                                <a
                                  key={tool.id}
                                  data-sidebar-tool={tool.id}
                                  href={`/${tool.id}`}
                                  onMouseEnter={() => preloadTool(tool.id)}
                                  onFocus={() => preloadTool(tool.id)}
                                  onClick={(e) => {
                                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                      e.preventDefault();
                                      openTool(tool.id);
                                    }
                                  }}
                                  className={`w-full flex items-center gap-2 px-2 py-1 rounded-[8px] text-xs transition-colors duration-150 ${
                                    isActiveTool
                                      ? 'bg-white dark:bg-[#1F211F] text-[#4A6E16] dark:text-[#B8F25C] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                                      : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] hover:bg-[#ECECEF] dark:hover:bg-[#1F211F]'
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
          <div className="px-3.5 py-2.5 border-t border-[#131316]/8 dark:border-white/8 shrink-0">
            {sidebarCollapsed ? (
              <div
                className="flex justify-center text-[#4A6E16] dark:text-[#B8F25C]"
                title={t('privacyBadge')}
              >
                <ShieldCheck className="w-4 h-4" />
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#3A3A44] dark:text-[#9A9AA4]">
                <span className="inline-flex items-center gap-1.5 font-medium truncate">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#4A6E16] dark:text-[#B8F25C]" />
                  <span className="truncate">{t('zeroBytes')}</span>
                </span>
                <span className="font-mono text-[10px] text-[#52525E] dark:text-[#71717A] shrink-0">Local</span>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Frosted Luma Ring Top Bar */}
          <header className="sticky top-0 z-30 h-13 border-b border-[#131316]/8 dark:border-white/8 bg-white/85 dark:bg-[#0E0F0E]/85 backdrop-blur-xl">
            <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
              {/* Left Zone: Sidebar Toggle + Breadcrumbs or Concise Nav Links */}
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed((c) => !c)}
                  aria-label={sidebarCollapsed ? t('expandSidebar') : t('collapseSidebar')}
                  title={sidebarCollapsed ? t('expandSidebar') : t('collapseSidebar')}
                  className="hidden lg:inline-flex w-8 h-8 items-center justify-center rounded-[10px] text-[#3A3A44] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] transition-colors duration-150 shrink-0"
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
                  className="lg:hidden font-display text-sm font-bold tracking-tight text-[#131316] dark:text-[#F5F5F7] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span className="w-7 h-7 rounded-full border border-[#131316]/10 dark:border-white/12 bg-[#F5F5F7] dark:bg-[#1F211F] flex items-center justify-center shrink-0">
                    <InTabMark className="w-4 h-4" />
                  </span>
                  <span>{t('brand')}</span>
                </a>

                {activeDef ? (
                  <nav
                    aria-label="Breadcrumb"
                    className="hidden lg:flex items-center gap-1.5 text-xs text-[#3A3A44] dark:text-[#9A9AA4] min-w-0"
                  >
                    <a
                      href="/"
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                          e.preventDefault();
                          selectCategory('all', false);
                        }
                      }}
                      className="hover:text-[#131316] dark:hover:text-[#F5F5F7] transition-colors duration-150 whitespace-nowrap shrink-0"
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
                      className="font-medium text-[#4A6E16] dark:text-[#B8F25C] hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
                    >
                      {t(activeDef.category)}
                    </a>
                    <ChevronRight className="w-3.5 h-3.5 opacity-55 shrink-0 rtl:rotate-180" />
                    <span className="font-semibold text-[#131316] dark:text-[#F5F5F7] truncate max-w-[280px]">
                      {getToolText(activeDef, lang).title}
                    </span>
                  </nav>
                ) : (
                  <nav
                    aria-label={t('categories')}
                    className="hidden md:flex items-center gap-5 text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4]"
                  >
                    {(['images', 'video', 'pdf', 'office', 'dev'] as const).map((cat) => {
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
                          className={`h-13 inline-flex items-center border-b-2 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                            isActive
                              ? 'border-[#131316] dark:border-[#B8F25C] text-[#131316] dark:text-[#F5F5F7] font-semibold'
                              : 'border-transparent hover:text-[#131316] dark:hover:text-[#F5F5F7] hover:underline hover:underline-offset-4'
                          }`}
                        >
                          <span>{t(shortKey)}</span>
                        </a>
                      );
                    })}
                  </nav>
                )}
              </div>

              {/* Right Zone: Tactile ⌘K Search, Language, Theme, Primary CTA */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label={t('quickSearch')}
                  className="inline-flex items-center justify-center gap-2 px-2.5 h-8.5 text-xs text-[#3A3A44] dark:text-[#9A9AA4] bg-[#F5F5F7] dark:bg-[#161718] hover:border-[#131316]/20 dark:hover:border-white/20 hover:text-[#131316] dark:hover:text-[#F5F5F7] border border-[#131316]/8 dark:border-white/10 rounded-[10px] transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <Search className="w-3.5 h-3.5 text-[#3A3A44] dark:text-[#9A9AA4]" />
                  <span className="hidden sm:inline">{t('quickSearch')}</span>
                  <kbd className="hidden md:inline-flex luma-kbd">⌘K</kbd>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileSheet((prev) => (prev === 'services' ? 'none' : 'services'))}
                  className="hidden md:inline-flex lg:hidden items-center gap-1.5 px-2.5 h-8.5 text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/8 dark:border-white/10 rounded-[10px] whitespace-nowrap shrink-0"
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
                    className="inline-flex items-center gap-1 px-2.5 h-8.5 text-xs font-medium text-[#3A3A44] dark:text-[#9A9AA4] hover:border-[#131316]/20 dark:hover:border-white/20 hover:text-[#131316] dark:hover:text-[#F5F5F7] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] rounded-[10px] transition-colors duration-150 whitespace-nowrap shrink-0"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#3A3A44] dark:text-[#9A9AA4] shrink-0" />
                    <span className="uppercase font-mono text-[11px]">{currentLangInfo.code}</span>
                    <ChevronDown className="w-3 h-3 text-[#52525E] shrink-0" />
                  </button>

                  {langMenuOpen && (
                    <div
                      role="menu"
                      className="animate-modal-in absolute end-0 mt-1.5 w-44 rounded-[14px] border border-[#131316]/10 dark:border-white/12 bg-white dark:bg-[#161718] py-1 z-50 shadow-[0_14px_34px_-12px_rgba(19,19,22,0.22)]"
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
                              ? 'bg-[#B8F25C]/25 dark:bg-[#B8F25C]/15 text-[#4A6E16] dark:text-[#B8F25C] font-semibold'
                              : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] hover:text-[#131316] dark:hover:text-[#F5F5F7]'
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
                  className="hidden md:inline-flex w-8.5 h-8.5 items-center justify-center rounded-[10px] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] hover:bg-[#ECECEF] dark:hover:bg-[#1F211F] transition-colors duration-150 shrink-0"
                >
                  {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>

                {/* Desktop/Tablet Settings Modal Trigger */}
                <button
                  type="button"
                  onClick={() => setDesktopSettingsOpen(true)}
                  aria-label={t('settings')}
                  title={t('settings')}
                  className="hidden md:inline-flex w-8.5 h-8.5 items-center justify-center rounded-[10px] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] hover:bg-[#ECECEF] dark:hover:bg-[#1F211F] transition-colors duration-150 shrink-0"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>

                {/* Session Outputs Tray Trigger */}
                {sessionOutputs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSessionTrayOpen(true)}
                    aria-label={tx('Файлы сессии')}
                    title={tx('Файлы сессии')}
                    className="inline-flex items-center gap-1.5 px-2.5 h-8.5 text-xs font-medium text-[#4A6E16] dark:text-[#B8F25C] bg-[#B8F25C]/20 dark:bg-[#B8F25C]/12 border border-[#4A6E16]/25 dark:border-[#B8F25C]/30 hover:bg-[#B8F25C]/32 dark:hover:bg-[#B8F25C]/20 rounded-[10px] transition-colors duration-150 whitespace-nowrap shrink-0"
                  >
                    <FolderArchive className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">{tx('Файлы')}</span>
                    <span className="font-mono text-[11px] tabular-nums">{sessionOutputs.length}</span>
                  </button>
                )}

                {/* PWA Install CTA */}
                <PWAInstallButton />

                {/* Primary Obsidian+Lime Donate CTA */}
                <button
                  type="button"
                  onClick={() => {
                    dismissSupportPopup();
                    setDonateOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 h-8.5 text-xs font-medium luma-btn-dark rounded-[10px] whitespace-nowrap shrink-0"
                >
                  <Heart className="w-3.5 h-3.5 shrink-0 text-[#B8F25C] dark:text-[#131316]" />
                  <span className="hidden min-[380px]:inline">{t('donateBtn')}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Main Viewport */}
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:py-7">
            {isStatsRoute ? (
              <Suspense
                fallback={
                  <div
                    role="status"
                    aria-label={t('loading')}
                    className="space-y-4 rounded-[20px] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] p-5 sm:p-6"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="h-5 w-44 rounded-[8px] bg-[#131316]/8 dark:bg-white/8 animate-pulse" />
                      <div className="h-7 w-24 rounded-[10px] bg-[#131316]/6 dark:bg-white/6 animate-pulse" />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="h-20 rounded-[14px] bg-white/80 dark:bg-[#1F211F] animate-pulse" />
                      <div className="h-20 rounded-[14px] bg-white/80 dark:bg-[#1F211F] animate-pulse" />
                      <div className="h-20 rounded-[14px] bg-white/80 dark:bg-[#1F211F] animate-pulse" />
                      <div className="h-20 rounded-[14px] bg-white/80 dark:bg-[#1F211F] animate-pulse" />
                    </div>
                    <div className="h-44 rounded-[16px] bg-white/75 dark:bg-[#1F211F] animate-pulse" />
                  </div>
                }
              >
                <StatsPage
                  onBackHome={() => selectCategory('all', false)}
                  onOpenTool={(id) => openTool(id)}
                  toolIcons={TOOL_ICONS}
                />
              </Suspense>
            ) : legalPage ? (
              <LegalPage
                kind={legalPage}
                onNavigateLegal={openLegalPage}
                onBackHome={() => selectCategory('all', false)}
              />
            ) : !activeDef ? (
              <div className="space-y-6 animate-panel-in">
                {sortedOpenTabs.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 rounded-[14px] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718]">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#52525E] dark:text-[#9A9AA4] px-2 shrink-0">
                      {tx('Вкладки')}
                    </span>
                    {sortedOpenTabs.map((tabId) => {
                      const def = TOOLS.find((item) => item.id === tabId);
                      if (!def) return null;
                      const TabIcon = TOOL_ICONS[def.id];
                      const isPinned = pinnedTabs.includes(tabId);
                      return (
                        <div
                          key={tabId}
                          className={`group inline-flex items-center rounded-[10px] bg-white dark:bg-[#1F211F] border text-xs text-[#131316] dark:text-[#F5F5F7] shrink-0 transition-colors duration-150 ${
                            isPinned
                              ? 'border-[#4A6E16]/40 dark:border-[#B8F25C]/40'
                              : 'border-[#131316]/10 dark:border-white/12 hover:border-[#131316]/20 dark:hover:border-white/22'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => openTool(tabId)}
                            className="inline-flex items-center gap-1.5 ps-2.5 pe-1.5 h-7.5 font-medium hover:text-[#4A6E16] dark:hover:text-[#B8F25C] transition-colors whitespace-nowrap"
                          >
                            <TabIcon className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                            <span>{getToolText(def, lang).shortTitle}</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => togglePinTab(tabId, e)}
                            aria-label={isPinned ? tx('Открепить вкладку') : tx('Закрепить вкладку')}
                            title={isPinned ? tx('Открепить вкладку') : tx('Закрепить вкладку')}
                            className={`p-1 rounded-md transition-colors ${
                              isPinned
                                ? 'text-[#4A6E16] dark:text-[#B8F25C]'
                                : 'text-[#9898A6] dark:text-[#52525E] sm:opacity-0 sm:group-hover:opacity-100 hover:text-[#4A6E16] dark:hover:text-[#B8F25C]'
                            }`}
                          >
                            {isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                          </button>
                          {!isPinned && (
                            <button
                              type="button"
                              onClick={(e) => closeTab(tabId, e)}
                              aria-label={t('close')}
                              className="p-1 me-0.5 text-[#52525E] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] rounded-md"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setPaletteOpen(true)}
                      aria-label={t('quickSearch')}
                      title={t('quickSearch')}
                      className="w-7.5 h-7.5 rounded-[10px] inline-flex items-center justify-center text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-white dark:hover:bg-[#1F211F] hover:text-[#131316] dark:hover:text-[#F5F5F7] shrink-0 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    {openTabs.some((id) => !pinnedTabs.includes(id)) && openTabs.length > 1 && (
                      <button
                        type="button"
                        onClick={closeAllTabs}
                        className="ms-auto px-2.5 h-7.5 rounded-[10px] text-[11px] font-medium text-[#52525E] hover:text-red-600 dark:text-[#9A9AA4] dark:hover:text-red-400 hover:bg-white dark:hover:bg-[#1F211F] whitespace-nowrap shrink-0 transition-colors"
                      >
                        {pinnedTabs.length > 0 ? tx('Закрыть незакреплённые') : tx('Закрыть все')}
                      </button>
                    )}
                  </div>
                )}
                {categoryFilter === 'all' && !searchQuery.trim() && (
                  <>
                    <LandingPage
                      lang={lang}
                      toolIcons={TOOL_ICONS}
                      categoryCounts={categoryCounts}
                      onOpenTool={(id, path, files) => void openToolWithFiles(id, files, path)}
                      onSelectCategory={(cat) => selectCategory(cat)}
                      onOpenPalette={() => setPaletteOpen(true)}
                      onScrollToCatalog={() =>
                        document.getElementById('catalog-controls')?.scrollIntoView({ behavior: 'smooth' })
                      }
                    />
                    <WorkflowPipelines />
                  </>
                )}

                {/* Always-Mounted Catalog Controls (Search + Quick Drop Bar) */}
                <section
                  id="catalog-controls"
                  className="scroll-mt-16 rounded-[22px] border border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2.5">
                      <h2 className="font-display text-lg sm:text-xl font-bold tracking-[-0.025em] text-[#131316] dark:text-[#F5F5F7]">
                        {t('catalogTitle')}
                      </h2>
                      <span className="font-mono text-xs text-[#3A3A44] dark:text-[#9A9AA4] tabular-nums">
                        {TOOLS.length} {t('toolsCount')}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-[#3A3A44] dark:text-[#9A9AA4] tabular-nums hidden sm:block">
                      {t('zeroBytes')} · {t('freePrice')} · {t('noReg')}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
                    {/* Persistent Live Catalog Search */}
                    <div className="lg:col-span-6 relative flex items-center">
                      <Search className="w-4 h-4 text-[#52525E] dark:text-[#71717A] absolute start-3.5 pointer-events-none" />
                      <input
                        ref={catalogSearchRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t('searchPlaceholder')}
                        className="w-full h-10.5 ps-10 pe-24 text-sm sm:text-[13px] bg-white dark:bg-[#0E0F0E] border border-[#131316]/10 dark:border-white/10 rounded-[13px] shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus:outline-none focus:border-[#131316]/35 dark:focus:border-[#B8F25C]/60 text-[#131316] dark:text-[#F5F5F7] placeholder:text-[#52525E] transition-colors duration-150"
                      />
                      <div className="absolute end-2 flex items-center gap-1.5">
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label={t('clear')}
                            className="p-1.5 text-[#52525E] hover:text-[#131316] dark:hover:text-[#F5F5F7] rounded-lg"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <kbd className="hidden sm:inline-flex luma-kbd">/</kbd>
                        <button
                          type="button"
                          onClick={() => setPaletteOpen(true)}
                          className="hidden sm:inline-flex items-center"
                          title={t('quickSearch')}
                        >
                          <kbd className="luma-kbd">⌘K</kbd>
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
                        e.stopPropagation();
                        setIsDraggingFile(false);
                        const dropped = e.dataTransfer.files?.[0];
                        if (dropped) handleRouteFile(dropped);
                      }}
                      className={`lg:col-span-6 rounded-[13px] border border-dashed transition-all duration-150 px-3.5 py-2 flex flex-col justify-center ${
                        isDraggingFile
                          ? 'border-[#4A6E16] bg-[#B8F25C]/20 dark:border-[#B8F25C] dark:bg-[#B8F25C]/12'
                          : 'border-[#131316]/16 dark:border-white/14 bg-white/85 dark:bg-[#0E0F0E]/85'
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
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Upload className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
                            <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] leading-snug">
                              {tx('Перетащите файл сюда — подберём нужный инструмент')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => routerFileInputRef.current?.click()}
                            className="px-3 h-7.5 text-[11px] font-medium text-[#131316] dark:text-[#F5F5F7] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/12 hover:bg-[#ECECEF] dark:hover:bg-[#272A27] rounded-[9px] transition-colors duration-150 whitespace-nowrap shrink-0"
                          >
                            {tx('Выбрать файл')}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#141813] text-[#B8F25C] dark:bg-[#B8F25C] dark:text-[#131316]">
                                {routedFile.ext}
                              </span>
                              <span className="font-medium text-[#131316] dark:text-[#F5F5F7] truncate">
                                {routedFile.name}
                              </span>
                              <span className="font-mono text-[11px] text-[#52525E] tabular-nums shrink-0">
                                {routedFile.sizeLabel}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setRoutedFile(null)}
                              className="text-[11px] font-medium text-[#3A3A44] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] shrink-0"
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
                                  onMouseEnter={() => preloadTool(def.id)}
                                  onFocus={() => preloadTool(def.id)}
                                  onClick={() =>
                                    void openToolWithFiles(
                                      def.id,
                                      routedFile.file ? [routedFile.file] : undefined
                                    )
                                  }
                                  className="px-2.5 h-7 rounded-[9px] border border-[#131316]/10 dark:border-white/10 bg-white dark:bg-[#161718] hover:border-[#4A6E16]/50 dark:hover:border-[#B8F25C]/50 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#131316] dark:text-[#F5F5F7] transition-colors duration-150"
                                >
                                  <MIcon className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
                                  <span>{getToolText(def, lang).shortTitle}</span>
                                  <ArrowUpRight className="w-3 h-3 text-[#52525E]" />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Format Filter Strip */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[11px] font-medium text-[#52525E] dark:text-[#9A9AA4] me-1">
                      {tx('По формату')}:
                    </span>
                    <button
                      type="button"
                      onClick={() => setFormatFilter(null)}
                      className={`px-2.5 h-7 rounded-[10px] text-[11px] font-medium transition-colors whitespace-nowrap ${
                        formatFilter === null
                          ? 'bg-[#141813] text-[#F5F5F7] dark:bg-[#B8F25C] dark:text-[#131316] font-semibold'
                          : 'bg-white dark:bg-[#0E0F0E] text-[#3A3A44] dark:text-[#9A9AA4] border border-[#131316]/10 dark:border-white/10 hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                      }`}
                    >
                      {t('all')}
                    </button>
                    {FORMAT_FILTERS.map((fmt) => {
                      const active = formatFilter === fmt.id;
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => setFormatFilter(active ? null : fmt.id)}
                          className={`px-2.5 h-7 rounded-[10px] font-mono text-[11px] transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#141813] text-[#B8F25C] dark:bg-[#B8F25C] dark:text-[#131316] font-semibold'
                              : 'bg-white dark:bg-[#0E0F0E] text-[#3A3A44] dark:text-[#9A9AA4] border border-[#131316]/10 dark:border-white/10 hover:border-[#4A6E16]/40 dark:hover:border-[#B8F25C]/40 hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      );
                    })}
                    {formatFilter && (
                      <span className="ms-auto font-mono text-[11px] text-[#4A6E16] dark:text-[#B8F25C] tabular-nums">
                        {groupedCategories.reduce((acc, g) => acc + g.items.length, 0)} {t('toolsCount')}
                      </span>
                    )}
                  </div>
                </section>

                {/* Favorites & Recent Quick-Access Strip */}
                {(favoriteTools.length > 0 || (showRecentBar && recentTools.length > 0)) && !searchQuery && (
                  <section className="space-y-2">
                    {favoriteTools.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#3A3A44] dark:text-[#9A9AA4] me-1">
                          <Star className="w-3 h-3 fill-[#B8F25C] text-[#4A6E16] dark:text-[#B8F25C]" />
                          {t('favorites')}:
                        </span>
                        {favoriteTools.slice(0, 6).map((tool) => {
                          const ToolIcon = TOOL_ICONS[tool.id];
                          return (
                            <a
                              key={tool.id}
                              href={`/${tool.id}`}
                              onMouseEnter={() => preloadTool(tool.id)}
                              onFocus={() => preloadTool(tool.id)}
                              onClick={(e) => {
                                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                  e.preventDefault();
                                  openTool(tool.id);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 h-7.5 bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/8 dark:border-white/8 hover:bg-white dark:hover:bg-[#1F211F] hover:border-[#131316]/18 dark:hover:border-white/18 rounded-[10px] text-xs font-medium text-[#131316] dark:text-[#F5F5F7] whitespace-nowrap shrink-0 transition-colors duration-150"
                            >
                              <ToolIcon className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
                              <span>{getToolText(tool, lang).shortTitle}</span>
                            </a>
                          );
                        })}
                      </div>
                    )}

                    {showRecentBar && recentTools.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#3A3A44] dark:text-[#9A9AA4] me-1">
                          <History className="w-3 h-3" />
                          {t('recent')}:
                        </span>
                        {recentTools.map((tool) => {
                          const ToolIcon = TOOL_ICONS[tool.id];
                          return (
                            <a
                              key={tool.id}
                              href={`/${tool.id}`}
                              onMouseEnter={() => preloadTool(tool.id)}
                              onFocus={() => preloadTool(tool.id)}
                              onClick={(e) => {
                                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                  e.preventDefault();
                                  openTool(tool.id);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 h-7.5 bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/8 dark:border-white/8 hover:bg-white dark:hover:bg-[#1F211F] hover:border-[#131316]/18 dark:hover:border-white/18 rounded-[10px] text-xs font-medium text-[#131316] dark:text-[#F5F5F7] whitespace-nowrap shrink-0 transition-colors duration-150"
                            >
                              <ToolIcon className="w-3 h-3 text-[#52525E]" />
                              <span>{getToolText(tool, lang).shortTitle}</span>
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}

                {/* Sticky Catalog Filter Bar & Collapse / View Switcher */}
                <section
                  id="catalog"
                  className="sticky top-13 z-20 scroll-mt-16 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-2.5 bg-white/90 dark:bg-[#0E0F0E]/90 backdrop-blur-xl border-y border-[#131316]/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-1 min-w-0 flex-1">
                    <button
                      type="button"
                      aria-label={tx('Прокрутить влево')}
                      onClick={() => catalogCatStripRef.current?.scrollBy({ left: -220, behavior: 'smooth' })}
                      className="hidden sm:inline-flex w-7 h-8 items-center justify-center rounded-[10px] text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] shrink-0 transition-colors"
                    >
                      <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                    </button>
                    <div
                      ref={catalogCatStripRef}
                      className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full py-0.5 [mask-image:linear-gradient(to_right,black_calc(100%-20px),transparent)] sm:[mask-image:none]"
                    >
                      <button
                        type="button"
                        onClick={() => selectCategory('all', false)}
                        className={`inline-flex items-center px-3 h-8.5 text-xs font-medium rounded-[10px] whitespace-nowrap shrink-0 transition-colors duration-150 ${
                          categoryFilter === 'all'
                            ? 'luma-btn-dark'
                            : 'bg-[#F5F5F7] dark:bg-[#161718] text-[#3A3A44] dark:text-[#9A9AA4] border border-[#131316]/8 dark:border-white/10 hover:text-[#131316] dark:hover:text-[#F5F5F7]'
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
                          className={`inline-flex items-center gap-1.5 px-3 h-8.5 text-xs font-medium rounded-[10px] whitespace-nowrap shrink-0 transition-colors duration-150 ${
                            categoryFilter === 'favorites'
                              ? 'luma-btn-dark'
                              : 'bg-[#F5F5F7] dark:bg-[#161718] text-[#3A3A44] dark:text-[#9A9AA4] border border-[#131316]/8 dark:border-white/10 hover:text-[#131316] dark:hover:text-[#F5F5F7]'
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
                        const isScrolledVisible = categoryFilter === 'all' && visibleCatalogCat === cat;
                        const shortKey = `short${cat.charAt(0).toUpperCase()}${cat.slice(1)}`;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => selectCategory(isActive ? 'all' : cat)}
                            className={`inline-flex items-center gap-1.5 px-3 h-8.5 text-xs font-medium rounded-[10px] whitespace-nowrap shrink-0 transition-colors duration-150 ${
                              isActive
                                ? 'luma-btn-dark'
                                : isScrolledVisible
                                  ? 'bg-[#B8F25C]/20 dark:bg-[#B8F25C]/12 text-[#131316] dark:text-[#B8F25C] border border-[#4A6E16]/45 dark:border-[#B8F25C]/50 font-semibold'
                                  : 'bg-[#F5F5F7] dark:bg-[#161718] text-[#3A3A44] dark:text-[#9A9AA4] border border-[#131316]/8 dark:border-white/10 hover:text-[#131316] dark:hover:text-[#F5F5F7]'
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
                    <button
                      type="button"
                      aria-label={tx('Прокрутить вправо')}
                      onClick={() => catalogCatStripRef.current?.scrollBy({ left: 220, behavior: 'smooth' })}
                      className="hidden sm:inline-flex w-7 h-8 items-center justify-center rounded-[10px] text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] shrink-0 transition-colors"
                    >
                      <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </button>
                  </div>

                  {/* Collapse / Expand Sections + View Mode Switcher */}
                  <div className="flex items-center gap-2 shrink-0">
                    {groupedCategories.length > 1 && !searchQuery.trim() && !formatFilter && (
                      <button
                        type="button"
                        onClick={() => {
                          const allCurrentlyCollapsed = groupedCategories.every(
                            ({ category }) => collapsedCatalogCats[category]
                          );
                          if (allCurrentlyCollapsed) {
                            setCollapsedCatalogCats({});
                          } else {
                            const next: Partial<Record<ToolCategory, boolean>> = {};
                            groupedCategories.forEach(({ category }) => {
                              next[category] = true;
                            });
                            setCollapsedCatalogCats(next);
                          }
                        }}
                        className="px-2.5 h-8 text-[11px] font-medium text-[#3A3A44] dark:text-[#9A9AA4] bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/8 dark:border-white/10 hover:border-[#4A6E16]/40 dark:hover:border-[#B8F25C]/40 hover:text-[#131316] dark:hover:text-[#F5F5F7] rounded-[10px] transition-colors whitespace-nowrap"
                      >
                        {groupedCategories.every(({ category }) => collapsedCatalogCats[category])
                          ? tx('Развернуть все')
                          : tx('Свернуть все')}
                      </button>
                    )}

                    <div className="inline-flex items-center p-0.5 bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/8 dark:border-white/10 rounded-[11px] shrink-0">
                      <button
                        type="button"
                        onClick={() => setCatalogView('grid')}
                        aria-label={t('viewGrid')}
                        title={t('viewGrid')}
                        className={`inline-flex items-center gap-1.5 px-2.5 h-7.5 text-xs font-medium rounded-[9px] transition-colors duration-150 ${
                          catalogView === 'grid'
                            ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                            : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7]'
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
                        className={`inline-flex items-center gap-1.5 px-2.5 h-7.5 text-xs font-medium rounded-[9px] transition-colors duration-150 ${
                          catalogView === 'list'
                            ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                            : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                        }`}
                      >
                        <List className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{t('viewList')}</span>
                      </button>
                    </div>
                  </div>
                </section>

                {/* Directory Sections */}
                {groupedCategories.length === 0 ? (
                  <div className="py-12 px-4 text-center border border-[#131316]/8 dark:border-white/8 rounded-[22px] bg-[#F5F5F7] dark:bg-[#161718]">
                    <p className="text-sm text-[#3A3A44] dark:text-[#9A9AA4]">
                      {t('noResults')} {searchQuery ? `«${searchQuery}»` : ''}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setFormatFilter(null);
                        selectCategory('all', false);
                      }}
                      className="mt-3 px-4 min-h-[38px] text-xs font-medium luma-btn-dark rounded-[12px]"
                    >
                      {t('showAllCategories')}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6 sm:space-y-8">
                    {groupedCategories.map(({ category, items }) => {
                      const CatIcon = CATEGORY_META[category].icon;
                      const isSectionCollapsed =
                        !searchQuery.trim() &&
                        !formatFilter &&
                        categoryFilter === 'all' &&
                        Boolean(collapsedCatalogCats[category]);

                      return (
                        <section
                          key={category}
                          id={`cat-section-${category}`}
                          data-catalog-cat={category}
                          className="scroll-mt-28 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#131316]/8 dark:border-white/8">
                            <div className="flex items-center gap-2 min-w-0">
                              <CatIcon className="w-4 h-4 shrink-0 text-[#4A6E16] dark:text-[#B8F25C]" />
                              <h2 className="font-display text-[15px] font-bold text-[#131316] dark:text-[#F5F5F7] truncate">
                                <a
                                  href={`/category/${category}`}
                                  onClick={(e) => {
                                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                      e.preventDefault();
                                      selectCategory(category);
                                    }
                                  }}
                                  className="hover:underline underline-offset-4 transition-colors duration-150"
                                >
                                  {t(category)}
                                </a>
                              </h2>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <p className="hidden sm:block text-xs text-[#52525E] dark:text-[#71717A]">
                                {t(`${category}Sub`)}{' '}
                                <span aria-hidden="true">·</span>{' '}
                                <span className="font-mono tabular-nums">{items.length}</span>
                              </p>
                              <span className="sm:hidden font-mono text-[11px] text-[#52525E] dark:text-[#9A9AA4] tabular-nums">
                                {items.length}
                              </span>
                              {categoryFilter === 'all' && !searchQuery.trim() && !formatFilter && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCollapsedCatalogCats((prev) => ({
                                      ...prev,
                                      [category]: !prev[category],
                                    }))
                                  }
                                  aria-expanded={!isSectionCollapsed}
                                  aria-label={t(category)}
                                  className="inline-flex items-center gap-1 px-2 h-7 rounded-[8px] bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/8 dark:border-white/10 text-[11px] text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7]"
                                >
                                  <ChevronDown
                                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                      isSectionCollapsed ? '' : 'rotate-180'
                                    }`}
                                  />
                                </button>
                              )}
                            </div>
                          </div>

                          {!isSectionCollapsed && (catalogView === 'list' ? (
                            /* Clean Luma List View */
                            <div className="border border-[#131316]/8 dark:border-white/8 rounded-[18px] bg-[#F5F5F7] dark:bg-[#161718] overflow-hidden divide-y divide-[#131316]/6 dark:divide-white/6">
                              {items.map((tool: ToolDefinition) => {
                                const ToolIcon = TOOL_ICONS[tool.id];
                                const isFav = favoriteIds.includes(tool.id);
                                const loc = getToolText(tool, lang);

                                return (
                                  <div
                                    key={tool.id}
                                    className="group flex items-center justify-between gap-3 px-4 min-h-[46px] py-2 hover:bg-white dark:hover:bg-[#1E201E] transition-colors duration-150"
                                  >
                                    <a
                                      href={`/${tool.id}`}
                                      onMouseEnter={() => preloadTool(tool.id)}
                                      onFocus={() => preloadTool(tool.id)}
                                      onClick={(e) => {
                                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                          e.preventDefault();
                                          openTool(tool.id);
                                        }
                                      }}
                                      className="flex items-center gap-3 min-w-0 flex-1"
                                    >
                                      <ToolIcon className="w-3.5 h-3.5 shrink-0 text-[#52525E] group-hover:text-[#4A6E16] dark:group-hover:text-[#B8F25C] transition-colors duration-150" />
                                      <span className="text-[13px] font-semibold text-[#131316] dark:text-[#F5F5F7] truncate sm:w-56 shrink-0">
                                        {loc.title}
                                      </span>
                                      <span className="hidden md:block text-xs text-[#3A3A44] dark:text-[#9A9AA4] truncate flex-1">
                                        {loc.description}
                                      </span>
                                    </a>

                                    <div className="flex items-center gap-3 shrink-0">
                                      {savedPresetTools.includes(tool.id) && (
                                        <span className="hidden sm:inline font-mono text-[10px] font-medium text-[#4A6E16] dark:text-[#B8F25C]">
                                          {tx('Пресет')}
                                        </span>
                                      )}
                                      <span className="hidden sm:inline font-mono text-[11px] text-[#52525E] dark:text-[#71717A] tabular-nums">
                                        {getToolFormats(tool, lang)}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={(e) => toggleFavorite(tool.id, e)}
                                        aria-label={isFav ? t('removeFavorite') : t('addFavorite')}
                                        className={`p-1 rounded transition-colors duration-150 ${
                                          isFav
                                            ? 'text-[#4A6E16] dark:text-[#B8F25C]'
                                            : 'text-[#9898A6] dark:text-[#3A3D3A] hover:text-[#4A6E16] dark:hover:text-[#B8F25C]'
                                        }`}
                                      >
                                        <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#B8F25C]' : ''}`} />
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
                                        className="text-[#52525E] group-hover:text-[#131316] dark:group-hover:text-[#F5F5F7] transition-colors duration-150"
                                      >
                                        <ArrowUpRight className="w-3.5 h-3.5" />
                                      </a>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            /* Luma Ring Tactile Bento Cards Grid */
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              {items.map((tool: ToolDefinition) => {
                                const ToolIcon = TOOL_ICONS[tool.id];
                                const isFav = favoriteIds.includes(tool.id);
                                const hasPreset = savedPresetTools.includes(tool.id);
                                const loc = getToolText(tool, lang);

                                return (
                                  <div
                                    key={tool.id}
                                    className="relative group rounded-[18px] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] hover:bg-white dark:hover:bg-[#1C1E1C] hover:border-[#4A6E16]/35 dark:hover:border-[#B8F25C]/40 hover:shadow-[0_12px_28px_-14px_rgba(19,19,22,0.16)] transition-all duration-150"
                                  >
                                    <a
                                      href={`/${tool.id}`}
                                      onMouseEnter={() => preloadTool(tool.id)}
                                      onFocus={() => preloadTool(tool.id)}
                                      onClick={(e) => {
                                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                          e.preventDefault();
                                          openTool(tool.id);
                                        }
                                      }}
                                      className="p-4 text-start flex items-start gap-3 h-full rounded-[18px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#131316] dark:focus-visible:ring-[#B8F25C]"
                                    >
                                      <span className="w-8.5 h-8.5 rounded-[10px] border border-[#131316]/8 dark:border-white/10 bg-white dark:bg-[#1F211F] text-[#4A6E16] dark:text-[#B8F25C] group-hover:border-[#4A6E16]/35 dark:group-hover:border-[#B8F25C]/45 flex items-center justify-center shrink-0 mt-0.5 transition-colors duration-150">
                                        <ToolIcon className="w-4 h-4" />
                                      </span>
                                      <div className="min-w-0 flex-1 space-y-1">
                                        <div className="flex items-center gap-1.5 pe-6 font-mono text-[11px] text-[#52525E] dark:text-[#71717A] min-w-0">
                                          <span className="truncate">
                                            {loc.categoryLabel} · {getToolFormats(tool, lang)}
                                          </span>
                                          {hasPreset && (
                                            <span className="text-[#4A6E16] dark:text-[#B8F25C] shrink-0">
                                              · {tx('Пресет')}
                                            </span>
                                          )}
                                        </div>

                                        <h3 className="text-[14px] font-semibold text-[#131316] dark:text-[#F5F5F7] group-hover:text-[#4A6E16] dark:group-hover:text-[#B8F25C] truncate transition-colors duration-150">
                                          {loc.title}
                                        </h3>

                                        <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] truncate">
                                          {loc.description}
                                        </p>
                                      </div>
                                    </a>

                                    <button
                                      type="button"
                                      onClick={(e) => toggleFavorite(tool.id, e)}
                                      aria-label={isFav ? t('removeFavorite') : t('addFavorite')}
                                      title={isFav ? t('removeFavorite') : t('addFavorite')}
                                      className={`absolute top-3.5 end-3 p-1 rounded-[8px] transition-all duration-150 ${
                                        isFav
                                          ? 'text-[#4A6E16] dark:text-[#B8F25C]'
                                          : 'text-[#9898A6] dark:text-[#52525E] hover:text-[#4A6E16] dark:hover:text-[#B8F25C] sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
                                      }`}
                                    >
                                      <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#B8F25C]' : ''}`} />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          ))}
                        </section>
                      );
                    })}
                  </div>
                )}

                {categoryFilter === 'all' && !searchQuery.trim() && (
                  <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch pt-2">
                    <div className="lg:col-span-7 rounded-[22px] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] p-5 sm:p-6 flex flex-col justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="font-mono text-[11px] text-[#4A6E16] dark:text-[#B8F25C]">
                          {t('founderSectionKicker')}
                        </p>
                        <h2 className="font-display text-lg sm:text-xl font-bold tracking-[-0.025em] text-[#131316] dark:text-[#F5F5F7] text-balance">
                          {t('founderSectionTitle')}
                        </h2>
                        <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] leading-relaxed max-w-xl">
                          {t('founderSectionDesc')}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setFeedbackModalMode('suggest')}
                          className="inline-flex items-center gap-2 px-4 h-10 text-xs font-semibold luma-btn-dark rounded-[11px] whitespace-nowrap shrink-0"
                        >
                          <Lightbulb className="w-3.5 h-3.5 text-[#B8F25C] dark:text-[#131316]" />
                          <span>{t('suggestToolBtn')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setFeedbackModalMode('feedback')}
                          className="inline-flex items-center gap-2 px-4 h-10 text-xs font-medium text-[#131316] dark:text-[#F5F5F7] bg-white dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/12 hover:border-[#131316]/24 dark:hover:border-white/24 rounded-[11px] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors duration-150 whitespace-nowrap shrink-0"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                          <span>{t('feedbackBtn')}</span>
                        </button>
                      </div>
                    </div>

                    <div className="lg:col-span-5">
                      <FounderSpotlightCard compact />
                    </div>
                  </section>
                )}
              </div>
            ) : (
              /* Focused Distraction-Free Tool Workspace Header */
              <div className="space-y-4">
                {sortedOpenTabs.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 rounded-[14px] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718]">
                    {sortedOpenTabs.map((tabId) => {
                      const def = TOOLS.find((item) => item.id === tabId);
                      if (!def) return null;
                      const TabIcon = TOOL_ICONS[def.id];
                      const isTabCurrent = tabId === activeDef.id;
                      const isPinned = pinnedTabs.includes(tabId);
                      return (
                        <div
                          key={tabId}
                          className={`group inline-flex items-center rounded-[10px] text-xs shrink-0 transition-colors duration-150 ${
                            isTabCurrent
                              ? 'bg-[#141813] text-[#F5F5F7] dark:bg-[#B8F25C] dark:text-[#131316] font-semibold shadow-sm'
                              : isPinned
                                ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#F5F5F7] border border-[#4A6E16]/40 dark:border-[#B8F25C]/40'
                                : 'bg-white/80 dark:bg-[#1F211F] text-[#3A3A44] dark:text-[#9A9AA4] border border-[#131316]/8 dark:border-white/10 hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => openTool(tabId)}
                            className="inline-flex items-center gap-1.5 ps-2.5 pe-1.5 h-7.5 whitespace-nowrap"
                          >
                            <TabIcon
                              className={`w-3.5 h-3.5 ${
                                isTabCurrent
                                  ? 'text-[#B8F25C] dark:text-[#131316]'
                                  : 'text-[#4A6E16] dark:text-[#B8F25C]'
                              }`}
                            />
                            <span>{getToolText(def, lang).shortTitle}</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => togglePinTab(tabId, e)}
                            aria-label={isPinned ? tx('Открепить вкладку') : tx('Закрепить вкладку')}
                            title={isPinned ? tx('Открепить вкладку') : tx('Закрепить вкладку')}
                            className={`p-1 rounded-md transition-colors ${
                              isPinned
                                ? isTabCurrent
                                  ? 'text-[#B8F25C] dark:text-[#131316]'
                                  : 'text-[#4A6E16] dark:text-[#B8F25C]'
                                : isTabCurrent
                                  ? 'text-[#9A9AA4] dark:text-[#131316]/65 sm:opacity-0 sm:group-hover:opacity-100'
                                  : 'text-[#9898A6] dark:text-[#52525E] sm:opacity-0 sm:group-hover:opacity-100 hover:text-[#4A6E16] dark:hover:text-[#B8F25C]'
                            }`}
                          >
                            {isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                          </button>
                          {!isPinned && (
                            <button
                              type="button"
                              onClick={(e) => closeTab(tabId, e)}
                              aria-label={t('close')}
                              className={`p-1 me-1 rounded-md transition-colors ${
                                isTabCurrent
                                  ? 'text-[#9A9AA4] hover:text-white dark:text-[#131316]/70 dark:hover:text-[#131316]'
                                  : 'text-[#52525E] hover:text-[#131316] dark:text-[#71717A] dark:hover:text-[#F5F5F7]'
                              }`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setPaletteOpen(true)}
                      aria-label={t('quickSearch')}
                      title={t('quickSearch')}
                      className="w-7.5 h-7.5 rounded-[10px] inline-flex items-center justify-center text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-white dark:hover:bg-[#1F211F] hover:text-[#131316] dark:hover:text-[#F5F5F7] shrink-0 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    {openTabs.some((id) => !pinnedTabs.includes(id)) && openTabs.length > 1 && (
                      <button
                        type="button"
                        onClick={closeAllTabs}
                        className="ms-auto px-2.5 h-7.5 rounded-[10px] text-[11px] font-medium text-[#52525E] hover:text-red-600 dark:text-[#9A9AA4] dark:hover:text-red-400 hover:bg-white dark:hover:bg-[#1F211F] whitespace-nowrap shrink-0 transition-colors"
                      >
                        {pinnedTabs.length > 0 ? tx('Закрыть незакреплённые') : tx('Закрыть все')}
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-[#3A3A44] dark:text-[#9A9AA4] min-w-0">
                    <a
                      href="/"
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                          e.preventDefault();
                          selectCategory('all', false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 font-medium hover:text-[#131316] dark:hover:text-[#F5F5F7] transition-colors duration-150 shrink-0"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                      <span>{t('backToAll')}</span>
                    </a>

                    {siblingTools.length > 1 && (
                      <div className="relative" ref={siblingMenuRef}>
                        <button
                          type="button"
                          onClick={() => setSiblingMenuOpen((prev) => !prev)}
                          aria-expanded={siblingMenuOpen}
                          className="inline-flex items-center gap-1 px-2 h-7 rounded-[8px] bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/8 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45 text-xs font-medium text-[#131316] dark:text-[#F5F5F7] transition-colors"
                        >
                          <span className="text-[#4A6E16] dark:text-[#B8F25C] truncate max-w-[140px]">
                            {t(activeDef.category)}
                          </span>
                          <span className="font-mono text-[10px] text-[#52525E] dark:text-[#9A9AA4] tabular-nums">
                            {activeSiblingIdx + 1}/{siblingTools.length}
                          </span>
                          <ChevronDown className="w-3 h-3 text-[#52525E]" />
                        </button>

                        {siblingMenuOpen && (
                          <div className="animate-modal-in absolute start-0 mt-1.5 w-64 max-h-72 overflow-y-auto thin-scrollbar rounded-[14px] border border-[#131316]/12 dark:border-white/12 bg-white dark:bg-[#161718] shadow-[0_18px_40px_-14px_rgba(19,19,22,0.3)] p-1.5 z-40 space-y-0.5">
                            {siblingTools.map((sib) => {
                              const SibIcon = TOOL_ICONS[sib.id];
                              const active = sib.id === activeDef.id;
                              return (
                                <button
                                  key={sib.id}
                                  type="button"
                                  onMouseEnter={() => preloadTool(sib.id)}
                                  onClick={() => {
                                    setSiblingMenuOpen(false);
                                    openTool(sib.id);
                                  }}
                                  className={`w-full px-2.5 py-1.5 rounded-[9px] flex items-center gap-2 text-xs text-start transition-colors ${
                                    active
                                      ? 'bg-[#B8F25C]/25 dark:bg-[#B8F25C]/15 text-[#4A6E16] dark:text-[#B8F25C] font-semibold'
                                      : 'text-[#3A3A44] dark:text-[#D4D4D8] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F]'
                                  }`}
                                >
                                  <SibIcon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                                  <span className="truncate">{getToolText(sib, lang).shortTitle}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {prevSiblingTool && nextSiblingTool && (
                      <div className="inline-flex items-center rounded-[10px] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] p-0.5">
                        <button
                          type="button"
                          onMouseEnter={() => preloadTool(prevSiblingTool.id)}
                          onClick={() => openTool(prevSiblingTool.id)}
                          aria-label={tx('Предыдущий инструмент в категории')}
                          title={`${getToolText(prevSiblingTool, lang).shortTitle} (Alt+[)`}
                          className="w-7 h-7 rounded-[8px] inline-flex items-center justify-center text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-white dark:hover:bg-[#1F211F] hover:text-[#131316] dark:hover:text-[#F5F5F7] transition-colors"
                        >
                          <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                        </button>
                        <button
                          type="button"
                          onMouseEnter={() => preloadTool(nextSiblingTool.id)}
                          onClick={() => openTool(nextSiblingTool.id)}
                          aria-label={tx('Следующий инструмент в категории')}
                          title={`${getToolText(nextSiblingTool, lang).shortTitle} (Alt+])`}
                          className="w-7 h-7 rounded-[8px] inline-flex items-center justify-center text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-white dark:hover:bg-[#1F211F] hover:text-[#131316] dark:hover:text-[#F5F5F7] transition-colors"
                        >
                          <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setCompactToolHeader((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-[10px] border transition-colors duration-150 ${
                        compactToolHeader
                          ? 'bg-[#B8F25C]/25 text-[#4A6E16] border-[#4A6E16]/30 dark:bg-[#B8F25C]/15 dark:text-[#B8F25C] dark:border-[#B8F25C]/30'
                          : 'bg-[#F5F5F7] dark:bg-[#161718] text-[#3A3A44] dark:text-[#9A9AA4] border-[#131316]/8 dark:border-white/10 hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                      }`}
                      title={compactToolHeader ? tx('Показать полную шапку') : tx('Компактная шапка')}
                    >
                      {compactToolHeader ? (
                        <PanelTopOpen className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                      ) : (
                        <PanelTopClose className="w-3.5 h-3.5" />
                      )}
                      <span className="hidden sm:inline">
                        {compactToolHeader ? tx('Полная шапка') : tx('Компактно')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setToolShareOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-[10px] border bg-[#F5F5F7] dark:bg-[#161718] text-[#3A3A44] dark:text-[#9A9AA4] border-[#131316]/8 dark:border-white/10 hover:text-[#131316] dark:hover:text-[#F5F5F7] transition-colors duration-150"
                      title={tx('Поделиться инструментом')}
                    >
                      <QrCode className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                      <span className="hidden sm:inline">{tx('Поделиться')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => toggleFavorite(activeDef.id, e)}
                      className={`inline-flex items-center gap-1.5 px-3 h-8 text-xs font-medium rounded-[10px] border transition-colors duration-150 ${
                        favoriteIds.includes(activeDef.id)
                          ? 'bg-[#B8F25C]/25 text-[#4A6E16] border-[#4A6E16]/30 dark:bg-[#B8F25C]/15 dark:text-[#B8F25C] dark:border-[#B8F25C]/30'
                          : 'bg-[#F5F5F7] dark:bg-[#161718] text-[#3A3A44] dark:text-[#9A9AA4] border-[#131316]/8 dark:border-white/10 hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                      }`}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          favoriteIds.includes(activeDef.id) ? 'fill-[#B8F25C] text-[#4A6E16] dark:text-[#B8F25C]' : ''
                        }`}
                      />
                      <span className="hidden sm:inline">
                        {favoriteIds.includes(activeDef.id) ? t('removeFavorite') : t('addFavorite')}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Horizontal Sibling Quick Switcher with Left/Right Scroll Arrows (hidden on mobile & compact mode) */}
                {!compactToolHeader && (
                  <div className="hidden md:flex relative items-center gap-1 p-1 bg-[#F5F5F7] dark:bg-[#161718] border border-[#131316]/8 dark:border-white/8 rounded-[14px]">
                    <button
                      type="button"
                      aria-label={tx('Прокрутить влево')}
                      onClick={() => siblingStripRef.current?.scrollBy({ left: -240, behavior: 'smooth' })}
                      className="hidden sm:inline-flex w-7 h-7.5 items-center justify-center rounded-[9px] text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-white dark:hover:bg-[#1F211F] hover:text-[#131316] dark:hover:text-[#F5F5F7] shrink-0 transition-colors"
                    >
                      <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                    </button>
                    <div
                      ref={siblingStripRef}
                      className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0"
                    >
                      {siblingTools.map((sib) => {
                        const SiblingIcon = TOOL_ICONS[sib.id];
                        const active = sib.id === activeDef.id;
                        return (
                          <a
                            key={sib.id}
                            href={`/${sib.id}`}
                            ref={
                              active
                                ? (el) => {
                                    el?.scrollIntoView({ block: 'nearest', inline: 'center' });
                                  }
                                : undefined
                            }
                            onMouseEnter={() => preloadTool(sib.id)}
                            onFocus={() => preloadTool(sib.id)}
                            onClick={(e) => {
                              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                e.preventDefault();
                                openTool(sib.id);
                              }
                            }}
                            className={`inline-flex items-center gap-1.5 px-3 h-7.5 text-xs font-medium rounded-[10px] transition-colors duration-150 whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-white dark:bg-[#1F211F] text-[#131316] dark:text-[#B8F25C] border border-[#131316]/8 dark:border-white/12 shadow-[0_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                                : 'text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7]'
                            }`}
                          >
                            <SiblingIcon className="w-3.5 h-3.5 opacity-80" />
                            <span>{getToolText(sib, lang).shortTitle}</span>
                          </a>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      aria-label={tx('Прокрутить вправо')}
                      onClick={() => siblingStripRef.current?.scrollBy({ left: 240, behavior: 'smooth' })}
                      className="hidden sm:inline-flex w-7 h-7.5 items-center justify-center rounded-[9px] text-[#3A3A44] dark:text-[#9A9AA4] hover:bg-white dark:hover:bg-[#1F211F] hover:text-[#131316] dark:hover:text-[#F5F5F7] shrink-0 transition-colors"
                    >
                      <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </button>
                  </div>
                )}

                {(() => {
                  const ActiveIcon = TOOL_ICONS[activeDef.id];
                  const loc = getToolText(activeDef, lang);
                  return compactToolHeader ? (
                    <div className="px-4 py-2.5 rounded-[16px] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7.5 h-7.5 rounded-[10px] bg-white dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 text-[#4A6E16] dark:text-[#B8F25C] flex items-center justify-center shrink-0">
                          <ActiveIcon className="w-3.5 h-3.5" />
                        </div>
                        <h1 className="font-display text-base font-bold tracking-[-0.02em] text-[#131316] dark:text-[#F5F5F7] truncate">
                          {loc.title}
                        </h1>
                      </div>
                      <span className="font-mono text-[11px] text-[#52525E] dark:text-[#9A9AA4] truncate">
                        {getToolFormats(activeDef, lang)}
                      </span>
                    </div>
                  ) : (
                    <div className="px-5 py-4 rounded-[20px] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-9.5 h-9.5 rounded-[12px] bg-white dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 shadow-[0_1px_2px_rgba(0,0,0,0.04)] text-[#4A6E16] dark:text-[#B8F25C] flex items-center justify-center shrink-0 mt-0.5">
                          <ActiveIcon className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] text-[#52525E] dark:text-[#71717A]">
                            <span className="font-semibold text-[#4A6E16] dark:text-[#B8F25C]">{loc.categoryLabel}</span>{' '}
                            <span aria-hidden="true">·</span>{' '}
                            <span className="font-mono">{getToolFormats(activeDef, lang)}</span>
                          </p>
                          <h1 className="font-display text-lg sm:text-xl font-bold tracking-[-0.03em] text-[#131316] dark:text-[#F5F5F7] text-balance">
                            {loc.title}
                          </h1>
                          <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] mt-0.5">
                            {loc.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Persistent Multi-Tab Mounted Tool Workspaces */}
            {openTabs.map((tabId) => {
              const isTabActive = Boolean(activeDef && tabId === activeDef.id && !isStatsRoute && !legalPage);
              return (
                <div
                  key={tabId}
                  className={isTabActive ? 'block mt-4 animate-panel-in' : 'hidden'}
                  aria-hidden={!isTabActive}
                >
                  <ToolErrorBoundary
                    resetKey={tabId}
                    errorText={t('toolLoadError')}
                    retryText={t('retry')}
                  >
                    <Suspense
                      fallback={
                        <div
                          role="status"
                          aria-label={t('loading')}
                          className="space-y-4 rounded-[20px] border border-[#131316]/8 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] p-5 sm:p-6"
                        >
                          <div className="h-[144px] rounded-[16px] border border-dashed border-[#131316]/14 dark:border-white/14 bg-white/60 dark:bg-[#1F211F]/60 flex flex-col items-center justify-center gap-3">
                            <div className="w-11 h-11 rounded-full bg-[#131316]/8 dark:bg-white/8 animate-pulse" />
                            <div className="h-3.5 w-48 rounded-[6px] bg-[#131316]/8 dark:bg-white/8 animate-pulse" />
                            <div className="h-2.5 w-64 rounded-[6px] bg-[#131316]/6 dark:bg-white/6 animate-pulse" />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="h-12 rounded-[12px] bg-white/75 dark:bg-[#1F211F] animate-pulse" />
                            <div className="h-12 rounded-[12px] bg-white/75 dark:bg-[#1F211F] animate-pulse" />
                          </div>
                        </div>
                      }
                    >
                      <div className="luma-workspace">{renderActiveTool(tabId)}</div>
                    </Suspense>
                  </ToolErrorBoundary>
                </div>
              );
            })}

            {activeDef && !isStatsRoute && !legalPage && (
              <div className="mt-4 space-y-4">

                {lastOutput && (
                  <div className="rounded-[18px] border border-[#4A6E16]/25 dark:border-[#B8F25C]/25 bg-[#F5F5F7] dark:bg-[#161718] p-3.5 sm:p-4 flex flex-col gap-2.5 animate-panel-in">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#4A6E16] text-white dark:bg-[#B8F25C] dark:text-[#131316] shrink-0">
                          {lastOutput.ext}
                        </span>
                        <span className="font-semibold text-[#131316] dark:text-[#F5F5F7] truncate">
                          {tx('Результат готов — открыть в другом инструменте:')}
                        </span>
                        <span className="hidden sm:inline font-mono text-[11px] text-[#3A3A44] dark:text-[#9A9AA4] truncate">
                          {lastOutput.name} ({lastOutput.sizeLabel})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => clearLastOutput()}
                        aria-label={t('close')}
                        className="p-1 text-[#52525E] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {lastOutput.matchedIds
                        .filter((mId) => mId !== activeDef.id)
                        .slice(0, 5)
                        .map((mId) => {
                          const def = TOOLS.find((item) => item.id === mId);
                          if (!def) return null;
                          const MIcon = TOOL_ICONS[def.id];
                          return (
                            <button
                              key={def.id}
                              type="button"
                              onMouseEnter={() => preloadTool(def.id)}
                              onFocus={() => preloadTool(def.id)}
                              onClick={() => void openToolWithFiles(def.id, [lastOutput.file])}
                              className="px-2.5 h-8 rounded-[10px] border border-[#131316]/10 dark:border-white/12 bg-white dark:bg-[#1F211F] hover:border-[#4A6E16]/50 dark:hover:border-[#B8F25C]/50 inline-flex items-center gap-1.5 text-xs font-medium text-[#131316] dark:text-[#F5F5F7] transition-colors duration-150"
                            >
                              <MIcon className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                              <span>{getToolText(def, lang).shortTitle}</span>
                              <ArrowUpRight className="w-3 h-3 text-[#52525E]" />
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* SEO Info & Related Links Section */}
                <section
                  aria-label={getToolText(activeDef, lang).title}
                  className="mt-6 pt-5 border-t border-[#131316]/8 dark:border-white/8 space-y-4"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 border border-[#131316]/8 dark:border-white/8 rounded-[20px] bg-[#F5F5F7] dark:bg-[#161718] divide-y md:divide-y-0 md:divide-x divide-[#131316]/8 dark:divide-white/8">
                    <div className="p-4">
                      <h2 className="text-xs font-semibold text-[#131316] dark:text-[#F5F5F7]">
                        {t('noServer')}
                      </h2>
                      <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] mt-1 leading-relaxed">
                        {t('noServerDesc')}
                      </p>
                    </div>
                    <div className="p-4">
                      <h2 className="text-xs font-semibold text-[#131316] dark:text-[#F5F5F7]">
                        {t('free')}
                      </h2>
                      <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] mt-1 leading-relaxed">
                        {t('freeDesc')}
                      </p>
                    </div>
                    <div className="p-4">
                      <h2 className="text-xs font-semibold font-mono text-[#131316] dark:text-[#F5F5F7]">
                        {getToolFormats(activeDef, lang)}
                      </h2>
                      <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] mt-1 leading-relaxed">
                        {getToolText(activeDef, lang).description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                    <span className="text-[#3A3A44] dark:text-[#9A9AA4] font-medium">{t('popularTools')}:</span>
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
                        {idx > 0 && <span className="text-[#9898A6] dark:text-[#3A3D3A]" aria-hidden="true">·</span>}
                        <a
                          href={link.path}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              openTool(link.id, link.path);
                            }
                          }}
                          className="text-[#131316] dark:text-[#F5F5F7] hover:text-[#4A6E16] dark:hover:text-[#B8F25C] hover:underline underline-offset-4 transition-colors duration-150"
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

          {/* Clean Structured Footer */}
          <footer className="border-t border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] pt-10 pb-24 md:pb-8 mt-auto">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 text-xs text-[#3A3A44] dark:text-[#9A9AA4]">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8">
                {/* Brand & Contacts */}
                <div className="sm:col-span-2 lg:col-span-5 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <InTabMark className="w-5 h-5" />
                    <span className="font-display text-sm font-bold text-[#131316] dark:text-[#F5F5F7]">
                      {t('brand')}
                    </span>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-white dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 text-[#4A6E16] dark:text-[#B8F25C]">
                      {TOOLS.length} {t('toolsCount')}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#3A3A44] dark:text-[#9A9AA4] max-w-sm">
                    {t('footerNotice')}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={`mailto:${FOUNDER_EMAIL}`}
                      className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-[9px] bg-white dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 text-[11px] font-mono text-[#131316] dark:text-[#F5F5F7] hover:border-[#131316]/24 dark:hover:border-white/24 transition-colors"
                    >
                      <Mail className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
                      <span>{FOUNDER_EMAIL}</span>
                    </a>
                    <a
                      href={FOUNDER_TG_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-[9px] bg-white dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 text-[11px] font-mono text-[#131316] dark:text-[#F5F5F7] hover:border-[#131316]/24 dark:hover:border-white/24 transition-colors"
                    >
                      <TelegramIcon className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
                      <span>{FOUNDER_TG_HANDLE}</span>
                    </a>
                    <a
                      href={FOUNDER_X_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-[9px] bg-white dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 text-[11px] font-mono text-[#131316] dark:text-[#F5F5F7] hover:border-[#131316]/24 dark:hover:border-white/24 transition-colors"
                    >
                      <XLogoIcon className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
                      <span>{FOUNDER_X_HANDLE}</span>
                    </a>
                  </div>
                </div>

                {/* Popular Tools */}
                <div className="lg:col-span-4 space-y-3">
                  <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#4A4A55] dark:text-[#8E8E98]">
                    {t('popularTools')}
                  </h3>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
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
                        className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] hover:underline underline-offset-4 transition-colors truncate"
                      >
                        {item.label}
                      </a>
                    ))}
                  </div>
                </div>

                {/* Legal & Project */}
                <div className="lg:col-span-3 space-y-3">
                  <h3 className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#4A4A55] dark:text-[#8E8E98]">
                    {t('footerLegalTitle')}
                  </h3>
                  <ul className="space-y-2">
                    <li>
                      <a
                        href="/privacy"
                        onClick={(e) => {
                          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                            e.preventDefault();
                            openLegalPage('privacy');
                          }
                        }}
                        className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] hover:underline underline-offset-4 transition-colors"
                      >
                        {t('privacyPolicy')}
                      </a>
                    </li>
                    <li>
                      <a
                        href="/terms"
                        onClick={(e) => {
                          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                            e.preventDefault();
                            openLegalPage('terms');
                          }
                        }}
                        className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] hover:underline underline-offset-4 transition-colors"
                      >
                        {t('termsOfUse')}
                      </a>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setFeedbackModalMode('suggest')}
                        className="text-xs text-start text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] hover:underline underline-offset-4 transition-colors"
                      >
                        {t('suggestToolBtn')}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setDonateOpen(true)}
                        className="text-xs text-start text-[#3A3A44] dark:text-[#9A9AA4] hover:text-[#131316] dark:hover:text-[#F5F5F7] hover:underline underline-offset-4 transition-colors"
                      >
                        {t('donateBtn')}
                      </button>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="pt-5 border-t border-[#131316]/8 dark:border-white/8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-[#4A4A55] dark:text-[#8E8E98]">
                <span>
                  © {new Date().getFullYear()} {t('brand')} · {t('founderRole')}
                </span>
                <span className="font-mono">{t('localFirst')}</span>
              </div>
            </div>
          </footer>
        </div>

        {/* Mobile Fixed Bottom Navigation Bar */}
        <nav
          aria-label={t('mobileNavAria')}
          className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/90 dark:bg-[#0E0F0E]/90 backdrop-blur-xl border-t border-[#131316]/8 dark:border-white/8 pb-safe"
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
                (id === 'home' && mobileSheet === 'none' && !paletteOpen && !activeTool && !isStatsRoute && !legalPage) ||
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
                      ? 'text-[#4A6E16] dark:text-[#B8F25C]'
                      : 'text-[#3A3A44] dark:text-[#9A9AA4]'
                  }`}
                >
                  {active && (
                    <span className="absolute top-0 inset-x-4 h-0.5 bg-[#4A6E16] dark:bg-[#B8F25C] rounded-full" />
                  )}
                  <span className="relative">
                    <Icon className="w-4 h-4" />
                    {id === 'recent' && sessionOutputs.length > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-0.5 -end-1 w-2 h-2 rounded-full bg-[#B8F25C] ring-2 ring-white dark:ring-[#0E0F0E]"
                      />
                    )}
                  </span>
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
            favoriteTools={favoriteTools}
            sessionOutputs={sessionOutputs}
            sessionZipBusy={sessionZipBusy}
            canShareFiles={canWebShareFiles}
            onDownloadAllSessionZip={() => void handleDownloadAllSessionZip()}
            onShareSessionFile={(file) => void handleShareSessionFile(file)}
            onClearSession={clearSessionOutputs}
            onOpenToolWithFiles={(id, files) => void openToolWithFiles(id, files)}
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
            onResetAllData={resetAllUserData}
            lang={lang}
            onSelectLang={setLang}
            onOpenFeedback={(mode) => setFeedbackModalMode(mode)}
            onOpenLegal={openLegalPage}
          />
        )}

        {desktopSettingsOpen && (
          <DesktopSettingsModal
            open={true}
            onClose={() => setDesktopSettingsOpen(false)}
            dark={dark}
            onToggleDark={setDark}
            showRecentBar={showRecentBar}
            onToggleShowRecentBar={setShowRecentBar}
            recentCount={recentIds.length}
            onClearHistory={clearHistory}
            onResetAllData={resetAllUserData}
            lang={lang}
            onSelectLang={setLang}
            onOpenFeedback={(mode) => setFeedbackModalMode(mode)}
            onOpenLegal={openLegalPage}
            onOpenShortcuts={() => setShortcutsOpen(true)}
          />
        )}

        {feedbackModalMode !== null && (
          <FeedbackModal
            open={true}
            initialMode={feedbackModalMode}
            onClose={() => setFeedbackModalMode(null)}
          />
        )}

        {paletteOpen && (
          <CommandPalette
            open={true}
            onClose={() => setPaletteOpen(false)}
            onSelect={(id) => openTool(id)}
            onRunPipeline={handleRunPipelineFromPalette}
            recentIds={recentIds}
            favoriteIds={favoriteIds}
            onToggleFavorite={toggleFavorite}
            actions={paletteActions}
          />
        )}

        <KeyboardShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

        {toolShareOpen && activeDef && (
          <ToolShareModal
            open={true}
            onClose={() => setToolShareOpen(false)}
            title={getToolText(activeDef, lang).title}
            url={window.location.href}
          />
        )}

        {supportPopupOpen && !donateOpen && (
          <SupportPopupModal
            open={true}
            onClose={dismissSupportPopup}
            onSupport={() => {
              dismissSupportPopup();
              setDonateOpen(true);
            }}
          />
        )}

        {donateOpen && (
          <DonateModal
            open={true}
            onClose={() => setDonateOpen(false)}
          />
        )}

        {sessionTrayOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#131316]/40 dark:bg-[#080908]/75 backdrop-blur-sm"
            onClick={() => setSessionTrayOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={tx('Файлы сессии')}
          >
            <div
              className="animate-modal-in w-full sm:max-w-lg bg-white dark:bg-[#161718] border-t sm:border border-[#131316]/12 dark:border-white/12 rounded-t-[22px] sm:rounded-[22px] shadow-[0_24px_64px_-16px_rgba(19,19,22,0.28)] overflow-hidden pb-safe"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-9 h-1 bg-[#131316]/15 dark:bg-white/15 rounded-full mx-auto mt-2.5 sm:hidden" />
              <div className="px-5 py-4 border-b border-[#131316]/8 dark:border-white/8 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <FolderArchive className="w-4 h-4 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
                  <h2 className="font-display text-sm font-bold text-[#131316] dark:text-[#F5F5F7] truncate">
                    {tx('Файлы сессии')} ({sessionOutputs.length})
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {sessionOutputs.length > 1 && (
                    <button
                      type="button"
                      disabled={sessionZipBusy}
                      onClick={() => void handleDownloadAllSessionZip()}
                      className="inline-flex items-center gap-1.5 px-2.5 h-7.5 text-[11px] font-semibold luma-btn-dark rounded-[9px] disabled:opacity-60"
                    >
                      {sessionZipBusy ? (
                        <Loader2 className="w-3 h-3 animate-spin text-[#B8F25C] dark:text-[#131316]" />
                      ) : (
                        <Archive className="w-3 h-3 text-[#B8F25C] dark:text-[#131316]" />
                      )}
                      <span>{tx('Всё в ZIP')}</span>
                    </button>
                  )}
                  {sessionOutputs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => clearSessionOutputs()}
                      className="inline-flex items-center gap-1 px-2.5 h-7 text-[11px] font-medium text-[#3A3A44] hover:text-red-600 dark:text-[#9A9AA4] dark:hover:text-red-400 rounded-lg hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F] transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>{t('clear')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSessionTrayOpen(false)}
                    aria-label={t('close')}
                    className="w-8 h-8 flex items-center justify-center text-[#3A3A44] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] rounded-[10px] hover:bg-[#F5F5F7] dark:hover:bg-[#1F211F]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="max-h-[65vh] overflow-y-auto thin-scrollbar divide-y divide-[#131316]/6 dark:divide-white/6">
                {sessionOutputs.length === 0 ? (
                  <div className="py-10 px-5 text-center text-xs text-[#3A3A44] dark:text-[#9A9AA4]">
                    {tx('Скачанные за текущую сессию файлы появятся здесь для быстрого доступа.')}
                  </div>
                ) : (
                  sessionOutputs.map((rec) => {
                    let canShareThis = false;
                    if (canWebShareFiles) {
                      try {
                        canShareThis = navigator.canShare({ files: [rec.file] });
                      } catch {
                        canShareThis = false;
                      }
                    }
                    return (
                    <div key={rec.id} className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#141813] text-[#B8F25C] dark:bg-[#B8F25C] dark:text-[#131316] shrink-0">
                            {rec.ext}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#131316] dark:text-[#F5F5F7] truncate">
                              {rec.name}
                            </p>
                            <p className="font-mono text-[11px] text-[#52525E] dark:text-[#9A9AA4] tabular-nums">
                              {rec.sizeLabel}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {canShareThis && (
                            <button
                              type="button"
                              onClick={() => void handleShareSessionFile(rec.file)}
                              aria-label={tx('Поделиться')}
                              title={tx('Поделиться')}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-[9px] bg-[#F5F5F7] dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/12 text-[#131316] dark:text-[#F5F5F7] hover:border-[#4A6E16]/50 dark:hover:border-[#B8F25C]/50 transition-colors"
                            >
                              <Share2 className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const url = URL.createObjectURL(rec.file);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = rec.name;
                              document.body.appendChild(a);
                              a.click();
                              document.body.removeChild(a);
                              setTimeout(() => URL.revokeObjectURL(url), 1000);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-semibold luma-btn-dark rounded-[9px] shrink-0"
                          >
                            <Download className="w-3.5 h-3.5 text-[#B8F25C] dark:text-[#131316]" />
                            <span>{tx('Скачать')}</span>
                          </button>
                        </div>
                      </div>

                      {rec.matchedIds.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {rec.matchedIds.slice(0, 4).map((mId) => {
                            const def = TOOLS.find((item) => item.id === mId);
                            if (!def) return null;
                            const MIcon = TOOL_ICONS[def.id];
                            return (
                              <button
                                key={def.id}
                                type="button"
                                onClick={() => {
                                  setSessionTrayOpen(false);
                                  void openToolWithFiles(def.id, [rec.file]);
                                }}
                                className="px-2.5 h-7 rounded-[8px] border border-[#131316]/10 dark:border-white/12 bg-[#F5F5F7] dark:bg-[#1F211F] hover:border-[#4A6E16]/50 dark:hover:border-[#B8F25C]/50 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#131316] dark:text-[#F5F5F7] transition-colors"
                              >
                                <MIcon className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
                                <span>{getToolText(def, lang).shortTitle}</span>
                                <ArrowUpRight className="w-3 h-3 text-[#52525E]" />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {pasteToast && (
          <div
            role="status"
            aria-live="polite"
            className="animate-modal-in fixed bottom-16 md:bottom-5 end-4 z-50 max-w-sm w-[calc(100vw-2rem)] rounded-[16px] bg-white dark:bg-[#161718] border border-[#131316]/12 dark:border-[#B8F25C]/30 p-3.5 shadow-[0_18px_48px_-12px_rgba(19,19,22,0.3)] space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#131316] dark:text-[#F5F5F7] truncate">
                {pasteToast.title}
              </span>
              <button
                type="button"
                onClick={() => setPasteToast(null)}
                aria-label={t('close')}
                className="p-0.5 text-[#52525E] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {pasteToast.matchedIds && pasteToast.matchedIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {pasteToast.matchedIds.slice(0, 4).map((mId) => {
                  const def = TOOLS.find((item) => item.id === mId);
                  if (!def) return null;
                  const MIcon = TOOL_ICONS[def.id];
                  return (
                    <button
                      key={def.id}
                      type="button"
                      onMouseEnter={() => preloadTool(def.id)}
                      onFocus={() => preloadTool(def.id)}
                      onClick={() =>
                        void openToolWithFiles(
                          def.id,
                          pasteToast.file ? [pasteToast.file] : undefined
                        )
                      }
                      className="px-2.5 h-7 rounded-[9px] border border-[#131316]/10 dark:border-white/12 bg-[#F5F5F7] dark:bg-[#1F211F] hover:border-[#4A6E16]/50 dark:hover:border-[#B8F25C]/50 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#131316] dark:text-[#F5F5F7] transition-colors"
                    >
                      <MIcon className="w-3 h-3 text-[#4A6E16] dark:text-[#B8F25C]" />
                      <span>{getToolText(def, lang).shortTitle}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {showBackToTop && !pasteToast && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label={tx('Наверх')}
            title={tx('Наверх')}
            className="animate-modal-in fixed bottom-16 md:bottom-6 end-4 z-30 w-10 h-10 rounded-full luma-btn-dark flex items-center justify-center shadow-[0_12px_30px_-8px_rgba(19,19,22,0.45)]"
          >
            <ArrowUp className="w-4 h-4 text-[#B8F25C] dark:text-[#131316]" />
          </button>
        )}

        {globalFileDrag && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-40 luma-drag-scrim backdrop-blur-[2px] p-3 sm:p-5 transition-opacity"
          >
            <div className="w-full h-full rounded-[24px] border-2 border-dashed border-[#4A6E16] dark:border-[#B8F25C] flex items-start justify-center pt-12">
              <div className="animate-modal-in px-4 py-2.5 rounded-[14px] bg-[#141813] text-[#F5F5F7] border border-[#B8F25C]/50 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.55)] flex items-center gap-3 max-w-[92vw]">
                <span className="w-7 h-7 rounded-[9px] bg-[#B8F25C] text-[#131316] flex items-center justify-center shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-semibold truncate">
                  {activeDef
                    ? `${tx('Отпустите файл — добавим в')} «${getToolText(activeDef, lang).shortTitle}»`
                    : tx('Отпустите файл в любом месте — InTab подберёт нужный инструмент')}
                </span>
              </div>
            </div>
          </div>
        )}

        <PWAInstallNotification />
        <OfflineIndicator />
      </div>
    </LangContext.Provider>
  );
}
