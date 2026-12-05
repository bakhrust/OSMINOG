import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export type DeviceKind = 'desktop' | 'tablet' | 'mobile';
export type StorageMode = 'upstash-kv' | 'local-file' | 'ephemeral-tmp';
export type StatsAuthMode = 'env-passcode' | 'claimed-passcode' | 'setup-required';

export interface TrackEventInput {
  type: 'pageview' | 'tool' | 'heartbeat';
  visitorId: string;
  device: DeviceKind;
  toolId?: string;
  lang?: string;
}

export interface PublicStatsPayload {
  storageMode: StorageMode;
  generatedAt: string;
  onlineNow: number;
  summary: {
    todayVisitors: number;
    todayViews: number;
    monthVisitors: number;
    monthViews: number;
    yearVisitors: number;
    yearViews: number;
    totalVisitors: number;
    totalViews: number;
    totalToolUses: number;
  };
  dailySeries: { date: string; visitors: number; views: number }[];
  monthlySeries: { month: string; visitors: number; views: number }[];
  yearlySeries: { year: string; visitors: number; views: number }[];
  devices: {
    desktop: { visitors: number; views: number; percent: number };
    tablet: { visitors: number; views: number; percent: number };
    mobile: { visitors: number; views: number; percent: number };
  };
  topTools: { toolId: string; total: number; today: number; month: number }[];
  languages: Record<string, number>;
}

interface LocalStoreSchema {
  statsPasscodeHash?: string;
  analytics: {
    totalViews: number;
    totalVisitors: string[];
    totalVisitorOverflow: number;
    online: Record<string, number>;
    daily: Record<string, { views: number; visitors: string[]; overflow: number }>;
    monthly: Record<string, { views: number; visitors: string[]; overflow: number }>;
    yearly: Record<string, { views: number; visitors: string[]; overflow: number }>;
    devices: Record<DeviceKind, { views: number; visitors: string[]; overflow: number }>;
    tools: Record<string, { total: number; daily: Record<string, number>; monthly: Record<string, number> }>;
    languages: Record<string, number>;
  };
}

const MAX_UNIQUE_SET_LEN = 25000;
const ONLINE_WINDOW_MS = 5 * 60 * 1000;

function getRedisConfig(): { url: string; token: string } | null {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim();
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (url && token) {
    return { url: url.replace(/\/+$/, ''), token };
  }
  return null;
}

export function getStorageMode(): StorageMode {
  if (getRedisConfig()) return 'upstash-kv';
  if (process.env.VERCEL === '1') return 'ephemeral-tmp';
  return 'local-file';
}

function getDateKeys(now = new Date()): { dayKey: string; monthKey: string; yearKey: string } {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return {
    dayKey: `${y}-${m}-${d}`,
    monthKey: `${y}-${m}`,
    yearKey: `${y}`,
  };
}

function getRecentDayKeys(count: number): string[] {
  const res: string[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    res.push(getDateKeys(dt).dayKey);
  }
  return res;
}

function getRecentMonthKeys(count: number): string[] {
  const res: string[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    res.push(getDateKeys(dt).monthKey);
  }
  return res;
}

function hashVisitorId(visitorId: string): string {
  return crypto.createHash('sha256').update(visitorId).digest('hex').slice(0, 12);
}

// ==========================================
// Upstash / Vercel KV REST Implementation
// ==========================================

