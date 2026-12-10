import { ToolId } from '../types/tools';

export function matchToolsForFile(fileName: string, mimeType = ''): ToolId[] {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf' || mimeType === 'application/pdf') {
    return [
      'pdf-compress',
      'pdf-merge',
      'pdf-split',
      'pdf-to-text',
      'pdf-to-excel',
      'pdf-form-fill',
      'pdf-to-images',
      'pdf-sign',
    ];
  }
  if (ext === 'pptx') {
    return ['pptx-viewer', 'file-inspector', 'zip-studio', 'batch-rename'];
  }
  if (ext === 'epub' || ext === 'fb2') {
    return ['ebook-reader', 'file-inspector'];
  }
  if (['ttf', 'otf', 'woff', 'woff2'].includes(ext)) {
    return ['font-inspector', 'file-inspector'];
  }
  if (ext === 'heic' || ext === 'heif') {
    return ['heic-converter', 'image-compress', 'image-resize', 'image-exif'];
  }
  if (ext === 'svg' || mimeType === 'image/svg+xml') {
    return ['svg-minifier', 'svg-to-png', 'favicon-gen', 'image-palette'];
  }
  if (['png', 'jpg', 'jpeg', 'webp', 'avif', 'bmp'].includes(ext) || mimeType.startsWith('image/')) {
    return [
      'image-compress',
      'image-bg-remove',
      'image-convert',
      'image-resize',
      'image-watermark',
      'image-to-svg',
      'image-exif',
      'ocr-studio',
      'batch-rename',
    ];
  }
  if (['xlsx', 'xls', 'ods', 'csv', 'tsv'].includes(ext)) {
    return ['excel-viewer', 'excel-convert', 'excel-merge', 'csv-json', 'excel-split', 'chart-maker'];
  }
  if (['docx', 'doc', 'rtf'].includes(ext)) {
    return ['word-reader', 'word-to-pdf', 'word-tables-to-excel', 'word-template', 'office-diff'];
  }
  if (['json', 'yaml', 'yml', 'xml', 'toml', 'sql', 'js', 'ts', 'css', 'html', 'md'].includes(ext)) {
    return ['json-studio', 'config-convert', 'code-minifier', 'sql-formatter', 'text-diff', 'markdown-editor'];
  }
  if (['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'].includes(ext) || mimeType.startsWith('audio/')) {
    return ['audio-convert', 'audio-trim', 'audio-studio', 'subtitle-editor', 'file-crypto'];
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
}

export function inferTextFileFromClipboard(text: string): { file: File; matchedIds: ToolId[] } {
  const trimmed = text.trim();
  let filename = 'pasted-text.txt';
  let mime = 'text/plain;charset=utf-8';
  let matchedIds: ToolId[] = ['text-counter', 'text-typograf', 'text-to-pdf', 'text-to-word', 'text-diff', 'qr-studio'];

  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      JSON.parse(trimmed);
      filename = 'pasted-data.json';
      mime = 'application/json;charset=utf-8';
      matchedIds = ['json-studio', 'config-convert', 'csv-json', 'code-minifier', 'chart-maker'];
    } catch {
      // keep plain text
    }
  } else if (/^https?:\/\/\S+$/i.test(trimmed)) {
    filename = 'pasted-link.txt';
    matchedIds = ['qr-studio', 'url-utm', 'og-previewer', 'base64-url'];
  } else if (/^curl\s+/i.test(trimmed)) {
    filename = 'request-curl.txt';
    matchedIds = ['curl-converter', 'http-seo-gen', 'json-studio'];
  } else if (/^(eyJ[a-zA-Z0-9_-]+\.eyJ[a-zA-Z0-9_-]+)/.test(trimmed)) {
    filename = 'token.jwt.txt';
    matchedIds = ['jwt-timestamp', 'base64-url', 'token-counter'];
  } else if (trimmed.includes('<svg') && trimmed.includes('</svg>')) {
    filename = 'pasted-graphic.svg';
    mime = 'image/svg+xml;charset=utf-8';
    matchedIds = ['svg-minifier', 'svg-to-png', 'favicon-gen'];
  } else if (/^(SELECT|INSERT|UPDATE|DELETE|CREATE|WITH)\s+/i.test(trimmed)) {
    filename = 'query.sql';
    matchedIds = ['sql-formatter', 'code-minifier', 'text-diff'];
  } else if (trimmed.includes('\n') && (trimmed.includes(',') || trimmed.includes(';')) && trimmed.split('\n').length >= 2) {
    filename = 'pasted-table.csv';
    mime = 'text/csv;charset=utf-8';
    matchedIds = ['csv-json', 'excel-viewer', 'chart-maker', 'list-cleaner'];
  }

  return {
    file: new File([text], filename, { type: mime }),
    matchedIds,
  };
}
