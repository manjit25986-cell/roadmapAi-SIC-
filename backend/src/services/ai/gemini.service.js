
import Groq from "groq-sdk";

const ai = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const MODEL = "openai/gpt-oss-20b";

// Validate generated roadmap structure
function validateGraph(topics) {
  const topicMap = new Map();

  for (const topic of topics) {
    if (!topic.key || topicMap.has(topic.key)) {
      throw new Error(`Invalid or duplicate topic key: ${topic.key}`);
    }

    topicMap.set(topic.key, topic);
  }

  for (const topic of topics) {
    for (const dependency of topic.dependencies) {
      if (!topicMap.has(dependency)) {
        throw new Error(`Unknown dependency: ${dependency}`);
      }

      if (dependency === topic.key) {
        throw new Error("A topic cannot depend on itself");
      }
    }
  }

  // Detect circular dependencies
  const visited = new Set();
  const active = new Set();

  function dfs(key) {
    if (active.has(key)) {
      throw new Error("Circular dependency detected");
    }

    if (visited.has(key)) return;

    active.add(key);

    const topic = topicMap.get(key);

    for (const dependency of topic.dependencies) {
      dfs(dependency);
    }

    active.delete(key);
    visited.add(key);
  }

  for (const topic of topics) {
    dfs(topic.key);
  }
}


// Validate roadmap data
function validateRoadmap(roadmap) {
  if (
    !roadmap ||
    typeof roadmap.title !== "string" ||
    typeof roadmap.description !== "string" ||
    !Array.isArray(roadmap.tags) ||
    !Array.isArray(roadmap.topics)
  ) {
    throw new Error("Invalid roadmap structure");
  }

  if (roadmap.topics.length === 0) {
    throw new Error("Generated roadmap is empty");
  }

  if (roadmap.topics.length > 80) {
    throw new Error("Generated roadmap contains too many topics");
  }

  const validKinds = ["MAIN", "SUBTOPIC", "CHECKPOINT"];

  const validFormats = [
    "ARTICLE",
    "VIDEO",
    "COURSE",
    "DOCS",
    "BOOK",
  ];

  for (const topic of roadmap.topics) {
    if (
      !topic.key ||
      !topic.title ||
      !validKinds.includes(topic.kind) ||
      typeof topic.content !== "string" ||
      typeof topic.x !== "number" ||
      !Number.isFinite(topic.x) ||
      typeof topic.y !== "number" ||
      !Number.isFinite(topic.y) ||
      !Array.isArray(topic.dependencies) ||
      !Array.isArray(topic.resources)
    ) {
      throw new Error(`Invalid topic structure: ${topic.key}`);
    }

    for (const resource of topic.resources) {
      if (
        typeof resource.title !== "string" ||
        typeof resource.url !== "string" ||
        !validFormats.includes(resource.format) ||
        typeof resource.isFree !== "boolean"
      ) {
        throw new Error(`Invalid resource in topic: ${topic.key}`);
      }
    }
  }

  validateGraph(roadmap.topics);
}


// Generate roadmap
export async function generateRoadmap(input) {
  const {
    goal,
    experienceLevel = "Beginner",
    weeklyHours = 10,
    duration = "Flexible",
    preferences = "",
  } = input;

  if (!goal || typeof goal !== "string") {
    throw new Error("Learning goal is required");
  }

  const systemInstruction = `
You are an expert learning roadmap designer.

Create detailed, practical and logically connected learning roadmaps.

ROADMAP RULES:

1. Start from fundamentals and progress to advanced concepts.
2. Include practical projects and checkpoints.
3. Use MAIN for major sections.
4. Use SUBTOPIC for individual learning concepts.
5. Use CHECKPOINT for projects, assessments and milestones.
6. Dependencies must reference existing topic keys.
7. Dependencies represent prerequisites.
8. Never create circular dependencies.
9. Every topic must have a unique key.
10. Give every topic meaningful numerical x and y coordinates.
11. Add useful learning resources when possible.
12. Never invent resource URLs. If unsure, return an empty resources array.
13. Avoid unnecessary or repetitive topics.
14. Make the roadmap realistic for the given weekly study hours.
15. Every topic must contain all required fields.
16. Use empty arrays when there are no dependencies or resources.

RESPONSE FORMAT:

Return ONLY valid JSON.

Use exactly this structure:

{
  "title": "Roadmap title",
  "description": "Roadmap description",
  "tags": ["tag1", "tag2"],
  "topics": [
    {
      "key": "unique_key",
      "title": "Topic title",
      "kind": "MAIN",
      "content": "Detailed explanation",
      "x": 0,
      "y": 0,
      "dependencies": [],
      "resources": [
        {
          "title": "Resource title",
          "url": "https://example.com",
          "format": "ARTICLE",
          "isFree": true
        }
      ]
    }
  ]
}

Allowed topic kinds:
MAIN, SUBTOPIC, CHECKPOINT

Allowed resource formats:
ARTICLE, VIDEO, COURSE, DOCS, BOOK

Do not include Markdown code fences.
Do not include any text outside JSON.
`;

  const userPrompt = `
Create a learning roadmap with these requirements:

Goal: ${goal}
Experience level: ${experienceLevel}
Weekly study hours: ${weeklyHours}
Duration: ${duration}
Preferences: ${preferences}

Make the roadmap detailed and suitable for someone
who wants to learn through practical projects.

Ensure that the learning sequence is logical
and all dependencies are valid.
`;

  try {
    const response = await ai.chat.completions.create({
      model: MODEL,

      messages: [
        {
          role: "system",
          content: systemInstruction,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],

      temperature: 0.4,

      response_format: {
        type: "json_object",
      },
    });

    const content = response.choices[0]?.message?.content;

    if (!content) {
      throw new Error("Groq returned an empty response");
    }

    let roadmap;

    try {
      roadmap = JSON.parse(content);
    } catch {
      throw new Error("Groq returned invalid JSON");
    }

    validateRoadmap(roadmap);

    return {
      roadmap,
      tokensUsed: response.usage?.total_tokens ?? null,
    };

  } catch (error) {
    console.error("Roadmap generation failed:", error.message);

    throw error;
  }
}
