import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Code2,
  Download,
  FileSpreadsheet,
  FileText,
  Film,
  HardDrive,
  Image as ImageIcon,
  LayoutGrid,
  Lightbulb,
  MessageSquare,
  Search,
  ShieldCheck,
  Smartphone,
  Upload,
  WifiOff,
} from 'lucide-react';
import { ToolCategory, ToolDefinition, ToolId, TOOLS, getToolFormats, getToolText } from '../types/tools';
import { Lang } from '../utils/i18n';
import { useLang } from '../utils/langContext';
import { preloadTool } from '../utils/toolLoaders';
import { usePWAInstall } from '../utils/usePWAInstall';
import { FeedbackMode, FounderSpotlightCard } from './FounderFeedback';
import { InstallGuideModal } from './PWAInstallButton';

type IconComponent = React.FC<{ className?: string }>;

interface RoutedFileState {
  name: string;
  sizeLabel: string;
  ext: string;
  matchedIds: ToolId[];
  file?: File;
}

interface LandingPageProps {
  lang: Lang;
  toolIcons: Record<ToolId, IconComponent>;
  categoryCounts: Record<ToolCategory, number>;
  routedFile: RoutedFileState | null;
  isDraggingFile: boolean;
  onSetDraggingFile: (v: boolean) => void;
  onRouteFile: (file: File) => void;
  onResetRoutedFile: () => void;
  onOpenTool: (id: ToolId, explicitPath?: string, handoffFiles?: File[]) => void;
  onSelectCategory: (cat: ToolCategory) => void;
  onOpenPalette: () => void;
  onScrollToCatalog: () => void;
  onOpenFeedback: (mode: FeedbackMode) => void;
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
  stats: { value: string; label: string; detail: string }[];
  bentoRouterTitle: string;
  bentoRouterDesc: string;
  bentoDropPrompt: string;
  bentoPickFile: string;
  bentoReset: string;
  bentoFormatsLabel: string;
  bentoArchTitle: string;
  bentoArchDesc: string;
  bentoMediaTitle: string;
  bentoMediaDesc: string;
  bentoDocsTitle: string;
  bentoDocsDesc: string;
  bandTitle: string;
  bandMuted: string;
  bandCta: string;
  pwaBadge: string;
  pwaTitle: string;
  pwaDesc: string;
  pwaPoints: [string, string, string];
  pwaCta: string;
  pwaInstalled: string;
  heroOfflineChip: string;
}

