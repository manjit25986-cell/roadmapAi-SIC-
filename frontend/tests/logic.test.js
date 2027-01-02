import { describe, expect, it, vi } from "vitest";
import { api } from "../src/lib/api.js";
import { auth } from "../src/lib/firebase.js";
import { buildSections, nextUp, orderTopics, percentDone, stateOf, weekRange } from "../src/lib/roadmap.js";

const t = (id, extra = {}) => ({ id, kind: "SUBTOPIC", x: 0, y: 0, ...extra });
const link = (fromTopicId, toTopicId) => ({ fromTopicId, toTopicId });
const fake = (status, body) => {
  const fetch = vi.fn().mockResolvedValue({ status, ok: status < 300, json: async () => body });
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

describe("roadmap helpers", () => {
  const topics = [t("b"), t("m", { kind: "MAIN" }), t("a")];
  const links = [link("m", "a"), link("a", "b")];
  it("TC-044 orders prerequisites first and survives a cycle", () => {
    expect(orderTopics(topics, links).map((x) => x.id)).toEqual(["m", "a", "b"]);
    expect(orderTopics([t("a"), t("b")], [link("a", "b"), link("b", "a")])).toHaveLength(2);
  });
  it("TC-045 locks a topic until its prerequisite is done", () => {
    expect(stateOf(t("b"), links, {})).toBe("LOCKED");
    expect(stateOf(t("b"), links, { a: "DONE" })).toBe("OPEN");
  });
  it("TC-046 picks the next topic and counts progress without headings", () => {
    const progress = { m: "DONE", a: "DONE" };
    expect(nextUp(topics, links, progress).id).toBe("b");
    expect(percentDone(topics, progress)).toEqual({ done: 1, total: 2, percent: 50 });
  });
  it("TC-047 builds sections and week ranges", () => {
    expect(buildSections(topics, links)[0].items.map((x) => x.id)).toEqual(["a", "b"]);
    expect(weekRange([t("a", { startWeek: 1, endWeek: 3 })]).label).toBe("Weeks 1–3");
    expect(weekRange([t("a")])).toBeNull();
  });
});

describe("API client", () => {
  it("TC-048 sends the Firebase token and JSON body", async () => {
    auth.currentUser = { getIdToken: async () => "tok" };
    const fetch = fake(200, { ok: 1 });
    await api("/x", "POST", { a: 1 });
    expect(fetch.mock.calls[0][1]).toMatchObject({ method: "POST", body: '{"a":1}', headers: { Authorization: "Bearer tok" } });
    auth.currentUser = null;
  });
  it("TC-049 turns API errors into readable messages", async () => {
    fake(400, { issues: [{ path: ["title"], message: "Too short" }] });
    await expect(api("/x")).rejects.toThrow("title: Too short");
    fake(500, {});
    await expect(api("/x")).rejects.toThrow("Request failed (500)");
    fake(204);
    expect(await api("/x")).toBeNull();
  });
});
