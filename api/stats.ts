import { handleProtectedStats } from '../server/analyticsHandlers.ts';
import { runVercelHandler, type VercelRequest, type VercelResponse } from '../server/vercelBridge.ts';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  await runVercelHandler(req, res, 'GET', async () =>
    handleProtectedStats(req.headers.authorization)
  );
}
