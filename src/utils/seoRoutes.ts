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
    title: 'PDF в Word (DOCX) и текст онлайн бесплатно — Octopus',
    description:
      'Конвертируйте PDF в редактируемый Word (.docx) или TXT прямо в браузере. Без отправки файлов на сервер, бесплатно и без регистрации в Octopus.',
  },
  {
    path: 'pdf-to-jpg',
    toolId: 'pdf-to-images',
    title: 'PDF в JPG и PNG онлайн бесплатно — Octopus',
    description:
      'Преобразуйте страницы PDF в качественные картинки JPG или PNG и скачайте одним ZIP-архивом. Локальная обработка в браузере в Octopus.',
  },
  {
    path: 'jpg-to-pdf',
    toolId: 'images-to-pdf',
    title: 'JPG и фото в PDF онлайн бесплатно — Octopus',
    description:
      'Объедините фотографии JPG и PNG в один многостраничный PDF-документ формата A4 прямо в браузере без загрузки на сервер.',
  },
  {
    path: 'merge-pdf',
    toolId: 'pdf-merge',
    title: 'Объединить PDF файлы онлайн бесплатно — Octopus',
    description:
      'Склейте несколько PDF-документов в один файл в нужном порядке за секунду. 100% приватная обработка на вашем устройстве.',
  },
  {
    path: 'compress-pdf',
    toolId: 'pdf-compress',
    title: 'Сжать PDF онлайн без потери качества бесплатно — Octopus',
    description:
      'Уменьшите размер PDF-файла для почты и госуслуг локально в браузере. Без ограничений и без отправки документов в интернет.',
  },
  {
    path: 'remove-background',
    toolId: 'image-bg-remove',
    title: 'Удалить фон с фото онлайн бесплатно (PNG) — Octopus',
    description:
      'Быстро уберите однотонный фон с подписи, печати, логотипа или фото и скачайте прозрачный PNG прямо в браузере.',
  },
  {
    path: 'compress-image',
    toolId: 'image-compress',
    title: 'Сжать фото PNG, JPEG, WebP онлайн бесплатно — Octopus',
    description:
      'Уменьшайте размер фотографий и картинок с контролем качества и выгрузкой в ZIP без отправки на сервер.',
  },
  {
    path: 'qr-generator',
    toolId: 'qr-studio',
    title: 'Генератор QR-кодов онлайн бесплатно (SVG / PNG) — Octopus',
    description:
      'Создайте QR-код для ссылки, текста или Wi-Fi с выбором цвета и скачайте в SVG или PNG бесплатно в Octopus.',
  },
  {
    path: 'ocr',
    toolId: 'ocr-studio',
    title: 'Распознать текст с фото онлайн (OCR) бесплатно — Octopus',
    description:
      'Извлеките текст со сканов, фотографий и скриншотов на русском и английском языке локально в браузере без отправки на сервер.',
  },
  {
    path: 'id-photo',
    toolId: 'id-photo',
    title: 'Фото на паспорт, визу и 3×4 онлайн бесплатно — Octopus',
    description:
      'Подготовьте фото на документы 3×4, 35×45 или визу с выравниванием и печатным листом 10×15 прямо в браузере.',
  },
  {
    path: 'gif-maker',
    toolId: 'gif-studio',
    title: 'Конвертер видео и фото в GIF онлайн бесплатно — Octopus',
    description:
      'Сделайте GIF-анимацию из видео MP4/WebM или серии картинок прямо в браузере без водяных знаков.',
  },
  {
    path: 'screen-recorder',
    toolId: 'screen-recorder',
    title: 'Запись экрана онлайн со звуком бесплатно — Octopus',
    description:
      'Запишите экран, окно или вкладку со звуком микрофона и сохраните видео в WebM без установки программ.',
  },
  {
    path: 'protect-pdf',
    toolId: 'pdf-protect',
    title: 'Поставить и снять пароль с PDF онлайн бесплатно — Octopus',
    description:
      'Зашифруйте PDF-документ паролем или удалите пароль локально на устройстве без отправки файлов на сервер.',
  },
];