async function redisPipeline(commands: (string | number)[][]): Promise<unknown[]> {
  const cfg = getRedisConfig();
  if (!cfg) throw new Error('Redis config missing');
  const resp = await fetch(`${cfg.url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
  });
  if (!resp.ok) {
    throw new Error(`Redis pipeline error: ${resp.status}`);
  }
  const json = (await resp.json()) as { result?: unknown; error?: string }[];
  return json.map((item) => {
    if (item && item.error) throw new Error(item.error);
    return item?.result;
  });
}

function parseRedisHashToRecord(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (Array.isArray(raw)) {
    for (let i = 0; i + 1 < raw.length; i += 2) {
      const k = String(raw[i]);
      const v = Number(raw[i + 1]) || 0;
      out[k] = v;
    }
  } else if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      out[k] = Number(v) || 0;
    }
  }
  return out;
}

// ==========================================
// Local JSON File Implementation
// ==========================================

function createEmptyLocalStore(): LocalStoreSchema {
  return {
    analytics: {
      totalViews: 0,
      totalVisitors: [],
      totalVisitorOverflow: 0,
      online: {},
      daily: {},
      monthly: {},
      yearly: {},
      devices: {
        desktop: { views: 0, visitors: [], overflow: 0 },
        tablet: { views: 0, visitors: [], overflow: 0 },
        mobile: { views: 0, visitors: [], overflow: 0 },
      },
      tools: {},
      languages: {},
    },
  };
}

let writeChain: Promise<unknown> = Promise.resolve();

function enqueueLocalWrite<T>(task: () => Promise<T>): Promise<T> {
  const next = writeChain.then(task, task);
  writeChain = next.catch(() => undefined);
  return next;
}

function getLocalStorePath(): string {
  if (process.env.VERCEL === '1') {
    return '/tmp/osminog-analytics.json';
  }
  return path.resolve(process.cwd(), '.data', 'analytics.json');
}

async function readLocalStore(): Promise<LocalStoreSchema> {
  const filePath = getLocalStorePath();
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalStoreSchema>;
    const empty = createEmptyLocalStore();
    return {
      statsPasscodeHash: typeof parsed.statsPasscodeHash === 'string' ? parsed.statsPasscodeHash : undefined,
      analytics: {
        ...empty.analytics,
        ...(parsed.analytics || {}),
        online: parsed.analytics?.online || {},
        devices: {
          desktop: parsed.analytics?.devices?.desktop || empty.analytics.devices.desktop,
          tablet: parsed.analytics?.devices?.tablet || empty.analytics.devices.tablet,
          mobile: parsed.analytics?.devices?.mobile || empty.analytics.devices.mobile,
        },
        daily: parsed.analytics?.daily || {},
        monthly: parsed.analytics?.monthly || {},
        yearly: parsed.analytics?.yearly || {},
        tools: parsed.analytics?.tools || {},
        languages: parsed.analytics?.languages || {},
        totalVisitors: parsed.analytics?.totalVisitors || [],
      },
    };
  } catch {
    return createEmptyLocalStore();
  }
}

async function writeLocalStore(store: LocalStoreSchema): Promise<void> {
  const filePath = getLocalStorePath();
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = `${filePath}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(store), 'utf-8');
  await fs.rename(tmpPath, filePath);
}

function addUniqueBucket(
  bucket: { views: number; visitors: string[]; overflow: number },
  vidHash: string,
  countView: boolean
) {
  if (countView) bucket.views += 1;
  if (!bucket.visitors.includes(vidHash)) {
    if (bucket.visitors.length < MAX_UNIQUE_SET_LEN) {
      bucket.visitors.push(vidHash);
    } else {
      bucket.overflow += 1;
    }
  }
}

function pruneOnlineMap(online: Record<string, number>, nowMs: number): Record<string, number> {
  const cutoff = nowMs - ONLINE_WINDOW_MS;
  const fresh: Record<string, number> = {};
  for (const [k, ts] of Object.entries(online)) {
    if (typeof ts === 'number' && ts >= cutoff) {
      fresh[k] = ts;
    }
  }
  return fresh;
}

// ==========================================
// Public Telemetry Operations
// ==========================================

