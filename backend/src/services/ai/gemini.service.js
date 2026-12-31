import Groq from "groq-sdk";

const ai = new Groq({ apiKey: process.env.GROQ_API_KEY });

const MODEL = "openai/gpt-oss-20b";
const KINDS = ["MAIN", "SUBTOPIC", "CHECKPOINT"];
const FORMATS = ["ARTICLE", "VIDEO", "COURSE", "DOCS", "BOOK"];
const LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
const FEASIBILITY = ["REALISTIC", "TIGHT", "UNREALISTIC"];

const string = { type: "string" };
const number = { type: "number" };
const strings = { type: "array", items: string };

// Strict mode: every property is required, no extras
const object = (properties) => ({
  type: "object",
  additionalProperties: false,
  properties,
  required: Object.keys(properties),
});

const resourceSchema = object({
  title: string,
  url: string,
  format: { type: "string", enum: FORMATS },
  isFree: { type: "boolean" },
});

const topicSchema = object({
  key: string,
  title: string,
  kind: { type: "string", enum: KINDS },
  level: { type: "string", enum: LEVELS },
  content: string,
  estimatedHours: number,
  x: number,
  y: number,
  dependencies: strings,
  resources: { type: "array", items: resourceSchema },
});

const feasibilitySchema = object({
  status: { type: "string", enum: FEASIBILITY },
  message: string,
  suggestedWeeks: number,
});

// feasibility comes first so the model judges the time before building topics
const roadmapSchema = object({
  feasibility: feasibilitySchema,
  title: string,
  description: string,
  tags: strings,
  topics: { type: "array", minItems: 1, maxItems: 80, items: topicSchema },
});

function validateGraph(topics) {
  const topicMap = new Map();

  for (const topic of topics) {
    if (!topic.key?.trim() || topicMap.has(topic.key)) {
      throw new Error(`Invalid or duplicate topic key: ${topic.key}`);
    }
    topicMap.set(topic.key, topic);
  }

  const visited = new Set();
  const active = new Set();

  function dfs(key) {
    if (!topicMap.has(key)) throw new Error(`Unknown dependency: ${key}`);
    if (active.has(key)) throw new Error("Circular dependency detected");
    if (visited.has(key)) return;

    active.add(key);
    topicMap.get(key).dependencies.forEach(dfs);
    active.delete(key);
    visited.add(key);
  }

  topics.forEach((topic) => dfs(topic.key));
}

function validateRoadmap(roadmap) {
  if (!roadmap?.title || !Array.isArray(roadmap.tags) || !roadmap.topics?.length) {
    throw new Error("Invalid or empty roadmap");
  }

  if (roadmap.topics.length > 80) {
    throw new Error("Generated roadmap contains too many topics");
  }

  const f = roadmap.feasibility;
  if (
    !f ||
    !FEASIBILITY.includes(f.status) ||
    typeof f.message !== "string" ||
    !Number.isFinite(f.suggestedWeeks) ||
    f.suggestedWeeks < 1
  ) {
    throw new Error("Invalid feasibility assessment");
  }

  for (const topic of roadmap.topics) {
    if (
      !KINDS.includes(topic.kind) ||
      !LEVELS.includes(topic.level) ||
      !Number.isFinite(topic.x) ||
      !Number.isFinite(topic.y) ||
      !Number.isFinite(topic.estimatedHours) ||
      topic.estimatedHours < 0 ||
      !Array.isArray(topic.dependencies) ||
      !Array.isArray(topic.resources)
    ) {
      throw new Error(`Invalid topic structure: ${topic.key}`);
    }

    // Drop bad links instead of failing the whole roadmap
    topic.resources = topic.resources.filter(
      (r) => FORMATS.includes(r.format) && /^https?:\/\/\S+$/.test(r.url)
    );
  }

  validateGraph(roadmap.topics);
}

function validateInput({ goal, weeklyHours, durationWeeks }) {
  const fail = (message) => {
    const error = new Error(message);
    error.status = 400;
    throw error;
  };

  if (!goal || !String(goal).trim()) fail("Please enter a learning goal.");
  if (!Number.isFinite(weeklyHours) || weeklyHours <= 0 || weeklyHours > 100) {
    fail("Weekly study hours must be between 1 and 100.");
  }
  if (!Number.isFinite(durationWeeks) || durationWeeks < 1 || durationWeeks > 260) {
    fail("Duration must be between 1 and 260 weeks.");
  }
}

