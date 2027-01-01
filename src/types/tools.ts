export type ToolCategory =
  | 'images'
  | 'video'
  | 'audio'
  | 'pdf'
  | 'office'
  | 'business'
  | 'text'
  | 'security'
  | 'dev'
  | 'design';

export type ToolId =
  | 'image-compress'
  | 'image-convert'
  | 'image-edit'
  | 'image-resize'
  | 'image-bg-remove'
  | 'image-blur'
  | 'image-collage'
  | 'image-annotate'
  | 'image-split'
  | 'svg-to-png'
  | 'screenshot-frame'
  | 'pixel-studio'
  | 'favicon-gen'
  | 'image-exif'
  | 'image-watermark'
  | 'image-palette'
  | 'pdf-merge'
  | 'pdf-split'
  | 'pdf-compress'
  | 'pdf-sign'
  | 'pdf-to-text'
  | 'images-to-pdf'
  | 'pdf-to-images'
  | 'pdf-organize'
  | 'pdf-watermark'
  | 'pdf-numbers'
  | 'text-to-pdf'
  | 'excel-viewer'
  | 'excel-convert'
  | 'excel-merge'
  | 'excel-split'
  | 'word-reader'
  | 'text-to-word'
  | 'word-to-pdf'
  | 'word-tables-to-excel'
  | 'word-template'
  | 'word-merge'
  | 'word-batch-replace'
  | 'office-diff'
  | 'invoice-gen'
  | 'finance-calc'
  | 'date-calc'
  | 'receipt-gen'
  | 'unit-economics'
  | 'json-studio'
  | 'csv-json'
  | 'config-convert'
  | 'sql-formatter'
  | 'mock-data'
  | 'regex-tester'
  | 'base64-url'
  | 'jwt-timestamp'
  | 'token-counter'
  | 'curl-converter'
  | 'http-seo-gen'
  | 'security-gen'
  | 'zip-studio'
  | 'file-crypto'
  | 'file-inspector'
  | 'cron-builder'
  | 'url-utm'
  | 'qr-studio'
  | 'qr-scanner'
  | 'barcode-gen'
  | 'color-wcag'
  | 'css-gradient'
  | 'css-effects'
  | 'text-diff'
  | 'text-slug'
  | 'text-typograf'
  | 'markdown-editor'
  | 'text-counter'
  | 'list-cleaner'
  | 'lorem-gen'
  | 'unit-converter'
  | 'heic-converter'
  | 'svg-minifier'
  | 'audio-studio'
  | 'audio-trim'
  | 'voice-recorder'
  | 'video-studio'
  | 'pdf-diff'
  | 'pdf-censor'
  | 'code-minifier'
  | 'resume-builder'
  | 'hash-checker'
  | 'ocr-studio'
  | 'id-photo'
  | 'gif-studio'
  | 'screen-recorder'
  | 'pdf-protect'
  | 'device-test'
  | 'subtitle-editor'
  | 'video-trim'
  | 'video-frames'
  | 'video-to-audio'
  | 'video-transform'
  | 'random-wheel'
  | 'focus-studio'
  | 'life-calculators'
  | 'pptx-viewer'
  | 'pdf-to-excel'
  | 'pdf-form-fill'
  | 'audio-convert'
  | 'image-to-svg'
  | 'ssh-key-gen'
  | 'og-previewer'
  | 'ebook-reader'
  | 'chart-maker'
  | 'batch-rename'
  | 'font-inspector';

import { TOOL_EXTRA_TRANSLATIONS, type ExtraLang } from './toolTranslations.ts';

export interface ToolLocalizedInfo {
  title: string;
  shortTitle: string;
  description: string;
  categoryLabel: string;
}

export interface ToolDefinition {
  id: ToolId;
  title: string;
  shortTitle: string;
  category: ToolCategory;
  categoryLabel: string;
  description: string;
  formats: string;
  keywords: string[];
  translations?: Record<string, ToolLocalizedInfo>;
}