export async function recordTrackEvent(input: TrackEventInput): Promise<void> {
  const nowMs = Date.now();
  const { dayKey, monthKey, yearKey } = getDateKeys(new Date(nowMs));
  const vidHash = hashVisitorId(input.visitorId);
  const countView = input.type === 'pageview';
  const isHeartbeat = input.type === 'heartbeat';

  if (getRedisConfig()) {
    const cmds: (string | number)[][] = [
      ['ZADD', 'osminog:online', nowMs, vidHash],
      ['ZREMRANGEBYSCORE', 'osminog:online', 0, nowMs - ONLINE_WINDOW_MS],
    ];

    if (!isHeartbeat) {
      cmds.push(
        ['SADD', `osminog:uv:day:${dayKey}`, vidHash],
        ['SADD', `osminog:uv:month:${monthKey}`, vidHash],
        ['SADD', `osminog:uv:year:${yearKey}`, vidHash],
        ['SADD', 'osminog:uv:all', vidHash],
        ['SADD', `osminog:devices:uv:${input.device}`, vidHash],
        ['SADD', 'osminog:years:set', yearKey]
      );
    }

    if (countView) {
      cmds.push(
        ['INCR', 'osminog:views:total'],
        ['HINCRBY', 'osminog:views:daily', dayKey, 1],
        ['HINCRBY', 'osminog:views:monthly', monthKey, 1],
        ['HINCRBY', 'osminog:views:yearly', yearKey, 1],
        ['HINCRBY', 'osminog:devices:views', input.device, 1]
      );
      if (input.lang) {
        cmds.push(['HINCRBY', 'osminog:langs', input.lang, 1]);
      }
    }

    if (input.type === 'tool' && input.toolId) {
      cmds.push(
        ['INCR', 'osminog:tools:all_count'],
        ['HINCRBY', 'osminog:tools:total', input.toolId, 1],
        ['HINCRBY', `osminog:tools:day:${dayKey}`, input.toolId, 1],
        ['HINCRBY', `osminog:tools:month:${monthKey}`, input.toolId, 1]
      );
    }

    await redisPipeline(cmds);
    return;
  }

  await enqueueLocalWrite(async () => {
    const store = await readLocalStore();
    const a = store.analytics;

    a.online = pruneOnlineMap(a.online, nowMs);
    a.online[vidHash] = nowMs;

    if (!isHeartbeat) {
      if (!a.daily[dayKey]) a.daily[dayKey] = { views: 0, visitors: [], overflow: 0 };
      if (!a.monthly[monthKey]) a.monthly[monthKey] = { views: 0, visitors: [], overflow: 0 };
      if (!a.yearly[yearKey]) a.yearly[yearKey] = { views: 0, visitors: [], overflow: 0 };

      if (countView) {
        a.totalViews += 1;
        if (input.lang) {
          a.languages[input.lang] = (a.languages[input.lang] || 0) + 1;
        }
      }

      if (!a.totalVisitors.includes(vidHash)) {
        if (a.totalVisitors.length < MAX_UNIQUE_SET_LEN) {
          a.totalVisitors.push(vidHash);
        } else {
          a.totalVisitorOverflow += 1;
        }
      }

      addUniqueBucket(a.daily[dayKey], vidHash, countView);
      addUniqueBucket(a.monthly[monthKey], vidHash, countView);
      addUniqueBucket(a.yearly[yearKey], vidHash, countView);
      addUniqueBucket(a.devices[input.device], vidHash, countView);

      if (input.type === 'tool' && input.toolId) {
        if (!a.tools[input.toolId]) {
          a.tools[input.toolId] = { total: 0, daily: {}, monthly: {} };
        }
        const toolStat = a.tools[input.toolId];
        toolStat.total += 1;
        toolStat.daily[dayKey] = (toolStat.daily[dayKey] || 0) + 1;
        toolStat.monthly[monthKey] = (toolStat.monthly[monthKey] || 0) + 1;
      }

      const allDays = Object.keys(a.daily).sort();
      if (allDays.length > 45) {
        const toTrim = allDays.slice(0, allDays.length - 45);
        for (const oldDay of toTrim) {
          const b = a.daily[oldDay];
          if (b && b.visitors.length > 0) {
            b.overflow += b.visitors.length;
            b.visitors = [];
          }
        }
      }
    }

    await writeLocalStore(store);
  });
}

