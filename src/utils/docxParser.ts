import JSZip from 'jszip';

export type DocxBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string; runs: { text: string; bold: boolean; italic: boolean }[]; isListItem?: boolean }
  | { type: 'table'; rows: string[][] };

export interface DocxMedia {
  name: string;
  mime: string;
  blob: Blob;
  url: string;
}

export interface ParsedDocx {
  blocks: DocxBlock[];
  plainText: string;
  markdown: string;
  media: DocxMedia[];
  meta: {
    title: string;
    creator: string;
    created: string;
    modified: string;
  };
  stats: {
    words: number;
    chars: number;
    paragraphs: number;
    tables: number;
    images: number;
  };
}

function getTagText(el: Element, tagName: string): string {
  const found = el.getElementsByTagName(tagName)[0];
  return found?.textContent?.trim() ?? '';
}

function guessImageMime(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  return 'image/jpeg';
}

function extractParagraphData(pEl: Element): {
  style: string;
  isListItem: boolean;
  runs: { text: string; bold: boolean; italic: boolean }[];
  text: string;
} {
  let style = '';
  let isListItem = false;

  const pPr = Array.from(pEl.children).find((c) => c.localName === 'pPr');
  if (pPr) {
    const pStyle = Array.from(pPr.children).find((c) => c.localName === 'pStyle');
    if (pStyle) {
      style = pStyle.getAttribute('w:val') || pStyle.getAttribute('val') || '';
    }
    if (Array.from(pPr.children).some((c) => c.localName === 'numPr')) {
      isListItem = true;
    }
  }

  const runs: { text: string; bold: boolean; italic: boolean }[] = [];
  const collectRuns = (node: Element) => {
    for (const child of Array.from(node.children)) {
      if (child.localName === 'r') {
        const rPr = Array.from(child.children).find((c) => c.localName === 'rPr');
        const bold = Boolean(rPr && Array.from(rPr.children).some((c) => c.localName === 'b'));
        const italic = Boolean(rPr && Array.from(rPr.children).some((c) => c.localName === 'i'));

        let chunkText = '';
        for (const rc of Array.from(child.children)) {
          if (rc.localName === 't') {
            chunkText += rc.textContent ?? '';
          } else if (rc.localName === 'tab') {
            chunkText += '  ';
          } else if (rc.localName === 'br') {
            chunkText += '\n';
          }
        }
        if (chunkText) {
          runs.push({ text: chunkText, bold, italic });
        }
      } else if (child.localName === 'hyperlink') {
        collectRuns(child);
      }
    }
  };

  collectRuns(pEl);
  const text = runs.map((r) => r.text).join('').trim();
  return { style, isListItem, runs, text };
}