const LANDING_COPY: Record<Lang, LandingCopy> = {
  ru: {
    kicker: '111 инструментов · Работает без интернета · 0 байт на сервер',
    headlinePrimary: 'Один сервис для файлов, медиа и кода.',
    headlineMuted: 'Прямо у вас в браузере.',
    ctaPrimary: 'Выбрать инструмент',
    ctaSearch: 'Быстрый поиск',
    deckTitle: 'Популярные сценарии',
    deckHint: 'Выберите категорию и нажмите на задачу для запуска',
    deckTabs: [
      { id: 'media', label: 'Медиа' },
      { id: 'docs', label: 'Документы' },
      { id: 'dev', label: 'Код и API' },
      { id: 'files', label: 'Защита' },
    ],
    deckLocalStage: 'Локально в памяти',
    deckOutputStage: '0 байт в сеть',
    stats: [
      { value: '111', label: 'локальных утилит', detail: 'В 10 категориях от фото до AES-256' },
      { value: '0 байт', label: 'уходит в сеть', detail: 'Вся обработка в памяти браузера' },
      { value: '0 ₽', label: 'без подписок', detail: 'Без лимитов и водяных знаков' },
      { value: '< 1 сек', label: 'мгновенный старт', detail: 'Открыли вкладку и сразу работаете' },
    ],
    bentoRouterTitle: 'Умный роутер файлов',
    bentoRouterDesc: 'Перетащите любой документ, фото, таблицу или видео — InTab мгновенно подберёт подходящие инструменты.',
    bentoDropPrompt: 'Перетащите файл сюда или выберите формат ниже',
    bentoPickFile: 'Выбрать файл',
    bentoReset: 'Сбросить',
    bentoFormatsLabel: 'Популярные сценарии:',
    bentoArchTitle: 'Локальная архитектура',
    bentoArchDesc: 'Файлы не покидают устройство: WebAssembly, Canvas, WebCodecs и Web Crypto работают прямо на вашем процессоре.',
    bentoMediaTitle: 'Видео, фото и звук без облака',
    bentoMediaDesc: 'Обрезка видео, удаление фона, сжатие HEIC, GIF-анимация и очистка EXIF за секунды.',
    bentoDocsTitle: 'Документы, бизнес и разработка',
    bentoDocsDesc: 'Склейка PDF, конвертация Word в PDF, просмотр Excel, генератор счетов, JSON и тестирование API.',
    bandTitle: 'Всё готово к работе.',
    bandMuted: 'Перейдите в каталог из 111 инструментов ниже.',
    bandCta: 'Открыть весь каталог',
    pwaBadge: 'PWA · Без интернета',
    pwaTitle: 'Установите InTab как приложение',
    pwaDesc: 'Открывается в отдельном окне без вкладок браузера и полностью работает без интернета — удобно в дороге, в самолёте и на рабочем столе.',
    pwaPoints: ['Работает без интернета', 'На компьютер и телефон', 'Мгновенный старт в 1 клик'],
    pwaCta: 'Установить приложение',
    pwaInstalled: 'Приложение установлено и готово к работе без сети',
    heroOfflineChip: 'Скачать приложение (офлайн)',
  },
  en: {
    kicker: '111 tools · Works offline · 0 bytes uploaded',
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
    stats: [
      { value: '111', label: 'local utilities', detail: 'Across 10 categories from images to AES' },
      { value: '0 B', label: 'sent to servers', detail: 'Everything runs in browser memory' },
      { value: '$0', label: 'forever free', detail: 'No subscriptions, limits, or watermarks' },
      { value: '< 1s', label: 'instant launch', detail: 'Open the page and start working' },
    ],
    bentoRouterTitle: 'Smart File Router',
    bentoRouterDesc: 'Drop any document, photo, spreadsheet, or video — InTab detects the format and surfaces exact tools.',
    bentoDropPrompt: 'Drop a file here or pick a quick preset below',
    bentoPickFile: 'Choose file',
    bentoReset: 'Reset',
    bentoFormatsLabel: 'Quick workflows:',
    bentoArchTitle: 'Local-first engine',
    bentoArchDesc: 'Files stay on your device: WebAssembly, Canvas, WebCodecs, and Web Crypto execute locally on your CPU.',
    bentoMediaTitle: 'Video, photo & audio offline',
    bentoMediaDesc: 'Trim video, remove image backgrounds, convert HEIC, build GIFs, and strip EXIF metadata locally.',
    bentoDocsTitle: 'Documents, office & developer tools',
    bentoDocsDesc: 'Merge PDFs, convert Word to PDF, inspect Excel workbooks, build invoices, format JSON, and convert cURL.',
    bandTitle: 'Everything runs on your machine.',
    bandMuted: 'Explore the complete directory of 111 tools below.',
    bandCta: 'Explore full catalog',
    pwaBadge: 'PWA · Works Offline',
    pwaTitle: 'Install InTab as an app',
    pwaDesc: 'Launches in its own dedicated window and works completely without internet — ideal on flights, on the road, or straight from your desktop.',
    pwaPoints: ['Works without internet', 'Desktop & mobile ready', 'Instant 1-click launch'],
    pwaCta: 'Install app',
    pwaInstalled: 'App installed & ready to work offline',
    heroOfflineChip: 'Install app (offline)',
  },
  ja: {
    kicker: '111個のツール · オフライン対応 · サーバー送信 0B',
    headlinePrimary: 'ファイル・メディア・コードを一つの場所で。',
    headlineMuted: 'すべてブラウザ内で完結。',
    ctaPrimary: 'ツールを見る',
    ctaSearch: 'クイック検索',
    deckTitle: '人気ワークフロー',
    deckHint: 'タブを選んでタスクをクリックすると即座に開きます',
    deckTabs: [
      { id: 'media', label: 'メディア' },
      { id: 'docs', label: '書類' },
      { id: 'dev', label: 'コード' },
      { id: 'files', label: '保護' },
    ],
    deckLocalStage: 'ブラウザ内処理',
    deckOutputStage: '送信 0B',
    stats: [
      { value: '111', label: 'ローカルツール', detail: '画像から暗号化まで10カテゴリ収録' },
      { value: '0 B', label: '外部送信なし', detail: 'すべてブラウザメモリ上で処理' },
      { value: '¥0', label: '完全無料', detail: '課金・透かし・回数制限一切なし' },
      { value: '< 1秒', label: '即時スタート', detail: 'アカウント登録不要ですぐ利用可能' },
    ],
    bentoRouterTitle: 'スマートファイルルーター',
    bentoRouterDesc: '書類・画像・表計算・動画をドロップすると、形式を判定して最適なツールを即座に表示します。',
    bentoDropPrompt: 'ここにファイルをドロップ、または下のプリセットを選択',
    bentoPickFile: 'ファイル選択',
    bentoReset: 'リセット',
    bentoFormatsLabel: 'よく使われる処理:',
    bentoArchTitle: '完全ローカル設計',
    bentoArchDesc: 'WebAssembly・Canvas・WebCodecs・Web Cryptoにより、データは端末から一切送信されません。',
    bentoMediaTitle: '動画・写真・音声処理',
    bentoMediaDesc: '動画カット、背景透過、HEIC変換、GIF作成、EXIF削除をクラウドなしで高速処理。',
    bentoDocsTitle: 'PDF・Office・開発ユーティリティ',
    bentoDocsDesc: 'PDF結合、Word変換、Excel閲覧、請求書作成、JSON整形、cURL変換をまとめて収録。',
    bandTitle: 'すぐに作業を始められます。',
    bandMuted: '下のカタログから111種類のツールを選べます。',
    bandCta: '全カタログを表示',
    pwaBadge: 'PWA · オフライン動作',
    pwaTitle: 'InTab をアプリとしてインストール',
    pwaDesc: 'インターネット接続がなくても単体アプリのように起動して動作します。移動中や飛行機内、PCのデスクトップ利用に最適です。',
    pwaPoints: ['ネット接続なしで利用可能', 'PC・スマホ両対応', 'ワンクリック即時起動'],
    pwaCta: 'アプリをインストール',
    pwaInstalled: 'アプリ導入済み・オフライン利用可能',
    heroOfflineChip: 'アプリ版（オフライン）',
  },
  ko: {
    kicker: '111개 도구 · 오프라인 작동 · 서버 전송 0B',
    headlinePrimary: '파일, 미디어, 코드를 하나의 공간에서.',
    headlineMuted: '브라우저에서 바로 실행됩니다.',
    ctaPrimary: '도구 둘러보기',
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
    deckOutputStage: '0 B 업로드',
    stats: [
      { value: '111', label: '로컬 유틸리티', detail: '이미지부터 암호화까지 10개 카테고리' },
      { value: '0 B', label: '서버 업로드 없음', detail: '브라우저 메모리에서 직접 처리' },
      { value: '₩0', label: '평생 무료', detail: '구독, 제한, 워터마크 전혀 없음' },
      { value: '< 1초', label: '즉시 실행', detail: '로그인 없이 열자마자 바로 사용' },
    ],
    bentoRouterTitle: '스마트 파일 라우터',
    bentoRouterDesc: '문서, 사진, 표, 동영상을 끌어다 놓으면 파일 형식을 인식해 알맞은 도구를 바로 띄워줍니다.',
    bentoDropPrompt: '여기에 파일을 놓거나 아래 프리셋을 선택하세요',
    bentoPickFile: '파일 선택',
    bentoReset: '초기화',
    bentoFormatsLabel: '자주 쓰는 작업:',
    bentoArchTitle: '로컬 우선 아키텍처',
    bentoArchDesc: 'WebAssembly, Canvas, WebCodecs, Web Crypto로 모든 연산이 기기 내부에서만 수행됩니다.',
    bentoMediaTitle: '클라우드 없는 비디오·사진·오디오',
    bentoMediaDesc: '영상 자르기, 배경제거, HEIC 변환, GIF 제작, EXIF 삭제를 몇 초 만에 끝내세요.',
    bentoDocsTitle: '문서, 오피스 및 개발자 도구',
    bentoDocsDesc: 'PDF 병합, Word 변환, Excel 뷰어, 인보이스 생성, JSON 포매팅, cURL 변환 지원.',
    bandTitle: '모든 준비가 완료되었습니다.',
    bandMuted: '아래 디렉토리에서 111개 도구를 바로 탐색하세요.',
    bandCta: '전체 카탈로그 보기',
    pwaBadge: 'PWA · 오프라인 지원',
    pwaTitle: 'InTab을 앱으로 설치하세요',
    pwaDesc: '인터넷 연결 없이도 독립 창에서 바로 실행되어 이동 중이나 비행기 안, 데스크톱에서 언제든 빠르게 작업할 수 있습니다.',
    pwaPoints: ['인터넷 없이 작동', 'PC 및 모바일 지원', '원클릭 즉시 실행'],
    pwaCta: '앱 설치하기',
    pwaInstalled: '앱 설치됨 · 오프라인 사용 가능',
    heroOfflineChip: '앱 설치 (오프라인)',
  },
  ar: {
    kicker: '111 أداة · يعمل بدون إنترنت · 0 بايت للخادم',
    headlinePrimary: 'مساحة واحدة للملفات والوسائط والبرمجة.',
    headlineMuted: 'تعمل مباشرة في متصفحك.',
    ctaPrimary: 'تصفح الأدوات',
    ctaSearch: 'بحث سريع',
    deckTitle: 'مسارات عمل سريعة',
    deckHint: 'اختر التصنيف واضغط على أي أداة للفتح مباشرة',
    deckTabs: [
      { id: 'media', label: 'الوسائط' },
      { id: 'docs', label: 'المستندات' },
      { id: 'dev', label: 'البرمجة' },
      { id: 'files', label: 'الأمان' },
    ],
    deckLocalStage: 'معالجة محلية بالمتصفح',
    deckOutputStage: '0 B للخادم',
    stats: [
      { value: '111', label: 'أداة محلية', detail: 'في 10 فئات من الصور حتى التشفير' },
      { value: '0 B', label: 'تُرسل للخادم', detail: 'تتم المعالجة داخل ذاكرة المتصفح' },
      { value: '0$', label: 'مجاني للأبد', detail: 'بدون اشتراكات أو علامات مائية' },
      { value: '< 1s', label: 'بدء فوري', detail: 'افتح الصفحة وابدأ العمل مباشرة' },
    ],
    bentoRouterTitle: 'موجّه الملفات الذكي',
    bentoRouterDesc: 'أسقط أي مستند أو صورة أو جدول أو فيديو ليتعرف InTab على الصيغة ويقترح الأدوات المناسبة.',
    bentoDropPrompt: 'أسقط الملف هنا أو اختر سيناريو سريعاً بالأسفل',
    bentoPickFile: 'اختيار ملف',
    bentoReset: 'إعادة ضبط',
    bentoFormatsLabel: 'مسارات شائعة:',
    bentoArchTitle: 'بنية محلية بالكامل',
    bentoArchDesc: 'تقنيات WebAssembly و Canvas و WebCodecs و Web Crypto تعمل بالكامل على معالج جهازك.',
    bentoMediaTitle: 'الفيديو والصور والصوت محلياً',
    bentoMediaDesc: 'قص الفيديو، إزالة الخلفية، تحويل HEIC، إنشاء GIF، ومسح بيانات EXIF في ثوانٍ.',
    bentoDocsTitle: 'المستندات والأعمال وأدوات المطورين',
    bentoDocsDesc: 'دمج PDF، تحويل Word، عرض Excel، إنشاء الفواتير، تنسيق JSON، وتحويل cURL.',
    bandTitle: 'كل شيء جاهز على جهازك.',
    bandMuted: 'استكشف الدليل الكامل الذي يضم 111 أداة أدناه.',
    bandCta: 'استعراض الكتالوج الكامل',
    pwaBadge: 'PWA · يعمل دون إنترنت',
    pwaTitle: 'ثبّت InTab كتطبيق على جهازك',
    pwaDesc: 'يفتح في نافذة مستقلة ويعمل بالكامل بدون اتصال بالإنترنت — مثالي أثناء السفر أو مباشرة من سطح المكتب والهاتف.',
    pwaPoints: ['يعمل بدون إنترنت', 'للحاسوب والهاتف', 'تشغيل فوري بنقرة واحدة'],
    pwaCta: 'تثبيت التطبيق',
    pwaInstalled: 'التطبيق مثبت وجاهز للعمل دون إنترنت',
    heroOfflineChip: 'تثبيت التطبيق (بدون إنترنت)',
  },
  zh: {
    kicker: '111 款工具 · 支持离线使用 · 0 字节上传',
    headlinePrimary: '文件、媒体与代码，一站式工作台。',
    headlineMuted: '完全在浏览器本地运行。',
    ctaPrimary: '浏览 111 款工具',
    ctaSearch: '快捷搜索',
    deckTitle: '常用快捷场景',
    deckHint: '切换分组并点击任意任务即可立即启动',
    deckTabs: [
      { id: 'media', label: '媒体处理' },
      { id: 'docs', label: '办公文档' },
      { id: 'dev', label: '开发工具' },
      { id: 'files', label: '文件安全' },
    ],
    deckLocalStage: '浏览器本地引擎',
    deckOutputStage: '0 字节上传',
    stats: [
      { value: '111', label: '款本地工具', detail: '覆盖图片、视频、文档与加密等 10 大类' },
      { value: '0 B', label: '上传至服务器', detail: '所有文件仅在浏览器内存中处理' },
      { value: '¥0', label: '永久免费', detail: '无订阅付费、无次数限制、无水印' },
      { value: '< 1秒', label: '打开即用', detail: '无需注册或登录，零等待启动' },
    ],
    bentoRouterTitle: '智能文件路由器',
    bentoRouterDesc: '拖入任意文档、照片、表格或视频，InTab 自动识别格式并直达匹配工具。',
    bentoDropPrompt: '将文件拖入此处，或点击下方常用场景',
    bentoPickFile: '选择文件',
    bentoReset: '重置',
    bentoFormatsLabel: '高频场景:',
    bentoArchTitle: '本地优先架构',
    bentoArchDesc: '依托 WebAssembly、Canvas、WebCodecs 与 Web Crypto，计算完全留在您的设备内。',
    bentoMediaTitle: '本地音视频与图像处理',
    bentoMediaDesc: '视频剪辑、智能抠图、HEIC 转换、GIF 制作与 EXIF 隐私清除，秒级完成。',
    bentoDocsTitle: '文档、办公与开发者套件',
    bentoDocsDesc: 'PDF 合并拆分、Word 转 PDF、Excel 查看、发票生成、JSON 格式化与 cURL 转换。',
    bandTitle: '一切均已在本地就绪。',
    bandMuted: '向下探索完整的 111 款工具目录。',
    bandCta: '查看全部工具目录',
    pwaBadge: 'PWA · 离线可用',
    pwaTitle: '将 InTab 安装为独立应用',
    pwaDesc: '无需打开浏览器标签页，断网状态下也能在电脑或手机上秒级启动全部 111 款本地工具。',
    pwaPoints: ['无网络照常使用', '适配电脑与手机', '桌面一键快速打开'],
    pwaCta: '安装应用',
    pwaInstalled: '已安装应用 · 支持完全离线使用',
    heroOfflineChip: '安装离线应用',
  },
  fr: {
    kicker: '111 outils · Fonctionne hors ligne · 0 octet envoyé',
    headlinePrimary: 'Un seul espace pour fichiers, médias et code.',
    headlineMuted: 'Directement dans votre navigateur.',
    ctaPrimary: 'Explorer les 111 outils',
    ctaSearch: 'Recherche rapide',
    deckTitle: 'Scénarios rapides',
    deckHint: 'Choisissez un onglet et cliquez sur un outil pour démarrer',
    deckTabs: [
      { id: 'media', label: 'Média' },
      { id: 'docs', label: 'Documents' },
      { id: 'dev', label: 'Code' },
      { id: 'files', label: 'Sécurité' },
    ],
    deckLocalStage: 'Moteur local navigateur',
    deckOutputStage: '0 octet envoyé',
    stats: [
      { value: '111', label: 'outils locaux', detail: '10 catégories, de la photo au chiffrement AES' },
      { value: '0 o', label: 'envoyé au serveur', detail: 'Traitement 100 % en mémoire navigateur' },
      { value: '0 €', label: 'gratuit à vie', detail: 'Aucun abonnement, aucune limite, aucun filigrane' },
      { value: '< 1s', label: 'démarrage instantané', detail: 'Ouvrez la page et travaillez sans compte' },
    ],
    bentoRouterTitle: 'Routeur de fichiers intelligent',
    bentoRouterDesc: 'Déposez un document, une photo, un tableur ou une vidéo — InTab détecte le format et ouvre l’outil adapté.',
    bentoDropPrompt: 'Déposez un fichier ici ou choisissez un raccourci',
    bentoPickFile: 'Choisir un fichier',
    bentoReset: 'Réinitialiser',
    bentoFormatsLabel: 'Raccourcis fréquents :',
    bentoArchTitle: 'Architecture 100 % locale',
    bentoArchDesc: 'WebAssembly, Canvas, WebCodecs et Web Crypto tournent sur votre appareil sans aucun transfert réseau.',
    bentoMediaTitle: 'Vidéo, photo et audio hors ligne',
    bentoMediaDesc: 'Découpez vos vidéos, supprimez l’arrière-plan, convertissez HEIC, créez des GIF et nettoyez les métadonnées EXIF.',
    bentoDocsTitle: 'Documents, bureautique et code',
    bentoDocsDesc: 'Fusion PDF, Word vers PDF, lecteur Excel, factures, formatage JSON et conversion cURL.',
    bandTitle: 'Tout s’exécute sur votre appareil.',
    bandMuted: 'Parcourez l’annuaire complet des 111 outils ci-dessous.',
    bandCta: 'Voir tout le catalogue',
    pwaBadge: 'PWA · Hors ligne',
    pwaTitle: 'Installer InTab en tant qu’application',
    pwaDesc: 'S’ouvre dans sa propre fenêtre et fonctionne entièrement sans Internet — pratique en déplacement, en avion ou depuis votre bureau.',
    pwaPoints: ['Fonctionne sans Internet', 'PC et smartphone', 'Lancement en 1 clic'],
    pwaCta: 'Installer l’app',
    pwaInstalled: 'Application installée et prête hors ligne',
    heroOfflineChip: 'Installer l’app (hors ligne)',
  },
};

