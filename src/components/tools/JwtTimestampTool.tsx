import React, { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { Lang } from '../../utils/i18n';
import { useLang } from '../../utils/langContext';

const LOCALE_MAP: Record<Lang, string> = {
  ru: 'ru-RU',
  en: 'en-US',
  ja: 'ja-JP',
  ko: 'ko-KR',
  ar: 'ar-SA',
  zh: 'zh-CN',
  fr: 'fr-FR',
};

const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzQ5MiIsIm5hbWUiOiLQkNC70LXQutGB0LXQuSIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc2NDc4MDAwMCwiZXhwIjoxODk2MDAwMDAwfQ.signature_preview_only';

function decodeBase64Url(part: string): unknown {
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(pad);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

export const JwtTimestampTool: React.FC = () => {
  const { lang, tx } = useLang();
  const [tab, setTab] = useState<'jwt' | 'time'>('jwt');
  const [token, setToken] = useState(SAMPLE_JWT);
  const [epochSec, setEpochSec] = useState(() => String(Math.floor(Date.now() / 1000)));

  const decoded = useMemo(() => {
    const parts = token.trim().split('.');
    if (parts.length < 2) {
      return { ok: false as const, error: 'JWT должен содержать минимум Header и Payload через точку.' };
    }
    try {
      const header = decodeBase64Url(parts[0]);
      const payload = decodeBase64Url(parts[1]) as Record<string, unknown>;
      const exp = typeof payload?.exp === 'number' ? payload.exp : null;
      const expired = exp !== null ? exp * 1000 < Date.now() : null;
      return { ok: true as const, header, payload, exp, expired };
    } catch {
      return { ok: false as const, error: 'Не удалось декодировать Base64Url сегменты JWT.' };
    }
  }, [token]);

  const parsedTime = useMemo(() => {
    const num = Number(epochSec.trim());
    if (!epochSec.trim() || Number.isNaN(num)) return null;
    // Auto-detect milliseconds vs seconds
    const ms = Math.abs(num) > 1e12 ? num : num * 1000;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return null;
    return {
      iso: d.toISOString(),
      local: d.toLocaleString(LOCALE_MAP[lang], { dateStyle: 'full', timeStyle: 'medium' }),
      seconds: Math.floor(ms / 1000),
      millis: Math.floor(ms),
    };
  }, [epochSec, lang]);

  return (
    <div className="space-y-5">
      <div className="inline-flex p-1 bg-zinc-200/60 dark:bg-zinc-900 rounded-xl">
        <button
          type="button"
          onClick={() => setTab('jwt')}
          className={`px-4 min-h-[38px] text-xs font-medium rounded-lg transition-colors ${
            tab === 'jwt'
              ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          {tx('JWT Декодер')}
        </button>
        <button
          type="button"
          onClick={() => setTab('time')}
          className={`px-4 min-h-[38px] text-xs font-medium rounded-lg transition-colors ${
            tab === 'time'
              ? 'bg-[#FCFCFD] dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-xs'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
        >
          Unix Timestamp
        </button>
      </div>

      {tab === 'jwt' ? (
        <div className="space-y-4">
          <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-4">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-2">
              {tx('Вставьте JWT-токен (декодируется локально)')}
            </label>
            <textarea
              value={token}
              onChange={(e) => setToken(e.target.value)}
              spellCheck={false}
              className="w-full h-28 p-3 font-mono text-sm sm:text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          {!decoded.ok ? (
            <div className="px-4 py-3 text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl">
              {tx(decoded.error)}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium">
                  {tx('Header (Алгоритм и тип)')}
                </div>
                <pre className="p-4 font-mono text-xs overflow-auto">
                  {JSON.stringify(decoded.header, null, 2)}
                </pre>
              </div>
              <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs">
                  <span className="font-medium">{tx('Payload (Данные)')}</span>
                  {decoded.expired !== null && (
                    <span
                      className={`font-medium ${
                        decoded.expired ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {decoded.expired ? tx('Срок истёк') : tx('Срок активен')}
                    </span>
                  )}
                </div>
                <pre className="p-4 font-mono text-xs overflow-auto">
                  {JSON.stringify(decoded.payload, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-[#FCFCFD] dark:bg-[#16181E] border border-zinc-200 dark:border-zinc-800 rounded-[10px] p-5 space-y-5">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                {tx('Unix Timestamp (секунды или миллисекунды)')}
              </label>
              <input
                type="text"
                value={epochSec}
                onChange={(e) => setEpochSec(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 font-mono text-base sm:text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <button
              type="button"
              onClick={() => setEpochSec(String(Math.floor(Date.now() / 1000)))}
              className="inline-flex items-center gap-2 px-4 min-h-[44px] text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {tx('Текущее время')}
            </button>
          </div>

          {parsedTime && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                [tx('Локальное время'), parsedTime.local],
                ['ISO 8601 (UTC)', parsedTime.iso],
                [tx('Секунды (Unix)'), String(parsedTime.seconds)],
                [tx('Миллисекунды'), String(parsedTime.millis)],
              ].map(([label, val]) => (
                <div key={label} className="p-3.5 bg-zinc-50 dark:bg-zinc-900/70 rounded-xl">
                  <p className="text-xs text-zinc-500">{label}</p>
                  <p className="text-sm font-mono font-medium text-zinc-900 dark:text-zinc-100 mt-1 break-all">
                    {val}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
