/**
 * scripts/backfill-operation-count.ts
 *
 * One-time backfill for the DB M1 fix: sets each existing Project's
 * `operationCount` to its current number of non-error user messages, matching
 * the invariant the generate route now maintains atomically. Safe to re-run
 * (idempotent — it recomputes from messages each time).
 *
 * Run:  npm run backfill:operation-count
 */

import prisma from "../lib/prisma";

async function main() {
  const projects = await prisma.project.findMany({ select: { id: true } });
  console.log(`[backfill] ${projects.length} project(s) to process`);

  let updated = 0;
  for (const { id } of projects) {
    const count = await prisma.message.count({
      where: { projectId: id, role: "user", isError: false },
    });
    await prisma.project.update({
      where: { id },
      data: { operationCount: count },
    });
    updated++;
  }

  console.log(`[backfill] done — set operationCount on ${updated} project(s)`);
}

main()
  .catch((err) => {
    console.error("[backfill] failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