const DECK_GROUPS: Record<'media' | 'docs' | 'dev' | 'files', ToolId[]> = {
  media: ['image-compress', 'image-bg-remove', 'video-trim', 'gif-studio'],
  docs: ['pdf-merge', 'word-to-pdf', 'excel-viewer', 'invoice-gen'],
  dev: ['json-studio', 'curl-converter', 'regex-tester', 'qr-studio'],
  files: ['file-crypto', 'image-exif', 'hash-checker', 'zip-studio'],
};

const MEDIA_SHORTCUTS: ToolId[] = [
  'video-studio',
  'video-trim',
  'gif-studio',
  'image-bg-remove',
  'heic-converter',
  'audio-trim',
];

const WORK_SHORTCUTS: ToolId[] = [
  'pdf-merge',
  'word-to-pdf',
  'excel-viewer',
  'invoice-gen',
  'json-studio',
  'file-crypto',
];

export const LandingPage: React.FC<LandingPageProps> = ({
  lang,
  toolIcons,
  categoryCounts,
  routedFile,
  isDraggingFile,
  onSetDraggingFile,
  onRouteFile,
  onResetRoutedFile,
  onOpenTool,
  onSelectCategory,
  onOpenPalette,
  onScrollToCatalog,
  onOpenFeedback,
}) => {
  const { t } = useLang();
  const copy = LANDING_COPY[lang] || LANDING_COPY.ru;
  const dropInputRef = useRef<HTMLInputElement>(null);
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
    <div className="space-y-8 sm:space-y-10 animate-panel-in">
      {/* HERO SECTION: Luma Editorial Split + Dark Obsidian Workflow Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left: Dominant Value Proposition & Primary Actions */}
        <div className="lg:col-span-6 rounded-[26px] border border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] p-6 sm:p-8 lg:p-9 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="font-mono text-[11px] font-medium text-[#4A6E16] dark:text-[#B8F25C] tracking-tight tabular-nums">
              {copy.kicker}
            </p>

            <h1 className="font-display text-[32px] sm:text-[42px] xl:text-[46px] font-bold tracking-[-0.038em] leading-[1.06] text-balance text-[#131316] dark:text-[#F5F5F7]">
              {copy.headlinePrimary}{' '}
              <span className="font-light text-[#4A4A55] dark:text-[#71717A] block sm:inline">
                {copy.headlineMuted}
              </span>
            </h1>

            <p className="text-sm sm:text-[15px] text-[#3A3A44] dark:text-[#9A9AA4] leading-relaxed max-w-xl">
              {t('heroDesc')}
            </p>
          </div>

          <div className="space-y-4 pt-2">
            {/* Primary + Secondary CTA Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onScrollToCatalog}
                className="inline-flex items-center gap-2 px-5 h-11 text-[13px] font-semibold luma-btn-dark rounded-[13px] whitespace-nowrap shrink-0"
              >
                <span>{copy.ctaPrimary}</span>
                <ArrowUpRight className="w-4 h-4 text-[#B8F25C] dark:text-[#131316]" />
              </button>

              <button
                type="button"
                onClick={onOpenPalette}
                className="inline-flex items-center gap-2 px-4 h-11 text-[13px] font-medium text-[#131316] dark:text-[#F5F5F7] bg-white dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/12 hover:border-[#131316]/24 dark:hover:border-white/24 rounded-[13px] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                <Search className="w-3.5 h-3.5 text-[#3A3A44] dark:text-[#9A9AA4]" />
                <span>{copy.ctaSearch}</span>
                <kbd className="luma-kbd">⌘K</kbd>
              </button>

              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => void handleInstallApp()}
                  className="inline-flex items-center gap-2 px-3.5 h-11 text-[12px] font-semibold text-[#4A6E16] dark:text-[#B8F25C] bg-[#B8F25C]/22 dark:bg-[#B8F25C]/12 border border-[#4A6E16]/25 dark:border-[#B8F25C]/30 hover:bg-[#B8F25C]/35 dark:hover:bg-[#B8F25C]/20 rounded-[13px] transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  {isIOS ? <Smartphone className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                  <span>{copy.heroOfflineChip}</span>
                </button>
              )}
            </div>

            {/* Quiet Category Anchor Bar inside Hero */}
            <div className="pt-3 border-t border-[#131316]/8 dark:border-white/8 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#3A3A44] dark:text-[#9A9AA4]">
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
        <div className="lg:col-span-6 rounded-[26px] border border-[#131316]/12 dark:border-white/10 bg-[#131316] dark:bg-[#161718] text-[#F5F5F7] p-5 sm:p-7 flex flex-col justify-between gap-4 relative overflow-hidden">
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
          <div className="relative flex flex-wrap items-center justify-between gap-2 py-2.5 border-y border-white/10 text-[11px] font-mono">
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
                  className={`w-full py-2.5 px-3 rounded-[12px] text-start flex items-center justify-between gap-3 transition-colors duration-150 group ${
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
          <div className="relative flex items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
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

      {/* INSTALLABLE OFFLINE PWA APP CALLOUT */}
      <section className="rounded-[24px] border border-[#4A6E16]/20 dark:border-[#B8F25C]/20 bg-gradient-to-br from-[#F5F5F7] via-[#F5F5F7] to-[#B8F25C]/15 dark:from-[#161718] dark:via-[#161718] dark:to-[#B8F25C]/8 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold text-[#4A6E16] dark:text-[#B8F25C]">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.pwaBadge}</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-[-0.025em] text-[#131316] dark:text-[#F5F5F7]">
            {copy.pwaTitle}
          </h2>
          <p className="text-xs sm:text-[13px] text-[#3A3A44] dark:text-[#9A9AA4] leading-relaxed">
            {copy.pwaDesc}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs font-medium text-[#131316] dark:text-[#D4D4D8]">
            {copy.pwaPoints.map((point) => (
              <span key={point} className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
                <span>{point}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="shrink-0">
          {isInstalled ? (
            <div className="inline-flex items-center gap-2 px-4 h-10.5 rounded-[12px] bg-[#B8F25C]/25 dark:bg-[#B8F25C]/15 border border-[#4A6E16]/30 dark:border-[#B8F25C]/30 text-xs font-semibold text-[#4A6E16] dark:text-[#B8F25C]">
              <Check className="w-4 h-4 shrink-0" />
              <span>{copy.pwaInstalled}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleInstallApp()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 h-11 text-xs font-semibold luma-btn-dark rounded-[13px] whitespace-nowrap"
            >
              {isIOS ? (
                <Smartphone className="w-4 h-4 text-[#B8F25C] dark:text-[#131316]" />
              ) : (
                <Download className="w-4 h-4 text-[#B8F25C] dark:text-[#131316]" />
              )}
              <span>{copy.pwaCta}</span>
            </button>
          )}
        </div>
      </section>

      {/* QUANTITATIVE PROOF STRIP */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#131316]/8 dark:border-white/8 rounded-[22px] bg-[#F5F5F7] dark:bg-[#161718] divide-y lg:divide-y-0 lg:divide-x divide-[#131316]/8 dark:divide-white/8 overflow-hidden">
        {copy.stats.map((stat) => (
          <div key={stat.label} className="p-5 sm:p-6 space-y-1">
            <div className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#131316] dark:text-[#F5F5F7] tabular-nums">
              {stat.value}
            </div>
            <div className="text-xs font-semibold text-[#4A6E16] dark:text-[#B8F25C]">
              {stat.label}
            </div>
            <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] leading-snug">
              {stat.detail}
            </p>
          </div>
        ))}
      </section>

      {/* ASYMMETRIC LUMA RING BENTO SHOWCASE */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Bento 1 (7 cols): Interactive Smart File Router */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            onSetDraggingFile(true);
          }}
          onDragLeave={() => onSetDraggingFile(false)}
          onDrop={(e) => {
            e.preventDefault();
            onSetDraggingFile(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) onRouteFile(dropped);
          }}
          className={`md:col-span-7 rounded-[24px] border p-6 sm:p-7 flex flex-col justify-between gap-5 transition-colors duration-150 ${
            isDraggingFile
              ? 'border-[#4A6E16] bg-[#B8F25C]/20 dark:border-[#B8F25C] dark:bg-[#B8F25C]/12'
              : 'border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718]'
          }`}
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#4A6E16] dark:text-[#B8F25C]">
              <span>01.</span>
              <span>PDF · DOCX · XLSX · MP4 · HEIC · JSON · SVG</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.03em] text-[#131316] dark:text-[#F5F5F7]">
              {copy.bentoRouterTitle}
            </h2>
            <p className="text-xs sm:text-[13px] text-[#3A3A44] dark:text-[#9A9AA4] leading-relaxed max-w-xl">
              {copy.bentoRouterDesc}
            </p>
          </div>

          <input
            ref={dropInputRef}
            type="file"
            className="sr-only"
            onChange={(e) => {
              const picked = e.target.files?.[0];
              if (picked) onRouteFile(picked);
              e.target.value = '';
            }}
          />

          {!routedFile ? (
            <div className="space-y-3">
              <div className="rounded-[16px] border border-dashed border-[#131316]/16 dark:border-white/14 bg-white dark:bg-[#0E0F0E] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#F5F5F7] dark:bg-[#1F211F] flex items-center justify-center shrink-0 text-[#4A6E16] dark:text-[#B8F25C]">
                    <Upload className="w-4 h-4" />
                  </div>
                  <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] leading-snug">
                    {copy.bentoDropPrompt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dropInputRef.current?.click()}
                  className="px-3.5 h-8.5 text-xs font-medium luma-btn-dark rounded-[10px] whitespace-nowrap shrink-0"
                >
                  {copy.bentoPickFile}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-[11px] text-[#3A3A44] dark:text-[#9A9AA4] me-1">
                  {copy.bentoFormatsLabel}
                </span>
                {(
                  [
                    { id: 'pdf-merge', path: '/merge-pdf', label: t('aliasMergePdf') },
                    { id: 'image-bg-remove', path: '/remove-background', label: t('aliasRemoveBg') },
                    { id: 'word-to-pdf', path: '/word-to-pdf', label: t('aliasWordToPdf') },
                    { id: 'video-trim', path: '/video-trim', label: getToolText(TOOLS.find((i) => i.id === 'video-trim')!, lang).shortTitle },
                    { id: 'qr-studio', path: '/qr-generator', label: t('aliasQrGen') },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onMouseEnter={() => preloadTool(preset.id)}
                    onFocus={() => preloadTool(preset.id)}
                    onClick={() => onOpenTool(preset.id, preset.path)}
                    className="px-2.5 h-7 rounded-[9px] bg-white dark:bg-[#0E0F0E] border border-[#131316]/8 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45 text-[11px] font-medium text-[#131316] dark:text-[#F5F5F7] transition-colors duration-150 whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-[16px] bg-white dark:bg-[#0E0F0E] border border-[#131316]/10 dark:border-white/12 p-4 space-y-3">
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
                  onClick={onResetRoutedFile}
                  className="text-[11px] font-medium text-[#3A3A44] hover:text-[#131316] dark:text-[#9A9AA4] dark:hover:text-[#F5F5F7] shrink-0"
                >
                  {copy.bentoReset}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {routedFile.matchedIds.slice(0, 5).map((mId) => {
                  const def = TOOLS.find((item) => item.id === mId);
                  if (!def) return null;
                  const MIcon = toolIcons[def.id];
                  return (
                    <button
                      key={def.id}
                      type="button"
                      onMouseEnter={() => preloadTool(def.id)}
                      onFocus={() => preloadTool(def.id)}
                      onClick={() =>
                        onOpenTool(def.id, undefined, routedFile.file ? [routedFile.file] : undefined)
                      }
                      className="px-3 h-8 rounded-[10px] border border-[#131316]/10 dark:border-white/10 bg-[#F5F5F7] dark:bg-[#161718] hover:border-[#4A6E16]/50 dark:hover:border-[#B8F25C]/50 inline-flex items-center gap-1.5 text-xs font-medium text-[#131316] dark:text-[#F5F5F7] transition-colors duration-150"
                    >
                      <MIcon className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
                      <span>{getToolText(def, lang).shortTitle}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#52525E]" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bento 2 (5 cols): Night Obsidian Local Architecture Block */}
        <div className="md:col-span-5 rounded-[24px] border border-[#131316]/12 dark:border-white/10 bg-[#131316] dark:bg-[#161718] text-[#F5F5F7] p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#B8F25C]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>02. {t('zeroBytes')}</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.03em] text-white">
              {copy.bentoArchTitle}
            </h2>
            <p className="text-xs sm:text-[13px] text-[#9A9AA4] leading-relaxed">
              {copy.bentoArchDesc}
            </p>
          </div>

          <div className="divide-y divide-white/10 border-t border-white/10 text-xs">
            {[
              { title: t('heroRow1Title'), status: t('heroRow1Status') },
              { title: t('heroRow2Title'), status: t('heroRow2Status') },
              { title: t('heroRow3Title'), status: t('heroRow3Status') },
            ].map((row) => (
              <div key={row.title} className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[#D4D4D8] truncate">{row.title}</span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#B8F25C] shrink-0">
                  <Check className="w-3 h-3" />
                  <span>{row.status}</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bento 3 (5 cols): Media, Video & Audio */}
        <div className="md:col-span-5 rounded-[24px] border border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#4A6E16] dark:text-[#B8F25C]">
              <Film className="w-3.5 h-3.5" />
              <span>03. {t('shortVideo')} · {t('shortImages')} · {t('shortAudio')}</span>
            </div>
            <h2 className="font-display text-xl font-bold tracking-[-0.03em] text-[#131316] dark:text-[#F5F5F7]">
              {copy.bentoMediaTitle}
            </h2>
            <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] leading-relaxed">
              {copy.bentoMediaDesc}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {MEDIA_SHORTCUTS.map((id) => {
              const def = TOOLS.find((item) => item.id === id);
              if (!def) return null;
              const Icon = toolIcons[def.id];
              const loc = getToolText(def, lang);
              return (
                <button
                  key={def.id}
                  type="button"
                  onMouseEnter={() => preloadTool(def.id)}
                  onFocus={() => preloadTool(def.id)}
                  onClick={() => onOpenTool(def.id)}
                  className="px-3 py-2.5 rounded-[14px] bg-white dark:bg-[#0E0F0E] border border-[#131316]/8 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45 text-start flex items-center gap-2 transition-colors duration-150 group"
                >
                  <Icon className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
                  <span className="text-xs font-medium text-[#131316] dark:text-[#F5F5F7] truncate group-hover:text-[#4A6E16] dark:group-hover:text-[#B8F25C]">
                    {loc.shortTitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bento 4 (7 cols): Documents, Business & Developer Tools */}
        <div className="md:col-span-7 rounded-[24px] border border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5 max-w-lg">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#4A6E16] dark:text-[#B8F25C]">
                <HardDrive className="w-3.5 h-3.5" />
                <span>04. {t('shortPdf')} · {t('shortOffice')} · {t('shortBusiness')} · {t('shortDev')}</span>
              </div>
              <h2 className="font-display text-xl font-bold tracking-[-0.03em] text-[#131316] dark:text-[#F5F5F7]">
                {copy.bentoDocsTitle}
              </h2>
              <p className="text-xs text-[#3A3A44] dark:text-[#9A9AA4] leading-relaxed">
                {copy.bentoDocsDesc}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['pdf', 'office', 'dev', 'security'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className="px-2.5 h-7 rounded-[9px] bg-white dark:bg-[#0E0F0E] border border-[#131316]/8 dark:border-white/10 hover:border-[#131316]/25 dark:hover:border-white/25 text-[11px] font-medium text-[#131316] dark:text-[#F5F5F7] transition-colors duration-150"
                >
                  {t(`short${cat.charAt(0).toUpperCase()}${cat.slice(1)}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {WORK_SHORTCUTS.map((id) => {
              const def = TOOLS.find((item) => item.id === id);
              if (!def) return null;
              const Icon = toolIcons[def.id];
              const loc = getToolText(def, lang);
              return (
                <button
                  key={def.id}
                  type="button"
                  onMouseEnter={() => preloadTool(def.id)}
                  onFocus={() => preloadTool(def.id)}
                  onClick={() => onOpenTool(def.id)}
                  className="p-3 rounded-[14px] bg-white dark:bg-[#0E0F0E] border border-[#131316]/8 dark:border-white/10 hover:border-[#4A6E16]/45 dark:hover:border-[#B8F25C]/45 text-start flex items-center justify-between gap-2 transition-colors duration-150 group"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#131316] dark:text-[#F5F5F7] truncate group-hover:text-[#4A6E16] dark:group-hover:text-[#B8F25C]">
                        {loc.shortTitle}
                      </p>
                      <p className="font-mono text-[10px] text-[#52525E] truncate">
                        {getToolFormats(def, lang)}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#52525E] group-hover:text-[#131316] dark:group-hover:text-[#B8F25C] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* FOUNDER SPOTLIGHT & SUGGEST TOOL / FEEDBACK SECTION */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 rounded-[24px] border border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#4A6E16] dark:text-[#B8F25C]">
              <span>05.</span>
              <span>{t('founderSectionKicker')}</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.03em] text-[#131316] dark:text-[#F5F5F7] text-balance">
              {t('founderSectionTitle')}
            </h2>
            <p className="text-xs sm:text-[13px] text-[#3A3A44] dark:text-[#9A9AA4] leading-relaxed max-w-xl">
              {t('founderSectionDesc')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onOpenFeedback('suggest')}
              className="inline-flex items-center gap-2 px-5 h-10.5 text-xs font-semibold luma-btn-dark rounded-[12px] whitespace-nowrap shrink-0"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[#B8F25C] dark:text-[#131316]" />
              <span>{t('suggestToolBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenFeedback('feedback')}
              className="inline-flex items-center gap-2 px-4 h-10.5 text-xs font-medium text-[#131316] dark:text-[#F5F5F7] bg-white dark:bg-[#1F211F] border border-[#131316]/10 dark:border-white/12 hover:border-[#131316]/24 dark:hover:border-white/24 rounded-[12px] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
              <span>{t('feedbackBtn')}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <FounderSpotlightCard />
        </div>
      </section>

      {/* CATALOG TRANSITION BANNER */}
      <section className="rounded-[22px] border border-[#131316]/8 dark:border-white/8 bg-[#F5F5F7] dark:bg-[#161718] px-5 py-4 sm:px-7 sm:py-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-white dark:bg-[#1F211F] border border-[#131316]/8 dark:border-white/10 flex items-center justify-center shrink-0 text-[#4A6E16] dark:text-[#B8F25C]">
            <LayoutGrid className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold tracking-[-0.02em] text-[#131316] dark:text-[#F5F5F7]">
              {copy.bandTitle}{' '}
              <span className="font-light text-[#3A3A44] dark:text-[#9A9AA4]">{copy.bandMuted}</span>
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onScrollToCatalog}
          className="px-4 h-9.5 text-xs font-semibold luma-btn-dark rounded-[11px] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <span>{copy.bandCta}</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[#B8F25C] dark:text-[#131316]" />
        </button>
      </section>

      <InstallGuideModal
        open={showInstallGuide}
        isIOS={isIOS}
        onClose={() => setShowInstallGuide(false)}
      />
    </div>
  );
};
