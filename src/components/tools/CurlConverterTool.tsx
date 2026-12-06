import React, { useMemo, useState } from 'react';
import { CopyButton } from '../CopyButton';
import { useLang } from '../../utils/langContext';

type TargetLang = 'fetch' | 'axios' | 'python';

interface ParsedCurl {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string | null;
  isJsonBody: boolean;
  error?: string;
}

function tokenizeCommand(cmd: string): string[] {
  const cleaned = cmd.replace(/\\\r?\n/g, ' ').trim();
  const tokens: string[] = [];
  let cur = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (quote) {
      if (ch === '\\' && quote === '"' && i + 1 < cleaned.length) {
        cur += cleaned[++i];
      } else if (ch === quote) {
        quote = null;
      } else {
        cur += ch;
      }
    } else {
      if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (/\s/.test(ch)) {
        if (cur) {
          tokens.push(cur);
          cur = '';
        }
      } else if (ch === '\\' && i + 1 < cleaned.length) {
        cur += cleaned[++i];
      } else {
        cur += ch;
      }
    }
  }
  if (cur) tokens.push(cur);
  return tokens;
}

function parseCurlCommand(raw: string): ParsedCurl {
  const tokens = tokenizeCommand(raw);
  if (tokens.length === 0) {
    return { method: 'GET', url: '', headers: {}, body: null, isJsonBody: false, error: 'EMPTY' };
  }

  let startIdx = tokens[0].toLowerCase() === 'curl' ? 1 : 0;
  let method = '';
  let url = '';
  const headers: Record<string, string> = {};
  const dataParts: string[] = [];

  for (let i = startIdx; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === '-X' || t === '--request') {
      method = (tokens[++i] || 'GET').toUpperCase();
    } else if (t.startsWith('-X') && t.length > 2) {
      method = t.slice(2).toUpperCase();
    } else if (t === '-H' || t === '--header') {
      const h = tokens[++i] || '';
      const colon = h.indexOf(':');
      if (colon > 0) {
        headers[h.slice(0, colon).trim()] = h.slice(colon + 1).trim();
      }
    } else if (
      t === '-d' ||
      t === '--data' ||
      t === '--data-raw' ||
      t === '--data-binary' ||
      t === '--data-urlencode'
    ) {
      dataParts.push(tokens[++i] || '');
    } else if (t === '-u' || t === '--user') {
      const creds = tokens[++i] || '';
      try {
        headers['Authorization'] = `Basic ${btoa(creds)}`;
      } catch {
        headers['Authorization'] = `Basic <base64(${creds})>`;
      }
    } else if (t === '-A' || t === '--user-agent') {
      headers['User-Agent'] = tokens[++i] || '';
    } else if (t === '-b' || t === '--cookie') {
      headers['Cookie'] = tokens[++i] || '';
    } else if (t === '--url') {
      url = tokens[++i] || '';
    } else if (t === '-I' || t === '--head') {
      method = 'HEAD';
    } else if (t.startsWith('-')) {
      // skip unknown flag value only for common value flags
      if (['-o', '--output', '-m', '--max-time', '--connect-timeout'].includes(t)) {
        i++;
      }
    } else if (!url) {
      url = t;
    }
  }

  const body = dataParts.length > 0 ? dataParts.join('&') : null;
  if (!method) method = body !== null ? 'POST' : 'GET';

  let isJsonBody = false;
  if (body) {
    try {
      JSON.parse(body);
      isJsonBody = true;
    } catch {
      isJsonBody = false;
    }
  }

  return {
    method,
    url,
    headers,
    body,
    isJsonBody,
    error: !url ? 'NO_URL' : undefined,
  };
}

const SAMPLE_CURL = `curl -X POST "https://api.example.com/v1/orders" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer tok_live_12345" \\
  -d '{"orderId": 42, "currency": "RUB", "items": ["sku-1", "sku-2"]}'`;

