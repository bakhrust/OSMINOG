export interface SeoRouteAlias {
  path: string;
  toolId: string;
  title: string;
  description: string;
}

export const SEO_TOOL_ALIASES: SeoRouteAlias[] = [
  {
    path: 'pdf-to-word',
    toolId: 'pdf-to-text',
    title: 'PDF в Word (DOCX) и текст онлайн бесплатно — Osminog',
    description:
      'Конвертируйте PDF в редактируемый Word (.docx) или TXT прямо в браузере. Без отправки файлов на сервер, бесплатно и без регистрации в Osminog.',
  },
  {
    path: 'pdf-to-jpg',
    toolId: 'pdf-to-images',
    title: 'PDF в JPG и PNG онлайн бесплатно — Osminog',
    description:
      'Преобразуйте страницы PDF в качественные картинки JPG или PNG и скачайте одним ZIP-архивом. Локальная обработка в браузере в Osminog.',
  },
  {
    path: 'jpg-to-pdf',
    toolId: 'images-to-pdf',
    title: 'JPG и фото в PDF онлайн бесплатно — Osminog',
    description:
      'Объедините фотографии JPG и PNG в один многостраничный PDF-документ формата A4 прямо в браузере без загрузки на сервер.',
  },
  {
    path: 'merge-pdf',
    toolId: 'pdf-merge',
    title: 'Объединить PDF файлы онлайн бесплатно — Osminog',
    description:
      'Склейте несколько PDF-документов в один файл в нужном порядке за секунду. 100% приватная обработка на вашем устройстве.',
  },
  {
    path: 'compress-pdf',
    toolId: 'pdf-compress',
    title: 'Сжать PDF онлайн без потери качества бесплатно — Osminog',
    description:
      'Уменьшите размер PDF-файла для почты и госуслуг локально в браузере. Без ограничений и без отправки документов в интернет.',
  },
  {
    path: 'remove-background',
    toolId: 'image-bg-remove',
    title: 'Удалить фон с фото онлайн бесплатно (PNG) — Osminog',
    description:
      'Быстро уберите однотонный фон с подписи, печати, логотипа или фото и скачайте прозрачный PNG прямо в браузере.',
  },
  {
    path: 'compress-image',
    toolId: 'image-compress',
    title: 'Сжать фото PNG, JPEG, WebP онлайн бесплатно — Osminog',
    description:
      'Уменьшайте размер фотографий и картинок с контролем качества и выгрузкой в ZIP без отправки на сервер.',
  },
  {
    path: 'qr-generator',
    toolId: 'qr-studio',
    title: 'Генератор QR-кодов онлайн бесплатно (SVG / PNG) — Osminog',
    description:
      'Создайте QR-код для ссылки, текста или Wi-Fi с выбором цвета и скачайте в SVG или PNG бесплатно в Osminog.',
  },
];
