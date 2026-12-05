import {
  claimInitialStatsPasscode,
  type DeviceKind,
  getOnlineCount,
  getPublicStats,
  getStatsAuthMode,
  issueStatsSessionToken,
  recordTrackEvent,
  verifyStatsPasscode,
  verifyStatsSessionHeader,
} from './analyticsStore.ts';

export interface HandlerResult {
  status: number;
  body: unknown;
}

const VALID_DEVICES = new Set<string>(['desktop', 'tablet', 'mobile']);
const VALID_LANGS = new Set<string>(['ru', 'en', 'ja', 'ko', 'ar', 'zh', 'fr']);
const VISITOR_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const TOOL_ID_RE = /^[a-z0-9-]{2,48}$/;

export async function handleTrack(rawBody: unknown): Promise<HandlerResult> {
  if (!rawBody || typeof rawBody !== 'object') {
    return { status: 400, body: { error: 'Invalid payload' } };
  }
  const b = rawBody as Record<string, unknown>;
  const type = b.type;
  const visitorId = b.visitorId;
  const device = b.device;
  const toolId = b.toolId;
  const lang = b.lang;

  if (type !== 'pageview' && type !== 'tool' && type !== 'heartbeat') {
    return { status: 400, body: { error: 'Invalid event type' } };
  }
  if (typeof visitorId !== 'string' || !VISITOR_RE.test(visitorId)) {
    return { status: 400, body: { error: 'Invalid visitorId' } };
  }
  if (typeof device !== 'string' || !VALID_DEVICES.has(device)) {
    return { status: 400, body: { error: 'Invalid device' } };
  }
  if (type === 'tool') {
    if (typeof toolId !== 'string' || !TOOL_ID_RE.test(toolId)) {
      return { status: 400, body: { error: 'Invalid toolId' } };
    }
  }
  const safeLang = typeof lang === 'string' && VALID_LANGS.has(lang) ? lang : undefined;

  await recordTrackEvent({
    type,
    visitorId,
    device: device as DeviceKind,
    toolId: typeof toolId === 'string' && TOOL_ID_RE.test(toolId) ? toolId : undefined,
    lang: safeLang,
  });

  return { status: 200, body: { ok: true } };
}

export async function handleOnlineCount(): Promise<HandlerResult> {
  const data = await getOnlineCount();
  return { status: 200, body: data };
}

export async function handleStatsStatus(): Promise<HandlerResult> {
  const mode = await getStatsAuthMode();
  return { status: 200, body: { mode } };
}

export async function handleStatsSetup(rawBody: unknown): Promise<HandlerResult> {
  if (!rawBody || typeof rawBody !== 'object') {
    return { status: 400, body: { error: 'Invalid payload' } };
  }
  const passcode = (rawBody as Record<string, unknown>).passcode;
  if (typeof passcode !== 'string' || passcode.trim().length < 4 || passcode.length > 128) {
    return { status: 400, body: { error: 'Passcode must be 4-128 characters' } };
  }
  const claimed = await claimInitialStatsPasscode(passcode.trim());
  if (!claimed) {
    return { status: 409, body: { error: 'Passcode already configured' } };
  }
  return {
    status: 200,
    body: {
      ok: true,
      token: issueStatsSessionToken(),
    },
  };
}

export async function handleStatsUnlock(rawBody: unknown): Promise<HandlerResult> {
  if (!rawBody || typeof rawBody !== 'object') {
    return { status: 400, body: { error: 'Invalid payload' } };
  }
  const passcode = (rawBody as Record<string, unknown>).passcode;
  if (typeof passcode !== 'string' || passcode.length === 0 || passcode.length > 128) {
    return { status: 400, body: { error: 'Passcode required' } };
  }
  const mode = await getStatsAuthMode();
  if (mode === 'setup-required') {
    return { status: 409, body: { error: 'Passcode setup required' } };
  }
  const ok = await verifyStatsPasscode(passcode.trim());
  if (!ok) {
    return { status: 401, body: { error: 'Invalid passcode' } };
  }
  return {
    status: 200,
    body: {
      ok: true,
      token: issueStatsSessionToken(),
    },
  };
}

export async function handleProtectedStats(authHeader?: string | string[]): Promise<HandlerResult> {
  if (!verifyStatsSessionHeader(authHeader)) {
    return { status: 401, body: { error: 'Unauthorized' } };
  }
  const stats = await getPublicStats();
  return { status: 200, body: stats };
}
