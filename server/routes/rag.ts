import { timingSafeEqual } from 'node:crypto';
import { Router } from 'express';
import { db } from '@/core/db/client';
import { tasks } from '@/core/db/schema';
import { upsertTaskVector } from '@/modules/rag/sync';
import { getQdrantClient, ensureCollection, COLLECTION_NAME } from '@/modules/rag/qdrant';

export const ragRouter = Router();

/** True when the request carries RAG_BACKFILL_SECRET (start-all.mjs generates one per run). */
export function hasBackfillSecret(header: string | undefined, secret = process.env.RAG_BACKFILL_SECRET) {
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Re-embeds every task of every project, so it needs the shared secret, not a user session.
ragRouter.get('/api/rag/backfill', async (req, res) => {
  if (!hasBackfillSecret(req.get('x-backfill-secret'))) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const force = req.query.force === 'true';

    await ensureCollection();
    const client = getQdrantClient();

    // Skip if already synced (unless ?force=true)
    if (!force) {
      const collectionInfo = await client.getCollection(COLLECTION_NAME);
      const pointCount = collectionInfo.points_count ?? 0;
      const allTasks = await db.select().from(tasks);

      if (pointCount >= allTasks.length && allTasks.length > 0) {
        return res.json({
          message: 'Already synced, skipping backfill',
          total: allTasks.length,
          synced: pointCount,
          skipped: true,
        });
      }
    }

    const allTasks = await db.select().from(tasks);

    let success = 0;
    let failed = 0;

    for (const task of allTasks) {
      try {
        await upsertTaskVector(task);
        success++;
      } catch (err) {
        console.error(`Failed to embed task ${task.id}:`, err);
        failed++;
      }
    }

    res.json({ message: 'Backfill complete', total: allTasks.length, success, failed });
  } catch (error) {
    console.error('Backfill failed:', error);
    res.status(500).json({ error: 'Backfill failed' });
  }
});
