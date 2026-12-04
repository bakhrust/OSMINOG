import React, { Component, Suspense, lazy, useEffect, useMemo, useState } from 'react';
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
  Frame,
  GitCompare,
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
  Lock,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  Palette,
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
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Split,
  Stamp,
  Star,
  Sun,
  Table2,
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
        <div className="p-8 text-center border border-zinc-200 dark:border-zinc-800 rounded-lg bg-white dark:bg-[#18181B] space-y-3">
          <p className="text-sm text-zinc-700 dark:text-zinc-300">
            {this.props.errorText}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="px-4 min-h-[38px] text-xs font-medium text-white bg-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 rounded-md"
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

const SNOWFLAKES = [
  { left: '4%', size: 12, duration: '15s', delay: '-2s', drift: '18px', opacity: 0.55, color: 'text-sky-400 dark:text-sky-300/60' },
  { left: '12%', size: 9, duration: '19s', delay: '-9s', drift: '-14px', opacity: 0.45, color: 'text-amber-400 dark:text-amber-300/50' },
  { left: '21%', size: 13, duration: '16s', delay: '-5s', drift: '22px', opacity: 0.5, color: 'text-sky-500 dark:text-sky-300/55' },
  { left: '31%', size: 9, duration: '21s', delay: '-12s', drift: '-18px', opacity: 0.42, color: 'text-emerald-500 dark:text-emerald-300/45' },
  { left: '42%', size: 11, duration: '17s', delay: '-4s', drift: '14px', opacity: 0.48, color: 'text-sky-400 dark:text-sky-200/55' },
  { left: '53%', size: 13, duration: '14s', delay: '-11s', drift: '-20px', opacity: 0.5, color: 'text-rose-400 dark:text-rose-300/45' },
  { left: '64%', size: 9, duration: '20s', delay: '-7s', drift: '16px', opacity: 0.42, color: 'text-amber-400 dark:text-amber-300/45' },
  { left: '73%', size: 12, duration: '16s', delay: '-1s', drift: '-15px', opacity: 0.52, color: 'text-sky-500 dark:text-sky-300/60' },
  { left: '84%', size: 10, duration: '18s', delay: '-8s', drift: '20px', opacity: 0.46, color: 'text-violet-400 dark:text-violet-300/45' },
  { left: '93%', size: 12, duration: '15s', delay: '-13s', drift: '-16px', opacity: 0.5, color: 'text-sky-400 dark:text-sky-300/55' },
];

const WinterDecor: React.FC = () => (
  <div aria-hidden="true" className="fixed inset-0 overflow-hidden pointer-events-none z-20">
    {SNOWFLAKES.map((f, idx) => (
      <svg
        key={idx}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        className={`winter-flake ${f.color}`}
        style={
          {
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            '--flake-duration': f.duration,
            '--flake-delay': f.delay,
            '--flake-drift': f.drift,
            '--flake-opacity': f.opacity,
          } as React.CSSProperties
        }
      >
        {idx % 3 === 1 ? (
          <path d="M12 3l2.2 6.2L20 12l-5.8 2.8L12 21l-2.2-6.2L4 12l5.8-2.8z" />
        ) : (
          <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
        )}
      </svg>
    ))}
  </div>
);

const OsminogMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M6.4 9.6a5.6 5.6 0 0 1 11.2 0c0 2.5-1.3 4.2-3.4 4.6H9.8C7.7 13.8 6.4 12.1 6.4 9.6Z"
      className="fill-[#EA580C] dark:fill-orange-500"
    />
    <path
      d="M7.6 12.8C6.6 15.2 5.1 16.4 3.5 15.7M9.8 13.6C9.5 16.4 8.6 18.5 7.4 19.6M12 13.8V20.2M14.2 13.6C14.5 16.4 15.4 18.5 16.6 19.6M16.4 12.8C17.4 15.2 18.9 16.4 20.5 15.7"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      className="text-[#EA580C] dark:text-orange-500"
    />
    <circle cx="9.8" cy="9.5" r="1.15" className="fill-white dark:fill-[#111113]" />
    <circle cx="14.2" cy="9.5" r="1.15" className="fill-white dark:fill-[#111113]" />
  </svg>
);

