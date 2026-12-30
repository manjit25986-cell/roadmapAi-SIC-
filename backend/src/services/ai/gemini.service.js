
import Groq from "groq-sdk";

const ai = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const MODEL = "openai/gpt-oss-20b";

// ------------------------------------------
// ROADMAP JSON SCHEMA
// ------------------------------------------

const roadmapSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: {
      type: "string",
    },
    description: {
      type: "string",
    },
    tags: {
      type: "array",
      items: {
        type: "string",
      },
    },
    topics: {
      type: "array",
      minItems: 1,
      maxItems: 80,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          key: {
            type: "string",
          },
          title: {
            type: "string",
          },
          kind: {
            type: "string",
            enum: ["MAIN", "SUBTOPIC", "CHECKPOINT"],
          },
          content: {
            type: "string",
          },
          x: {
            type: "number",
          },
          y: {
            type: "number",
          },
          dependencies: {
            type: "array",
            items: {
              type: "string",
            },
          },
          resources: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                title: {
                  type: "string",
                },
                url: {
                  type: "string",
                },
                format: {
                  type: "string",
                  enum: [
                    "ARTICLE",
                    "VIDEO",
                    "COURSE",
                    "DOCS",
                    "BOOK",
                  ],
                },
                isFree: {
                  type: "boolean",
                },
              },
              required: [
                "title",
                "url",
                "format",
                "isFree",
              ],
            },
          },
        },
        required: [
          "key",
          "title",
          "kind",
          "content",
          "x",
          "y",
          "dependencies",
          "resources",
        ],
      },
    },
  },
  required: [
    "title",
    "description",
    "tags",
    "topics",
  ],
};

// ------------------------------------------
// GRAPH VALIDATION
// ------------------------------------------

