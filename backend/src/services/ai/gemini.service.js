import { Type } from "@google/genai";
import { rotate } from "../../config/keyRotation.config.js";

const MODEL =  "gemini-2.5-flash";

// Gemini response structure
const roadmapSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    description: { type: Type.STRING },

    tags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },

    topics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          key: { type: Type.STRING },
          title: { type: Type.STRING },
          kind: {
            type: Type.STRING,
            enum: ["MAIN", "SUBTOPIC", "CHECKPOINT"],
          },
          content: { type: Type.STRING },
          x: { type: Type.NUMBER },
          y: { type: Type.NUMBER },

          dependencies: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },

          resources: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                url: { type: Type.STRING },
                format: {
                  type: Type.STRING,
                  enum: ["ARTICLE", "VIDEO", "COURSE", "DOCS", "BOOK"],
                },
                isFree: { type: Type.BOOLEAN },
              },
              required: ["title", "url", "format", "isFree"],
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

  required: ["title", "description", "tags", "topics"],
};

// Check generated graph
function validateGraph(topics) {
  const topicMap = new Map();

  for (const topic of topics) {
    if (topicMap.has(topic.key)) {
      throw new Error(`Duplicate topic key: ${topic.key}`);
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

export async function generateRoadmap(input) {
  const {
    goal,
    experienceLevel = "Beginner",
    weeklyHours = 10,
    duration = "Flexible",
    preferences = "",
  } = input;

  const ai = rotate();

  const systemInstruction = `
You are an expert learning roadmap designer.

Generate a detailed, practical and logically connected learning roadmap.

Rules:
1. Start from fundamentals and progress to advanced concepts.
2. Include practical projects and checkpoints.
3. Use MAIN for major sections.
4. Use SUBTOPIC for individual learning concepts.
5. Use CHECKPOINT for projects, assessments and milestones.
6. Dependencies must reference existing topic keys.
7. Dependencies represent prerequisites.
8. Do not create circular dependencies.
9. Every topic must have a unique key.
10. Give each topic meaningful x and y coordinates for a graph layout.
11. Add useful learning resources when possible.
12. Never invent resource URLs. If unsure, provide an empty resources array.
13. Avoid unnecessary or repetitive topics.
14. Make the roadmap realistic for the given weekly study hours.

Return only the structured JSON response.
`;

  const userPrompt = `
Create a learning roadmap with these requirements:

Goal: ${goal}
Experience level: ${experienceLevel}
Weekly study hours: ${weeklyHours}
Duration: ${duration}
Preferences: ${preferences}

Make the roadmap detailed and suitable for someone who wants to learn through practical projects.
`;

  const response = await ai.models.generateContent({
    model: MODEL,

    contents: userPrompt,

    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: roadmapSchema,
      temperature: 0.4,
    },
  });

  const roadmap = JSON.parse(response.text);

  if (!roadmap.topics || roadmap.topics.length === 0) {
    throw new Error("Gemini generated an empty roadmap");
  }

  if (roadmap.topics.length > 80) {
    throw new Error("Generated roadmap contains too many topics");
  }

  validateGraph(roadmap.topics);

  return {
    roadmap,
    tokensUsed:
      response.usageMetadata?.totalTokenCount ?? null,
  };
}