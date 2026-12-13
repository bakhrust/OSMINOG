import { getToolFormats, getToolText, ToolDefinition, ToolId } from '../types/tools';
import { Lang } from './i18n';

interface IntentCluster {
  phrases: string[];
  tools: ToolId[];
}

const INTENT_CLUSTERS: IntentCluster[] = [
  {
    phrases: [
      'уменьшить вес',
      'уменьшить размер',
      'сжать фото',
      'сжать картинку',
      'тяжелое фото',
      'много весит',
      'меньше мб',
      'shrink size',
      'compress photo',
      'smaller file',
      'reduce size',
      'smaller photo',
      '写真 圧縮',
      '容量 減らす',
      '용량 줄이기',
      '사진 압축',
      'تصغير حجم',
      'تقليل الحجم',
      '压缩图片',
      '减小体积',
      'réduire poids',
      'compresser image',
    ],
    tools: ['image-compress', 'pdf-compress', 'image-resize'],
  },
  {
    phrases: [
      'убрать фон',
      'вырезать фон',
      'вырезать объект',
      'вырезать человека',
      'прозрачный фон',
      'удалить белый',
      'remove background',
      'transparent png',
      'cut out',
      '背景 透過',
      '배경 제거',
      'إزالة الخلفية',
      '抠图',
      '去背景',
      'supprimer fond',
      'détourer',
    ],
    tools: ['image-bg-remove'],
  },
  {
    phrases: [
      'собрать фотки',
      'фото в пдф',
      'картинки в документ',
      'склеить фото',
      'сканы в один файл',
      'photos to pdf',
      'images to pdf',
      'combine photos',
      '画像 pdf',
      '사진 pdf',
      'صور الى pdf',
      '图片转pdf',
      'photos en pdf',
    ],
    tools: ['images-to-pdf', 'pdf-merge'],
  },
  {
    phrases: [
      'объединить пдф',
      'склеить пдф',
      'сшить пдф',
      'несколько пдф в один',
      'merge pdf',
      'combine pdf',
      'join pdf',
      'pdf 結合',
      'pdf 병합',
      'دمج pdf',
      '合并pdf',
      'fusionner pdf',
    ],
    tools: ['pdf-merge', 'pdf-organize'],
  },
  {
    phrases: [
      'убрать метаданные',
      'убрать gps',
      'геолокация на фото',
      'следы камеры',
      'очистить фото',
      'strip exif',
      'remove gps',
      'remove location',
      '位置情報 削除',
      '위치 정보 삭제',
      'حذف الموقع',
      '清除定位',
      'supprimer gps',
      'supprimer métadonnées',
    ],
    tools: ['image-exif'],
  },
  {
    phrases: [
      'достать звук',
      'вырезать звук',
      'вытащить аудио',
      'музыка из видео',
      'mp4 в mp3',
      'extract audio',
      'video to audio',
      '音声 抽出',
      '음성 추출',
      'استخراج الصوت',
      '提取音频',
      'extraire audio',
    ],
    tools: ['video-to-audio', 'audio-studio'],
  },
  {
    phrases: [
      'замазать текст',
      'скрыть данные',
      'зацензурить',
      'черная полоса',
      'размыть лицо',
      'скрыть номер',
      'redact pdf',
      'blur face',
      'hide text',
      'censor',
      '黒塗り',
      'モザイク',
      '모자이크',
      'تعتيم',
      '打码',
      '马赛克',
      'flouter',
      'caviarder',
    ],
    tools: ['pdf-censor', 'image-blur'],
  },
  {
    phrases: [
      'фото с айфона',
      'открыть heic',
      'айфон фото',
      'iphone photo',
      'heic jpg',
      'iphone 写真',
      '아이폰 사진',
      'صور ايفون',
      '苹果照片',
      'photo iphone',
    ],
    tools: ['heic-converter'],
  },
  {
    phrases: [
      'счет на оплату',
      'сделать счет',
      'выставить счет',
      'квитанция',
      'make invoice',
      'create bill',
      '請求書',
      '인보이스',
      '청구서',
      'فاتورة',
      '发票',
      'facture',
    ],
    tools: ['invoice-gen', 'receipt-gen'],
  },
  {
    phrases: [
      'резюме на работу',
      'составить резюме',
      'анкета cv',
      'build resume',
      'make cv',
      '履歴書',
      '이력서',
      'سيرة ذاتية',
      '简历',
      'créer cv',
    ],
    tools: ['resume-builder'],
  },
  {
    phrases: [
      'подписать документ',
      'поставить подпись',
      'электронная подпись',
      'sign document',
      'add signature',
      '電子署名',
      '전자 서명',
      'توقيع مستند',
      '电子签名',
      'signer document',
    ],
    tools: ['pdf-sign', 'image-bg-remove'],
  },
  {
    phrases: [
      'обрезать видео',
      'вырезать фрагмент',
      'сделать гифку',
      'анимация из видео',
      'trim video',
      'cut clip',
      'make gif',
      '動画 カット',
      '영상 자르기',
      'قص فيديو',
      '裁剪视频',
      'couper vidéo',
      'créer gif',
    ],
    tools: ['video-trim', 'gif-studio', 'video-studio'],
  },
  {
    phrases: [
      'ворд в пдф',
      'документ в пдф',
      'word в pdf',
      'docx в pdf',
      'word to pdf',
      'spreadsheet',
      'таблица эксель',
      'открыть xlsx',
      'word pdf 変換',
      '엑셀',
      'وورد',
      '表格',
      'word en pdf',
    ],
    tools: ['word-to-pdf', 'word-reader', 'excel-viewer', 'excel-convert'],
  },
  {
    phrases: [
      'пароль на пдф',
      'убрать пароль',
      'снять защиту',
      'зашифровать файл',
      'unlock pdf',
      'remove password',
      'lock pdf',
      'encrypt file',
      'パスワード解除',
      '암호 해제',
      'كلمة مرور pdf',
      'pdf密码',
      'mot de passe pdf',
    ],
    tools: ['pdf-protect', 'file-crypto'],
  },
  {
    phrases: [
      'придумать пароль',
      'надежный пароль',
      'случайный пароль',
      'strong password',
      'random password',
      'パスワード生成',
      '비밀번호 생성',
      'كلمة سر قوية',
      '生成密码',
      'mot de passe fort',
    ],
    tools: ['security-gen'],
  },
  {
    phrases: [
      'сравнить файлы',
      'найти отличия',
      'что изменилось в договоре',
      'compare documents',
      'find differences',
      '差分比較',
      '차이 비교',
      'مقارنة الملفات',
      '对比差异',
      'comparer documents',
    ],
    tools: ['text-diff', 'pdf-diff', 'office-diff'],
  },
  {
    phrases: [
      'распаковать архив',
      'создать архив',
      'сжать в zip',
      'unzip',
      'extract zip',
      '解凍',
      '압축 풀기',
      'فك ضغط',
      '解压',
      'décompresser',
    ],
    tools: ['zip-studio'],
  },
  {
    phrases: [
      'распознать текст',
      'текст с картинки',
      'текст со скана',
      'ocr',
      'image to text',
      '文字起こし',
      '텍스트 추출',
      'استخراج النص',
      '图片识字',
      'reconnaissance texte',
    ],
    tools: ['ocr-studio', 'pdf-to-text'],
  },
  {
    phrases: [
      'отсканировать qr',
      'считать штрихкод',
      'создать куар',
      'scan qr',
      'read barcode',
      'バーコード',
      '큐알',
      'باركود',
      '二维码',
      'scanner qr',
    ],
    tools: ['qr-scanner', 'qr-studio', 'barcode-gen'],
  },
];

function normalizeSearch(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е');
}

export function matchesToolSearch(tool: ToolDefinition, rawQuery: string, lang: Lang): boolean {
  const q = normalizeSearch(rawQuery);
  if (!q) return true;

  const loc = getToolText(tool, lang);
  const haystack = normalizeSearch(
    [
      tool.title,
      tool.shortTitle,
      tool.description,
      tool.formats,
      tool.id,
      loc.title,
      loc.shortTitle,
      loc.description,
      loc.categoryLabel,
      getToolFormats(tool, lang),
      ...tool.keywords,
    ].join(' ')
  );

  if (haystack.includes(q)) return true;

  const tokens = q.split(/[\s,]+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((tok) => haystack.includes(tok))) {
    return true;
  }

  for (const cluster of INTENT_CLUSTERS) {
    if (!cluster.tools.includes(tool.id)) continue;
    const hit = cluster.phrases.some((phrase) => {
      const p = normalizeSearch(phrase);
      if (q.includes(p) || p.includes(q)) return true;
      const pTokens = p.split(/\s+/);
      return tokens.length >= 2 && tokens.every((tok) => pTokens.some((pt) => pt.includes(tok)));
    });
    if (hit) return true;
  }

  return false;
}