export const CurlConverterTool: React.FC = () => {
  const { tx } = useLang();
  const [curlText, setCurlText] = useState(SAMPLE_CURL);
  const [targetLang, setTargetLang] = useState<TargetLang>('fetch');

  const parsed = useMemo(() => parseCurlCommand(curlText), [curlText]);

  const codeOutput = useMemo(() => {
    if (parsed.error === 'EMPTY') return '';
    if (parsed.error === 'NO_URL') return `// ${tx('Укажите URL в команде cURL')}`;

    const headerKeys = Object.keys(parsed.headers);

    if (targetLang === 'fetch') {
      const lines: string[] = [];
      const hasOptions = parsed.method !== 'GET' || headerKeys.length > 0 || parsed.body !== null;
      if (!hasOptions) {
        lines.push(`const response = await fetch(${JSON.stringify(parsed.url)});`);
      } else {
        lines.push(`const response = await fetch(${JSON.stringify(parsed.url)}, {`);
        lines.push(`  method: ${JSON.stringify(parsed.method)},`);
        if (headerKeys.length > 0) {
          lines.push(`  headers: ${JSON.stringify(parsed.headers, null, 2).replace(/\n/g, '\n  ')},`);
        }
        if (parsed.body !== null) {
          if (parsed.isJsonBody) {
            const obj = JSON.parse(parsed.body);
            lines.push(`  body: JSON.stringify(${JSON.stringify(obj, null, 2).replace(/\n/g, '\n  ')}),`);
          } else {
            lines.push(`  body: ${JSON.stringify(parsed.body)},`);
          }
        }
        lines.push(`});`);
      }
      lines.push(`const data = await response.json();`);
      lines.push(`console.log(data);`);
      return lines.join('\n');
    }

    if (targetLang === 'axios') {
      const lines: string[] = [`import axios from 'axios';`, ``, `const { data } = await axios({`];
      lines.push(`  method: ${JSON.stringify(parsed.method.toLowerCase())},`);
      lines.push(`  url: ${JSON.stringify(parsed.url)},`);
      if (headerKeys.length > 0) {
        lines.push(`  headers: ${JSON.stringify(parsed.headers, null, 2).replace(/\n/g, '\n  ')},`);
      }
      if (parsed.body !== null) {
        if (parsed.isJsonBody) {
          lines.push(`  data: ${JSON.stringify(JSON.parse(parsed.body), null, 2).replace(/\n/g, '\n  ')},`);
        } else {
          lines.push(`  data: ${JSON.stringify(parsed.body)},`);
        }
      }
      lines.push(`});`, `console.log(data);`);
      return lines.join('\n');
    }

    // python requests
    const lines: string[] = ['import requests', ''];
    if (headerKeys.length > 0) {
      lines.push(`headers = ${JSON.stringify(parsed.headers, null, 2)}`);
    }
    if (parsed.body !== null) {
      if (parsed.isJsonBody) {
        lines.push(`payload = ${JSON.stringify(JSON.parse(parsed.body), null, 2)}`);
      } else {
        lines.push(`payload = ${JSON.stringify(parsed.body)}`);
      }
    }
    const args = [JSON.stringify(parsed.url)];
    if (headerKeys.length > 0) args.push('headers=headers');
    if (parsed.body !== null) args.push(parsed.isJsonBody ? 'json=payload' : 'data=payload');
    lines.push(`response = requests.${parsed.method.toLowerCase()}(${args.join(', ')})`);
    lines.push('print(response.status_code, response.text)');
    return lines.join('\n');
  }, [parsed, targetLang, tx]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              {tx('Команда cURL')}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurlText(SAMPLE_CURL)}
                className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
              >
                {tx('Пример')}
              </button>
              <button
                type="button"
                onClick={() => setCurlText('')}
                className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
              >
                {tx('Очистить')}
              </button>
            </div>
          </div>
          <textarea
            value={curlText}
            onChange={(e) => setCurlText(e.target.value)}
            rows={12}
            placeholder="curl -X GET https://api.example.com/..."
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
          {!parsed.error && (
            <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 flex flex-wrap gap-3">
              <span>{parsed.method}</span>
              <span>·</span>
              <span>
                {tx('Заголовки')}: {Object.keys(parsed.headers).length}
              </span>
              {parsed.body !== null && (
                <>
                  <span>·</span>
                  <span>{parsed.isJsonBody ? 'JSON' : 'Body'}</span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-0.5 text-xs">
              {(
                [
                  ['fetch', 'JS Fetch'],
                  ['axios', 'Axios'],
                  ['python', 'Python'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTargetLang(id)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    targetLang === id
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <CopyButton text={codeOutput} />
          </div>

          <pre className="overflow-x-auto min-h-[260px] rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-3 text-xs font-mono leading-relaxed text-zinc-800 dark:text-zinc-200">
            {codeOutput}
          </pre>
        </div>
      </div>
    </div>
  );
};
