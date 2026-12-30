import prisma from "../config/db.config.js";
import { assertOwner } from "./access.js";

export async function remove(id, userId) {
  const link = await prisma.topicLink.findUnique({
    where: { id },
    include: { roadmap: true },
  });
  assertOwner(link?.roadmap, userId, "Link");
  await prisma.topicLink.delete({ where: { id } });
}
