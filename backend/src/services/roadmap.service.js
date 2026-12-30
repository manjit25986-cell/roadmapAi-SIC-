import prisma from "../config/db.config.js";
import { HttpError } from "../utils/http-error.js";
import { z } from "zod";
import { assertViewer, ownedRoadmap, publicCreator, viewableRoadmap } from "./access.js";

const PAGE_SIZE = 20;
const cursorSchema = z.uuid().optional();

export async function listPublic(cursor) {
  const after = cursorSchema.parse(cursor);

  // one extra row tells us whether there is a next page
  const rows = await prisma.roadmap.findMany({
    where: { visibility: "PUBLIC", publishedAt: { not: null } },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    ...(after && { cursor: { id: after }, skip: 1 }),
    include: { creator: publicCreator },
  });

  const items = rows.slice(0, PAGE_SIZE);
  return { items, nextCursor: rows.length > PAGE_SIZE ? items.at(-1).id : null };
}

export async function getBySlug(slug, userId) {
  const roadmap = await prisma.roadmap.findUnique({
    where: { slug },
    include: {
      creator: publicCreator,
      topics: { include: { resources: { orderBy: { position: "asc" } } } },
      topicLinks: true,
    },
  });
  assertViewer(roadmap, userId);
  return roadmap;
}

export async function update(id, userId, data) {
  const roadmap = await ownedRoadmap(id, userId);
  const firstPublish = data.visibility === "PUBLIC" && !roadmap.publishedAt;

  return prisma.roadmap.update({
    where: { id },
    data: { ...data, ...(firstPublish && { publishedAt: new Date() }) },
  });
}

export async function remove(id, userId) {
  await ownedRoadmap(id, userId);
  await prisma.roadmap.delete({ where: { id } });
}

export async function addTopic(id, userId, data) {
  await ownedRoadmap(id, userId);
  return prisma.topic.create({ data: { ...data, roadmapId: id } });
}

export async function addLink(id, userId, data) {
  await ownedRoadmap(id, userId);
  const { fromTopicId, toTopicId } = data;

  // compare lower-cased: UUIDs are case-insensitive
  if (fromTopicId.toLowerCase() === toTopicId.toLowerCase()) {
    throw new HttpError(400, "A topic cannot link to itself");
  }

  const count = await prisma.topic.count({
    where: { roadmapId: id, id: { in: [fromTopicId, toTopicId] } },
  });
  if (count !== 2) {
    throw new HttpError(400, "Both topics must belong to this roadmap");
  }

  // a duplicate link fails the unique index and is answered with 409
  return prisma.topicLink.create({ data: { roadmapId: id, fromTopicId, toTopicId } });
}

export async function getProgress(id, userId) {
  await viewableRoadmap(id, userId);
  return prisma.topicProgress.findMany({
    where: { userId, topic: { roadmapId: id } },
  });
}

export async function save(id, userId) {
  const roadmap = await viewableRoadmap(id, userId);
  return prisma.savedRoadmap.upsert({
    where: { userId_roadmapId: { userId, roadmapId: roadmap.id } },
    update: {},
    create: { userId, roadmapId: roadmap.id },
  });
}

// no view check: users can always unsave, even after it became private
export async function unsave(id, userId) {
  await prisma.savedRoadmap.deleteMany({ where: { userId, roadmapId: id } });
}