export async function parseDocxFile(file: File): Promise<ParsedDocx> {
  const buf = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buf);

  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    const lang = (typeof document !== 'undefined' ? document.documentElement.lang : 'ru') || 'ru';
    const msgs: Record<string, string> = {
      ru: 'Внутри файла не найден word/document.xml. Убедитесь, что это корректный .docx документ.',
      en: 'word/document.xml was not found inside the file. Make sure this is a valid .docx document.',
      ja: 'ファイル内に word/document.xml が見つかりません。有効な .docx 文書か確認してください。',
      ko: '파일 안에서 word/document.xml을 찾을 수 없습니다. 올바른 .docx 문서인지 확인하세요.',
      ar: 'لم يتم العثور على word/document.xml داخل الملف. تأكد من أنه مستند .docx صالح.',
      zh: '未在文件中找到 word/document.xml，请确认该文件为有效的 .docx 文档。',
      fr: 'word/document.xml est introuvable dans le fichier. Vérifiez qu’il s’agit d’un document .docx valide.',
    };
    throw new Error(msgs[lang] || msgs.en);
  }

  const docXmlStr = await docXmlFile.async('string');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(docXmlStr, 'application/xml');
  const body = Array.from(xmlDoc.documentElement.children).find((c) => c.localName === 'body');

  const blocks: DocxBlock[] = [];
  let paragraphCount = 0;
  let tableCount = 0;

  if (body) {
    for (const child of Array.from(body.children)) {
      if (child.localName === 'p') {
        const { style, isListItem, runs, text } = extractParagraphData(child);
        if (!text) continue;
        paragraphCount += 1;

        const sLower = style.toLowerCase();
        if (sLower.includes('heading1') || sLower === 'title' || sLower === '1') {
          blocks.push({ type: 'heading', level: 1, text });
        } else if (sLower.includes('heading2') || sLower === 'subtitle' || sLower === '2') {
          blocks.push({ type: 'heading', level: 2, text });
        } else if (sLower.includes('heading3') || sLower === '3') {
          blocks.push({ type: 'heading', level: 3, text });
        } else {
          blocks.push({ type: 'paragraph', text, runs, isListItem });
        }
      } else if (child.localName === 'tbl') {
        const rows: string[][] = [];
        for (const tr of Array.from(child.children)) {
          if (tr.localName !== 'tr') continue;
          const rowCells: string[] = [];
          for (const tc of Array.from(tr.children)) {
            if (tc.localName !== 'tc') continue;
            const cellParagraphs = Array.from(tc.children)
              .filter((c) => c.localName === 'p')
              .map((p) => extractParagraphData(p).text)
              .filter(Boolean);
            rowCells.push(cellParagraphs.join(' '));
          }
          if (rowCells.length > 0) rows.push(rowCells);
        }
        if (rows.length > 0) {
          tableCount += 1;
          blocks.push({ type: 'table', rows });
        }
      }
    }
  }

  // Metadata
  const meta = { title: '', creator: '', created: '', modified: '' };
  const coreXmlFile = zip.file('docProps/core.xml');
  if (coreXmlFile) {
    const coreXml = parser.parseFromString(await coreXmlFile.async('string'), 'application/xml');
    meta.title = getTagText(coreXml.documentElement, 'dc:title');
    meta.creator = getTagText(coreXml.documentElement, 'dc:creator');
    meta.created = getTagText(coreXml.documentElement, 'dcterms:created');
    meta.modified = getTagText(coreXml.documentElement, 'dcterms:modified');
  }

  // Embedded media
  const media: DocxMedia[] = [];
  const mediaEntries = Object.values(zip.files).filter(
    (entry) => !entry.dir && entry.name.startsWith('word/media/')
  );
  for (const entry of mediaEntries) {
    const blob = await entry.async('blob');
    const name = entry.name.replace('word/media/', '');
    const mime = guessImageMime(name);
    const typedBlob = new Blob([blob], { type: mime });
    media.push({
      name,
      mime,
      blob: typedBlob,
      url: URL.createObjectURL(typedBlob),
    });
  }

  const plainParts: string[] = [];
  const mdParts: string[] = [];

  for (const b of blocks) {
    if (b.type === 'heading') {
      plainParts.push(b.text);
      mdParts.push(`${'#'.repeat(b.level)} ${b.text}`);
    } else if (b.type === 'paragraph') {
      plainParts.push(b.isListItem ? `• ${b.text}` : b.text);
      const mdRuns = b.runs
        .map((r) => {
          if (r.bold && r.italic) return `***${r.text}***`;
          if (r.bold) return `**${r.text}**`;
          if (r.italic) return `*${r.text}*`;
          return r.text;
        })
        .join('')
        .trim();
      mdParts.push(b.isListItem ? `- ${mdRuns}` : mdRuns);
    } else if (b.type === 'table') {
      plainParts.push(b.rows.map((r) => r.join('\t')).join('\n'));
      const header = b.rows[0] ?? [];
      const sep = header.map(() => '---');
      const lines = [
        `| ${header.join(' | ')} |`,
        `| ${sep.join(' | ')} |`,
        ...b.rows.slice(1).map((r) => `| ${r.join(' | ')} |`),
      ];
      mdParts.push(lines.join('\n'));
    }
  }

  const plainText = plainParts.join('\n\n');
  const markdown = mdParts.join('\n\n');
  const words = plainText.trim() ? plainText.trim().split(/\s+/).length : 0;

  return {
    blocks,
    plainText,
    markdown,
    media,
    meta,
    stats: {
      words,
      chars: plainText.length,
      paragraphs: paragraphCount,
      tables: tableCount,
      images: media.length,
    },
  };
}