const FORMAT_TRANSLATIONS: Record<string, Record<string, string>> = {
  '1:1 / 16:9 / Свободный': {
    en: '1:1 / 16:9 / Free',
    ja: '1:1 / 16:9 / フリー',
    ko: '1:1 / 16:9 / 자유',
    ar: '1:1 / 16:9 / حر',
    zh: '1:1 / 16:9 / 自由',
    fr: '1:1 / 16:9 / Libre',
  },
  'JPEG / PNG · Приватность': {
    en: 'JPEG / PNG · Privacy',
    ja: 'JPEG / PNG · プライバシー',
    ko: 'JPEG / PNG · 개인정보',
    ar: 'JPEG / PNG · خصوصية',
    zh: 'JPEG / PNG · 隐私保护',
    fr: 'JPEG / PNG · Confidentialité',
  },
  'PNG · Прозрачность': {
    en: 'PNG · Transparent',
    ja: 'PNG · 透過',
    ko: 'PNG · 투명 배경',
    ar: 'PNG · شفافية',
    zh: 'PNG · 透明背景',
    fr: 'PNG · Transparence',
  },
  'PNG · Приватность': {
    en: 'PNG · Privacy',
    ja: 'PNG · プライバシー',
    ko: 'PNG · 개인정보',
    ar: 'PNG · خصوصية',
    zh: 'PNG · 隐私打码',
    fr: 'PNG · Confidentialité',
  },
  'PNG · Лента / Сетка': {
    en: 'PNG · Strip / Grid',
    ja: 'PNG · 帯 / グリッド',
    ko: 'PNG · 세로줄 / 그리드',
    ar: 'PNG · شريط / شبكة',
    zh: 'PNG · 长图 / 网格',
    fr: 'PNG · Bande / Grille',
  },
  'PNG · Мокап': {
    en: 'PNG · Mockup',
    ja: 'PNG · モックアップ',
    ko: 'PNG · 목업',
    ar: 'PNG · إطار عرض',
    zh: 'PNG · 样机边框',
    fr: 'PNG · Maquette',
  },
  'PNG · Стрелки / Шаги': {
    en: 'PNG · Arrows / Steps',
    ja: 'PNG · 矢印 / 手順',
    ko: 'PNG · 화살표 / 단계',
    ar: 'PNG · أسهم / خطوات',
    zh: 'PNG · 箭头 / 步骤',
    fr: 'PNG · Flèches / Étapes',
  },
  'PDF · Без лимитов': {
    en: 'PDF · Unlimited',
    ja: 'PDF · 制限なし',
    ko: 'PDF · 무제한',
    ar: 'PDF · بلا حدود',
    zh: 'PDF · 无限制',
    fr: 'PDF · Sans limite',
  },
  'PDF · Редактор страниц': {
    en: 'PDF · Page Editor',
    ja: 'PDF · ページ編集',
    ko: 'PDF · 페이지 편집',
    ar: 'PDF · محرر الصفحات',
    zh: 'PDF · 页面管理',
    fr: 'PDF · Éditeur de pages',
  },
  'PDF · Защита': {
    en: 'PDF · Protection',
    ja: 'PDF · 保護',
    ko: 'PDF · 보호',
    ar: 'PDF · حماية',
    zh: 'PDF · 版权保护',
    fr: 'PDF · Protection',
  },
  'PDF · Сжатие': {
    en: 'PDF · Compress',
    ja: 'PDF · 圧縮',
    ko: 'PDF · 압축',
    ar: 'PDF · ضغط',
    zh: 'PDF · 压缩体积',
    fr: 'PDF · Compression',
  },
  'PDF · Подпись / Печать': {
    en: 'PDF · Sign / Stamp',
    ja: 'PDF · 署名 / 印鑑',
    ko: 'PDF · 서명 / 도장',
    ar: 'PDF · توقيع / ختم',
    zh: 'PDF · 签名 / 印章',
    fr: 'PDF · Signature / Tampon',
  },
  'XLSX / CSV · Дедупликация': {
    en: 'XLSX / CSV · Dedupe',
    ja: 'XLSX / CSV · 重複除去',
    ko: 'XLSX / CSV · 중복 제거',
    ar: 'XLSX / CSV · إزالة التكرار',
    zh: 'XLSX / CSV · 去重',
    fr: 'XLSX / CSV · Dédoublonnage',
  },
  'DOCX · {{Теги}}': {
    en: 'DOCX · {{Tags}}',
    ja: 'DOCX · {{変数}}',
    ko: 'DOCX · {{태그}}',
    ar: 'DOCX · {{وسوم}}',
    zh: 'DOCX · {{标签}}',
    fr: 'DOCX · {{Balises}}',
  },
  'PDF · Счёт / НДС': {
    en: 'PDF · Invoice / Tax',
    ja: 'PDF · 請求書 / 税',
    ko: 'PDF · 인보이스 / 세금',
    ar: 'PDF · فاتورة / ضريبة',
    zh: 'PDF · 账单 / 税率',
    fr: 'PDF · Facture / TVA',
  },
  'НДС / % / Маржа': {
    en: 'Tax / % / Margin',
    ja: '税率 / % / 粗利',
    ko: '세금 / % / 마진',
    ar: 'ضريبة / % / هامش',
    zh: '税率 / % / 利润率',
    fr: 'TVA / % / Marge',
  },
  'Даты / Будни / Пояса': {
    en: 'Dates / Workdays / TZ',
    ja: '日付 / 営業日 / 時差',
    ko: '날짜 / 영업일 / 시간대',
    ar: 'تواريخ / أيام عمل / وقت',
    zh: '日期 / 工作日 / 时区',
    fr: 'Dates / Ouvrés / Fuseaux',
  },
  'ZIP · Локально': {
    en: 'ZIP · Local',
    ja: 'ZIP · ローカル',
    ko: 'ZIP · 로컬',
    ar: 'ZIP · محلياً',
    zh: 'ZIP · 本地处理',
    fr: 'ZIP · Local',
  },
  'Cron · 5 полей': {
    en: 'Cron · 5 fields',
    ja: 'Cron · 5フィールド',
    ko: 'Cron · 5개 필드',
    ar: 'Cron · 5 حقول',
    zh: 'Cron · 5 字段',
    fr: 'Cron · 5 champs',
  },
  'PNG / Камера → Текст': {
    en: 'PNG / Camera → Text',
    ja: 'PNG / カメラ → テキスト',
    ko: 'PNG / 카메라 → 텍스트',
    ar: 'PNG / كاميرا → نص',
    zh: 'PNG / 摄像头 → 文本',
    fr: 'PNG / Caméra → Texte',
  },
  'Slug / Translit / Списки': {
    en: 'Slug / Translit / Lists',
    ja: 'Slug / 変換 / リスト',
    ko: 'Slug / 변환 / 목록',
    ar: 'Slug / تحويل / قوائم',
    zh: 'Slug / 转写 / 列表',
    fr: 'Slug / Translit / Listes',
  },
  'Типографика / Чистка': {
    en: 'Typography / Clean',
    ja: 'タイポ / 整形',
    ko: '타이포 / 텍스트 정리',
    ar: 'تنسيق / تنظيف',
    zh: '排版 / 文本清理',
    fr: 'Typographie / Nettoyage',
  },
  'px / rem / ГБ / °C': {
    en: 'px / rem / GB / °C',
    ja: 'px / rem / GB / °C',
    ko: 'px / rem / GB / °C',
    ar: 'px / rem / GB / °C',
    zh: 'px / rem / GB / °C',
    fr: 'px / rem / Go / °C',
  },
  'PNG / JPG → Текст': {
    en: 'PNG / JPG → Text',
    ja: 'PNG / JPG → テキスト',
    ko: 'PNG / JPG → 텍스트',
    ar: 'PNG / JPG → نص',
    zh: 'PNG / JPG → 文本',
    fr: 'PNG / JPG → Texte',
  },
  '3×4 / Паспорт / Виза': {
    en: '3×4 / Passport / Visa',
    ja: '3×4 / パスポート / ビザ',
    ko: '3×4 / 여권 / 비자',
    ar: '3×4 / جواز / تأشيرة',
    zh: '3×4 / 护照 / 签证',
    fr: '3×4 / Passeport / Visa',
  },
  'MP4 / Фото → GIF': {
    en: 'MP4 / Photos → GIF',
    ja: 'MP4 / 写真 → GIF',
    ko: 'MP4 / 사진 → GIF',
    ar: 'MP4 / صور → GIF',
    zh: 'MP4 / 图片 → GIF',
    fr: 'MP4 / Photos → GIF',
  },
  'WebM · Без лимитов': {
    en: 'WebM · Unlimited',
    ja: 'WebM · 制限なし',
    ko: 'WebM · 무제한',
    ar: 'WebM · بلا حدود',
    zh: 'WebM · 无限制',
    fr: 'WebM · Sans limite',
  },
  'PDF · Шифрование': {
    en: 'PDF · Encryption',
    ja: 'PDF · 暗号化',
    ko: 'PDF · 암호화',
    ar: 'PDF · تشفير',
    zh: 'PDF · 加密解密',
    fr: 'PDF · Chiffrement',
  },
  'Экран / Микро / Камера': {
    en: 'Screen / Mic / Cam',
    ja: '画面 / マイク / カメラ',
    ko: '화면 / 마이크 / 웹캠',
    ar: 'شاشة / مايك / كاميرا',
    zh: '屏幕 / 麦克风 / 相机',
    fr: 'Écran / Micro / Cam',
  },
  'Колесо / Числа / Списки': {
    en: 'Wheel / Numbers / Lists',
    ja: 'ルーレット / 乱数 / リスト',
    ko: '룰렛 / 난수 / 목록',
    ar: 'عجلة / أرقام / قوائم',
    zh: '转盘 / 随机数 / 列表',
    fr: 'Roue / Nombres / Listes',
  },
  'Pomodoro · Аудио': {
    en: 'Pomodoro · Audio',
    ja: 'ポモドーロ · 環境音',
    ko: '포모도로 · 사운드',
    ar: 'بومودورو · صوت',
    zh: '番茄钟 · 白噪音',
    fr: 'Pomodoro · Audio',
  },
  'Кредит / % / Часы': {
    en: 'Loan / % / World Clock',
    ja: 'ローン / % / 世界時計',
    ko: '대출 / % / 세계 시간',
    ar: 'قروض / % / ساعات',
    zh: '贷款 / 复利 / 时区',
    fr: 'Prêt / % / Fuseaux',
  },
  'MP4 / WebM / Без звука': {
    en: 'MP4 / WebM / Mute',
    ja: 'MP4 / WebM / 消音',
    ko: 'MP4 / WebM / 음소거',
    ar: 'MP4 / WebM / كتم',
    zh: 'MP4 / WebM / 静音',
    fr: 'MP4 / WebM / Muet',
  },
  'MP4 / WebM → WebM': {
    en: 'MP4 / WebM → WebM',
    ja: 'MP4 / WebM → WebM',
    ko: 'MP4 / WebM → WebM',
    ar: 'MP4 / WebM → WebM',
    zh: 'MP4 / WebM → WebM',
    fr: 'MP4 / WebM → WebM',
  },
  'PNG / JPEG / ZIP': {
    en: 'PNG / JPEG / ZIP',
    ja: 'PNG / JPEG / ZIP',
    ko: 'PNG / JPEG / ZIP',
    ar: 'PNG / JPEG / ZIP',
    zh: 'PNG / JPEG / ZIP',
    fr: 'PNG / JPEG / ZIP',
  },
  'MP4 / WebM → WAV': {
    en: 'MP4 / WebM → WAV',
    ja: 'MP4 / WebM → WAV',
    ko: 'MP4 / WebM → WAV',
    ar: 'MP4 / WebM → WAV',
    zh: 'MP4 / WebM → WAV',
    fr: 'MP4 / WebM → WAV',
  },
  '0.5×–2× · 90° / Flip': {
    en: '0.5×–2× · 90° / Flip',
    ja: '0.5×–2× · 90° / 反転',
    ko: '0.5×–2× · 90° / 반전',
    ar: '0.5×–2× · 90° / قلب',
    zh: '0.5×–2× · 90° / 翻转',
    fr: '0.5×–2× · 90° / Miroir',
  },
  'MP3 / WAV → WAV': {
    en: 'MP3 / WAV → WAV',
    ja: 'MP3 / WAV → WAV',
    ko: 'MP3 / WAV → WAV',
    ar: 'MP3 / WAV → WAV',
    zh: 'MP3 / WAV → WAV',
    fr: 'MP3 / WAV → WAV',
  },
  'Микрофон → WAV / WebM': {
    en: 'Mic → WAV / WebM',
    ja: 'マイク → WAV / WebM',
    ko: '마이크 → WAV / WebM',
    ar: 'مايك ← WAV / WebM',
    zh: '麦克风 → WAV / WebM',
    fr: 'Micro → WAV / WebM',
  },
  'Слова / Знаки / Время': {
    en: 'Words / Chars / Read',
    ja: '単語 / 文字数 / 読了',
    ko: '단어 / 글자 / 읽기 시간',
    ar: 'كلمات / حروف / قراءة',
    zh: '字数 / 字符 / 阅读时长',
    fr: 'Mots / Caract. / Lecture',
  },
  'Строки / Дубли / Sort': {
    en: 'Lines / Dedupe / Sort',
    ja: '行整理 / 重複削除 / ソート',
    ko: '줄 / 중복 제거 / 정렬',
    ar: 'أسطر / تكرار / فرز',
    zh: '行清理 / 去重 / 排序',
    fr: 'Lignes / Doublons / Tri',
  },
  'RU / Lorem / JSON': {
    en: 'RU / Lorem / JSON',
    ja: 'RU / Lorem / JSON',
    ko: 'RU / Lorem / JSON',
    ar: 'RU / Lorem / JSON',
    zh: 'RU / Lorem / JSON',
    fr: 'RU / Lorem / JSON',
  },
  'AES-256-GCM · Файлы': {
    en: 'AES-256-GCM · Files',
    ja: 'AES-256-GCM · ファイル',
    ko: 'AES-256-GCM · 파일',
    ar: 'AES-256-GCM · ملفات',
    zh: 'AES-256-GCM · 文件加密',
    fr: 'AES-256-GCM · Fichiers',
  },
  'Hex / Magic / SHA-256': {
    en: 'Hex / Magic / SHA-256',
    ja: 'Hex / Magic / SHA-256',
    ko: 'Hex / Magic / SHA-256',
    ar: 'Hex / Magic / SHA-256',
    zh: 'Hex / 魔数 / SHA-256',
    fr: 'Hex / Magic / SHA-256',
  },
  'CSS · Shadow / Glass': {
    en: 'CSS · Shadow / Glass',
    ja: 'CSS · シャドウ / ガラス',
    ko: 'CSS · 그림자 / 글래스',
    ar: 'CSS · ظلال / زجاج',
    zh: 'CSS · 阴影 / 毛玻璃',
    fr: 'CSS · Ombre / Verre',
  },
  'cURL → Fetch / Axios / Py': {
    en: 'cURL → Fetch / Axios / Py',
    ja: 'cURL → Fetch / Axios / Py',
    ko: 'cURL → Fetch / Axios / Py',
    ar: 'cURL → Fetch / Axios / Py',
    zh: 'cURL → Fetch / Axios / Py',
    fr: 'cURL → Fetch / Axios / Py',
  },
  'HTTP / UA / Robots / OG': {
    en: 'HTTP / UA / Robots / OG',
    ja: 'HTTP / UA / Robots / OG',
    ko: 'HTTP / UA / Robots / OG',
    ar: 'HTTP / UA / Robots / OG',
    zh: 'HTTP / UA / Robots / OG',
    fr: 'HTTP / UA / Robots / OG',
  },
  'PDF · Чек / Квитанция': {
    en: 'PDF · Sales Receipt',
    ja: 'PDF · 領収書 / レシート',
    ko: 'PDF · 영수증',
    ar: 'PDF · إيصال مبيعات',
    zh: 'PDF · 收据 / 凭证',
    fr: 'PDF · Reçu de caisse',
  },
  'PDF · Заполнение форм': {
    en: 'PDF · Form Filler',
    ja: 'PDF · フォーム入力',
    ko: 'PDF · 양식 작성',
    ar: 'PDF · تعبئة النماذج',
    zh: 'PDF · 表单填写',
    fr: 'PDF · Formulaire',
  },
  'MP3 / WAV / OGG / WebM': {
    en: 'MP3 / WAV / OGG / WebM',
    ja: 'MP3 / WAV / OGG / WebM',
    ko: 'MP3 / WAV / OGG / WebM',
    ar: 'MP3 / WAV / OGG / WebM',
    zh: 'MP3 / WAV / OGG / WebM',
    fr: 'MP3 / WAV / OGG / WebM',
  },
  'Ed25519 / ECDSA / RSA': {
    en: 'Ed25519 / ECDSA / RSA',
    ja: 'Ed25519 / ECDSA / RSA',
    ko: 'Ed25519 / ECDSA / RSA',
    ar: 'Ed25519 / ECDSA / RSA',
    zh: 'Ed25519 / ECDSA / RSA',
    fr: 'Ed25519 / ECDSA / RSA',
  },
  'ROI / Маржа / WB & Ozon': {
    en: 'ROI / Margin / Break-even',
    ja: 'ROI / 粗利 / 損益分岐点',
    ko: 'ROI / 마진 / 손익분기점',
    ar: 'ROI / هامش / نقطة التعادل',
    zh: 'ROI / 利润率 / 盈亏平衡',
    fr: 'ROI / Marge / Seuil',
  },
  'CSV → SVG / PNG': {
    en: 'CSV → SVG / PNG',
    ja: 'CSV → SVG / PNG',
    ko: 'CSV → SVG / PNG',
    ar: 'CSV → SVG / PNG',
    zh: 'CSV → SVG / PNG',
    fr: 'CSV → SVG / PNG',
  },
  'Файлы → ZIP (Шаблоны)': {
    en: 'Files → ZIP (Templates)',
    ja: 'ファイル → ZIP (一括)',
    ko: '파일 → ZIP (일괄)',
    ar: 'ملفات → ZIP (قوالب)',
    zh: '批量文件 → ZIP',
    fr: 'Fichiers → ZIP (Modèles)',
  },
  'EPUB / FB2 → TXT / PDF': {
    en: 'EPUB / FB2 → TXT / PDF',
    ja: 'EPUB / FB2 → TXT / PDF',
    ko: 'EPUB / FB2 → TXT / PDF',
    ar: 'EPUB / FB2 → TXT / PDF',
    zh: 'EPUB / FB2 → TXT / PDF',
    fr: 'EPUB / FB2 → TXT / PDF',
  },
  'TTF / OTF / WOFF2 → CSS': {
    en: 'TTF / OTF / WOFF2 → CSS',
    ja: 'TTF / OTF / WOFF2 → CSS',
    ko: 'TTF / OTF / WOFF2 → CSS',
    ar: 'TTF / OTF / WOFF2 → CSS',
    zh: 'TTF / OTF / WOFF2 → CSS',
    fr: 'TTF / OTF / WOFF2 → CSS',
  },
};

export const getToolFormats = (tool: ToolDefinition, lang: string): string => {
  if (lang === 'ru') return tool.formats;
  return FORMAT_TRANSLATIONS[tool.formats]?.[lang] || FORMAT_TRANSLATIONS[tool.formats]?.en || tool.formats;
};

export const getToolText = (tool: ToolDefinition, lang: string): ToolLocalizedInfo => {
  if (lang === 'ru') {
    return {
      title: tool.title,
      shortTitle: tool.shortTitle,
      description: tool.description,
      categoryLabel: tool.categoryLabel,
    };
  }
  const extra = TOOL_EXTRA_TRANSLATIONS[tool.id]?.[lang as ExtraLang];
  if (extra) {
    return extra;
  }
  if (tool.translations && tool.translations[lang]) {
    return tool.translations[lang];
  }
  if (tool.translations && tool.translations['en']) {
    return tool.translations['en'];
  }
  return {
    title: tool.title,
    shortTitle: tool.shortTitle,
    description: tool.description,
    categoryLabel: tool.categoryLabel,
  };
};

export const CATEGORY_LABELS: Record<'all' | ToolCategory, string> = {
  all: 'Все инструменты',
  images: 'Фото и изображения',
  video: 'Видео',
  audio: 'Аудио',
  pdf: 'PDF-документы',
  office: 'Word и Excel',
  business: 'Бизнес и финансы',
  text: 'Текст и списки',
  security: 'Файлы и безопасность',
  dev: 'Код и API',
  design: 'Дизайн и CSS',
};

