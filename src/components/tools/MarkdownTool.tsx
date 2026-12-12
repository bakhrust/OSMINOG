import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Sparkles } from 'lucide-react';
import { copyToClipboard, downloadText } from '../../utils/format';
import { consumePendingHandoffText } from '../../utils/fileHandoff';
import { useLang } from '../../utils/langContext';
import type { Lang } from '../../utils/i18n';

const SAMPLE_MD_BY_LANG: Record<Lang, string> = {
  ru: `# Заголовок документа

Удобный редактор **Markdown** с мгновенным предпросмотром без отправки данных на сервер.

## Основные возможности
- Заголовки, списки и цитаты
- Выделение **жирным**, *курсивом* и \`кодом\`
- Безопасный экспорт в HTML или MD

> Всё вычисляется локально прямо в браузере.

\`\`\`ts
export const ready = true;
\`\`\``,
  en: `# Document Heading

Convenient **Markdown** editor with instant live preview without sending data to a server.

## Key Features
- Headings, lists, and blockquotes
- Formatting with **bold**, *italic*, and \`code\`
- Safe export to HTML or MD

> Everything runs locally right inside your browser.

\`\`\`ts
export const ready = true;
\`\`\``,
  ja: `# ドキュメント見出し

サーバーにデータを送信せず、リアルタイムでプレビューできる **Markdown** エディタです。

## 主な機能
- 見出し、リスト、引用ブロック
- **太字**、*斜体*、\`コード\` の装飾
- HTML または MD への安全な書き出し

> すべての処理はブラウザ内でローカル実行されます。

\`\`\`ts
export const ready = true;
\`\`\``,
  ko: `# 문서 제목

서버로 데이터를 전송하지 않고 즉시 미리보기할 수 있는 **Markdown** 편집기입니다.

## 주요 기능
- 제목, 목록 및 인용구
- **굵게**, *기울임*, \`코드\` 서식
- HTML 또는 MD로 안전하게 내보내기

> 모든 연산은 브라우저에서 로컬로 처리됩니다.

\`\`\`ts
export const ready = true;
\`\`\``,
  ar: `# عنوان المستند

محرر **Markdown** عملي مع معاينة فورية دون إرسال أي بيانات إلى الخادم.

## المزايا الأساسية
- العناوين والقوائم والاقتباسات
- تنسيق **عريض** و*مائل* و\`كود\`
- تصدير آمن إلى HTML أو MD

> تتم جميع العمليات محلياً داخل المتصفح.

\`\`\`ts
export const ready = true;
\`\`\``,
  zh: `# 文档标题

便捷的 **Markdown** 编辑器，支持即时实时预览，无需向服务器发送任何数据。

## 核心功能
- 标题、列表与引用块
- **粗体**、*斜体* 和 \`代码\` 标记
- 安全导出为 HTML 或 MD

> 所有计算均在浏览器本地直接完成。

\`\`\`ts
export const ready = true;
\`\`\``,
  fr: `# Titre du document

Éditeur **Markdown** pratique avec aperçu instantané sans envoi de données au serveur.

## Fonctionnalités clés
- Titres, listes et citations
- Mise en forme en **gras**, *italique* et \`code\`
- Export sécurisé en HTML ou MD

> Tout est calculé localement dans votre navigateur.

\`\`\`ts
export const ready = true;
\`\`\``,
};

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="px-1.5 py-0.5 text-xs font-mono bg-zinc-100 dark:bg-zinc-800 rounded">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#2563EB] underline"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const MarkdownTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [initialHandoff] = useState(() => consumePendingHandoffText());
  const [md, setMd] = useState(() => initialHandoff ?? SAMPLE_MD_BY_LANG[lang]);
  const [edited, setEdited] = useState(() => initialHandoff !== null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!edited) setMd(SAMPLE_MD_BY_LANG[lang]);
  }, [lang, edited]);

  const blocks = useMemo(() => {
    const lines = md.split('\n');
    const nodes: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (line.trim().startsWith('```')) {
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        nodes.push(
          <pre
            key={`code-${i}`}
            className="p-3.5 rounded-xl bg-zinc-900 text-zinc-100 font-mono text-xs overflow-x-auto my-3"
          >
            <code>{codeLines.join('\n')}</code>
          </pre>
        );
        i++;
        continue;
      }

      if (line.startsWith('### ')) {
        nodes.push(
          <h3 key={i} className="font-display text-base font-bold mt-4 mb-1.5">
            {renderInline(line.slice(4))}
          </h3>
        );
      } else if (line.startsWith('## ')) {
        nodes.push(
          <h2 key={i} className="font-display text-lg font-bold mt-5 mb-2">
            {renderInline(line.slice(3))}
          </h2>
        );
      } else if (line.startsWith('# ')) {
        nodes.push(
          <h1 key={i} className="font-display text-2xl font-extrabold mt-2 mb-3">
            {renderInline(line.slice(2))}
          </h1>
        );
      } else if (line.startsWith('> ')) {
        nodes.push(
          <blockquote
            key={i}
            className="px-4 py-2.5 my-3 bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm text-zinc-600 dark:text-zinc-300 italic"
          >
            {renderInline(line.slice(2))}
          </blockquote>
        );
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        const listItems: string[] = [];
        while (i < lines.length && (lines[i].startsWith('- ') || lines[i].startsWith('* '))) {
          listItems.push(lines[i].slice(2));
          i++;
        }
        nodes.push(
          <ul key={`ul-${i}`} className="list-disc pl-5 my-2.5 space-y-1 text-sm">
            {listItems.map((item, idx) => (
              <li key={idx}>{renderInline(item)}</li>
            ))}
          </ul>
        );
        continue;
      } else if (line.trim() === '---') {
        nodes.push(<hr key={i} className="my-4 border-zinc-200 dark:border-zinc-800" />);
      } else if (line.trim() !== '') {
        nodes.push(
          <p key={i} className="text-sm leading-relaxed my-2 text-zinc-700 dark:text-zinc-300">
            {renderInline(line)}
          </p>
        );
      }
      i++;
    }
    return nodes;
  }, [md]);

  const toSafeHtmlDocument = () => {
    const escapedLines = md
      .split('\n')
      .map((l) => {
        if (l.startsWith('# ')) return `<h1>${escapeHtml(l.slice(2))}</h1>`;
        if (l.startsWith('## ')) return `<h2>${escapeHtml(l.slice(3))}</h2>`;
        if (l.startsWith('### ')) return `<h3>${escapeHtml(l.slice(4))}</h3>`;
        if (l.startsWith('- ')) return `<li>${escapeHtml(l.slice(2))}</li>`;
        if (!l.trim()) return '';
        return `<p>${escapeHtml(l)}</p>`;
      })
      .join('\n');
    return `<!doctype html>\n<html lang="${lang}"><meta charset="utf-8"><title>Document</title><body>\n${escapedLines}\n</body></html>`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setEdited(false);
            setMd(SAMPLE_MD_BY_LANG[lang]);
          }}
          className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-900"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#4A6E16] dark:text-[#B8F25C]" />
          <span>{tx('Загрузить пример')}</span>
        </button>
        <button
          type="button"
          onClick={async () => {
            if (await copyToClipboard(md)) {
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            }
          }}
          className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-900"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? tx('Скопировано') : tx('Копировать MD')}
        </button>
        <button
          type="button"
          onClick={() => downloadText(md, 'document.md', 'text/markdown;charset=utf-8')}
          className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-900"
        >
          <Download className="w-3.5 h-3.5" />
          .MD
        </button>
        <button
          type="button"
          onClick={() => downloadText(toSafeHtmlDocument(), 'document.html', 'text/html;charset=utf-8')}
          className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl"
        >
          <Download className="w-3.5 h-3.5" />
          {tx('Экспорт HTML')}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            {tx('Markdown исходник')}
          </div>
          <textarea
            value={md}
            onChange={(e) => {
              setEdited(true);
              setMd(e.target.value);
            }}
            className="w-full h-72 sm:h-[420px] p-4 font-mono text-sm sm:text-xs leading-relaxed bg-transparent resize-none focus:outline-none"
          />
        </div>

        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            {tx('Предпросмотр')}
          </div>
          <div className="h-72 sm:h-[420px] p-5 overflow-y-auto">{blocks}</div>
        </div>
      </div>
    </div>
  );
};