function buildDeviceSummary(
  counts: Record<DeviceKind, { visitors: number; views: number }>
): PublicStatsPayload['devices'] {
  const sum = counts.desktop.visitors + counts.tablet.visitors + counts.mobile.visitors;
  const pct = (n: number) => (sum > 0 ? Math.round((n / sum) * 1000) / 10 : 0);
  return {
    desktop: { ...counts.desktop, percent: pct(counts.desktop.visitors) },
    tablet: { ...counts.tablet, percent: pct(counts.tablet.visitors) },
    mobile: { ...counts.mobile, percent: pct(counts.mobile.visitors) },
  };
}

export async function getPublicStats(): Promise<PublicStatsPayload> {
  const nowMs = Date.now();
  const { dayKey, monthKey, yearKey } = getDateKeys(new Date(nowMs));
  const recentDays = getRecentDayKeys(14);
  const recentMonths = getRecentMonthKeys(12);
  const storageMode = getStorageMode();

  if (getRedisConfig()) {
    const baseCmds: (string | number)[][] = [
      ['ZREMRANGEBYSCORE', 'osminog:online', 0, nowMs - ONLINE_WINDOW_MS],
      ['ZCARD', 'osminog:online'],
      ['GET', 'osminog:views:total'],
      ['SCARD', 'osminog:uv:all'],
      ['GET', 'osminog:tools:all_count'],
      ['HGETALL', 'osminog:views:daily'],
      ['HGETALL', 'osminog:views:monthly'],
      ['HGETALL', 'osminog:views:yearly'],
      ['HGETALL', 'osminog:devices:views'],
      ['SCARD', 'osminog:devices:uv:desktop'],
      ['SCARD', 'osminog:devices:uv:tablet'],
      ['SCARD', 'osminog:devices:uv:mobile'],
      ['HGETALL', 'osminog:tools:total'],
      ['HGETALL', `osminog:tools:day:${dayKey}`],
      ['HGETALL', `osminog:tools:month:${monthKey}`],
      ['HGETALL', 'osminog:langs'],
      ['SMEMBERS', 'osminog:years:set'],
    ];

    for (const d of recentDays) baseCmds.push(['SCARD', `osminog:uv:day:${d}`]);
    for (const m of recentMonths) baseCmds.push(['SCARD', `osminog:uv:month:${m}`]);

    const res = await redisPipeline(baseCmds);
    let idx = 1; // skip ZREMRANGEBYSCORE result
    const onlineNow = Number(res[idx++]) || 0;
    const totalViews = Number(res[idx++]) || 0;
    const totalVisitors = Number(res[idx++]) || 0;
    const totalToolUses = Number(res[idx++]) || 0;
    const dailyViewsMap = parseRedisHashToRecord(res[idx++]);
    const monthlyViewsMap = parseRedisHashToRecord(res[idx++]);
    const yearlyViewsMap = parseRedisHashToRecord(res[idx++]);
    const deviceViewsMap = parseRedisHashToRecord(res[idx++]);
    const desktopUv = Number(res[idx++]) || 0;
    const tabletUv = Number(res[idx++]) || 0;
    const mobileUv = Number(res[idx++]) || 0;
    const toolsTotalMap = parseRedisHashToRecord(res[idx++]);
    const toolsDayMap = parseRedisHashToRecord(res[idx++]);
    const toolsMonthMap = parseRedisHashToRecord(res[idx++]);
    const languages = parseRedisHashToRecord(res[idx++]);
    const yearsRaw = res[idx++];

    const dailySeries = recentDays.map((d) => ({
      date: d,
      visitors: Number(res[idx++]) || 0,
      views: dailyViewsMap[d] || 0,
    }));

    const monthlySeries = recentMonths.map((m) => ({
      month: m,
      visitors: Number(res[idx++]) || 0,
      views: monthlyViewsMap[m] || 0,
    }));

    const yearsSet = new Set<string>([yearKey]);
    if (Array.isArray(yearsRaw)) {
      yearsRaw.forEach((y) => yearsSet.add(String(y)));
    }
    const sortedYears = Array.from(yearsSet).sort();
    const yearUvResults = await redisPipeline(sortedYears.map((y) => ['SCARD', `osminog:uv:year:${y}`]));
    const yearlySeries = sortedYears.map((y, i) => ({
      year: y,
      visitors: Number(yearUvResults[i]) || 0,
      views: yearlyViewsMap[y] || 0,
    }));

    const todayEntry = dailySeries[dailySeries.length - 1] || { visitors: 0, views: 0 };
    const monthEntry = monthlySeries[monthlySeries.length - 1] || { visitors: 0, views: 0 };
    const yearEntry = yearlySeries.find((y) => y.year === yearKey) || { visitors: 0, views: 0 };

    const topTools = Object.entries(toolsTotalMap)
      .map(([toolId, total]) => ({
        toolId,
        total,
        today: toolsDayMap[toolId] || 0,
        month: toolsMonthMap[toolId] || 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 12);

    return {
      storageMode,
      generatedAt: new Date(nowMs).toISOString(),
      onlineNow,
      summary: {
        todayVisitors: todayEntry.visitors,
        todayViews: todayEntry.views,
        monthVisitors: monthEntry.visitors,
        monthViews: monthEntry.views,
        yearVisitors: yearEntry.visitors,
        yearViews: yearEntry.views,
        totalVisitors,
        totalViews,
        totalToolUses,
      },
      dailySeries,
      monthlySeries,
      yearlySeries,
      devices: buildDeviceSummary({
        desktop: { visitors: desktopUv, views: deviceViewsMap.desktop || 0 },
        tablet: { visitors: tabletUv, views: deviceViewsMap.tablet || 0 },
        mobile: { visitors: mobileUv, views: deviceViewsMap.mobile || 0 },
      }),
      topTools,
      languages,
    };
  }

  const store = await readLocalStore();
  const a = store.analytics;
  const freshOnline = pruneOnlineMap(a.online, nowMs);
  const onlineNow = Object.keys(freshOnline).length;

  const dailySeries = recentDays.map((d) => {
    const b = a.daily[d];
    return {
      date: d,
      visitors: b ? b.visitors.length + b.overflow : 0,
      views: b ? b.views : 0,
    };
  });

  const monthlySeries = recentMonths.map((m) => {
    const b = a.monthly[m];
    return {
      month: m,
      visitors: b ? b.visitors.length + b.overflow : 0,
      views: b ? b.views : 0,
    };
  });

  const yearsSet = new Set<string>([yearKey, ...Object.keys(a.yearly)]);
  const yearlySeries = Array.from(yearsSet)
    .sort()
    .map((y) => {
      const b = a.yearly[y];
      return {
        year: y,
        visitors: b ? b.visitors.length + b.overflow : 0,
        views: b ? b.views : 0,
      };
    });

  const todayEntry = dailySeries[dailySeries.length - 1] || { visitors: 0, views: 0 };
  const monthEntry = monthlySeries[monthlySeries.length - 1] || { visitors: 0, views: 0 };
  const yearEntry = yearlySeries.find((y) => y.year === yearKey) || { visitors: 0, views: 0 };

  const allToolStats = Object.entries(a.tools)
    .map(([toolId, stat]) => ({
      toolId,
      total: stat.total,
      today: stat.daily[dayKey] || 0,
      month: stat.monthly[monthKey] || 0,
    }))
    .sort((a, b) => b.total - a.total);

  const totalToolUses = allToolStats.reduce((sum, item) => sum + item.total, 0);

  return {
    storageMode,
    generatedAt: new Date(nowMs).toISOString(),
    onlineNow,
    summary: {
      todayVisitors: todayEntry.visitors,
      todayViews: todayEntry.views,
      monthVisitors: monthEntry.visitors,
      monthViews: monthEntry.views,
      yearVisitors: yearEntry.visitors,
      yearViews: yearEntry.views,
      totalVisitors: a.totalVisitors.length + a.totalVisitorOverflow,
      totalViews: a.totalViews,
      totalToolUses,
    },
    dailySeries,
    monthlySeries,
    yearlySeries,
    devices: buildDeviceSummary({
      desktop: {
        visitors: a.devices.desktop.visitors.length + a.devices.desktop.overflow,
        views: a.devices.desktop.views,
      },
      tablet: {
        visitors: a.devices.tablet.visitors.length + a.devices.tablet.overflow,
        views: a.devices.tablet.views,
      },
      mobile: {
        visitors: a.devices.mobile.visitors.length + a.devices.mobile.overflow,
        views: a.devices.mobile.views,
      },
    }),
    topTools: allToolStats.slice(0, 12),
    languages: a.languages,
  };
}

export async function getOnlineCount(): Promise<{ onlineNow: number }> {
  const nowMs = Date.now();
  if (getRedisConfig()) {
    const res = await redisPipeline([
      ['ZREMRANGEBYSCORE', 'osminog:online', 0, nowMs - ONLINE_WINDOW_MS],
      ['ZCARD', 'osminog:online'],
    ]);
    return { onlineNow: Number(res[1]) || 0 };
  }
  const store = await readLocalStore();
  const fresh = pruneOnlineMap(store.analytics.online, nowMs);
  return { onlineNow: Object.keys(fresh).length };
}

// ==========================================
// Passcode Auth & Session Signing
// ==========================================

const FALLBACK_SIGNING_SECRET = crypto.randomBytes(32);
const REDIS_PASSCODE_KEY = 'osminog:stats_passcode_hash';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function getSigningKey(): string | Buffer {
  const envSecret = (process.env.STATS_SESSION_SECRET || '').trim();
  return envSecret || FALLBACK_SIGNING_SECRET;
}

function hashPasscodeScrypt(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPasscodeScrypt(passcode: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const actual = crypto.scryptSync(passcode, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function constantTimeEquals(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

async function readStoredPasscodeHash(): Promise<string | null> {
  if (getRedisConfig()) {
    const res = await redisPipeline([['GET', REDIS_PASSCODE_KEY]]);
    const raw = res[0];
    return typeof raw === 'string' && raw.startsWith('scrypt:') ? raw : null;
  }
  const store = await readLocalStore();
  return typeof store.statsPasscodeHash === 'string' && store.statsPasscodeHash.startsWith('scrypt:')
    ? store.statsPasscodeHash
    : null;
}

export async function getStatsAuthMode(): Promise<StatsAuthMode> {
  if ((process.env.STATS_PASSCODE || '').trim().length > 0) {
    return 'env-passcode';
  }
  const existing = await readStoredPasscodeHash();
  return existing ? 'claimed-passcode' : 'setup-required';
}

export async function claimInitialStatsPasscode(passcode: string): Promise<boolean> {
  if ((process.env.STATS_PASSCODE || '').trim().length > 0) {
    return false;
  }
  const hashed = hashPasscodeScrypt(passcode);
  if (getRedisConfig()) {
    const res = await redisPipeline([['SET', REDIS_PASSCODE_KEY, hashed, 'NX']]);
    return res[0] === 'OK';
  }
  return enqueueLocalWrite(async () => {
    const store = await readLocalStore();
    if (store.statsPasscodeHash) {
      return false;
    }
    store.statsPasscodeHash = hashed;
    await writeLocalStore(store);
    return true;
  });
}

export async function verifyStatsPasscode(passcode: string): Promise<boolean> {
  const envPass = (process.env.STATS_PASSCODE || '').trim();
  if (envPass.length > 0) {
    return constantTimeEquals(passcode, envPass);
  }
  const stored = await readStoredPasscodeHash();
  if (!stored) return false;
  return verifyPasscodeScrypt(passcode, stored);
}

export function issueStatsSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      scope: 'stats',
      exp: Date.now() + SESSION_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningKey()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyStatsSessionHeader(authHeader?: string | string[]): boolean {
  const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!raw || typeof raw !== 'string') return false;
  const match = /^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(raw.trim());
  if (!match) return false;
  const token = match[1];
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;
  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', getSigningKey()).update(payloadB64).digest('base64url');
  const bufA = Buffer.from(sigB64);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
      scope?: string;
      exp?: number;
    };
    return parsed.scope === 'stats' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

