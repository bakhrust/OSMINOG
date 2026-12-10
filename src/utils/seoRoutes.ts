export interface SeoRouteAlias {
  path: string;
  toolId: string;
  title: string;
  description: string;
  enTitle: string;
  enDescription: string;
}

export const SEO_TOOL_ALIASES: SeoRouteAlias[] = [
  {
    path: 'pdf-to-word',
    toolId: 'pdf-to-text',
    title: 'PDF в Word (DOCX) и текст онлайн бесплатно — InTab',
    description:
      'Конвертируйте PDF в редактируемый Word (.docx) или TXT прямо в браузере. Без отправки файлов на сервер, бесплатно и без регистрации в InTab.',
    enTitle: 'PDF to Word Converter Online Free (DOCX) — InTab',
    enDescription:
      'Convert PDF to editable Word (.docx) or plain text directly in your browser. Zero server uploads, 100% free and private with InTab.',
  },
  {
    path: 'word-to-pdf',
    toolId: 'word-to-pdf',
    title: 'Конвертер Word (DOCX) в PDF онлайн бесплатно — InTab',
    description:
      'Превратите документ Word (.docx) в аккуратный многостраничный PDF прямо в браузере. Локальная обработка без отправки файлов на сервер в InTab.',
    enTitle: 'Word to PDF Converter (DOCX) Online Free — InTab',
    enDescription:
      'Convert Word (.docx) documents into crisp multi-page PDF files directly in your browser. 100% free, private, and without file uploads.',
  },
  {
    path: 'pdf-to-jpg',
    toolId: 'pdf-to-images',
    title: 'PDF в JPG и PNG онлайн бесплатно — InTab',
    description:
      'Преобразуйте страницы PDF в качественные картинки JPG или PNG и скачайте одним ZIP-архивом. Локальная обработка в браузере в InTab.',
    enTitle: 'PDF to JPG & PNG Converter Online Free — InTab',
    enDescription:
      'Convert PDF pages into crisp JPG or PNG images and download them in one ZIP archive. Processed locally in your browser with no uploads.',
  },
  {
    path: 'jpg-to-pdf',
    toolId: 'images-to-pdf',
    title: 'JPG и фото в PDF онлайн бесплатно — InTab',
    description:
      'Объедините фотографии JPG и PNG в один многостраничный PDF-документ формата A4 прямо в браузере без загрузки на сервер.',
    enTitle: 'JPG & PNG to PDF Converter Online Free — InTab',
    enDescription:
      'Combine JPG, PNG, and WebP photos into a clean multi-page A4 PDF document right in your browser without uploading files to any server.',
  },
  {
    path: 'merge-pdf',
    toolId: 'pdf-merge',
    title: 'Объединить PDF файлы онлайн бесплатно — InTab',
    description:
      'Склейте несколько PDF-документов в один файл в нужном порядке за секунду. 100% приватная обработка на вашем устройстве.',
    enTitle: 'Merge PDF Files Online Free — Combine PDFs | InTab',
    enDescription:
      'Combine multiple PDF documents into a single file in any order in seconds. 100% private local processing directly on your device.',
  },
  {
    path: 'compress-pdf',
    toolId: 'pdf-compress',
    title: 'Сжать PDF онлайн без потери качества бесплатно — InTab',
    description:
      'Уменьшите размер PDF-файла для почты и госуслуг локально в браузере. Без ограничений и без отправки документов в интернет.',
    enTitle: 'Compress PDF Online Free — Reduce File Size | InTab',
    enDescription:
      'Shrink PDF file size for email and uploads without losing readability. Processed locally in your browser with zero server storage.',
  },
  {
    path: 'remove-background',
    toolId: 'image-bg-remove',
    title: 'Удалить фон с фото онлайн бесплатно (PNG) — InTab',
    description:
      'Быстро уберите однотонный фон с подписи, печати, логотипа или фото и скачайте прозрачный PNG прямо в браузере.',
    enTitle: 'Remove Background from Image Online Free — InTab',
    enDescription:
      'Quickly remove solid backgrounds from signatures, logos, stamps, and photos and export a transparent PNG locally in your browser.',
  },
  {
    path: 'compress-image',
    toolId: 'image-compress',
    title: 'Сжать фото PNG, JPEG, WebP онлайн бесплатно — InTab',
    description:
      'Уменьшайте размер фотографий и картинок с контролем качества и выгрузкой в ZIP без отправки на сервер.',
    enTitle: 'Compress Images (PNG, JPG, WebP) Online Free — InTab',
    enDescription:
      'Reduce photo and image file sizes with quality control and batch ZIP download. Runs 100% privately in your browser with zero limits.',
  },
  {
    path: 'qr-generator',
    toolId: 'qr-studio',
    title: 'Генератор QR-кодов онлайн бесплатно (SVG / PNG) — InTab',
    description:
      'Создайте QR-код для ссылки, текста или Wi-Fi с выбором цвета и скачайте в SVG или PNG бесплатно в InTab.',
    enTitle: 'QR Code Generator Online Free (SVG & PNG) — InTab',
    enDescription:
      'Create custom QR codes for URLs, text, or Wi-Fi with custom colors and download high-resolution SVG or PNG files free in InTab.',
  },
  {
    path: 'ocr',
    toolId: 'ocr-studio',
    title: 'Распознать текст с фото онлайн (OCR) бесплатно — InTab',
    description:
      'Извлеките текст со сканов, фотографий и скриншотов на русском и английском языке локально в браузере без отправки на сервер.',
    enTitle: 'Online OCR — Extract Text from Image Free | InTab',
    enDescription:
      'Recognize and copy text from scans, photos, and screenshots directly in your browser with zero server uploads and no registration.',
  },
  {
    path: 'id-photo',
    toolId: 'id-photo',
    title: 'Фото на паспорт, визу и 3×4 онлайн бесплатно — InTab',
    description:
      'Подготовьте фото на документы 3×4, 35×45 или визу с выравниванием и печатным листом 10×15 прямо в браузере.',
    enTitle: 'Passport & Visa ID Photo Maker Online Free — InTab',
    enDescription:
      'Prepare compliant passport, visa, and ID photos with alignment guides and printable 10x15 sheets locally right in your browser.',
  },
  {
    path: 'gif-maker',
    toolId: 'gif-studio',
    title: 'Конвертер видео и фото в GIF онлайн бесплатно — InTab',
    description:
      'Сделайте GIF-анимацию из видео MP4/WebM или серии картинок прямо в браузере без водяных знаков.',
    enTitle: 'Video & Photos to GIF Maker Online Free — InTab',
    enDescription:
      'Turn MP4 and WebM video clips or image sequences into smooth animated GIFs right in your browser with zero watermarks or uploads.',
  },
  {
    path: 'screen-recorder',
    toolId: 'screen-recorder',
    title: 'Запись экрана онлайн со звуком бесплатно — InTab',
    description:
      'Запишите экран, окно или вкладку со звуком микрофона и сохраните видео в WebM без установки программ.',
    enTitle: 'Online Screen Recorder with Audio Free — InTab',
    enDescription:
      'Record your screen, application window, or browser tab with microphone audio and save locally as WebM with no installation.',
  },
  {
    path: 'protect-pdf',
    toolId: 'pdf-protect',
    title: 'Поставить и снять пароль с PDF онлайн бесплатно — InTab',
    description:
      'Зашифруйте PDF-документ паролем или удалите пароль локально на устройстве без отправки файлов на сервер.',
    enTitle: 'Protect & Unlock PDF with Password Online — InTab',
    enDescription:
      'Encrypt confidential PDF documents with a password or unlock restrictions locally on your device without server uploads.',
  },
  {
    path: 'trim-video',
    toolId: 'video-trim',
    title: 'Обрезать видео онлайн бесплатно в браузере — InTab',
    description:
      'Вырежьте нужный фрагмент из MP4 или WebM видео на устройстве без загрузки на сервер и без водяных знаков.',
    enTitle: 'Trim & Cut Video Online Free in Browser — InTab',
    enDescription:
      'Cut the exact clip you need from MP4 or WebM videos directly on your device with zero server uploads and no watermarks.',
  },
  {
    path: 'video-frames',
    toolId: 'video-frames',
    title: 'Сделать стоп-кадр и раскадровку из видео онлайн — InTab',
    description:
      'Сохраните любой кадр видео в PNG/JPEG или выгрузите серию сцен в ZIP-архив прямо в браузере.',
    enTitle: 'Extract Video Frames to PNG / JPG Online — InTab',
    enDescription:
      'Capture crisp still frames from any video as PNG or JPEG, or export a storyboard sequence batch in a ZIP archive locally.',
  },
  {
    path: 'video-to-audio',
    toolId: 'video-to-audio',
    title: 'Извлечь звук из видео в WAV онлайн бесплатно — InTab',
    description:
      'Выделите чистую аудиодорожку WAV из MP4, WebM или MOV локально на вашем устройстве.',
    enTitle: 'Extract Audio from Video (WAV) Online Free — InTab',
    enDescription:
      'Separate a clean uncompressed WAV audio track from MP4, WebM, or MOV video files locally in your browser without server uploads.',
  },
  {
    path: 'compress-video',
    toolId: 'video-studio',
    title: 'Сжать видео и убрать звук онлайн бесплатно — InTab',
    description:
      'Уменьшите вес видео, настройте разрешение, битрейт, FPS и при необходимости удалите звук прямо в браузере.',
    enTitle: 'Compress Video & Mute Audio Online Free — InTab',
    enDescription:
      'Shrink video file size, adjust resolution, bitrate, or FPS, and optionally strip audio tracks directly inside your browser.',
  },
  {
    path: 'audio-trim',
    toolId: 'audio-trim',
    title: 'Обрезка и склейка аудио (MP3 / WAV) онлайн бесплатно — InTab',
    description:
      'Вырезайте фрагменты аудио на звуковой волне, настраивайте fade-in/out и склеивайте треки в WAV без отправки на сервер.',
    enTitle: 'Audio Trimmer & Merger (MP3 / WAV) Online — InTab',
    enDescription:
      'Cut audio waveforms precisely, apply smooth fade-in or fade-out effects, and merge audio tracks into WAV locally in your browser.',
  },
  {
    path: 'voice-recorder',
    toolId: 'voice-recorder',
    title: 'Онлайн-диктофон с записью голоса в WAV и WebM — InTab',
    description:
      'Запишите голос с микрофона с визуальной волной, паузой и мгновенным сохранением в чистый WAV прямо в браузере.',
    enTitle: 'Online Voice Recorder (WAV & WebM) Free — InTab',
    enDescription:
      'Record voice audio from your microphone with live waveform preview, pause control, and instant clean WAV download in browser.',
  },
  {
    path: 'word-counter',
    toolId: 'text-counter',
    title: 'Подсчёт слов, знаков и времени чтения онлайн — InTab',
    description:
      'Узнайте точное число слов, символов с пробелами и без, абзацев, время чтения и частоту ключевых слов в тексте.',
    enTitle: 'Word, Character & Reading Time Counter — InTab',
    enDescription:
      'Count exact words, characters with and without spaces, paragraphs, reading time, and keyword frequency instantly in browser.',
  },
  {
    path: 'file-crypto',
    toolId: 'file-crypto',
    title: 'Шифрование файлов и текста AES-256 онлайн бесплатно — InTab',
    description:
      'Зашифруйте любой файл или текст паролем с криптографическим алгоритмом AES-256-GCM локально в браузере.',
    enTitle: 'Encrypt Files & Text with AES-256 Online — InTab',
    enDescription:
      'Lock sensitive files or text with authenticated AES-256-GCM password encryption locally via Web Crypto API in your browser.',
  },
  {
    path: 'curl-converter',
    toolId: 'curl-converter',
    title: 'Конвертер cURL в JavaScript Fetch, Axios и Python — InTab',
    description:
      'Мгновенный разбор cURL-запросов с заголовками и телом в готовый код JS fetch, Axios и Python requests.',
    enTitle: 'cURL to Fetch, Axios & Python Converter — InTab',
    enDescription:
      'Parse cURL HTTP requests with headers, auth, and JSON payload into clean JavaScript fetch, Axios, and Python requests code.',
  },
  {
    path: 'receipt-generator',
    toolId: 'receipt-gen',
    title: 'Генератор товарного чека и квитанции в PDF бесплатно — InTab',
    description:
      'Оформите товарный чек со списком позиций, скидкой и итогом и сохраните в PDF на своём устройстве.',
    enTitle: 'Free Sales Receipt & Voucher PDF Maker — InTab',
    enDescription:
      'Create clean itemized sales receipts and payment vouchers with discounts and totals, then export to PDF right in your browser.',
  },
  {
    path: 'unit-economics',
    toolId: 'unit-economics',
    title: 'Калькулятор юнит-экономики, маржи и точки безубыточности — InTab',
    description:
      'Рассчитайте чистую прибыль, налоги, комиссии WB/Ozon, ROI и точку безубыточности онлайн в браузере.',
    enTitle: 'Unit Economics, Margin & Break-Even Calc — InTab',
    enDescription:
      'Calculate net unit profit, contribution margin, marketplace commissions, taxes, ROI, and break-even volume free online.',
  },
  {
    path: 'pptx-to-pdf',
    toolId: 'pptx-viewer',
    title: 'Просмотр PowerPoint (.pptx) и конвертер в PDF / PNG — InTab',
    description:
      'Открывайте презентации PowerPoint (.pptx) со слайдами и заметками докладчика и сохраняйте в PDF или PNG прямо в браузере.',
    enTitle: 'Free PowerPoint (.pptx) Viewer & PDF Exporter — InTab',
    enDescription:
      'Open PowerPoint (.pptx) presentations with slides and speaker notes and export cleanly to PDF or PNG in your browser.',
  },
  {
    path: 'pdf-to-excel',
    toolId: 'pdf-to-excel',
    title: 'Извлечь таблицы из PDF в Excel (XLSX / CSV) бесплатно — InTab',
    description:
      'Автоматический разбор строк и столбцов из PDF-документов с экспортом в Excel (.xlsx) и CSV без загрузки на сервер.',
    enTitle: 'Extract PDF Tables to Excel (XLSX / CSV) Free — InTab',
    enDescription:
      'Detect tabular rows and columns in PDF pages and export clean Excel (.xlsx) and CSV spreadsheets locally.',
  },
  {
    path: 'fill-pdf-form',
    toolId: 'pdf-form-fill',
    title: 'Заполнить PDF форму онлайн бесплатно (AcroForm) — InTab',
    description:
      'Впишите данные в поля, чекбоксы и списки PDF-форм и закрепите результат (flatten) без отправки файлов на сервер.',
    enTitle: 'Free Interactive PDF Form Filler & Flattener — InTab',
    enDescription:
      'Fill text fields, checkboxes, radio buttons, and dropdowns inside interactive PDF AcroForms and flatten locally.',
  },
  {
    path: 'audio-converter',
    toolId: 'audio-convert',
    title: 'Конвертер аудио MP3, WAV, OGG, FLAC с изменением скорости — InTab',
    description:
      'Преобразование аудиоформатов с настройкой частоты дискретизации, моно/стерео, скорости и нормализации громкости.',
    enTitle: 'Free Audio Converter (MP3, WAV, OGG, WebM) — InTab',
    enDescription:
      'Convert MP3, WAV, OGG, M4A, and FLAC audio locally with sample rate, mono/stereo, speed, and loudness controls.',
  },
  {
    path: 'image-to-svg',
    toolId: 'image-to-svg',
    title: 'Конвертер PNG / JPG в векторный SVG (трассировка) — InTab',
    description:
      'Переводите растровые логотипы и иконки PNG или JPEG в чистый многоцветный или монохромный вектор SVG в браузере.',
    enTitle: 'PNG & JPG to SVG Vectorizer (Image Tracer) — InTab',
    enDescription:
      'Trace raster logos, icons, and illustrations from PNG or JPEG into clean multi-color or monochrome SVG vectors.',
  },
  {
    path: 'ssh-key-generator',
    toolId: 'ssh-key-gen',
    title: 'Генератор SSH-ключей (Ed25519 / ECDSA / RSA) онлайн — InTab',
    description:
      'Локальная генерация криптографических ключей OpenSSH .pub и PKCS#8 .pem в браузере через WebCrypto API.',
    enTitle: 'SSH Key Pair Generator (Ed25519 / ECDSA / RSA) — InTab',
    enDescription:
      'Generate OpenSSH .pub and PKCS#8 .pem key pairs locally in browser memory using WebCrypto API with SHA-256 fingerprint.',
  },
  {
    path: 'og-preview',
    toolId: 'og-previewer',
    title: 'Проверка OpenGraph превью для Telegram, X и Google — InTab',
    description:
      'Тестируйте вид ссылок и обложек 1200×630 в Telegram, X, Facebook и Google SERP и копируйте готовые мета-теги HTML.',
    enTitle: 'OpenGraph, Telegram, X & Google SERP Previewer — InTab',
    enDescription:
      'Preview social link cards and 1200×630 OG banners across Telegram, X, Facebook, and Google SERP with ready HTML meta tags.',
  },
  {
    path: 'epub-reader',
    toolId: 'ebook-reader',
    title: 'Читалка книг EPUB и FB2 с экспортом в TXT и PDF — InTab',
    description:
      'Открывайте электронные книги .epub и .fb2 в браузере с оглавлением, темами чтения и сохранением в TXT или PDF.',
    enTitle: 'Free EPUB & FB2 E-Book Reader & PDF Converter — InTab',
    enDescription:
      'Open .epub and .fb2 e-books right in your browser with chapters, Paper/Sepia/Night themes, and export to PDF or TXT.',
  },
  {
    path: 'chart-maker',
    toolId: 'chart-maker',
    title: 'Конструктор графиков и диаграмм (SVG / PNG) бесплатно — InTab',
    description:
      'Создавайте столбчатые, линейные и круговые диаграммы из таблицы или CSV и скачивайте чёткий вектор SVG или PNG 2×.',
    enTitle: 'Online Chart & Diagram Maker (SVG / PNG Export) — InTab',
    enDescription:
      'Create bar, line, area, pie, and donut charts from table rows or pasted CSV and download crisp SVG or 2x PNG.',
  },
  {
    path: 'batch-rename',
    toolId: 'batch-rename',
    title: 'Пакетное переименование файлов с выгрузкой в ZIP — InTab',
    description:
      'Массово добавляйте префиксы, нумерацию, замену по Regex и транслитерацию к десяткам файлов и скачивайте одним ZIP.',
    enTitle: 'Batch File Renamer & ZIP Packager Free — InTab',
    enDescription:
      'Bulk rename photos and documents using prefixes, zero-padded counters, regex replace, and Cyrillic/URL slug rules into ZIP.',
  },
  {
    path: 'font-preview',
    toolId: 'font-inspector',
    title: 'Просмотр шрифтов TTF, OTF, WOFF2 и генератор @font-face — InTab',
    description:
      'Тестируйте начертания, таблицу глифов и интервалы шрифта без установки в систему и копируйте готовый CSS @font-face.',
    enTitle: 'Font Inspector & @font-face CSS Generator — InTab',
    enDescription:
      'Preview TTF, OTF, WOFF, and WOFF2 fonts in browser without OS installation, browse glyphs, and generate @font-face CSS.',
  },
];
