import prisma from "../config/db.config.js";
import { publicCreator } from "./access.js";

export async function listMine(userId) {
  return prisma.roadmap.findMany({
    where: { creatorId: userId },
    orderBy: { updatedAt: "desc" },
  });
}

export async function listSaved(userId) {
  return prisma.savedRoadmap.findMany({
    where: {
      userId,
      // hide roadmaps that became private, unless they are the user's own
      roadmap: { OR: [{ visibility: { not: "PRIVATE" } }, { creatorId: userId }] },
    },
    include: { roadmap: { include: { creator: publicCreator } } },
    orderBy: { savedAt: "desc" },
  });
}
