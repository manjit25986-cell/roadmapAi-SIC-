import prisma from "../config/db.config.js";
import { HttpError } from "../utils/http-error.js";
import { randomUUID } from "crypto";
import { scheduleTopics } from "../utils/schedule.js";
import { flattenTags, withTags } from "./tags.js";
import { assertViewer, ownedRoadmap, publicCreator, viewableRoadmap } from "./access.js";

const PAGE_SIZE = 20;

export async function listPublic({ cursor: after, q, tag }) {
  // one extra row tells us whether there is a next page
  const rows = await prisma.roadmap.findMany({
    where: {
      visibility: "PUBLIC",
      publishedAt: { not: null },
      ...(q && { title: { contains: q, mode: "insensitive" } }),
      ...(tag && { tags: { some: { tag: { name: tag } } } }),
    },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    ...(after && { cursor: { id: after }, skip: 1 }),
    include: { creator: publicCreator, ...withTags },
  });

  const items = rows.slice(0, PAGE_SIZE).map(flattenTags);
  return { items, nextCursor: rows.length > PAGE_SIZE ? items.at(-1).id : null };
}

export async function getBySlug(slug, userId) {
  const roadmap = await prisma.roadmap.findUnique({
    where: { slug },
    include: {
      creator: publicCreator,
      topics: { include: { resources: { orderBy: { position: "asc" } } } },
      topicLinks: true,
      ...withTags,
    },
  });
  assertViewer(roadmap, userId);
  return flattenTags(roadmap);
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

  // refuse a link whose target already leads back to its source
  const links = await prisma.topicLink.findMany({ where: { roadmapId: id } });
  const from = fromTopicId.toLowerCase();
  const queue = [toTopicId.toLowerCase()];
  const seen = new Set();
  while (queue.length) {
    const current = queue.pop();
    if (current === from) throw new HttpError(400, "This link would create a circular prerequisite");
    if (seen.has(current)) continue;
    seen.add(current);
    queue.push(...links.filter((l) => l.fromTopicId === current).map((l) => l.toTopicId));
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

// private copy of any roadmap the user is allowed to see (progress is not copied)
export async function copy(id, userId) {
  const source = await prisma.roadmap.findUnique({
    where: { id },
    include: { topics: { include: { resources: true } }, topicLinks: true, tags: true },
  });
  assertViewer(source, userId);

  const newId = randomUUID();
  const topicIds = new Map(source.topics.map((t) => [t.id, randomUUID()]));
  const slug = `${source.slug.replace(/-[0-9a-f]{8}$/, "")}-${randomUUID().slice(0, 8)}`;
  const { title, description, weeklyHours, durationWeeks, coverImageId } = source;

  const topics = source.topics.map(({ resources, createdAt, updatedAt, ...t }) => ({
    ...t,
    id: topicIds.get(t.id),
    roadmapId: newId,
  }));
  const resources = source.topics.flatMap((t) =>
    t.resources.map(({ id: _id, createdAt, updatedAt, ...r }) => ({ ...r, topicId: topicIds.get(t.id) }))
  );
  const links = source.topicLinks.map((l) => ({
    roadmapId: newId,
    fromTopicId: topicIds.get(l.fromTopicId),
    toTopicId: topicIds.get(l.toTopicId),
    isOptional: l.isOptional,
  }));
  const tags = source.tags.map((t) => ({ roadmapId: newId, tagId: t.tagId }));

  const [created] = await prisma.$transaction([
    prisma.roadmap.create({
      data: {
        id: newId, creatorId: userId, copiedFromId: id, slug,
        title, description, weeklyHours, durationWeeks, coverImageId,
      },
    }),
    prisma.topic.createMany({ data: topics }),
    prisma.resource.createMany({ data: resources }),
    prisma.topicLink.createMany({ data: links }),
    prisma.roadmapTag.createMany({ data: tags }),
  ]);
  return created;
}

// spreads the topics over a new number of hours and weeks, without calling the AI
export async function reschedule(id, userId, { weeklyHours, durationWeeks }) {
  await ownedRoadmap(id, userId);
  const [topics, links] = await Promise.all([
    prisma.topic.findMany({
      where: { roadmapId: id },
      orderBy: [{ startWeek: "asc" }, { x: "asc" }, { y: "asc" }],
    }),
    prisma.topicLink.findMany({ where: { roadmapId: id } }),
  ]);

  // topics added by hand have no estimate: give them the average one
  const known = topics.filter((t) => t.kind !== "MAIN" && t.estimatedHours > 0);
  const average = known.length
    ? Math.round(known.reduce((sum, t) => sum + t.estimatedHours, 0) / known.length)
    : 4;

  const plan = topics.map((t) => ({
    key: t.id,
    estimatedHours: t.kind === "MAIN" ? 0 : t.estimatedHours || average,
    dependencies: links.filter((l) => l.toTopicId === t.id).map((l) => l.fromTopicId),
  }));
  scheduleTopics(plan, weeklyHours, durationWeeks);

  return prisma.$transaction(
    async (tx) => {
      for (const { key, estimatedHours, startWeek, endWeek } of plan) {
        await tx.topic.update({ where: { id: key }, data: { estimatedHours, startWeek, endWeek } });
      }
      return tx.roadmap.update({ where: { id }, data: { weeklyHours, durationWeeks } });
    },
    { maxWait: 10000, timeout: 60000 }
  );
}
 