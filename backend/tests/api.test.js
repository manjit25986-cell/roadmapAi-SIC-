import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { api, app, makeRoadmap, prisma, reset } from "./helpers.js";

beforeEach(reset);
afterAll(() => prisma.$disconnect());

describe("authentication", () => {
  it("TC-001 creates the user on first login and reuses it afterwards", async () => {
    const first = await api("alice").get("/me");
    const second = await api("alice").get("/me");
    expect(first.status).toBe(200);
    expect(second.body.user.id).toBe(first.body.user.id);
    expect(await prisma.user.count()).toBe(1);
  });
  it("TC-002 rejects a request without a token", async () => {
    expect((await api().get("/me")).status).toBe(401);
  });
  it("TC-003 rejects an invalid token", async () => {
    const res = await request(app).get("/api/me").set("Authorization", "Bearer forged");
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid or expired token");
  });
  it("TC-004 rejects a non-Bearer header", async () => {
    expect((await request(app).get("/api/me").set("Authorization", "Basic abc")).status).toBe(401);
  });
  it("TC-005 rejects an account without an email", async () => {
    expect((await api("noemail").get("/me")).status).toBe(403);
  });
  it("TC-043 signs a new user in when a parallel request created the account first", async () => {
    // reproduce the race: the row appears, then our own insert hits the unique index
    // Prisma delegates do not survive vi.spyOn, so swap the method by hand
    const original = prisma.user.upsert;
    prisma.user.upsert = async ({ create }) => {
      await prisma.user.create({ data: create });
      throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
    };
    let res;
    try {
      res = await api("carol").get("/me");
    } finally {
      prisma.user.upsert = original;
    }
    expect(res.status).toBe(200);
    expect(await prisma.user.count()).toBe(1);
  });
  it.fails("TC-006 [KNOWN BUG-006] lets a re-created account with the same email sign in", async () => {
    await api("old:same@test.local").get("/me");
    expect((await api("new:same@test.local").get("/me")).status).toBe(200);
  });
});

describe("authorization and visibility", () => {
  it("TC-007 hides a private roadmap from other users and guests", async () => {
    const { roadmap } = await makeRoadmap("alice");
    expect((await api("bob").get(`/roadmaps/${roadmap.slug}`)).status).toBe(404);
    expect((await api().get(`/roadmaps/${roadmap.slug}`)).status).toBe(404);
    expect((await api("alice").get(`/roadmaps/${roadmap.slug}`)).status).toBe(200);
  });
  it("TC-008 lets anyone open a link-only roadmap but does not list it", async () => {
    const { roadmap } = await makeRoadmap("alice", { visibility: "UNLISTED" });
    expect((await api().get(`/roadmaps/${roadmap.slug}`)).status).toBe(200);
    expect((await api().get("/roadmaps")).body.items).toHaveLength(0);
  });
  it("TC-009 never exposes the creator's email or Firebase id", async () => {
    const { roadmap } = await makeRoadmap("alice", { visibility: "PUBLIC" });
    const res = await api("bob").get(`/roadmaps/${roadmap.slug}`);
    expect(JSON.stringify(res.body)).not.toMatch(/alice@test\.local|firebaseUid/);
  });
  it("TC-010 stops a non-owner from editing or deleting", async () => {
    const { roadmap, a, link } = await makeRoadmap("alice", { visibility: "PUBLIC" });
    const bob = api("bob");
    expect((await bob.patch(`/roadmaps/${roadmap.id}`).send({ title: "Hacked" })).status).toBe(403);
    expect((await bob.del(`/roadmaps/${roadmap.id}`)).status).toBe(403);
    expect((await bob.patch(`/topics/${a.id}`).send({ title: "Hacked" })).status).toBe(403);
    expect((await bob.del(`/links/${link.id}`)).status).toBe(403);
  });
});

