import type { IncomingMessage, ServerResponse } from 'node:http';
import type { HandlerResult } from './analyticsHandlers.ts';

export interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

export interface VercelResponse extends ServerResponse {
  status?: (code: number) => VercelResponse;
  json?: (data: unknown) => void;
}

export function sendJson(res: VercelResponse, status: number, body: unknown): void {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const next = res.status(status);
    if (typeof next.json === 'function') {
      next.json(body);
      return;
    }
  }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

export async function readJsonBody(req: VercelRequest): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      try {
        return JSON.parse(req.body);
      } catch {
        return null;
      }
    }
    return req.body;
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size <= 32 * 1024) {
        chunks.push(chunk);
      }
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf-8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve(null);
      }
    });
    req.on('error', () => resolve(null));
  });
}

export async function runVercelHandler(
  req: VercelRequest,
  res: VercelResponse,
  expectedMethod: 'GET' | 'POST',
  fn: () => Promise<HandlerResult>
): Promise<void> {
  if (req.method !== expectedMethod) {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  try {
    const result = await fn();
    sendJson(res, result.status, result.body);
  } catch {
    sendJson(res, 500, { error: 'Internal server error' });
  }
}