const HeaderStringLights: React.FC = () => {
  const bulbs = [
    { x: 40, y: 7, fill: 'fill-rose-500', cls: 'winter-bulb-a' },
    { x: 110, y: 9, fill: 'fill-amber-400', cls: 'winter-bulb-b' },
    { x: 180, y: 7, fill: 'fill-emerald-500', cls: 'winter-bulb-a' },
    { x: 250, y: 9, fill: 'fill-sky-500', cls: 'winter-bulb-b' },
    { x: 320, y: 7, fill: 'fill-[#EA580C]', cls: 'winter-bulb-a' },
    { x: 390, y: 9, fill: 'fill-violet-500', cls: 'winter-bulb-b' },
    { x: 460, y: 7, fill: 'fill-emerald-500', cls: 'winter-bulb-a' },
    { x: 530, y: 9, fill: 'fill-rose-500', cls: 'winter-bulb-b' },
    { x: 600, y: 7, fill: 'fill-amber-400', cls: 'winter-bulb-a' },
    { x: 670, y: 9, fill: 'fill-sky-500', cls: 'winter-bulb-b' },
    { x: 740, y: 7, fill: 'fill-[#EA580C]', cls: 'winter-bulb-a' },
    { x: 810, y: 9, fill: 'fill-emerald-500', cls: 'winter-bulb-b' },
    { x: 880, y: 7, fill: 'fill-rose-500', cls: 'winter-bulb-a' },
    { x: 950, y: 9, fill: 'fill-amber-400', cls: 'winter-bulb-b' },
    { x: 1020, y: 7, fill: 'fill-sky-500', cls: 'winter-bulb-a' },
    { x: 1090, y: 9, fill: 'fill-violet-500', cls: 'winter-bulb-b' },
    { x: 1160, y: 7, fill: 'fill-emerald-500', cls: 'winter-bulb-a' },
  ];
  return (
    <svg
      viewBox="0 0 1200 14"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="w-full h-3.5 block pointer-events-none select-none overflow-visible"
    >
      <path
        d="M0 1 Q75 10 150 2 Q225 10 300 2 Q375 10 450 2 Q525 10 600 2 Q675 10 750 2 Q825 10 900 2 Q975 10 1050 2 Q1125 10 1200 1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        className="text-zinc-300 dark:text-zinc-700"
      />
      {bulbs.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r="3.2" className={`${b.fill} ${b.cls}`} />
      ))}
    </svg>
  );
};