export const TOOLS: ToolDefinition[] = [
  // Фото и изображения
  {
    id: 'image-compress',
    title: 'Сжатие изображений',
    shortTitle: 'Сжатие фото',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Уменьшение веса фото с контролем качества и пакетной выгрузкой в ZIP.',
    formats: 'PNG / JPEG / WebP',
    keywords: ['compress', 'optimize', 'image', 'photo', 'сжатие', 'оптимизация'],
    translations: {
      en: {
        title: 'Image Compression',
        shortTitle: 'Compress',
        description: 'Reduce photo size with quality control and batch export to ZIP.',
        categoryLabel: 'Photos',
      },
      ja: { title: '画像圧縮', shortTitle: '圧縮', description: '品質を維持しながら画像サイズを縮小し、ZIPで一括エクスポート。', categoryLabel: '写真' },
      ko: { title: '이미지 압축', shortTitle: '압축', description: '품질 제어를 통해 사진 용량을 줄이고 ZIP으로 일괄 내보내기합니다.', categoryLabel: '사진' },
      ar: { title: 'ضغط الصور', shortTitle: 'ضغط', description: 'تقليل حجم الصور مع التحكم في الجودة والتصدير المجمع في ZIP.', categoryLabel: 'الصور' },
      zh: { title: '图片压缩', shortTitle: '压缩', description: '通过质量控制减小照片大小，并批量导出为ZIP。', categoryLabel: '图片' },
      fr: { title: 'Compression d’image', shortTitle: 'Compresser', description: 'Réduisez la taille des photos avec contrôle de qualité et export ZIP.', categoryLabel: 'Photos' },
    },
  },
  {
    id: 'image-convert',
    title: 'Конвертер изображений',
    shortTitle: 'Конвертер фото',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Быстрый перевод между WebP, PNG и JPEG прямо на холсте браузера.',
    formats: 'WebP / PNG / JPEG',
    keywords: ['convert', 'webp', 'png', 'jpg', 'конвертер', 'формат'],
    translations: {
      en: {
        title: 'Image Converter',
        shortTitle: 'Converter',
        description: 'Quick conversion between WebP, PNG and JPEG right in your browser canvas.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'image-edit',
    title: 'Обрезка и цветокоррекция',
    shortTitle: 'Фоторедактор',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Кадрирование по пропорциям, поворот, отражение и базовые фильтры.',
    formats: '1:1 / 16:9 / Свободный',
    keywords: ['crop', 'rotate', 'filter', 'editor', 'обрезка', 'фильтры'],
    translations: {
      en: {
        title: 'Crop & Color Correction',
        shortTitle: 'Photo Editor',
        description: 'Aspect ratio cropping, rotation, mirroring, and basic filters.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'pixel-studio',
    title: 'Пикселизатор и 16×16 холст',
    shortTitle: 'Пиксель-арт',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Превратите фото в 8-битный пиксель-арт с палитрами или рисуйте спрайты.',
    formats: 'PNG / SVG · 8-bit',
    keywords: ['pixel', 'pixelate', '8bit', 'sprite', 'пиксель', 'спрайт'],
    translations: {
      en: {
        title: 'Pixelizer & 16×16 Canvas',
        shortTitle: 'Pixel Art',
        description: 'Turn photos into 8-bit pixel art with palettes or draw sprites.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'favicon-gen',
    title: 'Генератор Favicon и иконок',
    shortTitle: 'Favicon',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Нарезка иконок сайта и PWA от 16×16 до 512×512 с manifest в одном ZIP.',
    formats: 'PNG / WebManifest',
    keywords: ['favicon', 'icon', 'pwa', 'apple', 'иконки', 'логотип'],
    translations: {
      en: {
        title: 'Favicon & Icon Generator',
        shortTitle: 'Favicon',
        description: 'Generate website and PWA icons from 16x16 to 512x512 with manifest in a ZIP.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'image-exif',
    title: 'Очистка EXIF-метаданных',
    shortTitle: 'Удалить EXIF',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Удаляет GPS-координаты, модель камеры и скрытые теги перед публикацией.',
    formats: 'JPEG / PNG · Приватность',
    keywords: ['exif', 'gps', 'metadata', 'privacy', 'метаданные', 'очистка'],
    translations: {
      en: {
        title: 'EXIF Metadata Remover',
        shortTitle: 'Remove EXIF',
        description: 'Remove GPS coordinates, camera model, and hidden tags before sharing.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'image-watermark',
    title: 'Водяной знак на фото',
    shortTitle: 'Штамп на фото',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Добавьте текстовую подпись в угол, по центру или диагональной сеткой.',
    formats: 'PNG / JPEG / WebP',
    keywords: ['watermark', 'copyright', 'stamp', 'водяной', 'подпись', 'фото'],
    translations: {
      en: {
        title: 'Photo Watermark',
        shortTitle: 'Watermark',
        description: 'Add text signature to the corner, center or diagonal grid.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'image-palette',
    title: 'Палитра цветов из фото',
    shortTitle: 'Палитра фото',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Выделите доминирующие оттенки с любого изображения и скопируйте CSS-переменные.',
    formats: 'HEX / RGB / CSS',
    keywords: ['palette', 'colors', 'extract', 'палитра', 'цвета', 'оттенки'],
    translations: {
      en: {
        title: 'Image Color Palette',
        shortTitle: 'Palette',
        description: 'Extract dominant shades from any image and copy CSS variables.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'image-resize',
    title: 'Пакетный ресайз и пресеты',
    shortTitle: 'Ресайз фото',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Изменение размера серии фото под WB, Ozon, Stories и нужные пиксели с выгрузкой в ZIP.',
    formats: 'PNG / JPEG / ZIP',
    keywords: ['resize', 'wb', 'ozon', 'stories', 'ресайз', 'размер', 'пакетный'],
    translations: {
      en: {
        title: 'Batch Image Resizer',
        shortTitle: 'Resize',
        description: 'Resize multiple photos for marketplaces and social media with ZIP export.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'image-bg-remove',
    title: 'Удаление фона (AI + Контур)',
    shortTitle: 'Убрать фон',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Локальный AI вырезает сложный фон на фото без отправки на сервер. Плюс режим заливки для подписей и кисть доработки.',
    formats: 'AI · PNG · Alpha',
    keywords: ['background', 'remove', 'ai', 'transparent', 'cutout', 'signature', 'фон', 'удалить фон', 'подпись', 'печать'],
    translations: {
      en: {
        title: 'Background Remover (AI)',
        shortTitle: 'Remove BG',
        description: 'Local in-browser AI cuts out photos with zero uploads, plus flood fill for stamps, defringe, and touch-up brush.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'image-blur',
    title: 'Размытие и цензура области',
    shortTitle: 'Цензура фото',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Скройте лица, номера карт и телефоны на скриншотах пикселями, размытием или блоком.',
    formats: 'PNG · Приватность',
    keywords: ['blur', 'censor', 'pixelate', 'hide', 'размытие', 'замазать', 'цензура'],
    translations: {
      en: {
        title: 'Blur & Censor Area',
        shortTitle: 'Censor',
        description: 'Hide faces, card numbers and sensitive data on screenshots with pixels or blur.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'image-collage',
    title: 'Склейка фото и коллажи',
    shortTitle: 'Склейка фото',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Соедините скриншоты в длинную ленту, горизонтальную полосу или сетку 2×2 / 3×3.',
    formats: 'PNG · Лента / Сетка',
    keywords: ['collage', 'stitch', 'screenshot', 'grid', 'склейка', 'коллаж', 'лента'],
    translations: {
      en: {
        title: 'Image Collage & Stitcher',
        shortTitle: 'Collage',
        description: 'Stitch screenshots into a long vertical strip, horizontal bar, or 2x2/3x3 grid.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'svg-to-png',
    title: 'Конвертер SVG → PNG / WebP',
    shortTitle: 'SVG → PNG',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Растеризация SVG-файлов и кода в чёткий PNG или WebP в масштабе от 1× до 8×.',
    formats: 'SVG → PNG / WebP',
    keywords: ['svg', 'png', 'webp', 'vector', 'вектор', 'конвертер'],
    translations: {
      en: {
        title: 'SVG to PNG / WebP Converter',
        shortTitle: 'SVG → PNG',
        description: 'Rasterize SVG files and code into crisp PNG or WebP images from 1x to 8x scale.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'screenshot-frame',
    title: 'Оформление скриншотов',
    shortTitle: 'Рамка скрина',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Добавьте фон, отступы, скругление, тень и заголовок окна для презентаций и статей.',
    formats: 'PNG · Мокап',
    keywords: ['screenshot', 'mockup', 'frame', 'shadow', 'скриншот', 'рамка', 'подложка'],
    translations: {
      en: {
        title: 'Screenshot Framer',
        shortTitle: 'Frame',
        description: 'Add background, padding, rounded corners, shadow and window header for presentations.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'image-annotate',
    title: 'Стрелки и заметки на скриншотах',
    shortTitle: 'Аннотации',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Рисуйте стрелки, рамки, номера шагов и текстовые подсказки поверх фото и скриншотов.',
    formats: 'PNG · Стрелки / Шаги',
    keywords: ['annotate', 'arrow', 'screenshot', 'draw', 'стрелки', 'скриншот', 'заметки'],
    translations: {
      en: {
        title: 'Screenshot Annotator',
        shortTitle: 'Annotate',
        description: 'Draw arrows, boxes, step numbers and text tooltips over photos and screenshots.',
        categoryLabel: 'Photos',
      },
    },
  },
  {
    id: 'image-split',
    title: 'Нарезка фото на сетку и карусель',
    shortTitle: 'Нарезка фото',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Разрежьте панораму на слайды для карусели 1×3 / 1×5 или квадратную сетку 3×3 в ZIP.',
    formats: 'PNG / JPEG / ZIP',
    keywords: ['split', 'grid', 'carousel', 'slice', 'нарезка', 'карусель', 'сетка'],
    translations: {
      en: {
        title: 'Image Splitter & Carousel',
        shortTitle: 'Split Image',
        description: 'Slice panoramas into carousel slides or 3x3 grids exported to ZIP.',
        categoryLabel: 'Photos',
      },
    },
  },

  // PDF-документы
  {
    id: 'pdf-merge',
    title: 'Объединить PDF',
    shortTitle: 'Склейка PDF',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Соберите несколько PDF-документов в один файл в нужном порядке.',
    formats: 'PDF · Без лимитов',
    keywords: ['merge', 'pdf', 'combine', 'объединить', 'склеить'],
    translations: {
      en: {
        title: 'Merge PDF',
        shortTitle: 'Merge PDF',
        description: 'Combine multiple PDF documents into a single file in your desired order.',
        categoryLabel: 'PDF',
      },
    },
  },
  {
    id: 'pdf-split',
    title: 'Разделить PDF',
    shortTitle: 'Разделение PDF',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Извлеките нужные диапазоны страниц или разберите документ постранично.',
    formats: 'PDF / ZIP',
    keywords: ['split', 'extract', 'pdf', 'pages', 'разделить', 'страницы'],
    translations: {
      en: {
        title: 'Split PDF',
        shortTitle: 'Split PDF',
        description: 'Extract page ranges or separate documents page by page.',
        categoryLabel: 'PDF',
      },
    },
  },
  {
    id: 'images-to-pdf',
    title: 'Фото в PDF',
    shortTitle: 'Фото в PDF',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Превратите серию фотографий и сканов в аккуратный многостраничный PDF.',
    formats: 'JPG / PNG → PDF',
    keywords: ['images', 'pdf', 'scan', 'a4', 'фото', 'сканы'],
    translations: {
      en: {
        title: 'Images to PDF',
        shortTitle: 'Images to PDF',
        description: 'Turn a series of photos and scans into a neat multi-page PDF.',
        categoryLabel: 'PDF',
      },
    },
  },
  {
    id: 'pdf-to-images',
    title: 'PDF в картинки (PNG / JPEG)',
    shortTitle: 'PDF → Картинки',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Экспорт каждой страницы PDF-документа в отдельные изображения с выгрузкой в ZIP.',
    formats: 'PDF → PNG / JPEG',
    keywords: ['pdf', 'png', 'jpg', 'render', 'страницы', 'картинки', 'экспорт'],
    translations: {
      en: {
        title: 'PDF to Images',
        shortTitle: 'PDF to Images',
        description: 'Export each page of a PDF document into separate images with ZIP download.',
        categoryLabel: 'PDF',
      },
    },
  },
  {
    id: 'pdf-organize',
    title: 'Поворот и порядок страниц PDF',
    shortTitle: 'Страницы PDF',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Поворачивайте, меняйте местами и удаляйте отдельные страницы в PDF.',
    formats: 'PDF · Редактор страниц',
    keywords: ['rotate', 'reorder', 'delete', 'pdf', 'поворот', 'удалить'],
    translations: {
      en: {
        title: 'Organize PDF Pages',
        shortTitle: 'PDF Pages',
        description: 'Rotate, reorder, and delete individual pages in a PDF document.',
        categoryLabel: 'PDF',
      },
    },
  },
  {
    id: 'pdf-watermark',
    title: 'Водяной знак и метаданные PDF',
    shortTitle: 'Штамп PDF',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Нанесите водяной знак на все страницы и отредактируйте автора или заголовок.',
    formats: 'PDF · Защита',
    keywords: ['watermark', 'metadata', 'author', 'pdf', 'водяной', 'штамп'],
    translations: {
      en: {
        title: 'PDF Watermark & Metadata',
        shortTitle: 'PDF Watermark',
        description: 'Apply watermark to all pages and edit author or title metadata.',
        categoryLabel: 'PDF',
      },
    },
  },
  {
    id: 'pdf-numbers',
    title: 'Нумерация страниц PDF',
    shortTitle: 'Номера PDF',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Расставьте номера страниц вверху или внизу документа с выбором формата.',
    formats: 'PDF · 1 / N',
    keywords: ['numbers', 'pagination', 'pdf', 'нумерация', 'страницы'],
    translations: {
      en: {
        title: 'PDF Page Numbers',
        shortTitle: 'Page Numbers',
        description: 'Add page numbers to the top or bottom of document pages.',
        categoryLabel: 'PDF',
      },
    },
  },
  {
    id: 'text-to-pdf',
    title: 'Текст и заметки в PDF',
    shortTitle: 'Текст в PDF',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Превратите любой текст на русском или английском в многостраничный PDF.',
    formats: 'TXT → PDF · A4 / Letter',
    keywords: ['text', 'pdf', 'document', 'note', 'текст', 'документ'],
    translations: {
      en: {
        title: 'Text to PDF',
        shortTitle: 'Text to PDF',
        description: 'Turn any text content into a clean multi-page PDF document.',
        categoryLabel: 'PDF',
      },
    },
  },
  {
    id: 'pdf-compress',
    title: 'Сжатие PDF',
    shortTitle: 'Сжатие PDF',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Уменьшите вес тяжёлых сканов и презентаций с выбором качества под лимиты почты и порталов.',
    formats: 'PDF · Сжатие',
    keywords: ['compress', 'pdf', 'size', 'reduce', 'сжатие', 'уменьшить', 'размер'],
    translations: {
      en: {
        title: 'Compress PDF',
        shortTitle: 'Compress PDF',
        description: 'Reduce the file size of heavy scans and presentations for email and portal limits.',
        categoryLabel: 'PDF',
      },
    },
  },
  {
    id: 'pdf-sign',
    title: 'Подпись и печать на PDF',
    shortTitle: 'Подпись PDF',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Нарисуйте подпись или загрузите PNG-печать и разместите прямо на страницах документа.',
    formats: 'PDF · Подпись / Печать',
    keywords: ['sign', 'signature', 'stamp', 'pdf', 'подпись', 'печать', 'договор'],
    translations: {
      en: {
        title: 'Sign & Stamp PDF',
        shortTitle: 'Sign PDF',
        description: 'Draw a signature or upload a PNG stamp and place it directly on document pages.',
        categoryLabel: 'PDF',
      },
    },
  },
  {
    id: 'pdf-to-text',
    title: 'PDF в Word (DOCX) и текст',
    shortTitle: 'PDF → Word / TXT',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Конвертируйте PDF в редактируемый Word (.docx) или TXT постранично без отправки на сервер.',
    formats: 'PDF → DOCX / TXT',
    keywords: ['pdf to word', 'pdf в word', 'docx', 'extract', 'text', 'pdf', 'word', 'извлечь', 'текст', 'конвертер'],
    translations: {
      en: {
        title: 'PDF to Word (DOCX) & Text',
        shortTitle: 'PDF → Word',
        description: 'Convert PDF to editable Word (.docx) or extract text page by page right in your browser.',
        categoryLabel: 'PDF',
      },
    },
  },

  // Word и Excel
  {
    id: 'excel-viewer',
    title: 'Просмотр и редактор Excel',
    shortTitle: 'Редактор Excel',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Открывайте .xlsx/.xls/.csv по листам, редактируйте ячейки, ищите и считайте суммы.',
    formats: 'XLSX / XLS / CSV',
    keywords: ['excel', 'xlsx', 'xls', 'csv', 'table', 'таблица', 'редактор', 'ексель'],
    translations: {
      en: {
        title: 'Excel Viewer & Editor',
        shortTitle: 'Excel Editor',
        description: 'Open .xlsx/.xls/.csv sheets, edit cells, search and calculate sums.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'excel-convert',
    title: 'Конвертер Excel ↔ JSON / CSV / MD',
    shortTitle: 'Excel Конвертер',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Двусторонний перевод книг Excel в JSON, CSV и Markdown-таблицы или обратно.',
    formats: 'XLSX ↔ JSON / CSV',
    keywords: ['excel', 'json', 'csv', 'markdown', 'конвертер', 'ексель'],
    translations: {
      en: {
        title: 'Excel Converter (JSON/CSV)',
        shortTitle: 'Excel Converter',
        description: 'Two-way conversion between Excel workbooks and JSON, CSV or Markdown tables.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'excel-merge',
    title: 'Склейка и очистка Excel',
    shortTitle: 'Склейка Excel',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Объедините несколько таблиц на разные листы или в одну с удалением дублей.',
    formats: 'XLSX / CSV · Дедупликация',
    keywords: ['excel', 'merge', 'dedupe', 'склейка', 'дубликаты', 'таблицы'],
    translations: {
      en: {
        title: 'Excel Merge & Deduplicate',
        shortTitle: 'Merge Excel',
        description: 'Combine multiple tables into sheets or single file with duplicate removal.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'word-reader',
    title: 'Просмотр Word (.docx) и медиа',
    shortTitle: 'Чтение Word',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Откройте .docx с таблицами, статистикой слов, извлечением фото и экспортом в MD.',
    formats: 'DOCX → TXT / MD / ZIP',
    keywords: ['word', 'docx', 'reader', 'images', 'ворд', 'документ', 'извлечь'],
    translations: {
      en: {
        title: 'Word (.docx) Reader & Media',
        shortTitle: 'Read Word',
        description: 'Open .docx files with tables, word count stats, image extraction, and MD export.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'text-to-word',
    title: 'Текст и Markdown в Word (.docx)',
    shortTitle: 'Создать Word',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Соберите отформатированный документ .docx с заголовками, списками и таблицами.',
    formats: 'TXT / MD → DOCX',
    keywords: ['word', 'docx', 'create', 'markdown', 'ворд', 'создать'],
    translations: {
      en: {
        title: 'Text / Markdown to Word',
        shortTitle: 'Create Word',
        description: 'Build formatted .docx documents with headings, lists, and tables.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'word-to-pdf',
    title: 'Конвертер Word (.docx) в PDF',
    shortTitle: 'Word → PDF',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Превратите файл Word в аккуратный многостраничный PDF с поддержкой кириллицы.',
    formats: 'DOCX → PDF · A4 / Letter',
    keywords: ['word', 'docx', 'pdf', 'convert', 'ворд', 'пдф'],
    translations: {
      en: {
        title: 'Word to PDF Converter',
        shortTitle: 'Word to PDF',
        description: 'Turn Word documents into clean multi-page PDF files.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'word-tables-to-excel',
    title: 'Таблицы из Word в Excel',
    shortTitle: 'Word → Excel',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Извлеките все таблицы из документа Word (.docx) на отдельные листы книги Excel.',
    formats: 'DOCX → XLSX',
    keywords: ['word', 'excel', 'tables', 'docx', 'xlsx', 'таблицы', 'извлечь'],
    translations: {
      en: {
        title: 'Word Tables to Excel',
        shortTitle: 'Word to Excel',
        description: 'Extract all tables from a Word (.docx) document into separate Excel sheets.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'word-template',
    title: 'Заполнение Word по шаблону',
    shortTitle: 'Шаблон Word',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Подставьте данные в переменные {{Поле}} внутри .docx с сохранением оформления.',
    formats: 'DOCX · {{Теги}}',
    keywords: ['word', 'template', 'docx', 'merge', 'шаблон', 'договор', 'переменные'],
    translations: {
      en: {
        title: 'Word Template Filler',
        shortTitle: 'Word Template',
        description: 'Populate data into {{Field}} variables inside .docx while preserving styling.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'word-merge',
    title: 'Объединение Word (.docx)',
    shortTitle: 'Склейка Word',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Соберите несколько документов Word в один файл в нужном порядке с разрывами страниц.',
    formats: 'DOCX + DOCX → DOCX',
    keywords: ['word', 'merge', 'docx', 'combine', 'склейка', 'объединить', 'ворд'],
    translations: {
      en: {
        title: 'Merge Word Documents',
        shortTitle: 'Merge Word',
        description: 'Combine multiple Word documents into a single file with page breaks.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'office-diff',
    title: 'Сравнение Excel и Word',
    shortTitle: 'Сравнение Office',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Поиск отличий по ячейкам между таблицами Excel и построчное сравнение версий Word.',
    formats: 'XLSX / DOCX · Diff',
    keywords: ['diff', 'compare', 'excel', 'word', 'сравнение', 'отличия', 'версии'],
    translations: {
      en: {
        title: 'Office Diff & Compare',
        shortTitle: 'Office Diff',
        description: 'Find cell differences between Excel tables and line-by-line Word version comparisons.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'excel-split',
    title: 'Разделение и очистка Excel',
    shortTitle: 'Разбить Excel',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Разбейте таблицу по столбцу на листы или файлы, удалите пустые строки и транспонируйте.',
    formats: 'XLSX / CSV / ZIP',
    keywords: ['excel', 'split', 'clean', 'transpose', 'разбить', 'очистка', 'транспонировать'],
    translations: {
      en: {
        title: 'Excel Split & Clean',
        shortTitle: 'Split Excel',
        description: 'Split tables by column, remove empty rows, and transpose data.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'word-batch-replace',
    title: 'Массовая замена текста в Word',
    shortTitle: 'Замена в Word',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Загрузите пачку .docx договоров и замените реквизиты, даты или ФИО во всех файлах сразу.',
    formats: 'DOCX × N → ZIP',
    keywords: ['word', 'batch', 'replace', 'docx', 'массовая', 'замена', 'реквизиты'],
    translations: {
      en: {
        title: 'Word Batch Text Replace',
        shortTitle: 'Word Replace',
        description: 'Bulk replace text, dates, or details across multiple .docx files at once.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'invoice-gen',
    title: 'Конструктор счёта на оплату (PDF)',
    shortTitle: 'Счёт на оплату',
    category: 'business',
    categoryLabel: 'Бизнес и финансы',
    description: 'Соберите счёт с реквизитами, НДС, суммой прописью и печатью с выгрузкой в PDF.',
    formats: 'PDF · Счёт / НДС',
    keywords: ['invoice', 'pdf', 'bill', 'vat', 'счёт', 'оплата', 'ндс', 'реквизиты'],
    translations: {
      en: {
        title: 'Invoice Generator (PDF)',
        shortTitle: 'Invoice Generator',
        description: 'Create professional invoices with tax details, amount in words, and stamp export to PDF.',
        categoryLabel: 'Business',
      },
    },
  },
  {
    id: 'finance-calc',
    title: 'Калькулятор НДС, процентов и маржи',
    shortTitle: 'НДС и проценты',
    category: 'business',
    categoryLabel: 'Бизнес и финансы',
    description: 'Выделение и начисление НДС (5–22%), сумма прописью, расчёт скидок, наценки и маржи.',
    formats: 'НДС / % / Маржа',
    keywords: ['vat', 'nds', 'percent', 'margin', 'ндс', 'проценты', 'маржа', 'наценка'],
    translations: {
      en: {
        title: 'VAT, Percent & Margin Calculator',
        shortTitle: 'Finance Calc',
        description: 'Calculate VAT, discounts, markup, and profit margins with currency formatting.',
        categoryLabel: 'Business',
      },
    },
  },
  {
    id: 'date-calc',
    title: 'Калькулятор дат и рабочих дней',
    shortTitle: 'Калькулятор дат',
    category: 'business',
    categoryLabel: 'Бизнес и финансы',
    description: 'Подсчёт календарных и рабочих дней между датами, сдвиг сроков и часовые пояса.',
    formats: 'Даты / Будни / Пояса',
    keywords: ['date', 'days', 'workdays', 'timezone', 'даты', 'рабочие', 'дни', 'пояса'],
    translations: {
      en: {
        title: 'Date & Workday Calculator',
        shortTitle: 'Date Calc',
        description: 'Count calendar and workdays between dates, shift deadlines, and compare timezones.',
        categoryLabel: 'Business',
      },
    },
  },

  // Код и данные
  {
    id: 'json-studio',
    title: 'JSON и TypeScript',
    shortTitle: 'JSON Студия',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Форматирование, проверка синтаксиса, сортировка ключей и генерация TS-типов.',
    formats: 'JSON / TypeScript',
    keywords: ['json', 'typescript', 'format', 'validate', 'форматтер'],
    translations: {
      en: {
        title: 'JSON & TypeScript Studio',
        shortTitle: 'JSON Studio',
        description: 'Formatting, syntax validation, key sorting, and TypeScript interface generation.',
        categoryLabel: 'Code',
      },
    },
  },
  {
    id: 'csv-json',
    title: 'CSV ↔ JSON Студия',
    shortTitle: 'CSV ↔ JSON',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Двусторонняя конвертация таблиц CSV/TSV и JSON-массивов с табличным видом.',
    formats: 'CSV / TSV / JSON',
    keywords: ['csv', 'tsv', 'json', 'table', 'excel', 'таблица'],
    translations: {
      en: {
        title: 'CSV ↔ JSON Studio',
        shortTitle: 'CSV ↔ JSON',
        description: 'Two-way conversion between CSV/TSV tables and JSON arrays with table view.',
        categoryLabel: 'Code',
      },
    },
  },
  {
    id: 'regex-tester',
    title: 'Regex Тестер',
    shortTitle: 'Regex Тестер',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Проверка регулярных выражений с подсветкой совпадений и готовыми шаблонами.',
    formats: 'RegExp · JS',
    keywords: ['regex', 'regexp', 'match', 'регулярные', 'выражения'],
    translations: {
      en: {
        title: 'Regex Tester',
        shortTitle: 'Regex Tester',
        description: 'Test regular expressions with highlight matches and preset templates.',
        categoryLabel: 'Code',
      },
    },
  },
  {
    id: 'base64-url',
    title: 'Base64 и URL Кодер',
    shortTitle: 'Base64 / URL',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Кодирование и декодирование текста, URL-параметров и файлов в Data URI.',
    formats: 'UTF-8 / Data URI',
    keywords: ['base64', 'url', 'encode', 'decode', 'кодирование'],
    translations: {
      en: {
        title: 'Base64 & URL Encoder',
        shortTitle: 'Base64 / URL',
        description: 'Encode and decode text, URL parameters, and files into Data URIs.',
        categoryLabel: 'Code',
      },
    },
  },
  {
    id: 'jwt-timestamp',
    title: 'JWT Декодер и Unix Время',
    shortTitle: 'JWT / Unix',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Локальный разбор JWT-токенов (Header/Payload) и конвертер Unix Timestamp.',
    formats: 'JWT / Epoch / ISO',
    keywords: ['jwt', 'token', 'unix', 'timestamp', 'epoch', 'время'],
    translations: {
      en: {
        title: 'JWT Decoder & Unix Time',
        shortTitle: 'JWT / Unix',
        description: 'Local inspection of JWT tokens and Unix Epoch timestamp converter.',
        categoryLabel: 'Code',
      },
    },
  },
  {
    id: 'token-counter',
    title: 'Счётчик AI-токенов',
    shortTitle: 'AI-токены',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Оценка количества токенов для LLM-промптов с учётом кириллицы и очисткой пробелов.',
    formats: 'GPT / Gemini / Claude',
    keywords: ['token', 'ai', 'llm', 'prompt', 'токены', 'промпт'],
    translations: {
      en: {
        title: 'AI Token Counter',
        shortTitle: 'Token Counter',
        description: 'Estimate token count for LLM prompts with character and word statistics.',
        categoryLabel: 'Code',
      },
    },
  },
  {
    id: 'security-gen',
    title: 'Пароли, UUID и хеши',
    shortTitle: 'Ключи и хеши',
    category: 'security',
    categoryLabel: 'Файлы и безопасность',
    description: 'Криптостойкие пароли, пакетная генерация UUID v4 и расчёт SHA-256 / SHA-512.',
    formats: 'Web Crypto API',
    keywords: ['password', 'uuid', 'sha256', 'hash', 'пароль', 'хеш'],
    translations: {
      en: {
        title: 'Passwords, UUID & Hashes',
        shortTitle: 'Keys & Hashes',
        description: 'Secure passwords, batch UUID v4 generation, and SHA-256 / SHA-512 hashing.',
        categoryLabel: 'Security',
      },
    },
  },
  {
    id: 'zip-studio',
    title: 'ZIP-архиватор и распаковщик',
    shortTitle: 'ZIP Архив',
    category: 'security',
    categoryLabel: 'Файлы и безопасность',
    description: 'Упаковка любых файлов в ZIP-архив или просмотр и извлечение файлов из архива.',
    formats: 'ZIP · Локально',
    keywords: ['zip', 'archive', 'unzip', 'extract', 'архив', 'распаковать'],
    translations: {
      en: {
        title: 'ZIP Archive Studio',
        shortTitle: 'ZIP Studio',
        description: 'Pack files into a ZIP archive or inspect and extract archives locally.',
        categoryLabel: 'Security',
      },
    },
  },
  {
    id: 'cron-builder',
    title: 'Cron-конструктор и расписание',
    shortTitle: 'Cron Тестер',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Разбор Cron-выражений на русском языке и расчёт 5 ближайших запусков.',
    formats: 'Cron · 5 полей',
    keywords: ['cron', 'schedule', 'timer', 'расписание', 'крон'],
    translations: {
      en: {
        title: 'Cron Builder & Schedule',
        shortTitle: 'Cron Builder',
        description: 'Parse Cron expressions and calculate the next 5 upcoming executions.',
        categoryLabel: 'Code',
      },
    },
  },
  {
    id: 'url-utm',
    title: 'Разбор URL и UTM-метки',
    shortTitle: 'URL и UTM',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Двусторонний редактор query-параметров и быстрый конструктор UTM-ссылок.',
    formats: 'URL / Query / UTM',
    keywords: ['url', 'utm', 'query', 'link', 'ссылка', 'метки'],
    translations: {
      en: {
        title: 'URL Parser & UTM Builder',
        shortTitle: 'URL & UTM',
        description: 'Query parameter editor and fast UTM campaign link builder.',
        categoryLabel: 'Code',
      },
    },
  },
  {
    id: 'config-convert',
    title: 'Конвертер YAML ↔ JSON ↔ XML',
    shortTitle: 'YAML / XML',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Взаимный перевод конфигураций YAML, JSON и XML с проверкой синтаксиса и отступами.',
    formats: 'YAML ↔ JSON ↔ XML',
    keywords: ['yaml', 'json', 'xml', 'config', 'docker', 'конвертер', 'конфиг'],
    translations: {
      en: {
        title: 'Config Converter (YAML/JSON/XML)',
        shortTitle: 'Config Converter',
        description: 'Convert between YAML, JSON and XML configuration formats with validation.',
        categoryLabel: 'Code',
      },
    },
  },
  {
    id: 'sql-formatter',
    title: 'SQL-форматтер и минификатор',
    shortTitle: 'SQL Форматтер',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Красивое форматирование запросов PostgreSQL, MySQL, SQLite, T-SQL и сжатие в 1 строку.',
    formats: 'SQL · PG / MySQL',
    keywords: ['sql', 'format', 'postgres', 'mysql', 'форматтер', 'запрос'],
    translations: {
      en: {
        title: 'SQL Formatter & Minifier',
        shortTitle: 'SQL Formatter',
        description: 'Format PostgreSQL, MySQL, SQLite, and T-SQL queries or minify to 1 line.',
        categoryLabel: 'Code',
      },
    },
  },
  {
    id: 'mock-data',
    title: 'Генератор тестовых данных',
    shortTitle: 'Mock Данные',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Создайте таблицы с ФИО, email, телефонами +7 и валидным ИНН в JSON, CSV, SQL и Excel.',
    formats: 'JSON / CSV / SQL / XLSX',
    keywords: ['mock', 'fake', 'data', 'inn', 'тестовые', 'данные', 'генератор'],
    translations: {
      en: {
        title: 'Mock Data Generator',
        shortTitle: 'Mock Data',
        description: 'Generate test datasets with names, emails, phones, and IDs in JSON, CSV, SQL, or Excel.',
        categoryLabel: 'Code',
      },
    },
  },

  // Дизайн и текст
  {
    id: 'qr-studio',
    title: 'Генератор QR-кодов',
    shortTitle: 'QR-код',
    category: 'design',
    categoryLabel: 'Дизайн и текст',
    description: 'QR-коды для ссылок, текста и Wi-Fi с настройкой цветов и выгрузкой SVG / PNG.',
    formats: 'SVG / PNG',
    keywords: ['qr', 'wifi', 'svg', 'png', 'код', 'ссылка'],
    translations: {
      en: {
        title: 'QR Code Generator',
        shortTitle: 'QR Code',
        description: 'QR codes for links, text and Wi-Fi with custom colors and SVG/PNG export.',
        categoryLabel: 'Design',
      },
    },
  },
  {
    id: 'qr-scanner',
    title: 'Сканер QR-кода с фото и камеры',
    shortTitle: 'Сканер QR',
    category: 'design',
    categoryLabel: 'Дизайн и текст',
    description: 'Расшифруйте QR-код с загруженной картинки, скриншота из буфера или веб-камеры.',
    formats: 'PNG / Камера → Текст',
    keywords: ['qr', 'scan', 'decode', 'camera', 'сканер', 'распознать', 'камера'],
    translations: {
      en: {
        title: 'QR Code Scanner',
        shortTitle: 'QR Scanner',
        description: 'Decode QR codes from uploaded images, clipboard screenshots, or webcam.',
        categoryLabel: 'Design',
      },
    },
  },
  {
    id: 'barcode-gen',
    title: 'Генератор штрихкодов (Code 128 / EAN-13)',
    shortTitle: 'Штрихкоды',
    category: 'design',
    categoryLabel: 'Дизайн и текст',
    description: 'Создавайте штрихкоды для товаров, этикеток, складов, WB и Ozon с экспортом в PNG и SVG.',
    formats: 'EAN-13 / Code 128',
    keywords: ['barcode', 'ean13', 'code128', 'wb', 'ozon', 'штрихкод', 'этикетка'],
    translations: {
      en: {
        title: 'Barcode Generator',
        shortTitle: 'Barcodes',
        description: 'Create barcodes for products, labels, and warehouses with PNG and SVG export.',
        categoryLabel: 'Design',
      },
    },
  },
  {
    id: 'color-wcag',
    title: 'Цвет и контраст WCAG',
    shortTitle: 'Цвет и WCAG',
    category: 'design',
    categoryLabel: 'Дизайн и текст',
    description: 'Конвертер HEX / RGB / HSL, проверка контраста AA / AAA и палитра оттенков.',
    formats: 'HEX / RGB / HSL',
    keywords: ['color', 'wcag', 'contrast', 'palette', 'цвет', 'контраст'],
    translations: {
      en: {
        title: 'Color & WCAG Contrast',
        shortTitle: 'Color & WCAG',
        description: 'HEX/RGB/HSL converter, AA/AAA contrast check, and shade palette generator.',
        categoryLabel: 'Design',
      },
    },
  },
  {
    id: 'css-gradient',
    title: 'CSS Градиенты и тени',
    shortTitle: 'Градиенты CSS',
    category: 'design',
    categoryLabel: 'Дизайн и текст',
    description: 'Визуальный генератор линейных, радиальных градиентов и мягких box-shadow.',
    formats: 'CSS3 · Box Shadow',
    keywords: ['gradient', 'shadow', 'css', 'градиент', 'тень', 'стили'],
    translations: {
      en: {
        title: 'CSS Gradients & Shadows',
        shortTitle: 'CSS Gradients',
        description: 'Visual generator for linear/radial gradients and soft box shadows.',
        categoryLabel: 'Design',
      },
    },
  },
  {
    id: 'text-diff',
    title: 'Сравнение текста и счётчик',
    shortTitle: 'Diff и счётчик',
    category: 'text',
    categoryLabel: 'Текст и списки',
    description: 'Построчное сравнение двух текстов, подсчёт слов и символов, смена регистра.',
    formats: 'TXT / Diff',
    keywords: ['diff', 'compare', 'word', 'count', 'сравнение', 'текст'],
    translations: {
      en: {
        title: 'Text Diff & Counter',
        shortTitle: 'Text Diff',
        description: 'Line-by-line comparison of two texts, word/character count, and case conversion.',
        categoryLabel: 'Text',
      },
    },
  },
  {
    id: 'text-slug',
    title: 'Транслитерация, Slug и регистры',
    shortTitle: 'Slug и регистр',
    category: 'text',
    categoryLabel: 'Текст и списки',
    description: 'Перевод в URL-slug, camelCase, snake_case, удаление дублей и сортировка строк.',
    formats: 'Slug / Translit / Списки',
    keywords: ['slug', 'translit', 'camel', 'snake', 'транслит', 'дубли', 'строки'],
    translations: {
      en: {
        title: 'Transliteration, Slug & Cases',
        shortTitle: 'Slug & Case',
        description: 'URL-slug conversion, camelCase, snake_case, duplicate removal, and sorting.',
        categoryLabel: 'Text',
      },
    },
  },
  {
    id: 'text-typograf',
    title: 'Русский типограф и очистка текста',
    shortTitle: 'Типограф',
    category: 'text',
    categoryLabel: 'Текст и списки',
    description: 'Кавычки «ёлочки», длинное тире —, неразрывные пробелы и удаление лишнего после PDF/AI.',
    formats: 'Типографика / Чистка',
    keywords: ['typograf', 'typography', 'quotes', 'dash', 'типограф', 'ёлочки', 'тире', 'текст'],
    translations: {
      en: {
        title: 'Typography & Text Cleaner',
        shortTitle: 'Typographer',
        description: 'Smart quotes, em dashes, non-breaking spaces, and cleanup after PDF/AI export.',
        categoryLabel: 'Text',
      },
    },
  },
  {
    id: 'markdown-editor',
    title: 'Markdown и HTML экспорт',
    shortTitle: 'Markdown',
    category: 'text',
    categoryLabel: 'Текст и списки',
    description: 'Редактор заметок в Markdown с живым предпросмотром и сохранением в MD / HTML.',
    formats: 'MD / HTML',
    keywords: ['markdown', 'md', 'html', 'preview', 'редактор', 'текст'],
    translations: {
      en: {
        title: 'Markdown Editor & HTML Export',
        shortTitle: 'Markdown',
        description: 'Markdown note editor with live preview and MD/HTML export.',
        categoryLabel: 'Text',
      },
    },
  },
  {
    id: 'unit-converter',
    title: 'Конвертер величин и CSS',
    shortTitle: 'Величины / CSS',
    category: 'design',
    categoryLabel: 'Дизайн и текст',
    description: 'Мгновенный перевод px ↔ rem, объёма данных (МБ/ГБ), длины, температуры и времени.',
    formats: 'px / rem / ГБ / °C',
    keywords: ['unit', 'css', 'px', 'rem', 'convert', 'единицы', 'конвертер'],
    translations: {
      en: {
        title: 'Unit & CSS Converter',
        shortTitle: 'Unit Converter',
        description: 'Instant conversion between px/rem, data size, length, temperature, and time.',
        categoryLabel: 'Design',
      },
    },
  },
  {
    id: 'heic-converter',
    title: 'Конвертер HEIC → JPG / PNG',
    shortTitle: 'HEIC Конвертер',
    category: 'images',
    categoryLabel: 'Фото и изображения',
    description: 'Быстрое открытие и конвертация фотографий Apple HEIC/HEIF в стандартные JPEG, PNG и WebP.',
    formats: 'HEIC / JPEG / PNG',
    keywords: ['heic', 'heif', 'iphone', 'конвертер', 'фото'],
    translations: {
      en: {
        title: 'HEIC to JPG / PNG Converter',
        shortTitle: 'HEIC Converter',
        description: 'Convert Apple HEIC/HEIF photos to standard JPEG, PNG, and WebP instantly.',
        categoryLabel: 'Photos & Images',
      },
    },
  },
  {
    id: 'svg-minifier',
    title: 'Минификатор и оптимизатор SVG',
    shortTitle: 'SVG Оптимизатор',
    category: 'design',
    categoryLabel: 'Дизайн и текст',
    description: 'Удаление лишних тегов, комментариев и путей в SVG, экспорт в CSS background и Data URI.',
    formats: 'SVG / CSS / Data URI',
    keywords: ['svg', 'minifier', 'optimizer', 'вектор', 'иконки'],
    translations: {
      en: {
        title: 'SVG Minifier & Optimizer',
        shortTitle: 'SVG Minifier',
        description: 'Clean SVG code, strip comments and attributes, export to CSS background & Data URI.',
        categoryLabel: 'Design',
      },
    },
  },
  {
    id: 'audio-studio',
    title: 'Аудио плеер и инструменты',
    shortTitle: 'Аудио Студия',
    category: 'audio',
    categoryLabel: 'Аудио',
    description: 'Прослушивание, регулировка скорости и громкости аудиофайлов прямо в браузере.',
    formats: 'MP3 / WAV / OGG',
    keywords: ['audio', 'mp3', 'wav', 'sound', 'аудио', 'музыка'],
    translations: {
      en: {
        title: 'Audio Player & Studio',
        shortTitle: 'Audio Studio',
        description: 'Playback, speed adjustment and volume controls for audio files directly in browser.',
        categoryLabel: 'Audio',
      },
    },
  },
  {
    id: 'video-studio',
    title: 'Сжатие, конвертация и удаление звука',
    shortTitle: 'Сжатие видео',
    category: 'video',
    categoryLabel: 'Видео',
    description: 'Уменьшение веса видео по разрешению, битрейту и FPS, а также быстрое удаление звука.',
    formats: 'MP4 / WebM / Без звука',
    keywords: ['video', 'mp4', 'webm', 'compress', 'mute', 'видео', 'сжатие', 'звук', 'удалить'],
    translations: {
      en: {
        title: 'Video Compress & Mute',
        shortTitle: 'Compress Video',
        description: 'Reduce video file size by resolution, bitrate and FPS, or strip the audio track locally.',
        categoryLabel: 'Video',
      },
    },
  },
  {
    id: 'video-trim',
    title: 'Обрезка и вырезка фрагментов видео',
    shortTitle: 'Обрезка видео',
    category: 'video',
    categoryLabel: 'Видео',
    description: 'Выбор точного начала и конца на таймлайне с локальной вырезкой фрагмента без сервера.',
    formats: 'MP4 / WebM → WebM',
    keywords: ['video', 'trim', 'cut', 'clip', 'обрезать', 'вырезать', 'фрагмент', 'видео'],
    translations: {
      en: {
        title: 'Video Trimmer & Clipper',
        shortTitle: 'Trim Video',
        description: 'Set exact start and end points on the timeline and export the trimmed clip locally.',
        categoryLabel: 'Video',
      },
    },
  },
  {
    id: 'video-frames',
    title: 'Стоп-кадры и раскадровка видео',
    shortTitle: 'Стоп-кадры',
    category: 'video',
    categoryLabel: 'Видео',
    description: 'Снимок любого кадра в PNG/JPEG и пакетная раскадровка серии сцен в ZIP-архив.',
    formats: 'PNG / JPEG / ZIP',
    keywords: ['frame', 'snapshot', 'storyboard', 'thumbnail', 'кадр', 'стоп-кадр', 'раскадровка', 'скриншот'],
    translations: {
      en: {
        title: 'Video Frame & Storyboard Extractor',
        shortTitle: 'Video Frames',
        description: 'Capture crisp single frames in PNG/JPEG or extract a full storyboard into a ZIP archive.',
        categoryLabel: 'Video',
      },
    },
  },
  {
    id: 'video-to-audio',
    title: 'Извлечение звука из видео (WAV)',
    shortTitle: 'Видео → Звук',
    category: 'video',
    categoryLabel: 'Видео',
    description: 'Достаньте аудиодорожку из MP4, WebM или MOV в чистый WAV без сжатия прямо в браузере.',
    formats: 'MP4 / WebM → WAV',
    keywords: ['extract', 'audio', 'wav', 'sound', 'music', 'извлечь', 'звук', 'аудио', 'видео'],
    translations: {
      en: {
        title: 'Extract Audio from Video (WAV)',
        shortTitle: 'Video → Audio',
        description: 'Extract the audio track from MP4, WebM or MOV into lossless PCM WAV in your browser.',
        categoryLabel: 'Video',
      },
    },
  },
  {
    id: 'video-transform',
    title: 'Скорость, поворот и отражение видео',
    shortTitle: 'Скорость и поворот',
    category: 'video',
    categoryLabel: 'Видео',
    description: 'Ускорение или замедление от 0.5× до 2×, поворот на 90°/180°/270° и зеркальное отражение.',
    formats: '0.5×–2× · 90° / Flip',
    keywords: ['speed', 'rotate', 'flip', 'mirror', 'slow', 'fast', 'скорость', 'поворот', 'отражение'],
    translations: {
      en: {
        title: 'Video Speed, Rotate & Flip',
        shortTitle: 'Speed & Rotate',
        description: 'Adjust playback speed from 0.5x to 2x, rotate 90°/180°/270°, and mirror video locally.',
        categoryLabel: 'Video',
      },
    },
  },
  {
    id: 'pdf-diff',
    title: 'Сравнение двух PDF',
    shortTitle: 'Сравнение PDF',
    category: 'pdf',
    categoryLabel: 'PDF-документы',
    description: 'Параллельное сравнение текста двух PDF-документов для поиска изменений.',
    formats: 'PDF / Текст',
    keywords: ['pdf', 'diff', 'compare', 'сравнение', 'документы'],
    translations: {
      en: {
        title: 'Compare Two PDFs (Diff)',
        shortTitle: 'PDF Diff',
        description: 'Side-by-side text comparison of two PDF documents to spot changes.',
        categoryLabel: 'PDF Documents',
      },
    },
  },
  {
    id: 'pdf-censor',
    title: 'Цензура и скрытие данных в PDF',
    shortTitle: 'Цензура PDF',
    category: 'pdf',
    categoryLabel: 'PDF-документы',
    description: 'Закрашивание черными плашками и сокрытие конфиденциальных данных в PDF.',
    formats: 'PDF · Безопасность',
    keywords: ['pdf', 'censor', 'redact', 'цензура', 'конфиденциально'],
    translations: {
      en: {
        title: 'PDF Redactor & Censor',
        shortTitle: 'PDF Censor',
        description: 'Black out and redact sensitive information and confidential text in PDF documents.',
        categoryLabel: 'PDF Documents',
      },
    },
  },
  {
    id: 'code-minifier',
    title: 'Минификатор HTML, CSS, JS',
    shortTitle: 'Минификатор кода',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Сжатие и очистка кода таблиц стилей, скриптов и разметки от лишних пробелов.',
    formats: 'HTML / CSS / JS',
    keywords: ['minifier', 'css', 'html', 'js', 'код', 'сжатие'],
    translations: {
      en: {
        title: 'HTML, CSS, JS Minifier',
        shortTitle: 'Code Minifier',
        description: 'Compress and strip whitespace from stylesheets, scripts, and markup.',
        categoryLabel: 'Code & Data',
      },
    },
  },
  {
    id: 'resume-builder',
    title: 'Конструктор резюме (CV)',
    shortTitle: 'Резюме CV',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Быстрое создание профессионального резюме с экспортом в Markdown.',
    formats: 'CV / Markdown',
    keywords: ['resume', 'cv', 'резюме', 'работа', 'карьера'],
    translations: {
      en: {
        title: 'Resume & CV Builder',
        shortTitle: 'Resume Builder',
        description: 'Quickly build a professional resume and export to Markdown or text.',
        categoryLabel: 'Word & Excel',
      },
    },
  },
  {
    id: 'hash-checker',
    title: 'Хеш-сумма файлов (SHA-256)',
    shortTitle: 'Хеш файла',
    category: 'security',
    categoryLabel: 'Файлы и безопасность',
    description: 'Вычисление криптографических хешей SHA-256 и MD5 для любых файлов в браузере.',
    formats: 'SHA-256 / MD5',
    keywords: ['hash', 'sha256', 'md5', 'checksum', 'хеш', 'проверка'],
    translations: {
      en: {
        title: 'File Checksum & Hash (SHA-256)',
        shortTitle: 'Hash Checker',
        description: 'Compute cryptographic SHA-256 and MD5 hashes for any file right in your browser.',
        categoryLabel: 'Security',
      },
    },
  },
  {
    id: 'ocr-studio',
    title: 'Распознавание текста с фото (OCR)',
    shortTitle: 'Фото в текст (OCR)',
    category: 'images',
    categoryLabel: 'Фото и изображения',
    description: 'Извлеките печатный текст со сканов, фотографий и скриншотов на 8 языках локально.',
    formats: 'PNG / JPG → Текст',
    keywords: ['ocr', 'text', 'scan', 'photo', 'распознавание', 'текст', 'скан', 'картинка'],
    translations: {
      en: {
        title: 'Image to Text (OCR)',
        shortTitle: 'Photo OCR',
        description: 'Extract printed text from scans, photos, and screenshots in 8 languages locally.',
        categoryLabel: 'Photos & Images',
      },
    },
  },
  {
    id: 'id-photo',
    title: 'Фото на документы (3×4, Паспорт, Виза)',
    shortTitle: 'Фото на документы',
    category: 'images',
    categoryLabel: 'Фото и изображения',
    description: 'Сделайте фото на паспорт или визу, выровняйте по овалу, смените фон и скачайте лист 10×15.',
    formats: '3×4 / Паспорт / Виза',
    keywords: ['passport', 'visa', 'id', '3x4', 'фото', 'паспорт', 'виза', 'документы'],
    translations: {
      en: {
        title: 'ID & Passport Photo Maker',
        shortTitle: 'Passport Photo',
        description: 'Create ID, passport, or visa photos with alignment guide, background tint, and 10×15 sheet.',
        categoryLabel: 'Photos & Images',
      },
    },
  },
  {
    id: 'gif-studio',
    title: 'Конвертер видео и фото в GIF',
    shortTitle: 'Создать GIF',
    category: 'video',
    categoryLabel: 'Видео',
    description: 'Превратите фрагмент видео (MP4/WebM) или серию картинок в плавную GIF-анимацию.',
    formats: 'MP4 / Фото → GIF',
    keywords: ['gif', 'video', 'animation', 'mp4', 'гиф', 'анимация', 'видео'],
    translations: {
      en: {
        title: 'Video & Photos to GIF Maker',
        shortTitle: 'GIF Maker',
        description: 'Convert video clips or a sequence of photos into animated GIFs locally.',
        categoryLabel: 'Video',
      },
    },
  },
  {
    id: 'screen-recorder',
    title: 'Запись экрана со звуком',
    shortTitle: 'Запись экрана',
    category: 'video',
    categoryLabel: 'Видео',
    description: 'Запишите экран, окно или вкладку браузера вместе с микрофоном и скачайте видео в WebM.',
    formats: 'WebM · Без лимитов',
    keywords: ['screen', 'recorder', 'capture', 'video', 'запись', 'экран', 'видео', 'микрофон'],
    translations: {
      en: {
        title: 'Screen Recorder with Audio',
        shortTitle: 'Screen Recorder',
        description: 'Record your screen, window, or browser tab with microphone audio and export to WebM.',
        categoryLabel: 'Video',
      },
    },
  },
  {
    id: 'pdf-protect',
    title: 'Поставить и снять пароль с PDF',
    shortTitle: 'Пароль на PDF',
    category: 'pdf',
    categoryLabel: 'PDF-документы',
    description: 'Защитите PDF-документ паролем или удалите защиту с зашифрованного файла по паролю.',
    formats: 'PDF · Шифрование',
    keywords: ['pdf', 'password', 'encrypt', 'unlock', 'пароль', 'защита', 'шифрование'],
    translations: {
      en: {
        title: 'Protect & Unlock PDF',
        shortTitle: 'PDF Password',
        description: 'Encrypt a PDF with a password or remove password protection locally in your browser.',
        categoryLabel: 'PDF Documents',
      },
    },
  },
  {
    id: 'device-test',
    title: 'Тест экрана, камеры, микро и клавиш',
    shortTitle: 'Тест устройств',
    category: 'dev',
    categoryLabel: 'Код и данные',
    description: 'Проверка монитора на битые пиксели, уровня микрофона, веб-камеры и отклика клавиатуры.',
    formats: 'Экран / Микро / Камера',
    keywords: ['test', 'webcam', 'mic', 'keyboard', 'pixel', 'тест', 'камера', 'микрофон', 'клавиатура'],
    translations: {
      en: {
        title: 'Screen, Mic, Cam & Keyboard Test',
        shortTitle: 'Device Tester',
        description: 'Check dead pixels on your monitor, test microphone levels, webcam, and keyboard keys.',
        categoryLabel: 'Code & Data',
      },
    },
  },
  {
    id: 'subtitle-editor',
    title: 'Конвертер и сдвиг субтитров (SRT / VTT)',
    shortTitle: 'Субтитры SRT/VTT',
    category: 'video',
    categoryLabel: 'Видео',
    description: 'Перевод субтитров между SRT, WebVTT и текстом, а также синхронизация таймингов в мс.',
    formats: 'SRT ↔ VTT ↔ TXT',
    keywords: ['srt', 'vtt', 'subtitles', 'sync', 'субтитры', 'тайминг', 'видео'],
    translations: {
      en: {
        title: 'Subtitle Converter & Sync (SRT/VTT)',
        shortTitle: 'Subtitles',
        description: 'Convert subtitles between SRT, WebVTT, and plain text, and shift timings in milliseconds.',
        categoryLabel: 'Video',
      },
    },
  },
  {
    id: 'random-wheel',
    title: 'Колесо фортуны и рандомайзер',
    shortTitle: 'Колесо и рандом',
    category: 'design',
    categoryLabel: 'Дизайн и текст',
    description: 'Интерактивная рулетка для выбора вариантов, генератор случайных чисел и перемешивание списков.',
    formats: 'Колесо / Числа / Списки',
    keywords: ['wheel', 'random', 'picker', 'dice', 'колесо', 'рандом', 'жребий', 'числа'],
    translations: {
      en: {
        title: 'Wheel of Fortune & Randomizer',
        shortTitle: 'Random Wheel',
        description: 'Interactive decision wheel, random number generator, and list shuffler.',
        categoryLabel: 'Design',
      },
    },
  },
  {
    id: 'focus-studio',
    title: 'Pomodoro таймер и генератор шума',
    shortTitle: 'Фокус и шум',
    category: 'design',
    categoryLabel: 'Дизайн и текст',
    description: 'Таймер работы и отдыха 25/5 минут со встроенным синтезатором белого, розового и дождь-шума.',
    formats: 'Pomodoro · Аудио',
    keywords: ['pomodoro', 'focus', 'timer', 'noise', 'таймер', 'фокус', 'шум', 'работа'],
    translations: {
      en: {
        title: 'Pomodoro Timer & Ambient Noise',
        shortTitle: 'Focus Studio',
        description: '25/5 focus timer paired with a built-in white, pink, and brown ambient noise generator.',
        categoryLabel: 'Design',
      },
    },
  },
  {
    id: 'life-calculators',
    title: 'Кредит, сложный процент и время мира',
    shortTitle: 'Финансы и пояса',
    category: 'business',
    categoryLabel: 'Бизнес и финансы',
    description: 'Расчёт ежемесячного платежа и переплаты по ипотеке, рост капитала и конвертер часовых поясов.',
    formats: 'Кредит / % / Часы',
    keywords: ['loan', 'mortgage', 'compound', 'timezone', 'кредит', 'ипотека', 'процент', 'пояс'],
    translations: {
      en: {
        title: 'Loan, Compound Interest & World Time',
        shortTitle: 'Life Calculators',
        description: 'Calculate mortgage payments, compound investment growth, and convert global time zones.',
        categoryLabel: 'Business',
      },
    },
  },
  // Новые инструменты (Аудио, Текст, Безопасность, Бизнес, Код, Дизайн)
  {
    id: 'audio-trim',
    title: 'Обрезка и склейка аудио (WAV)',
    shortTitle: 'Обрезка аудио',
    category: 'audio',
    categoryLabel: 'Аудио',
    description: 'Визуальная волна: вырезайте фрагменты MP3/WAV, добавляйте fade-in/out и склеивайте треки в WAV.',
    formats: 'MP3 / WAV → WAV',
    keywords: ['audio', 'trim', 'cut', 'merge', 'fade', 'wav', 'обрезка', 'склейка', 'звук', 'аудио'],
    translations: {
      en: {
        title: 'Audio Trimmer & Track Merger (WAV)',
        shortTitle: 'Trim & Merge Audio',
        description: 'Waveform editor to trim MP3/WAV clips, apply fade-in/out, normalize, or merge tracks into WAV.',
        categoryLabel: 'Audio',
      },
    },
  },
  {
    id: 'voice-recorder',
    title: 'Онлайн-диктофон с волной',
    shortTitle: 'Диктофон',
    category: 'audio',
    categoryLabel: 'Аудио',
    description: 'Запись голоса с микрофона с живой звуковой волной, паузой и сохранением в чистый WAV или WebM.',
    formats: 'Микрофон → WAV / WebM',
    keywords: ['voice', 'recorder', 'mic', 'dictaphone', 'wav', 'диктофон', 'запись', 'голос', 'микрофон'],
    translations: {
      en: {
        title: 'Voice Recorder & Waveform',
        shortTitle: 'Voice Recorder',
        description: 'Record microphone audio with live waveform monitor, pause/resume, and WAV or WebM export.',
        categoryLabel: 'Audio',
      },
    },
  },
  {
    id: 'text-counter',
    title: 'Анализ текста и счётчик слов',
    shortTitle: 'Счётчик слов',
    category: 'text',
    categoryLabel: 'Текст и списки',
    description: 'Подсчёт слов, знаков с пробелами и без, абзацев, времени чтения/речи и топ-ключевых слов.',
    formats: 'Слова / Знаки / Время',
    keywords: ['counter', 'words', 'characters', 'reading', 'keywords', 'счётчик', 'слова', 'символы', 'текст'],
    translations: {
      en: {
        title: 'Word Counter & Text Analytics',
        shortTitle: 'Word Counter',
        description: 'Count words, characters with/without spaces, paragraphs, reading time, and top keywords.',
        categoryLabel: 'Text',
      },
    },
  },
  {
    id: 'list-cleaner',
    title: 'Очистка, сортировка и дедупликация списков',
    shortTitle: 'Чистка списков',
    category: 'text',
    categoryLabel: 'Текст и списки',
    description: 'Удаление дублей, пустых строк и лишних пробелов, сортировка (A–Я / числа), префиксы и разделители.',
    formats: 'Строки / Дубли / Sort',
    keywords: ['list', 'dedupe', 'sort', 'lines', 'clean', 'список', 'дубликаты', 'сортировка', 'строки'],
    translations: {
      en: {
        title: 'List Cleaner, Sorter & Deduplicator',
        shortTitle: 'List Cleaner',
        description: 'Deduplicate lines, trim blanks, sort alphabetically/numerically, add prefixes, and change delimiters.',
        categoryLabel: 'Text',
      },
    },
  },
  {
    id: 'lorem-gen',
    title: 'Генератор текста-рыбы (RU / Lorem)',
    shortTitle: 'Текст-рыба',
    category: 'text',
    categoryLabel: 'Текст и списки',
    description: 'Создание абзацев, предложений, списков или JSON-макетов на русском и классической латыни.',
    formats: 'RU / Lorem / JSON',
    keywords: ['lorem', 'ipsum', 'placeholder', 'dummy', 'рыба', 'текст', 'заглушка', 'генератор'],
    translations: {
      en: {
        title: 'Lorem Ipsum & Mock Text Generator',
        shortTitle: 'Lorem Generator',
        description: 'Generate placeholder paragraphs, sentences, bullet lists, or JSON in Russian and classic Latin.',
        categoryLabel: 'Text',
      },
    },
  },
  {
    id: 'file-crypto',
    title: 'Шифрование файлов и текста (AES-256)',
    shortTitle: 'AES Шифратор',
    category: 'security',
    categoryLabel: 'Файлы и безопасность',
    description: 'Защитите любой файл или текст паролем с алгоритмом AES-256-GCM (Web Crypto) без отправки в сеть.',
    formats: 'AES-256-GCM · Файлы',
    keywords: ['encrypt', 'decrypt', 'aes', 'password', 'crypto', 'шифрование', 'пароль', 'файл', 'защита'],
    translations: {
      en: {
        title: 'File & Text Encryptor (AES-256-GCM)',
        shortTitle: 'AES Encryptor',
        description: 'Password-protect any file or text locally using Web Crypto AES-256-GCM authenticated encryption.',
        categoryLabel: 'Security',
      },
    },
  },
  {
    id: 'file-inspector',
    title: 'Инспектор файлов (Hex / Magic) и дубликаты',
    shortTitle: 'Hex и дубликаты',
    category: 'security',
    categoryLabel: 'Файлы и безопасность',
    description: 'Проверка истинного типа файла по magic bytes, Hex-дамп заголовка и поиск точных дубликатов SHA-256.',
    formats: 'Hex / Magic / SHA-256',
    keywords: ['hex', 'magic', 'bytes', 'duplicate', 'inspector', 'байты', 'сигнатура', 'дубликаты', 'файл'],
    translations: {
      en: {
        title: 'Hex / Magic Bytes Inspector & Dedupe',
        shortTitle: 'File Inspector',
        description: 'Detect true file type by magic bytes, inspect Hex/ASCII dump, and find exact SHA-256 duplicates.',
        categoryLabel: 'Security',
      },
    },
  },
  {
    id: 'css-effects',
    title: 'Конструктор CSS-теней и Glassmorphism',
    shortTitle: 'CSS Тени и Стекло',
    category: 'design',
    categoryLabel: 'Дизайн и CSS',
    description: 'Многослойные box-shadow и эффект матового стекла (backdrop-filter) с живым превью и CSS-кодом.',
    formats: 'CSS · Shadow / Glass',
    keywords: ['shadow', 'glass', 'glassmorphism', 'blur', 'css', 'тень', 'стекло', 'стили'],
    translations: {
      en: {
        title: 'CSS Shadows & Glassmorphism Studio',
        shortTitle: 'Shadows & Glass',
        description: 'Design multi-layer box shadows and frosted glassmorphism cards with live preview and CSS export.',
        categoryLabel: 'Design',
      },
    },
  },
  {
    id: 'curl-converter',
    title: 'Конвертер cURL → Fetch / Axios / Python',
    shortTitle: 'cURL Конвертер',
    category: 'dev',
    categoryLabel: 'Код и API',
    description: 'Преобразует команды cURL с заголовками, телом и авторизацией в готовый код JS Fetch, Axios и Python.',
    formats: 'cURL → Fetch / Axios / Py',
    keywords: ['curl', 'fetch', 'axios', 'python', 'requests', 'api', 'http', 'запрос'],
    translations: {
      en: {
        title: 'cURL to Fetch / Axios / Python Converter',
        shortTitle: 'cURL Converter',
        description: 'Parse cURL commands with headers, auth, and body into clean JavaScript fetch, Axios, and Python code.',
        categoryLabel: 'Code & API',
      },
    },
  },
  {
    id: 'http-seo-gen',
    title: 'HTTP/MIME, User-Agent, Robots & OG',
    shortTitle: 'HTTP / Robots / OG',
    category: 'dev',
    categoryLabel: 'Код и API',
    description: 'Справочник кодов HTTP и MIME, разбор User-Agent и визуальный генератор robots.txt, sitemap.xml и OpenGraph.',
    formats: 'HTTP / UA / Robots / OG',
    keywords: ['http', 'mime', 'user-agent', 'robots', 'sitemap', 'opengraph', 'seo', 'коды'],
    translations: {
      en: {
        title: 'HTTP Status, User-Agent & SEO Builder',
        shortTitle: 'HTTP & SEO Kit',
        description: 'HTTP & MIME reference, User-Agent parser, plus robots.txt, sitemap.xml and OpenGraph generator.',
        categoryLabel: 'Code & API',
      },
    },
  },
  {
    id: 'receipt-gen',
    title: 'Конструктор товарного чека (PDF)',
    shortTitle: 'Товарный чек',
    category: 'business',
    categoryLabel: 'Бизнес и финансы',
    description: 'Быстрое оформление товарного чека или квитанции со списком позиций, скидкой и выгрузкой в PDF.',
    formats: 'PDF · Чек / Квитанция',
    keywords: ['receipt', 'voucher', 'pdf', 'чек', 'товарный', 'квитанция', 'печать'],
    translations: {
      en: {
        title: 'Sales Receipt & Voucher Builder (PDF)',
        shortTitle: 'Receipt Maker',
        description: 'Generate clean printable sales receipts and vouchers with itemized totals and PDF export.',
        categoryLabel: 'Business',
      },
    },
  },
  {
    id: 'unit-economics',
    title: 'Юнит-экономика, точка безубыточности и ROI',
    shortTitle: 'Юнит-экономика',
    category: 'business',
    categoryLabel: 'Бизнес и финансы',
    description: 'Расчёт чистой прибыли, маржи, ROI, комиссий WB/Ozon, налогов, возвратов и точки безубыточности.',
    formats: 'ROI / Маржа / WB & Ozon',
    keywords: ['unit', 'economics', 'roi', 'breakeven', 'wb', 'ozon', 'маржа', 'прибыль', 'экономика'],
    translations: {
      en: {
        title: 'Unit Economics, Break-Even & ROI Calc',
        shortTitle: 'Unit Economics',
        description: 'Calculate net unit profit, margin, marketplace fees, tax, ROI, and break-even sales volume.',
        categoryLabel: 'Business',
      },
    },
  },
  {
    id: 'pptx-viewer',
    title: 'Просмотр PowerPoint (.pptx) → PDF / PNG',
    shortTitle: 'PowerPoint PPTX',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Открывайте презентации .pptx со слайдами, картинками и заметками докладчика, сохраняйте в PDF или PNG-архив.',
    formats: 'PPTX → PDF / PNG / TXT',
    keywords: ['pptx', 'powerpoint', 'slides', 'presentation', 'pdf', 'презентация', 'слайды', 'пауэрпоинт'],
    translations: {
      en: {
        title: 'PowerPoint (.pptx) Viewer & PDF Export',
        shortTitle: 'PPTX Viewer',
        description: 'Open .pptx presentations with slides, images, and speaker notes, and export to PDF or PNG ZIP.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'pdf-to-excel',
    title: 'Таблицы из PDF в Excel (XLSX / CSV)',
    shortTitle: 'PDF → Excel',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Распознавание строчно-столбцовых таблиц на страницах PDF и выгрузка в .xlsx, .csv или буфер обмена.',
    formats: 'PDF → XLSX / CSV',
    keywords: ['pdf', 'excel', 'xlsx', 'csv', 'table', 'extract', 'таблицы', 'извлечь', 'ексель'],
    translations: {
      en: {
        title: 'PDF Tables to Excel (XLSX / CSV)',
        shortTitle: 'PDF to Excel',
        description: 'Detect table rows and columns inside PDF pages and export cleanly to .xlsx, .csv, or clipboard.',
        categoryLabel: 'PDF',
      },
    },
  },
  {
    id: 'pdf-form-fill',
    title: 'Заполнение интерактивных форм PDF',
    shortTitle: 'Формы PDF',
    category: 'pdf',
    categoryLabel: 'PDF',
    description: 'Заполняйте текстовые поля, чекбоксы, списки и радиокнопки AcroForm в PDF и фиксируйте документ.',
    formats: 'PDF · Заполнение форм',
    keywords: ['pdf', 'form', 'acroform', 'fill', 'flatten', 'анкета', 'бланк', 'форма', 'заполнить'],
    translations: {
      en: {
        title: 'Interactive PDF Form Filler',
        shortTitle: 'Fill PDF Forms',
        description: 'Fill PDF AcroForm text inputs, checkboxes, dropdowns, and radio groups locally and flatten fields.',
        categoryLabel: 'PDF',
      },
    },
  },
  {
    id: 'audio-convert',
    title: 'Конвертер аудио, скорости и громкости',
    shortTitle: 'Конвертер аудио',
    category: 'audio',
    categoryLabel: 'Аудио',
    description: 'Конвертация MP3, WAV, OGG, M4A и FLAC в WAV/WebM/OGG с настройкой частоты, моно/стерео, темпа и нормализации.',
    formats: 'MP3 / WAV / OGG / WebM',
    keywords: ['audio', 'convert', 'wav', 'mp3', 'ogg', 'normalize', 'speed', 'аудио', 'конвертер', 'звук'],
    translations: {
      en: {
        title: 'Audio Format, Speed & Loudness Converter',
        shortTitle: 'Audio Converter',
        description: 'Convert MP3, WAV, OGG, M4A & FLAC with sample rate, mono/stereo, speed, fade, and normalization.',
        categoryLabel: 'Audio',
      },
    },
  },
  {
    id: 'image-to-svg',
    title: 'Векторизатор PNG / JPG в SVG',
    shortTitle: 'Фото в SVG',
    category: 'images',
    categoryLabel: 'Изображения',
    description: 'Трассировка логотипов, иконок и иллюстраций из PNG/JPEG в чистые многоцветные или Ч/Б векторные пути SVG.',
    formats: 'PNG / JPG → SVG',
    keywords: ['svg', 'vector', 'trace', 'vectorizer', 'png', 'jpg', 'вектор', 'трассировка', 'логотип'],
    translations: {
      en: {
        title: 'PNG / JPG to SVG Vectorizer',
        shortTitle: 'Image to SVG',
        description: 'Trace raster logos, icons, and graphics into clean multi-color or monochrome SVG vector paths.',
        categoryLabel: 'Images',
      },
    },
  },
  {
    id: 'ssh-key-gen',
    title: 'Генератор SSH-ключей (Ed25519 / ECDSA / RSA)',
    shortTitle: 'SSH Ключи',
    category: 'security',
    categoryLabel: 'Файлы и безопасность',
    description: 'Создание криптографических пар ключей OpenSSH .pub и PKCS#8 .pem через WebCrypto API с SHA-256 отпечатком.',
    formats: 'Ed25519 / ECDSA / RSA',
    keywords: ['ssh', 'keygen', 'ed25519', 'rsa', 'ecdsa', 'pem', 'pub', 'ключ', 'генератор', 'сервер'],
    translations: {
      en: {
        title: 'SSH Key Pair Generator (Ed25519 / RSA)',
        shortTitle: 'SSH Key Gen',
        description: 'Generate OpenSSH .pub and PKCS#8 .pem key pairs locally via WebCrypto API with SHA-256 fingerprint.',
        categoryLabel: 'Security',
      },
    },
  },
  {
    id: 'og-previewer',
    title: 'Превью OpenGraph, Telegram, X и Google',
    shortTitle: 'OG Превью',
    category: 'dev',
    categoryLabel: 'Код и API',
    description: 'Проверка вида ссылок и баннера 1200×630 в Telegram, X, Facebook и Google SERP плюс готовые HTML мета-теги.',
    formats: 'OG / Twitter / Google',
    keywords: ['og', 'opengraph', 'seo', 'telegram', 'twitter', 'google', 'preview', 'snippet', 'превью', 'ссылка'],
    translations: {
      en: {
        title: 'OpenGraph & SERP Snippet Previewer',
        shortTitle: 'OG Previewer',
        description: 'Preview link cards across Telegram, X, Facebook & Google SERP, test 1200×630 images, and copy HTML meta.',
        categoryLabel: 'Code & API',
      },
    },
  },
  {
    id: 'ebook-reader',
    title: 'Чтение книг EPUB / FB2 → TXT / PDF',
    shortTitle: 'Читалка EPUB/FB2',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Открывайте книги .epub и .fb2 с оглавлением, темами чтения и быстрой выгрузкой в TXT или PDF.',
    formats: 'EPUB / FB2 → TXT / PDF',
    keywords: ['epub', 'fb2', 'ebook', 'book', 'reader', 'pdf', 'книга', 'читалка', 'электронная'],
    translations: {
      en: {
        title: 'EPUB & FB2 E-Book Reader → PDF / TXT',
        shortTitle: 'EPUB / FB2 Reader',
        description: 'Read .epub and .fb2 books in browser with chapters, themes, and clean export to PDF or TXT.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'chart-maker',
    title: 'Конструктор графиков и диаграмм (SVG / PNG)',
    shortTitle: 'Графики и диаграммы',
    category: 'office',
    categoryLabel: 'Word и Excel',
    description: 'Создавайте столбчатые, линейные и круговые диаграммы из таблицы или CSV с экспортом в SVG и PNG.',
    formats: 'CSV → SVG / PNG',
    keywords: ['chart', 'graph', 'pie', 'bar', 'line', 'diagram', 'график', 'диаграмма', 'статистика'],
    translations: {
      en: {
        title: 'Chart & Diagram Maker (SVG / PNG)',
        shortTitle: 'Chart Maker',
        description: 'Build bar, line, area, pie, and donut charts from table data or CSV and export crisp SVG or PNG.',
        categoryLabel: 'Office',
      },
    },
  },
  {
    id: 'batch-rename',
    title: 'Пакетное переименование файлов (→ ZIP)',
    shortTitle: 'Переименователь',
    category: 'security',
    categoryLabel: 'Файлы и безопасность',
    description: 'Массовое добавление префиксов, нумерации, Regex-замены и транслитерации имён файлов с выгрузкой в ZIP.',
    formats: 'Файлы → ZIP (Шаблоны)',
    keywords: ['rename', 'batch', 'files', 'zip', 'regex', 'переименование', 'файлы', 'пакетно', 'нумерация'],
    translations: {
      en: {
        title: 'Batch File Renamer & ZIP Bundler',
        shortTitle: 'Batch Renamer',
        description: 'Rename multiple files at once with prefixes, numbering, regex find/replace, and download as ZIP.',
        categoryLabel: 'Security',
      },
    },
  },
  {
    id: 'font-inspector',
    title: 'Инспектор шрифтов (TTF / OTF / WOFF2)',
    shortTitle: 'Инспектор шрифтов',
    category: 'design',
    categoryLabel: 'Дизайн и CSS',
    description: 'Тестируйте шрифты без установки в ОС, смотрите таблицу символов и копируйте готовый CSS @font-face.',
    formats: 'TTF / OTF / WOFF2 → CSS',
    keywords: ['font', 'ttf', 'otf', 'woff2', 'glyph', 'css', 'шрифт', 'глифы', 'типографика'],
    translations: {
      en: {
        title: 'Font Inspector & @font-face Previewer',
        shortTitle: 'Font Inspector',
        description: 'Preview TTF, OTF, WOFF, and WOFF2 fonts locally, inspect glyphs, and generate @font-face CSS.',
        categoryLabel: 'Design',
      },
    },
  },
];
