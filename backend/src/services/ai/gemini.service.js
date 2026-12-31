import Groq from "groq-sdk";

const ai = new Groq({ apiKey: process.env.GROQ_API_KEY });

const MODEL = "openai/gpt-oss-20b";
const KINDS = ["MAIN", "SUBTOPIC", "CHECKPOINT"];
const FORMATS = ["ARTICLE", "VIDEO", "COURSE", "DOCS", "BOOK"];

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
  content: string,
  estimatedHours: number,
  x: number,
  y: number,
  dependencies: strings,
  resources: { type: "array", items: resourceSchema },
});

const roadmapSchema = object({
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

  for (const topic of roadmap.topics) {
    if (
      !KINDS.includes(topic.kind) ||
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
    experienceLevel = "Beginner",
    weeklyHours,
    durationWeeks,
    preferences = "",
  } = input;

  const totalHours = weeklyHours * durationWeeks;

  const systemInstruction = `
You are an expert learning roadmap architect.
Create a practical, personalized roadmap.

Rules:
1. Skip or shorten what the learner's experience level already covers.
2. Follow the learner's preferences.
3. Use MAIN for section headings, SUBTOPIC for concepts, CHECKPOINT for projects and assessments.
4. Set estimatedHours for every topic. MAIN headings use 0.
5. The sum of estimatedHours must be close to the total study hours given. Cut or add depth to fit.
6. Give every topic a unique key.
7. Dependencies are real prerequisites, use existing keys, and never form a cycle.
8. Use x for progression and y to separate parallel topics, with consistent spacing.
9. Never invent resource URLs. If unsure, use an empty resources array.
10. Avoid repetitive topics.
11. Every topic MUST include "kind": "MAIN" for section headings, "CHECKPOINT" for tests and projects, otherwise "SUBTOPIC". Never omit it.
`;

  const userPrompt = `
Learning goal: ${goal}
Experience level: ${experienceLevel}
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

  const roadmap = JSON.parse(choice.message.content);
  validateRoadmap(roadmap);

  return { roadmap, tokensUsed: response.usage?.total_tokens ?? null };
}