async function createWithRetry(params, attempts = 3) {
  for (let i = 1; ; i++) {
    try {
      return await ai.chat.completions.create(params);
    } catch (error) {
      const badJson = error.error?.error?.code === "json_validate_failed";
      if (!badJson || i === attempts) throw error;
      console.warn(`Invalid AI output, retrying (${i}/${attempts - 1})`);
    }
  }
}

export async function generateRoadmap(input) {
  const {
    goal,
    weeklyHours,
    durationWeeks,
    currentKnowledge = "",
    preferences = "",
  } = input;

  validateInput({ goal, weeklyHours, durationWeeks });

  const totalHours = weeklyHours * durationWeeks;

  const systemInstruction = `
You are an expert learning roadmap architect.
Create a practical, personalized roadmap that takes the learner from their current point to a strong working level.

Step 1 - Feasibility (fill the "feasibility" object first, be honest, not encouraging):
- REALISTIC: the goal can be reached to a useful level within the given total hours.
- TIGHT: possible only with consistent effort or a narrower scope.
- UNREALISTIC: cannot be reached in the given time. Examples: a whole career-level skill in a few days, or far more material than the hours allow.
- "message": 1-2 sentences explaining the verdict. If TIGHT or UNREALISTIC, say what is realistic or what was left out.
- "suggestedWeeks": the number of weeks (at the same weekly hours) that would realistically fit the full goal. For REALISTIC, use the given duration.

Step 2 - Roadmap:
1. There is no fixed experience level. Build ONE continuous roadmap that moves through BEGINNER -> INTERMEDIATE -> ADVANCED in order.
2. If the learner states existing knowledge, skip or shorten what they already know and start at the right point. Do not include BEGINNER topics they clearly have already covered.
3. Set "level" on every topic. Level must never go backwards along the progression, so all BEGINNER topics come first, then INTERMEDIATE, then ADVANCED. A MAIN heading has the level of the section it introduces.
4. If UNREALISTIC, still build the best reduced-scope roadmap that fits the given hours, and cut the least essential advanced material first.
5. Follow the learner's preferences.
6. Use MAIN for section headings, SUBTOPIC for concepts, CHECKPOINT for projects and assessments.
7. Set estimatedHours for every topic. MAIN headings use 0.
8. The sum of estimatedHours must be close to the total study hours given. Cut or add depth to fit. Do not exceed it.
9. Give every topic a unique key.
10. Dependencies are real prerequisites, use existing keys, and never form a cycle.
11. Use x for progression and y to separate parallel topics, with consistent spacing.
12. Never invent resource URLs. If unsure, use an empty resources array.
13. Avoid repetitive topics.
14. Every topic MUST include "kind" and "level". Never omit them.
`;

  const userPrompt = `
Learning goal: ${goal}
What the learner already knows: ${currentKnowledge || "Starting from zero"}
Weekly study hours: ${weeklyHours}
Duration: ${durationWeeks} weeks
Total study hours: ${totalHours}
Preferences: ${preferences || "None"}
`;

  const response = await createWithRetry({
    model: MODEL,
    messages: [
      { role: "system", content: systemInstruction },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.3,
    reasoning_effort: "low",
    max_completion_tokens: 12000,
    response_format: {
      type: "json_schema",
      json_schema: { name: "learning_roadmap", strict: true, schema: roadmapSchema },
    },
  });

  const choice = response.choices?.[0];

  if (choice?.finish_reason === "length") {
    throw new Error("Roadmap generation was truncated");
  }

  if (!choice?.message?.content) {
    throw new Error("Groq returned an empty response");
  }

  const parsed = JSON.parse(choice.message.content);
  validateRoadmap(parsed);

  // Keep feasibility separate so it doesn't leak into your database save
  const { feasibility, ...roadmap } = parsed;

  return {
    roadmap,
    feasibility,
    tokensUsed: response.usage?.total_tokens ?? null,
  };
}