import prisma from "../config/db.config.js";
import { HttpError } from "../utils/http-error.js";

// PUBLIC and UNLISTED are open to anyone with the link, PRIVATE to the owner only
export const canView = (roadmap, userId) =>
  roadmap.visibility !== "PRIVATE" || roadmap.creatorId === userId;

// 404 (not 403) for hidden rows, so their existence is not leaked
export function assertViewer(roadmap, userId, name = "Roadmap") {
  if (!roadmap || !canView(roadmap, userId)) {
    throw new HttpError(404, `${name} not found`);
  }
}

export function assertOwner(roadmap, userId, name = "Roadmap") {
  assertViewer(roadmap, userId, name);
  if (roadmap.creatorId !== userId) {
    throw new HttpError(403, "Only the owner can do this");
  }
}

export async function ownedRoadmap(id, userId) {
  const roadmap = await prisma.roadmap.findUnique({ where: { id } });
  assertOwner(roadmap, userId);
  return roadmap;
}

export async function viewableRoadmap(id, userId) {
  const roadmap = await prisma.roadmap.findUnique({ where: { id } });
  assertViewer(roadmap, userId);
  return roadmap;
}

// safe to show to other users: no email or firebase uid
export const publicCreator = {
  select: { id: true, username: true, fullName: true, photoUrl: true },
};
