export type DeviceKind = 'desktop' | 'tablet' | 'mobile';
export type StatsAuthMode = 'env-passcode' | 'claimed-passcode' | 'setup-required';

export interface PublicStatsData {
  storageMode: 'upstash-kv' | 'local-file' | 'ephemeral-tmp';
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

const VISITOR_STORAGE_KEY = 'osminog_vid';
let fallbackVisitorId = '';

export function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const fresh =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(VISITOR_STORAGE_KEY, fresh);
    return fresh;
  } catch {
    if (!fallbackVisitorId) {
      fallbackVisitorId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    }
    return fallbackVisitorId;
  }
}

export function detectDeviceKind(): DeviceKind {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'desktop';
  }
  const ua = navigator.userAgent || '';
  const width = window.innerWidth || screen.width || 1280;
  const isIPadOs =
    navigator.platform === 'MacIntel' && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1;

  if (isIPadOs || /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    return 'tablet';
  }
  if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry/i.test(ua) || width < 640) {
    return 'mobile';
  }
  if (width >= 640 && width < 1024 && 'ontouchstart' in window) {
    return 'tablet';
  }
  return 'desktop';
}

function sendTrack(payload: {
  type: 'pageview' | 'tool' | 'heartbeat';
  visitorId: string;
  device: DeviceKind;
  toolId?: string;
  lang?: string;
}) {
  try {
    void fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // ignore tracking failures
  }
}

export function trackPageView(lang: string): void {
  sendTrack({
    type: 'pageview',
    visitorId: getOrCreateVisitorId(),
    device: detectDeviceKind(),
    lang,
  });
}

export function trackHeartbeat(lang: string): void {
  sendTrack({
    type: 'heartbeat',
    visitorId: getOrCreateVisitorId(),
    device: detectDeviceKind(),
    lang,
  });
}

export function trackToolUsage(toolId: string, lang: string): void {
  sendTrack({
    type: 'tool',
    visitorId: getOrCreateVisitorId(),
    device: detectDeviceKind(),
    toolId,
    lang,
  });
}

export async function fetchOnlineCount(): Promise<number | null> {
  try {
    const resp = await fetch('/api/online');
    if (!resp.ok) return null;
    const json = (await resp.json()) as { onlineNow?: unknown };
    return typeof json.onlineNow === 'number' ? json.onlineNow : null;
  } catch {
    return null;
  }
}

export async function fetchStatsAuthMode(): Promise<StatsAuthMode | null> {
  try {
    const resp = await fetch('/api/stats/status');
    if (!resp.ok) return null;
    const json = (await resp.json()) as { mode?: StatsAuthMode };
    return json.mode ?? null;
  } catch {
    return null;
  }
}

export async function setupStatsPasscode(
  passcode: string
): Promise<{ ok: boolean; token?: string; error?: string }> {
  try {
    const resp = await fetch('/api/stats/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const json = (await resp.json()) as { ok?: boolean; token?: string; error?: string };
    return { ok: resp.ok && Boolean(json.token), token: json.token, error: json.error };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

export async function unlockStatsPasscode(
  passcode: string
): Promise<{ ok: boolean; token?: string; status?: number; error?: string }> {
  try {
    const resp = await fetch('/api/stats/unlock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const json = (await resp.json()) as { ok?: boolean; token?: string; error?: string };
    return {
      ok: resp.ok && Boolean(json.token),
      token: json.token,
      status: resp.status,
      error: json.error,
    };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

export async function fetchProtectedStats(
  token: string
): Promise<{ status: number; data: PublicStatsData | null }> {
  try {
    const resp = await fetch('/api/stats', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!resp.ok) {
      return { status: resp.status, data: null };
    }
    const data = (await resp.json()) as PublicStatsData;
    return { status: resp.status, data };
  } catch {
    return { status: 0, data: null };
  }
}
