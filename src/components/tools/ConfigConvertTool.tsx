import React, { useMemo, useState } from 'react';
import { dump as dumpYaml, load as loadYaml } from 'js-yaml';
import { ArrowLeftRight, Check, Copy, Download } from 'lucide-react';
import { copyToClipboard, downloadText } from '../../utils/format';
import { useLang } from '../../utils/langContext';

type ConfigFormat = 'yaml' | 'json' | 'xml';

const SAMPLE_YAML = `service: octopus-gateway
version: 2
ports:
  - 3000
  - 8443
security:
  localOnly: true
  maxUploadMb: 0
cors:
  allowedOrigins:
    - https://octopus.app
    - http://localhost:3000`;

function xmlNodeToObject(node: Element): unknown {
  const attrs: Record<string, string> = {};
  Array.from(node.attributes).forEach((attr) => {
    attrs[`@${attr.name}`] = attr.value;
  });

  const children = Array.from(node.children);
  if (children.length === 0) {
    const raw = (node.textContent ?? '').trim();
    let parsed: unknown = raw;
    if (raw === 'true') parsed = true;
    else if (raw === 'false') parsed = false;
    else if (raw !== '' && !Number.isNaN(Number(raw))) parsed = Number(raw);

    if (Object.keys(attrs).length > 0) {
      return raw ? { ...attrs, '#text': parsed } : attrs;
    }
    return parsed;
  }

  const obj: Record<string, unknown> = { ...attrs };
  for (const child of children) {
    const val = xmlNodeToObject(child);
    const key = child.nodeName;
    if (key in obj) {
      const existing = obj[key];
      obj[key] = Array.isArray(existing) ? [...existing, val] : [existing, val];
    } else {
      obj[key] = val;
    }
  }
  return obj;
}

function parseXmlToObject(xmlStr: string): unknown {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlStr, 'application/xml');
  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error('Ошибка синтаксиса XML');
  }
  const root = doc.documentElement;
  return { [root.nodeName]: xmlNodeToObject(root) };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeXmlTag(tag: string): string {
  const clean = tag.replace(/[^a-zA-Z0-9_-]/g, '_');
  return /^[a-zA-Z_]/.test(clean) ? clean : `item_${clean}`;
}

function objectToXmlLines(val: unknown, tag: string, indentLevel: number, indentStr: string): string[] {
  const pad = indentStr.repeat(indentLevel);
  const safeTag = sanitizeXmlTag(tag);

  if (val === null || val === undefined) {
    return [`${pad}<${safeTag} />`];
  }
  if (Array.isArray(val)) {
    return val.flatMap((item) => objectToXmlLines(item, safeTag, indentLevel, indentStr));
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    const attrs = entries.filter(([k]) => k.startsWith('@'));
    const body = entries.filter(([k]) => !k.startsWith('@'));
    const attrStr = attrs.map(([k, v]) => ` ${sanitizeXmlTag(k.slice(1))}="${escapeXml(String(v))}"`).join('');

    if (body.length === 0) {
      return [`${pad}<${safeTag}${attrStr} />`];
    }
    if (body.length === 1 && body[0][0] === '#text') {
      return [`${pad}<${safeTag}${attrStr}>${escapeXml(String(body[0][1]))}</${safeTag}>`];
    }
    const inner = body.flatMap(([k, v]) => objectToXmlLines(v, k, indentLevel + 1, indentStr));
    return [`${pad}<${safeTag}${attrStr}>`, ...inner, `${pad}</${safeTag}>`];
  }
  return [`${pad}<${safeTag}>${escapeXml(String(val))}</${safeTag}>`];
}

function serializeToXml(data: unknown, indentSpaces: number): string {
  const indentStr = ' '.repeat(indentSpaces);
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const entries = Object.entries(data as Record<string, unknown>);
    if (entries.length === 1) {
      return ['<?xml version="1.0" encoding="UTF-8"?>', ...objectToXmlLines(entries[0][1], entries[0][0], 0, indentStr)].join('\n');
    }
  }
  return ['<?xml version="1.0" encoding="UTF-8"?>', ...objectToXmlLines(data, 'root', 0, indentStr)].join('\n');
}

