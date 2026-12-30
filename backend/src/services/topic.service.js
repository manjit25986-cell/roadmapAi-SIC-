import prisma from "../config/db.config.js";
import { assertOwner, assertViewer } from "./access.js";

async function findTopic(id) {
  return prisma.topic.findUnique({ where: { id }, include: { roadmap: true } });
}

export async function update(id, userId, data) {
  const topic = await findTopic(id);
  assertOwner(topic?.roadmap, userId, "Topic");
  return prisma.topic.update({ where: { id }, data });
}

// its resources, links and progress rows cascade
export async function remove(id, userId) {
  const topic = await findTopic(id);
  assertOwner(topic?.roadmap, userId, "Topic");
  await prisma.topic.delete({ where: { id } });
}

export async function setProgress(id, userId, data) {
  const topic = await findTopic(id);
  assertViewer(topic?.roadmap, userId, "Topic");
  return prisma.topicProgress.upsert({
    where: { userId_topicId: { userId, topicId: id } },
    update: { status: data.status },
    create: { userId, topicId: id, status: data.status },
  });
}

export async function addResource(id, userId, data) {
  const topic = await findTopic(id);
  assertOwner(topic?.roadmap, userId, "Topic");

  // without an explicit position, append to the end of the list
  let { position } = data;
  if (position === undefined) {
    const { _max } = await prisma.resource.aggregate({
      where: { topicId: id },
      _max: { position: true },
    });
    position = (_max.position ?? -1) + 1;
  }

  return prisma.resource.create({ data: { ...data, position, topicId: id } });
}
