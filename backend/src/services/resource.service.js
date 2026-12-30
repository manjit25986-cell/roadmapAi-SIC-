import prisma from "../config/db.config.js";
import { assertOwner } from "./access.js";

async function checkOwner(id, userId) {
  const resource = await prisma.resource.findUnique({
    where: { id },
    include: { topic: { include: { roadmap: true } } },
  });
  assertOwner(resource?.topic.roadmap, userId, "Resource");
}

export async function update(id, userId, data) {
  await checkOwner(id, userId);
  return prisma.resource.update({ where: { id }, data });
}

export async function remove(id, userId) {
  await checkOwner(id, userId);
  await prisma.resource.delete({ where: { id } });
}