describe("roadmap management", () => {
  it("TC-011 owner publishes a roadmap and it appears in Explore", async () => {
    const { roadmap } = await makeRoadmap("alice");
    const res = await api("alice").patch(`/roadmaps/${roadmap.id}`).send({ visibility: "PUBLIC" });
    expect(res.status).toBe(200);
    expect(res.body.publishedAt).toBeTruthy();
    expect((await api().get("/roadmaps")).body.items).toHaveLength(1);
  });
  it("TC-012 searches by title and filters by tag", async () => {
    await makeRoadmap("alice", { visibility: "PUBLIC", publishedAt: new Date(), tags: { create: { tag: { create: { name: "node" } } } } });
    const count = async (q) => (await api().get(`/roadmaps?${q}`)).body.items.length;
    expect([await count("q=back"), await count("q=zzz"), await count("tag=NODE"), await count("tag=go")]).toEqual([1, 0, 1, 0]);
  });
  it("TC-013 paginates the public list 20 at a time", async () => {
    const me = (await api("alice").get("/me")).body.user;
    await prisma.roadmap.createMany({ data: Array.from({ length: 21 }, (_, i) => ({ creatorId: me.id, title: `Map ${i}`, slug: `map-${i}`, visibility: "PUBLIC", publishedAt: new Date(2026, 0, i + 1) })) });
    const first = (await api().get("/roadmaps")).body;
    const second = (await api().get(`/roadmaps?cursor=${first.nextCursor}`)).body;
    expect([first.items.length, second.items.length, second.nextCursor]).toEqual([20, 1, null]);
  });
  it("TC-014 rejects invalid input with 400", async () => {
    const { roadmap } = await makeRoadmap("alice");
    const alice = api("alice");
    expect((await alice.patch(`/roadmaps/${roadmap.id}`).send({ title: "x" })).status).toBe(400);
    expect((await alice.patch(`/roadmaps/${roadmap.id}`).send({ visibility: "EVERYONE" })).status).toBe(400);
    expect((await alice.patch("/roadmaps/not-a-uuid").send({})).status).toBe(400);
    expect((await api().get("/roadmaps?cursor=abc")).status).toBe(400);
  });
  it("TC-015 rejects malformed JSON with 400", async () => {
    const res = await api("alice").post("/ai/generate-roadmap").set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400);
  });
  it("TC-016 deletes a roadmap together with its topics and links", async () => {
    const { roadmap } = await makeRoadmap("alice");
    expect((await api("alice").del(`/roadmaps/${roadmap.id}`)).status).toBe(204);
    expect([await prisma.topic.count(), await prisma.topicLink.count()]).toEqual([0, 0]);
  });
  it("TC-017 lists the signed-in user's own roadmaps", async () => {
    await makeRoadmap("alice");
    expect((await api("alice").get("/me/roadmaps")).body).toHaveLength(1);
    expect((await api("bob").get("/me/roadmaps")).body).toHaveLength(0);
  });
  it("TC-018 saves and unsaves, and hides a saved map that turns private", async () => {
    const { roadmap } = await makeRoadmap("alice", { visibility: "PUBLIC" });
    const bob = api("bob");
    await bob.put(`/roadmaps/${roadmap.id}/save`);
    await bob.put(`/roadmaps/${roadmap.id}/save`);
    expect((await bob.get("/me/saved")).body).toHaveLength(1);
    await prisma.roadmap.update({ where: { id: roadmap.id }, data: { visibility: "PRIVATE" } });
    expect((await bob.get("/me/saved")).body).toHaveLength(0);
    expect((await bob.del(`/roadmaps/${roadmap.id}/save`)).status).toBe(204);
  });
  it("TC-019 copies a public roadmap as a private copy with new ids", async () => {
    const { roadmap, a } = await makeRoadmap("alice", { visibility: "PUBLIC" });
    const res = await api("bob").post(`/roadmaps/${roadmap.id}/copy`);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ visibility: "PRIVATE", copiedFromId: roadmap.id });
    const topics = await prisma.topic.findMany({ where: { roadmapId: res.body.id } });
    expect(topics).toHaveLength(2);
    expect(topics.map((t) => t.id)).not.toContain(a.id);
  });
  it("TC-020 reschedules for the owner and validates the numbers", async () => {
    const { roadmap } = await makeRoadmap("alice");
    const path = `/roadmaps/${roadmap.id}/schedule`;
    expect((await api("alice").patch(path).send({ weeklyHours: 5, durationWeeks: 4 })).status).toBe(200);
    expect(await prisma.topic.count({ where: { startWeek: null } })).toBe(0);
    expect((await api("alice").patch(path).send({ weeklyHours: 0, durationWeeks: 4 })).status).toBe(400);
  });
});