export const ConfigConvertTool: React.FC = () => {
  const { tx } = useLang();
  const [fromFmt, setFromFmt] = useState<ConfigFormat>('yaml');
  const [toFmt, setToFmt] = useState<ConfigFormat>('json');
  const [indent, setIndent] = useState(2);
  const [input, setInput] = useState(SAMPLE_YAML);
  const [copied, setCopied] = useState(false);

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: '', error: '' };
    try {
      let parsed: unknown;
      if (fromFmt === 'yaml') {
        parsed = loadYaml(input);
      } else if (fromFmt === 'json') {
        parsed = JSON.parse(input);
      } else {
        parsed = parseXmlToObject(input);
      }

      let out = '';
      if (toFmt === 'json') {
        out = JSON.stringify(parsed, null, indent);
      } else if (toFmt === 'yaml') {
        out = dumpYaml(parsed, { indent, lineWidth: 100 });
      } else {
        out = serializeToXml(parsed, indent);
      }
      return { output: out, error: '' };
    } catch (e) {
      return {
        output: '',
        error: e instanceof Error ? tx(e.message) : tx('Проверьте синтаксис входных данных'),
      };
    }
  }, [input, fromFmt, toFmt, indent, tx]);

  const swapFormats = () => {
    const prevFrom = fromFmt;
    setFromFmt(toFmt);
    setToFmt(prevFrom);
    if (output) setInput(output);
  };

  const handleCopy = async () => {
    if (output && (await copyToClipboard(output))) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={fromFmt}
            onChange={(e) => setFromFmt(e.target.value as ConfigFormat)}
            className="min-h-[38px] px-3 font-mono text-xs font-semibold uppercase bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
          >
            <option value="yaml">YAML</option>
            <option value="json">JSON</option>
            <option value="xml">XML</option>
          </select>

          <button
            type="button"
            onClick={swapFormats}
            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center border border-zinc-200 dark:border-zinc-700 rounded-md hover:border-zinc-900 dark:hover:border-zinc-300"
            title={tx('Поменять местами')}
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <select
            value={toFmt}
            onChange={(e) => setToFmt(e.target.value as ConfigFormat)}
            className="min-h-[38px] px-3 font-mono text-xs font-semibold uppercase bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
          >
            <option value="json">JSON</option>
            <option value="yaml">YAML</option>
            <option value="xml">XML</option>
          </select>

          <select
            value={indent}
            onChange={(e) => setIndent(Number(e.target.value))}
            className="min-h-[38px] px-2.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md"
          >
            <option value={2}>{tx('Отступ: 2 пробела')}</option>
            <option value={4}>{tx('Отступ: 4 пробела')}</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!output}
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] text-xs font-semibold text-white bg-zinc-950 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 rounded-md disabled:opacity-40"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? tx('Скопировано') : tx('Копировать')}
          </button>
          <button
            type="button"
            disabled={!output}
            onClick={() => downloadText(output, `converted.${toFmt}`)}
            className="inline-flex items-center gap-1.5 px-3 min-h-[38px] text-xs font-medium border border-zinc-200 dark:border-zinc-700 hover:border-zinc-900 dark:hover:border-zinc-300 rounded-md disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            .{toFmt.toUpperCase()}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 text-xs font-mono text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 rounded-lg bg-rose-50 dark:bg-rose-950/20">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={16}
          spellCheck={false}
          placeholder={`${tx('Вставьте')} ${fromFmt.toUpperCase()}...`}
          className="w-full p-4 font-mono text-xs leading-relaxed rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FCFCFD] dark:bg-[#16181E] focus:outline-none focus:border-zinc-950 dark:focus:border-zinc-300"
        />
        <textarea
          readOnly
          value={output}
          rows={16}
          spellCheck={false}
          placeholder={`${tx('Результат в')} ${toFmt.toUpperCase()}...`}
          className="w-full p-4 font-mono text-xs leading-relaxed rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 focus:outline-none"
        />
      </div>
    </div>
  );
};
