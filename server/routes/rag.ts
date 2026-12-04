import { Router } from 'express';
import { db } from '@/core/db/client';
import { tasks } from '@/core/db/schema';
import { upsertTaskVector } from '@/modules/rag/sync';
import { getQdrantClient, ensureCollection, COLLECTION_NAME } from '@/modules/rag/qdrant';

export const ragRouter = Router();

// Still unauthenticated. start-all.mjs relies on it.
ragRouter.get('/api/rag/backfill', async (req, res) => {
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
