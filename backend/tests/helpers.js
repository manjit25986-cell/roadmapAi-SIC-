import request from "supertest";
import app from "../src/server.js";
import prisma from "../src/config/db.config.js";

export { app, prisma };

export const api = (user) => {
  const call = (method) => (path) => {
    const req = request(app)[method](`/api${path}`);
    return user ? req.set("Authorization", `Bearer uid:${user}`) : req;
  };
  return { get: call("get"), post: call("post"), put: call("put"), patch: call("patch"), del: call("delete") };
};

export const reset = () =>
  prisma.$executeRawUnsafe("TRUNCATE users, roadmaps, tags, ai_requests CASCADE");

// a roadmap owned by `user` with two linked topics
export async function makeRoadmap(user, data = {}) {
  const me = (await api(user).get("/me")).body.user;
  const roadmap = await prisma.roadmap.create({
    data: { creatorId: me.id, title: "Backend Path", slug: `backend-${Math.random().toString(16).slice(2, 10)}`, ...data },
  });
  const a = await prisma.topic.create({ data: { roadmapId: roadmap.id, title: "A", kind: "SUBTOPIC", estimatedHours: 5, startWeek: 1, endWeek: 1 } });
  const b = await prisma.topic.create({ data: { roadmapId: roadmap.id, title: "B", kind: "SUBTOPIC" } });
  const link = await prisma.topicLink.create({ data: { roadmapId: roadmap.id, fromTopicId: a.id, toTopicId: b.id } });
  return { me, roadmap, a, b, link };
}
