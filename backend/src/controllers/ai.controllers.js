import prisma from "../config/db.config.js";
import { generateRoadmap } from "../services/ai/gemini.service.js";
import { randomUUID } from "crypto";
import { scheduleTopics } from "../utils/schedule.js";

// Max AI generations per user in 24 hours
const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT) || 5;

// Generate unique slug
function createSlug(title) {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${slug}-${randomUUID().slice(0, 8)}`;
}

// Whole number between 1 and max, or the fallback
function toLimit(value, fallback, max) {
  const number = Math.round(Number(value));
  return number >= 1 ? Math.min(number, max) : fallback;
}

export const generateRoadmapController = async (req, res) => {
  let aiRequestId;

  try {
    const { goal, currentKnowledge, weeklyHours, durationWeeks, preferences } =
      req.body ?? {};

    // 1. Validate input
    if (!goal || typeof goal !== "string" || !goal.trim()) {
      return res.status(400).json({ success: false, message: "Goal is required" });
    }

    const hoursPerWeek = toLimit(weeklyHours, 10, 80);
    const weeks = toLimit(durationWeeks, 24, 104);

    const user = res.locals.user;

    if (!user?.id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    // 2. Check daily limit and create AI request
    const aiRequest = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(hashtext(${user.id}))
      `;

      const used = await tx.aiRequest.count({
        where: {
          userId: user.id,
          status: { not: "FAILED" },
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      });

      if (used >= DAILY_LIMIT) return null;

      return tx.aiRequest.create({
        data: {
          userId: user.id,
          prompt: JSON.stringify(req.body),
          status: "PENDING",
        },
      });
    });

    if (!aiRequest) {
      return res.status(429).json({
        success: false,
        message: `Daily limit of ${DAILY_LIMIT} roadmap generations reached. Try again later.`,
      });
    }

    aiRequestId = aiRequest.id;

    // 3. Generate with Groq (kept outside any database transaction)
    const { roadmap, feasibility, tokensUsed } = await generateRoadmap({
      goal: goal.trim(),
      currentKnowledge: typeof currentKnowledge === "string" ? currentKnowledge.trim() : "",
      weeklyHours: hoursPerWeek,
      durationWeeks: weeks,
      preferences,
    });

    // Fit topics into the user's weeks
    scheduleTopics(roadmap.topics, hoursPerWeek, weeks);

    // 4. Save roadmap
    const savedRoadmap = await prisma.$transaction(
      async (tx) => {
        const newRoadmap = await tx.roadmap.create({
          data: {
            creatorId: user.id,
            title: roadmap.title,
            slug: createSlug(roadmap.title),
            description: roadmap.description,
            weeklyHours: hoursPerWeek,
            durationWeeks: weeks,
            visibility: "PRIVATE",
            isOfficial: false,
          },
        });

        const topicIdMap = new Map();

        for (const topic of roadmap.topics) {
          const createdTopic = await tx.topic.create({
            data: {
              roadmapId: newRoadmap.id,
              title: topic.title,
              kind: topic.kind,
              level: topic.level,
              content: topic.content,
              x: topic.x,
              y: topic.y,
              estimatedHours: topic.estimatedHours,
              startWeek: topic.startWeek,
              endWeek: topic.endWeek,
            },
          });

          topicIdMap.set(topic.key, createdTopic.id);
        }

        const topicLinks = [];
        const resources = [];

        for (const topic of roadmap.topics) {
          const topicId = topicIdMap.get(topic.key);

          for (const dependency of new Set(topic.dependencies)) {
            topicLinks.push({
              roadmapId: newRoadmap.id,
              fromTopicId: topicIdMap.get(dependency),
              toTopicId: topicId,
              isOptional: false,
            });
          }

          for (const [position, resource] of topic.resources.entries()) {
            resources.push({
              topicId,
              title: resource.title,
              url: resource.url,
              format: resource.format,
              isFree: resource.isFree,
              position,
            });
          }
        }

        if (topicLinks.length > 0) {
          await tx.topicLink.createMany({ data: topicLinks });
        }

        if (resources.length > 0) {
          await tx.resource.createMany({ data: resources });
        }

        const uniqueTags = [
          ...new Set(
            roadmap.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean)
          ),
        ];

        if (uniqueTags.length > 0) {
          await tx.tag.createMany({
            data: uniqueTags.map((name) => ({ name })),
            skipDuplicates: true,
          });

          const tags = await tx.tag.findMany({
            where: { name: { in: uniqueTags } },
            select: { id: true },
          });

          await tx.roadmapTag.createMany({
            data: tags.map((tag) => ({ roadmapId: newRoadmap.id, tagId: tag.id })),
            skipDuplicates: true,
          });
        }

        return newRoadmap;
      },
      { maxWait: 10000, timeout: 60000 }
    );

    // 5. Update AI request status
    await prisma.aiRequest.update({
      where: { id: aiRequestId },
      data: { status: "COMPLETED", roadmapId: savedRoadmap.id, tokensUsed },
    });

    // 6. Send the full roadmap
    const fullRoadmap = await prisma.roadmap.findUnique({
      where: { id: savedRoadmap.id },
      include: {
        topics: { include: { resources: { orderBy: { position: "asc" } } } },
        topicLinks: true,
        tags: { include: { tag: true } },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Roadmap generated successfully",
      feasibility,
      data: fullRoadmap,
    });
  } catch (error) {
    console.error("Roadmap generation error:", error);

    if (aiRequestId) {
      try {
        await prisma.aiRequest.update({
          where: { id: aiRequestId },
          data: { status: "FAILED", errorMessage: error.message },
        });
      } catch (updateError) {
        console.error("Failed to update AI request:", updateError);
      }
    }

    return res.status(500).json({
      success: false,
      message: "Unable to generate roadmap. Please try again.",
    });
  }
};
