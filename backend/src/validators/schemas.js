import { z } from "zod";

const roadmap = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().max(2000),
  visibility: z.enum(["PRIVATE", "UNLISTED", "PUBLIC"]),
});
const topic = z.object({
  title: z.string().trim().min(1).max(120),
  content: z.string().max(20000).optional(),
  kind: z.enum(["MAIN", "SUBTOPIC", "CHECKPOINT"]).optional(),
  x: z.number().optional(),
  y: z.number().optional(),
});
const resource = z.object({
  title: z.string().trim().min(1).max(200),
  url: z.url({ protocol: /^https?$/ }),
  format: z.enum(["ARTICLE", "VIDEO", "COURSE", "DOCS", "BOOK"]),
  isFree: z.boolean().optional(),
  position: z.number().int().min(0).optional(),
});

export const updateRoadmap = roadmap.partial();
export const createTopic = topic;
export const updateTopic = topic.partial();
export const createLink = z.object({ fromTopicId: z.uuid(), toTopicId: z.uuid() });
export const createResource = resource;
export const updateResource = resource.partial();
export const progress = z.object({ status: z.enum(["LEARNING", "DONE", "SKIPPED"]) });

export const reschedule = z.object({
  weeklyHours: z.number().int().min(1).max(80),
  durationWeeks: z.number().int().min(1).max(104),
});
export const listQuery = z.object({
  cursor: z.uuid().optional(),
  q: z.string().trim().max(100).optional(),
  tag: z.string().trim().toLowerCase().max(50).optional(),
});
