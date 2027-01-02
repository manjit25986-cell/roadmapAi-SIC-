import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { api, prisma, reset } from "./helpers.js";

// the real Groq API is never called
const create = vi.hoisted(() => vi.fn());
vi.mock("groq-sdk", () => ({ default: class { chat = { completions: { create } }; } }));

const reply = (data) => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(data) } }], usage: { total_tokens: 10 } });
const outline = { title: "Node Developer", description: "d", tags: ["Node", "node "], modules: [{ title: "Basics", level: "BEGINNER", summary: "s" }] };
const topic = (title, kind, hours) => ({ title, kind, branch: 1, content: "c", estimatedHours: hours, resources: [{ title: "Docs", url: "https://example.com", format: "DOCS", isFree: true }] });
const mockAI = (o = outline) =>
  create.mockImplementation(async (req) =>
    reply(req.response_format.json_schema.name === "outline" ? o : { topics: [topic("HTTP", "SUBTOPIC", 8), topic("Project", "CHECKPOINT", 12)] }));

const generate = (body = { goal: "Learn Node", weeklyHours: 5, durationWeeks: 8 }, user = "alice") =>
  api(user).post("/ai/generate-roadmap").send(body);

beforeEach(async () => { await reset(); create.mockReset(); mockAI(); vi.spyOn(console, "error").mockImplementation(() => {}); vi.spyOn(console, "warn").mockImplementation(() => {}); });
afterAll(() => prisma.$disconnect());

describe("AI roadmap generation", () => {
  it("TC-030 requires sign-in and never calls the AI for guests", async () => {
    expect((await generate({ goal: "x" }, null)).status).toBe(401);
    expect(create).not.toHaveBeenCalled();
  });
  it("TC-031 requires a goal", async () => {
    for (const goal of ["", "   ", 5, undefined]) expect((await generate({ goal })).status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });
  it("TC-032 saves topics, links, resources and tags, and records the request", async () => {
    const res = await generate();
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ title: "Node Developer", visibility: "PRIVATE", weeklyHours: 5 });
    expect(res.body.data.topics).toHaveLength(3);
    expect(res.body.data.topicLinks).toHaveLength(2);
    expect(res.body.data.tags).toHaveLength(1);
    expect(await prisma.aiRequest.findFirst()).toMatchObject({ status: "COMPLETED", tokensUsed: 20 });
  });
  it("TC-033 lengthens the plan and reports feasibility when time is short", async () => {
    const res = await generate({ goal: "Learn Node", weeklyHours: 2, durationWeeks: 2 });
    expect(res.body.feasibility.status).toBe("UNREALISTIC");
    expect(res.body.data.durationWeeks).toBe(10);
  });
  it("TC-034 marks the request FAILED and hides details when the AI fails", async () => {
    create.mockRejectedValue(new Error("secret upstream detail"));
    const res = await generate();
    expect(res.status).toBe(500);
    expect(res.body.message).not.toContain("secret");
    expect((await prisma.aiRequest.findFirst()).status).toBe("FAILED");
  });
  it("TC-035 passes on an AI rate limit as 429", async () => {
    create.mockRejectedValue(Object.assign(new Error("busy"), { status: 429 }));
    expect((await generate()).status).toBe(429);
  });
  it("TC-036 retries an unusable AI reply", async () => {
    create.mockResolvedValueOnce({ choices: [{ finish_reason: "stop", message: { content: "not json" } }] });
    expect((await generate()).status).toBe(201);
  });
  it("TC-037 enforces the daily limit, even for parallel requests", async () => {
    const results = await Promise.all(Array.from({ length: 5 }, () => generate()));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(results.filter((r) => r.status === 429)).toHaveLength(2);
  });
  it("TC-038 rejects a goal longer than the 200 characters the form allows", async () => {
    expect((await generate({ goal: "a".repeat(5000) })).status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });
  it("TC-039 does not save an empty roadmap", async () => {
    mockAI({ ...outline, modules: [] });
    expect((await generate()).status).toBe(500);
    expect(await prisma.roadmap.count()).toBe(0);
  });
  it("TC-040 builds a clean slug for a non-Latin title", async () => {
    mockAI({ ...outline, title: "वेब विकास" });
    expect((await generate()).body.data.slug).toMatch(/^[a-z0-9]/);
  });
  it("TC-060 caps the extra text sent to the AI", async () => {
    await generate({ goal: "Learn Node", currentKnowledge: "k".repeat(20000) });
    const sent = create.mock.calls[0][0].messages[1].content;
    expect(sent.length).toBeLessThan(3000);
  });
});
