import { handleStatsUnlock } from '../../server/analyticsHandlers.ts';
import { readJsonBody, runVercelHandler, type VercelRequest, type VercelResponse } from '../../server/vercelBridge.ts';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  await runVercelHandler(req, res, 'POST', async () => {
    const body = await readJsonBody(req);
    return handleStatsUnlock(body);
  });
}