function validateGraph(topics) {
  const topicMap = new Map();

  for (const topic of topics) {
    if (
      typeof topic.key !== "string" ||
      !topic.key.trim() ||
      topicMap.has(topic.key)
    ) {
      throw new Error(
        `Invalid or duplicate topic key: ${topic.key}`
      );
    }

    topicMap.set(topic.key, topic);
  }

  for (const topic of topics) {
    for (const dependency of topic.dependencies) {
      if (!topicMap.has(dependency)) {
        throw new Error(
          `Unknown dependency: ${dependency}`
        );
      }

      if (dependency === topic.key) {
        throw new Error(
          "A topic cannot depend on itself"
        );
      }
    }
  }

  // Detect circular dependencies

  const visited = new Set();
  const active = new Set();

  function dfs(key) {
    if (active.has(key)) {
      throw new Error(
        "Circular dependency detected"
      );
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

// ------------------------------------------
// ROADMAP VALIDATION
// ------------------------------------------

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
    throw new Error(
      "Generated roadmap contains too many topics"
    );
  }

  const validKinds = [
    "MAIN",
    "SUBTOPIC",
    "CHECKPOINT",
  ];

  const validFormats = [
    "ARTICLE",
    "VIDEO",
    "COURSE",
    "DOCS",
    "BOOK",
  ];

  for (const topic of roadmap.topics) {
    if (
      typeof topic.key !== "string" ||
      !topic.key.trim() ||
      typeof topic.title !== "string" ||
      !validKinds.includes(topic.kind) ||
      typeof topic.content !== "string" ||
      typeof topic.x !== "number" ||
      !Number.isFinite(topic.x) ||
      typeof topic.y !== "number" ||
      !Number.isFinite(topic.y) ||
      !Array.isArray(topic.dependencies) ||
      !Array.isArray(topic.resources)
    ) {
      throw new Error(
        `Invalid topic structure: ${topic.key}`
      );
    }

    for (const dependency of topic.dependencies) {
      if (typeof dependency !== "string") {
        throw new Error(
          `Invalid dependency in topic: ${topic.key}`
        );
      }
    }

    for (const resource of topic.resources) {
      if (
        typeof resource.title !== "string" ||
        typeof resource.url !== "string" ||
        !validFormats.includes(resource.format) ||
        typeof resource.isFree !== "boolean"
      ) {
        throw new Error(
          `Invalid resource in topic: ${topic.key}`
        );
      }

      if (resource.url) {
        try {
          const url = new URL(resource.url);

          if (!["http:", "https:"].includes(url.protocol)) {
            throw new Error("Invalid URL protocol");
          }
        } catch {
          throw new Error(
            `Invalid resource URL in topic: ${topic.key}`
          );
        }
      }
    }
  }

  validateGraph(roadmap.topics);
}

// ------------------------------------------
// GENERATE ROADMAP
// ------------------------------------------

export async function generateRoadmap(input) {
  const {
    goal,
    experienceLevel = "Beginner",
    weeklyHours = 10,
    duration = "Flexible",
    preferences = "",
  } = input;

  if (!goal || typeof goal !== "string" || !goal.trim()) {
    throw new Error("Learning goal is required");
  }

  const systemInstruction = `
You are an expert learning roadmap architect.

Your job is to generate structured, practical,
high-quality learning roadmaps.

ROADMAP REQUIREMENTS:

1. Start with fundamentals.
2. Progress gradually toward advanced concepts.
3. Divide the roadmap into MAIN sections.
4. Use SUBTOPIC for individual concepts.
5. Use CHECKPOINT for projects and assessments.
6. Give every topic a unique, descriptive key.
7. Dependencies must reference existing topic keys.
8. Dependencies must represent actual prerequisites.
9. Never create circular dependencies.
10. Give every topic numerical x and y coordinates.
11. Use logical coordinates for a readable graph.
12. Include practical projects.
13. Add useful learning resources only when confident.
14. Never invent resource URLs.
15. If a resource URL is uncertain, use an empty resources array.
16. Make the roadmap realistic for the given study hours.
17. Avoid repetitive or unnecessary topics.
18. Include all required fields.
19. Use empty arrays when no dependencies or resources exist.

DEPENDENCY RULES:

- The first topic should normally have no dependencies.
- A topic must not depend on itself.
- Every dependency must match an existing topic key.
- Do not create circular dependencies.
- Topics should follow a logical learning sequence.

COORDINATE RULES:

- Use x to represent progression through the roadmap.
- Use y to separate parallel topics.
- Use consistent spacing.
- Do not assign identical coordinates to every topic.

OUTPUT RULES:

Return only one valid JSON object.
Do not include Markdown.
Do not include explanations outside JSON.
Follow the supplied JSON schema exactly.
`;

  const userPrompt = `
Generate a complete learning roadmap.

LEARNING GOAL:
${goal}

EXPERIENCE LEVEL:
${experienceLevel}

WEEKLY STUDY HOURS:
${weeklyHours}

DURATION:
${duration}

LEARNING PREFERENCES:
${preferences || "No specific preferences"}

Create a practical roadmap with:
- Fundamentals and prerequisites.
- Intermediate and advanced concepts.
- Hands-on projects.
- Assessment checkpoints.
- Logical topic dependencies.
- Useful learning resources where available.

Ensure that the roadmap is achievable within
the specified study schedule.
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

      temperature: 0.3,

      max_completion_tokens: 12000,

      response_format: {
        type: "json_schema",
        json_schema: {
          name: "learning_roadmap",
          strict: true,
          schema: roadmapSchema,
        },
      },
    });

    const choice = response.choices?.[0];

    if (!choice) {
      throw new Error("Groq returned no choices");
    }

    if (choice.finish_reason === "length") {
      throw new Error(
        "Roadmap generation was truncated. Reduce roadmap complexity or increase the token limit."
      );
    }

    const content = choice.message?.content;

    if (!content || typeof content !== "string") {
      throw new Error(
        "Groq returned an empty or invalid response"
      );
    }

    let roadmap;

    try {
      roadmap = JSON.parse(content);
    } catch {
      console.error("Invalid AI JSON:", content);

      throw new Error(
        "Groq returned invalid JSON"
      );
    }

    validateRoadmap(roadmap);

    return {
      roadmap,
      tokensUsed: response.usage?.total_tokens ?? null,
    };

  } catch (error) {
    console.error(
      "Roadmap generation failed:",
      error.message
    );

    throw error;
  }
}
