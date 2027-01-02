import { describe, expect, it } from "vitest";
import { scheduleTopics } from "../src/utils/schedule.js";

const topics = (hours) => hours.map((h, i) => ({ key: i, estimatedHours: h, dependencies: i ? [i - 1] : [] }));

describe("scheduler", () => {
  it("TC-041 keeps prerequisite order and never cuts hours", () => {
    const plan = topics([3, 8, 12, 4]);
    scheduleTopics(plan, 10, 3);
    expect(plan.every((t, i) => !i || t.startWeek >= plan[i - 1].startWeek)).toBe(true);
    expect(plan.map((t) => t.estimatedHours)).toEqual([4, 9, 14, 5]);
    expect(plan.at(-1).endWeek).toBeLessThanOrEqual(3);
  });
  it("TC-042 handles an empty list and a cycle without crashing", () => {
    expect(() => scheduleTopics([], 10, 4)).not.toThrow();
    const loop = [{ key: 1, estimatedHours: 2, dependencies: [2] }, { key: 2, estimatedHours: 2, dependencies: [1] }];
    expect(() => scheduleTopics(loop, 10, 4)).not.toThrow();
  });
});
