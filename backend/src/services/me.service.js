import prisma from "../config/db.config.js";
import { publicCreator } from "./access.js";
import { flattenTags, withTags } from "./tags.js";

export async function listMine(userId) {
  const rows = await prisma.roadmap.findMany({
    where: { creatorId: userId },
    orderBy: { updatedAt: "desc" },
    include: withTags,
  });
  return rows.map(flattenTags);
}

export async function listSaved(userId) {
  const rows = await prisma.savedRoadmap.findMany({
    where: {
      userId,
      // hide roadmaps that became private, unless they are the user's own
      roadmap: { OR: [{ visibility: { not: "PRIVATE" } }, { creatorId: userId }] },
    },
    include: { roadmap: { include: { creator: publicCreator, ...withTags } } },
    orderBy: { savedAt: "desc" },
  });
  return rows.map((row) => ({ ...row, roadmap: flattenTags(row.roadmap) }));
}