describe("topics, links, resources and progress", () => {
  it("TC-021 adds, edits and removes a topic", async () => {
    const { roadmap } = await makeRoadmap("alice");
    const alice = api("alice");
    const added = await alice.post(`/roadmaps/${roadmap.id}/topics`).send({ title: "C" });
    expect(added.status).toBe(201);
    expect((await alice.patch(`/topics/${added.body.id}`).send({ title: "C2" })).body.title).toBe("C2");
    expect((await alice.del(`/topics/${added.body.id}`)).status).toBe(204);
  });
  it("TC-022 rejects self links, duplicate links and foreign topics", async () => {
    const one = await makeRoadmap("alice");
    const two = await makeRoadmap("alice");
    const post = (from, to) => api("alice").post(`/roadmaps/${one.roadmap.id}/links`).send({ fromTopicId: from, toTopicId: to });
    expect((await post(one.a.id, one.a.id)).status).toBe(400);
    expect((await post(one.a.id, one.b.id)).status).toBe(409);
    expect((await post(one.a.id, two.a.id)).status).toBe(400);
  });
  it("TC-023 rejects a link that would create a circular prerequisite", async () => {
    const { roadmap, a, b } = await makeRoadmap("alice");
    const res = await api("alice").post(`/roadmaps/${roadmap.id}/links`).send({ fromTopicId: b.id, toTopicId: a.id });
    expect(res.status).toBe(400);
  });
  it("TC-024 manages resources and rejects non-web URLs", async () => {
    const { a } = await makeRoadmap("alice");
    const alice = api("alice");
    const bad = await alice.post(`/topics/${a.id}/resources`).send({ title: "x", url: "javascript:alert(1)", format: "DOCS" });
    expect(bad.status).toBe(400);
    const ok = await alice.post(`/topics/${a.id}/resources`).send({ title: "Docs", url: "https://example.com", format: "DOCS" });
    expect([ok.status, ok.body.position]).toEqual([201, 0]);
    expect((await alice.patch(`/resources/${ok.body.id}`).send({ title: "New" })).status).toBe(200);
    expect((await alice.del(`/resources/${ok.body.id}`)).status).toBe(204);
  });
  it("TC-025 keeps progress per user", async () => {
    const { roadmap, a } = await makeRoadmap("alice", { visibility: "PUBLIC" });
    expect((await api("bob").put(`/topics/${a.id}/progress`).send({ status: "DONE" })).status).toBe(200);
    expect((await api("bob").get(`/roadmaps/${roadmap.id}/progress`)).body).toHaveLength(1);
    expect((await api("alice").get(`/roadmaps/${roadmap.id}/progress`)).body).toHaveLength(0);
    expect((await api("bob").put(`/topics/${a.id}/progress`).send({ status: "MAYBE" })).status).toBe(400);
  });
  it("TC-026 treats SQL in a search as plain text", async () => {
    await makeRoadmap("alice", { visibility: "PUBLIC", publishedAt: new Date() });
    const res = await api().get(`/roadmaps?q=${encodeURIComponent("'; DROP TABLE users;--")}`);
    expect(res.status).toBe(200);
    expect(await prisma.user.count()).toBe(1);
  });
});

describe("HTTP hardening", () => {
  it("TC-027 answers the health check", async () => {
    expect((await request(app).get("/")).status).toBe(200);
  });
  it("TC-028 allows only known origins", async () => {
    const ok = await request(app).get("/").set("Origin", "http://localhost:5173");
    const bad = await request(app).get("/").set("Origin", "https://evil.example");
    expect(ok.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(bad.headers["access-control-allow-origin"]).toBeUndefined();
  });
  it("TC-029 sends security headers and a rate-limit policy", async () => {
    const res = await api().get("/roadmaps");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["ratelimit-policy"]).toBeDefined();
  });
});