const IntroWinterScene: React.FC<{ className?: string }> = ({ className = 'w-44 h-20' }) => (
  <svg
    viewBox="0 0 240 112"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 select-none pointer-events-none ${className}`}
  >
    {/* Hanging ornaments */}
    <path d="M24 0v22M52 0v32M206 0v26" stroke="currentColor" strokeWidth="1.2" className="text-zinc-300 dark:text-zinc-700" />
    <circle cx="24" cy="27" r="6" className="fill-rose-500" />
    <circle cx="52" cy="38" r="7" className="fill-sky-500" />
    <circle cx="206" cy="32" r="6.5" className="fill-amber-400" />

    {/* Decorated Christmas Tree */}
    <path
      d="M120 14 L92 48 H106 L84 74 H102 L78 96 H162 L138 74 H156 L134 48 H148 Z"
      className="fill-emerald-600 dark:fill-emerald-500"
    />
    <rect x="114" y="96" width="12" height="11" rx="1.5" className="fill-amber-800 dark:fill-amber-700" />
    <path d="M120 4l2.4 4.8 5.2.8-3.8 3.6.9 5.2-4.7-2.5-4.7 2.5.9-5.2-3.8-3.6 5.2-.8z" className="fill-amber-400" />
    <circle cx="114" cy="42" r="3" className="fill-rose-500" />
    <circle cx="129" cy="54" r="3" className="fill-amber-300" />
    <circle cx="106" cy="68" r="3.2" className="fill-sky-400" />
    <circle cx="136" cy="79" r="3" className="fill-rose-400" />
    <circle cx="115" cy="85" r="3.2" className="fill-amber-300" />

    {/* Colorful Gift Boxes */}
    <rect x="158" y="82" width="26" height="24" rx="3" className="fill-rose-500" />
    <rect x="169" y="82" width="4" height="24" className="fill-amber-300" />
    <rect x="158" y="91" width="26" height="4" className="fill-amber-300" />
    <path d="M166 82c-3-4 1-7 5-2 4-5 8-2 5 2" stroke="#FCD34D" strokeWidth="2" strokeLinecap="round" />

    <rect x="64" y="88" width="22" height="18" rx="2.5" className="fill-sky-500" />
    <rect x="73" y="88" width="4" height="18" className="fill-white/90" />
    <rect x="64" y="95" width="22" height="3.5" className="fill-white/90" />

    {/* Crisp Snowflakes */}
    <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="text-sky-400 dark:text-sky-300/65">
      <path d="M180 46v12M174 52h12M176 48l8 8M184 48l-8 8" />
      <path d="M74 42v10M69 47h10M70.5 43.5l7 7M77.5 43.5l-7 7" />
    </g>
  </svg>
);

const HeroLocalShowcase: React.FC = () => {
  const { t } = useLang();
  return (
    <div className="relative overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-4 sm:p-5 space-y-4">
      {/* 5-color crisp top stripe */}
      <div aria-hidden="true" className="absolute top-0 inset-x-0 h-[3px] grid grid-cols-5">
        <span className="bg-sky-500" />
        <span className="bg-rose-500" />
        <span className="bg-emerald-500" />
        <span className="bg-amber-500" />
        <span className="bg-violet-500" />
      </div>
      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800/80 pb-3 pt-1">
        <div className="space-y-0.5 min-w-0">
          <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-1.5">
            <HardDrive className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{t('localFirst')}</span>
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {t('localFirstSub')}
          </p>
        </div>
        <IntroWinterScene className="w-28 h-14 sm:w-32 sm:h-16" />
      </div>

      <div className="space-y-2">
        {[
          {
            ext: 'PDF',
            label: t('heroRow1Title'),
            status: t('heroRow1Status'),
            box: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
          },
          {
            ext: 'DOCX / XLSX',
            label: t('heroRow2Title'),
            status: t('heroRow2Status'),
            box: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
          },
          {
            ext: 'PNG / WEBP',
            label: t('heroRow3Title'),
            status: t('heroRow3Status'),
            box: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
          },
        ].map((row) => (
          <div
            key={row.ext}
            className="flex items-center justify-between gap-3 py-2 px-2.5 rounded-md bg-zinc-50 dark:bg-[#111113]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`px-2 py-1 rounded text-[10px] font-mono font-semibold whitespace-nowrap shrink-0 ${row.box}`}
              >
                {row.ext}
              </span>
              <span className="text-xs text-zinc-700 dark:text-zinc-300 truncate">{row.label}</span>
            </div>
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 whitespace-nowrap shrink-0">
              {row.status}
            </span>
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          {t('heroBytesZero')}
        </span>
        <span className="font-mono tabular-nums">WebAssembly · Canvas</span>
      </div>
    </div>
  );
};

const CATEGORY_ORDER: ToolCategory[] = ['images', 'pdf', 'office', 'dev', 'design'];

const CATEGORY_META: Record<
  ToolCategory,
  {
    title: string;
    shortTitle: string;
    subtitle: string;
    icon: IconComponent;
    iconBox: string;
    hoverBorder: string;
    accentText: string;
  }
> = {
  images: {
    title: 'Фото и изображения',
    shortTitle: 'Фото',
    subtitle: 'Сжатие, конвертация, фон и коллажи',
    icon: ImageIcon,
    iconBox: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    hoverBorder: 'hover:border-sky-500 dark:hover:border-sky-400',
    accentText: 'text-sky-600 dark:text-sky-400',
  },
  pdf: {
    title: 'PDF-документы',
    shortTitle: 'PDF',
    subtitle: 'Склейка, разделение, картинки и штампы',
    icon: FileText,
    iconBox: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    hoverBorder: 'hover:border-rose-500 dark:hover:border-rose-400',
    accentText: 'text-rose-600 dark:text-rose-400',
  },
  office: {
    title: 'Word и Excel',
    shortTitle: 'Офис',
    subtitle: 'Таблицы .xlsx, шаблоны, склейка и сравнение',
    icon: FileSpreadsheet,
    iconBox: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    hoverBorder: 'hover:border-emerald-500 dark:hover:border-emerald-400',
    accentText: 'text-emerald-600 dark:text-emerald-400',
  },
  dev: {
    title: 'Код и данные',
    shortTitle: 'Код',
    subtitle: 'JSON, CSV, Regex, JWT, Cron и ZIP',
    icon: Code2,
    iconBox: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    hoverBorder: 'hover:border-amber-500 dark:hover:border-amber-400',
    accentText: 'text-amber-600 dark:text-amber-400',
  },
  design: {
    title: 'Дизайн и текст',
    shortTitle: 'Дизайн',
    subtitle: 'QR-коды, сканер, градиенты и Markdown',
    icon: Palette,
    iconBox: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
    hoverBorder: 'hover:border-violet-500 dark:hover:border-violet-400',
    accentText: 'text-violet-600 dark:text-violet-400',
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
};

const RECENT_KEY = '5par_recent_tools';
const THEME_KEY = '5par_theme';
const SHOW_RECENT_KEY = '5par_show_recent';

type MobileSheet = 'none' | 'services' | 'recent' | 'settings';

export default function App() {
  const initialRoute = useMemo(
    () => resolveRouteFromLocation(window.location.pathname, window.location.search),
    []
  );
  const [activeTool, setActiveTool] = useState<ToolId | null>(initialRoute.toolId);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ToolCategory>(initialRoute.category);
  const [currentPath, setCurrentPath] = useState<string>(window.location.pathname || '/');
  const [searchQuery, setSearchQuery] = useState('');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<MobileSheet>('none');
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
        return parsed.filter((id) => TOOLS.some((t) => t.id === id)).slice(0, 6);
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
        return parsed.filter((id) => TOOLS.some((t) => t.id === id));
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const toggleFavorite = (id: ToolId, e?: React.MouseEvent) => {
    e?.stopPropagation();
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
    () => favoriteIds.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean) as ToolDefinition[],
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

  const selectCategory = (cat: 'all' | ToolCategory) => {
    setActiveTool(null);
    setMobileSheet('none');
    setCategoryFilter(cat);
    navigateTo(cat === 'all' ? '/' : `/category/${cat}`);
    if (cat === 'all') {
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
    TOOLS.forEach((t) => {
      counts[t.category] += 1;
    });
    return counts;
  }, []);

  const groupedCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const cats = categoryFilter === 'all' ? CATEGORY_ORDER : [categoryFilter];
    return cats
      .map((cat) => {
        const items = TOOLS.filter((t) => {
          if (t.category !== cat) return false;
          if (!q) return true;
          const localized = getToolText(t, lang);
          return (
            t.title.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            localized.title.toLowerCase().includes(q) ||
            localized.description.toLowerCase().includes(q) ||
            t.formats.toLowerCase().includes(q) ||
            t.keywords.some((k) => k.toLowerCase().includes(q))
          );
        });
        return { category: cat, items };
      })
      .filter((group) => group.items.length > 0);
  }, [categoryFilter, searchQuery, lang]);

  const recentTools = useMemo(
    () => recentIds.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean) as ToolDefinition[],
    [recentIds]
  );

  const activeDef = activeTool ? TOOLS.find((t) => t.id === activeTool) ?? null : null;
  const siblingTools = activeDef ? TOOLS.filter((t) => t.category === activeDef.category) : [];

  useEffect(() => {
    applyPageSeo({ activeDef, categoryFilter, lang, currentPath });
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
    }
  };

  return (
    <LangContext.Provider value={{ lang, setLang, t, tx }}>
    <div className="min-h-screen flex flex-col md:flex-row bg-white text-zinc-950 dark:bg-[#111113] dark:text-zinc-50 transition-colors duration-150 relative">
      <WinterDecor />

      {/* Desktop Left Sidebar (Jellykit style) */}
      <aside className="hidden md:flex flex-col w-72 shrink-0 border-e border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] sticky top-0 h-screen overflow-y-auto z-30">
        {/* Sidebar Header / Brand */}
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                selectCategory('all');
              }
            }}
            className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50 flex items-center gap-2 hover:opacity-80 transition-opacity min-h-[40px]"
          >
            <OsminogMark className="w-5 h-5 shrink-0" />
            <span>{t('brand')}</span>
          </a>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label={dark ? t('toggleLightTheme') : t('toggleDarkTheme')}
              className="p-2 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors"
            >
              {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-sky-600" />}
            </button>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label={t('search')}
              className="p-2 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors"
              title={`${t('quickSearch')} (⌘K)`}
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sidebar Search trigger */}
        <div className="p-3 border-b border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-[#18181B] hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-md transition-colors border border-zinc-200 dark:border-zinc-700"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5" />
              <span>{t('searchPlaceholder')}</span>
            </span>
            <span className="font-mono text-[10px] bg-white dark:bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700">
              ⌘K
            </span>
          </button>
        </div>

        {/* Sidebar Navigation Tree */}
        <div className="flex-1 p-3 space-y-6 overflow-y-auto">
          {/* Home / All tools link */}
          <div>
            <a
              href="/"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  selectCategory('all');
                }
              }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                !activeTool && categoryFilter === 'all'
                  ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 font-semibold'
                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <span className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4" />
                <span>{t('home')}</span>
              </span>
              <span className="font-mono text-[10px] opacity-70 tabular-nums">{TOOLS.length}</span>
            </a>
          </div>

          {/* Favorite Tools Section in Sidebar */}
          {favoriteTools.length > 0 && (
            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  <span>{t('favorites')}</span>
                </span>
                <span className="font-mono tabular-nums">{favoriteTools.length}</span>
              </div>
              <div className="space-y-0.5 ps-2 border-s border-zinc-200 dark:border-zinc-800 ms-2">
                {favoriteTools.map((tool) => {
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
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors text-left ${
                        isActiveTool
                          ? 'bg-zinc-900 text-white dark:bg-zinc-200 dark:text-zinc-950 font-medium shadow-sm'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <ToolIcon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span className="truncate">{getToolText(tool, lang).title}</span>
                      </span>
                      <span className="font-mono text-[10px] opacity-60 shrink-0 ml-2">
                        {getToolText(tool, lang).shortTitle}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Categories & Tool Links */}
          {CATEGORY_ORDER.map((cat) => {
            const meta = CATEGORY_META[cat];
            const CatIcon = meta.icon;
            const catTools = TOOLS.filter((t) => t.category === cat);

            return (
              <div key={cat} className="space-y-1">
                <div className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                  <a
                    href={`/category/${cat}`}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        selectCategory(cat);
                      }
                    }}
                    className="flex items-center gap-2 hover:text-zinc-950 dark:hover:text-zinc-200 transition-colors"
                  >
                    <CatIcon className="w-3.5 h-3.5" />
                    <span>{t(cat)}</span>
                  </a>
                  <span className="font-mono tabular-nums">{catTools.length}</span>
                </div>

                <div className="space-y-0.5 ps-2 border-s border-zinc-200 dark:border-zinc-800 ms-2">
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
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors text-left ${
                          isActiveTool
                            ? 'bg-zinc-900 text-white dark:bg-zinc-200 dark:text-zinc-950 font-medium shadow-sm'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <ToolIcon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                          <span className="truncate">{getToolText(tool, lang).title}</span>
                        </span>
                        <span className="font-mono text-[10px] opacity-60 shrink-0 ml-2">
                          {getToolText(tool, lang).shortTitle}
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sidebar Footer with Language Selector */}
        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 dark:text-zinc-500 gap-2">
            <span className="shrink-0">{t('brand')} · 2026</span>
            <span className="font-mono truncate">{t('localFirst')}</span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLang(l.code)}
                className={`px-1.5 py-1 text-[10px] font-medium rounded border transition-colors flex items-center justify-center gap-1 ${
                  lang === l.code
                    ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950 border-transparent font-semibold'
                    : 'bg-zinc-50 dark:bg-[#18181B] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                }`}
                title={l.label}
              >
                <span>{l.flag}</span>
                <span className="uppercase">{l.code}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
      {/* Desktop Top Header */}
      <header className="hidden md:flex items-center justify-between gap-4 px-10 h-[73px] border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#111113]/95 backdrop-blur-sm sticky top-0 z-20">
        <div className="flex items-center gap-2 min-w-0 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium truncate">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t('privacyBadge')}</span>
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDonateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[36px] text-xs font-semibold text-[#EA580C] dark:text-orange-400 bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/40 dark:hover:bg-orange-950/70 border border-orange-200/80 dark:border-orange-900/60 rounded-lg transition-colors whitespace-nowrap"
          >
            <Heart className="w-3.5 h-3.5 fill-current" />
            <span>{t('donateBtn')}</span>
          </button>
        </div>
      </header>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 md:hidden border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#111113]/95 backdrop-blur-sm">
        <div className="px-4 h-14 flex items-center justify-between gap-3">
          <a
            href="/"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                selectCategory('all');
              }
            }}
            className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap shrink-0 min-h-[44px] inline-flex items-center gap-2"
          >
            <OsminogMark className="w-5 h-5 shrink-0" />
            <span>{t('brand')}</span>
          </a>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500 tabular-nums hidden sm:inline">
              {TOOLS.length} {t('toolsCount')}
            </span>
            <button
              type="button"
              onClick={() => setDonateOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 min-h-[34px] text-xs font-semibold text-[#EA580C] dark:text-orange-400 bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/40 dark:hover:bg-orange-950/70 border border-orange-200/80 dark:border-orange-900/60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span>{t('donateBtn')}</span>
            </button>
          </div>
        </div>
        <div className="px-2 overflow-hidden -mb-2.5">
          <HeaderStringLights />
        </div>
      </header>

      {/* Main Viewport */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pt-8 md:pb-12 md:px-10">
        {!activeDef ? (
          <div className="space-y-8 sm:space-y-10">
            {/* Hero Landing Section */}
            <section className="space-y-6 sm:space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center pt-1">
                <div className="lg:col-span-7 space-y-4 sm:space-y-5">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {t('privacyBadge')}
                    </span>{' '}
                    · {TOOLS.length} {t('servicesCountSuffix')}
                  </p>

                  <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.12] text-balance text-zinc-950 dark:text-zinc-50">
                    {t('heroTitle')}
                  </h1>

                  <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
                    {t('heroDesc')}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href="#catalog"
                      className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#DC4C06] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{t('selectToolBtn')}</span>
                      <ArrowDown className="w-4 h-4" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setPaletteOpen(true)}
                      className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] text-sm font-medium text-zinc-800 dark:text-zinc-200 bg-white dark:bg-[#18181B] border border-zinc-300 dark:border-zinc-700 hover:border-zinc-950 dark:hover:border-zinc-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <Search className="w-4 h-4 text-zinc-500" />
                      <span>{t('quickSearch')}</span>
                      <span className="hidden sm:inline font-mono text-xs text-zinc-400">⌘K</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <HeroLocalShowcase />
                </div>
              </div>

              {/* 3 Core Guarantees Strip */}
              <div className="grid grid-cols-1 md:grid-cols-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-zinc-800 overflow-hidden">
                <div className="p-4 sm:p-5 flex items-start gap-3.5">
                  <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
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
                  <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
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
                  <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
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

            {/* Search & Simple Category Tabs */}
            <section id="catalog" className="scroll-mt-20 space-y-3.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pt-3">
                <h2 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                  {t('catalogTitle')}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {t('footerNotice')}
                </p>
              </div>
              <div className="flex flex-col md:flex-row md:items-center gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-zinc-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('searchPlaceholder')}
                    className="w-full min-h-[42px] ps-9 pe-9 py-2 text-base sm:text-sm bg-white dark:bg-[#18181B] border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-300"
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
                  <a
                    href="/"
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        selectCategory('all');
                      }
                    }}
                    className={`inline-flex items-center px-3 min-h-[40px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                      categoryFilter === 'all'
                        ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                        : 'bg-zinc-100 dark:bg-[#18181B] text-zinc-600 dark:text-zinc-400 border border-transparent dark:border-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-100'
                    }`}
                  >
                    {t('all')} <span className="font-mono opacity-70 ml-1 tabular-nums">{TOOLS.length}</span>
                  </a>
                  {CATEGORY_ORDER.map((cat) => {
                    const isActive = categoryFilter === cat;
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
                        className={`inline-flex items-center px-3 min-h-[40px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                          isActive
                            ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                            : 'bg-zinc-100 dark:bg-[#18181B] text-zinc-600 dark:text-zinc-400 border border-transparent dark:border-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-100'
                        }`}
                      >
                        {t(cat)}{' '}
                        <span className="font-mono opacity-70 ml-1 tabular-nums">
                          {categoryCounts[cat]}
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Recently Opened Tools Quick Bar */}
            {showRecentBar && recentTools.length > 0 && !searchQuery && (
              <section className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 mr-1">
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
                      className="inline-flex items-center gap-2 px-3 min-h-[36px] bg-zinc-50 dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-900 dark:hover:border-zinc-400 rounded-md text-xs font-medium text-zinc-800 dark:text-zinc-200 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <ToolIcon className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                      <span>{getToolText(tool, lang).shortTitle}</span>
                    </a>
                  );
                })}
              </section>
            )}

            {/* Clean Uniform Directory Sections with Colorful Category Accents */}
            {groupedCategories.length === 0 ? (
              <div className="py-16 px-4 text-center border border-zinc-200 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-[#18181B]">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {t('noResults')} «{searchQuery}».
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    selectCategory('all');
                  }}
                  className="mt-4 px-5 min-h-[40px] text-xs font-medium text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md transition-colors"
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
                    <section key={category} className="space-y-3.5">
                      {/* Simple Section Header with Category Color */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-zinc-200 dark:border-zinc-800">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${meta.iconBox}`}
                          >
                            <CatIcon className="w-4 h-4" />
                          </span>
                          <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500 tabular-nums">
                            {String(sectionIdx + 1).padStart(2, '0')}.
                          </span>
                          <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                            <a
                              href={`/category/${category}`}
                              onClick={(e) => {
                                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                  e.preventDefault();
                                  selectCategory(category);
                                }
                              }}
                              className="hover:underline"
                            >
                              {t(category)}
                            </a>
                          </h2>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {t(`${category}Sub`)} ·{' '}
                          <span className="font-mono tabular-nums">{items.length}</span>
                        </p>
                      </div>

                      {/* Uniform Flat Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {items.map((tool: ToolDefinition) => {
                          const ToolIcon = TOOL_ICONS[tool.id];
                          const isFav = favoriteIds.includes(tool.id);

                          return (
                            <div
                              key={tool.id}
                              className={`relative group rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] ${meta.hoverBorder} transition-colors`}
                            >
                              <a
                                href={`/${tool.id}`}
                                onClick={(e) => {
                                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                    e.preventDefault();
                                    openTool(tool.id);
                                  }
                                }}
                                className="p-4 text-left flex flex-col justify-between gap-3 h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
                              >
                                <div className="flex items-center justify-between gap-2 w-full pe-7">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span
                                      className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${meta.iconBox}`}
                                    >
                                      <ToolIcon className="w-3.5 h-3.5" />
                                    </span>
                                    <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500 truncate">
                                      {getToolFormats(tool, lang)}
                                    </span>
                                  </div>
                                  <ArrowUpRight
                                    className={`w-3.5 h-3.5 text-zinc-300 dark:text-zinc-600 transition-colors shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${meta.accentText} opacity-65 group-hover:opacity-100`}
                                  />
                                </div>

                                <div className="space-y-1">
                                  <h3 className="text-[15px] font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                                    {getToolText(tool, lang).title}
                                  </h3>
                                  <p className="text-[13px] text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-snug">
                                    {getToolText(tool, lang).description}
                                  </p>
                                </div>
                              </a>

                              <button
                                type="button"
                                onClick={(e) => toggleFavorite(tool.id, e)}
                                aria-label={isFav ? `${t('favorites')} — ${getToolText(tool, lang).title}` : t('favorites')}
                                title={t('favorites')}
                                className={`absolute top-3.5 end-3 p-1 rounded-md transition-colors ${
                                  isFav
                                    ? 'text-amber-500 hover:text-amber-600'
                                    : 'text-zinc-300 dark:text-zinc-600 hover:text-amber-500 opacity-0 group-hover:opacity-100 focus:opacity-100'
                                }`}
                              >
                                <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Clean Focused Tool Workspace */
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <a
                href="/"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    selectCategory('all');
                  }
                }}
                className="inline-flex items-center gap-2 px-3 -ms-3 min-h-[44px] text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 rounded-md transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                {t('backToAll')}
              </a>
            </div>

            {/* Horizontal scrollable sibling switcher */}
            <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-x-auto no-scrollbar max-w-full">
              {siblingTools.map((sib) => {
                const SiblingIcon = TOOL_ICONS[sib.id];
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
                    className={`inline-flex items-center gap-2 px-3 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      sib.id === activeDef.id
                        ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200'
                    }`}
                  >
                    <SiblingIcon className="w-3.5 h-3.5 opacity-75" />
                    <span>{getToolText(sib, lang).shortTitle}</span>
                  </a>
                );
              })}
            </div>

            {(() => {
              const ActiveIcon = TOOL_ICONS[activeDef.id];
              return (
                <div className="pb-5 border-b border-zinc-200 dark:border-zinc-800 flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] flex items-center justify-center shrink-0">
                    <ActiveIcon className="w-5 h-5 text-zinc-700 dark:text-zinc-300" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {getToolText(activeDef, lang).categoryLabel} · <span className="font-mono">{getToolFormats(activeDef, lang)}</span>
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-0.5">
                      {getToolText(activeDef, lang).title}
                    </h1>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                      {getToolText(activeDef, lang).description}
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
                  <div className="p-10 text-center border border-zinc-200 dark:border-zinc-800 rounded-lg bg-white dark:bg-[#18181B] text-xs text-zinc-500">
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
              className="mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-800 space-y-5"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#18181B]">
                  <h2 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                    {t('noServer')}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                    {t('noServerDesc')}
                  </p>
                </div>
                <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#18181B]">
                  <h2 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                    {t('free')}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                    {t('freeDesc')}
                  </p>
                </div>
                <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#18181B]">
                  <h2 className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                    {getToolFormats(activeDef, lang)}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                    {getToolText(activeDef, lang).description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-zinc-500 dark:text-zinc-400 font-medium">{t('brand')}:</span>
                <a
                  href="/pdf-to-word"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      openTool('pdf-to-text', '/pdf-to-word');
                    }
                  }}
                  className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 transition-colors"
                >
                  {t('aliasPdfToWord')}
                </a>
                <a
                  href="/word-to-pdf"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      openTool('word-to-pdf');
                    }
                  }}
                  className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 transition-colors"
                >
                  {t('aliasWordToPdf')}
                </a>
                <a
                  href="/merge-pdf"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      openTool('pdf-merge', '/merge-pdf');
                    }
                  }}
                  className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 transition-colors"
                >
                  {t('aliasMergePdf')}
                </a>
                <a
                  href="/compress-pdf"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      openTool('pdf-compress', '/compress-pdf');
                    }
                  }}
                  className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 transition-colors"
                >
                  {t('aliasCompressPdf')}
                </a>
                <a
                  href="/pdf-to-jpg"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      openTool('pdf-to-images', '/pdf-to-jpg');
                    }
                  }}
                  className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 transition-colors"
                >
                  {t('aliasPdfToJpg')}
                </a>
                <a
                  href="/remove-background"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      openTool('image-bg-remove', '/remove-background');
                    }
                  }}
                  className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 transition-colors"
                >
                  {t('aliasRemoveBg')}
                </a>
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="hidden md:block border-t border-zinc-200 dark:border-zinc-800 py-6 mt-auto relative z-10">
        <div className="max-w-[1140px] mx-auto px-6 space-y-3 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 font-semibold text-zinc-950 dark:text-zinc-100">
              <OsminogMark className="w-4 h-4" />
              <span>{t('brand')} · {t('localFirst')}</span>
            </span>
            <span>{t('footerNotice')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-zinc-400 dark:text-zinc-500">
            <a
              href="/pdf-to-word"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  openTool('pdf-to-text', '/pdf-to-word');
                }
              }}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              {t('aliasPdfToWord')}
            </a>
            <a
              href="/pdf-to-jpg"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  openTool('pdf-to-images', '/pdf-to-jpg');
                }
              }}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              {t('aliasPdfToJpg')}
            </a>
            <a
              href="/jpg-to-pdf"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  openTool('images-to-pdf', '/jpg-to-pdf');
                }
              }}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              {t('aliasJpgToPdf')}
            </a>
            <a
              href="/merge-pdf"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  openTool('pdf-merge', '/merge-pdf');
                }
              }}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              {t('aliasMergePdf')}
            </a>
            <a
              href="/compress-pdf"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  openTool('pdf-compress', '/compress-pdf');
                }
              }}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              {t('aliasCompressPdf')}
            </a>
            <a
              href="/remove-background"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  openTool('image-bg-remove', '/remove-background');
                }
              }}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              {t('aliasRemoveBg')}
            </a>
            <a
              href="/compress-image"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  openTool('image-compress', '/compress-image');
                }
              }}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              {t('aliasCompressImg')}
            </a>
            <a
              href="/qr-generator"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  openTool('qr-studio', '/qr-generator');
                }
              }}
              className="hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
            >
              {t('aliasQrGen')}
            </a>
          </div>
        </div>
      </footer>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar — Exact 5 Buttons */}
      <nav
        aria-label={t('mobileNavAria')}
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white dark:bg-[#111113] border-t border-zinc-200 dark:border-zinc-800 pb-safe"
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
                selectCategory('all');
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
                  <span className="absolute top-0 inset-x-3 h-0.5 bg-[#EA580C] dark:bg-[#FB923C]" />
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
