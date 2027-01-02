import Groq from "groq-sdk";

// maxRetries: on a 429 the SDK waits as long as Groq asks, then tries again
const ai = new Groq({ apiKey: process.env.GROQ_API_KEY, maxRetries: 6 });
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
const LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
const FORMATS = ["ARTICLE", "VIDEO", "COURSE", "DOCS", "BOOK"];

const str = { type: "string" };
// no size limits here: Groq rejects the whole reply if the AI returns one item too many
const list = (items) => ({ type: "array", items });
const object = (properties) => ({ type: "object", additionalProperties: false, properties, required: Object.keys(properties) });
const oneOf = (values) => ({ type: "string", enum: values });

const outlineSchema = object({
  title: str,
  description: str,
  tags: list(str),
  modules: list(object({ title: str, level: oneOf(LEVELS), summary: str })),
});

const moduleSchema = object({
  topics: list(object({
    title: str,
    kind: oneOf(["SUBTOPIC", "CHECKPOINT"]),
    branch: { type: "integer" },
    content: str,
    estimatedHours: { type: "number" },
    resources: list(object({ title: str, url: str, format: oneOf(FORMATS), isFree: { type: "boolean" } })),
  })),
});

// one small structured request; returns the data and the tokens it used
async function ask(name, schema, system, user, maxTokens) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await ai.chat.completions.create({
        model: MODEL,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        temperature: 0.3,
        reasoning_effort: "low",
        max_completion_tokens: maxTokens,
        response_format: { type: "json_schema", json_schema: { name, strict: true, schema } },
      });
      const choice = res.choices?.[0];
      if (choice?.finish_reason === "length") throw new Error("AI output was cut off");
      return { data: JSON.parse(choice.message.content), tokens: res.usage?.total_tokens ?? 0 };
    } catch (error) {
      // rate limits are already retried by the SDK
      if (attempt === 3 || error.status === 429) throw error;
      console.warn(`AI call "${name}" failed, retrying: ${error.message}`);
    }
  }
}

export async function generateRoadmap({ goal, experienceLevel = "Beginner", currentKnowledge = "", preferences = "" }) {
  const learner = `Goal: ${goal}
Current level: ${experienceLevel}
Already knows: ${currentKnowledge || "not stated"}
Extra information from the learner: ${preferences || "none"}`;

  // Step 1: the modules of the whole syllabus
  const outline = await ask("outline", outlineSchema,
    `You design complete syllabuses. Split the goal into 6-10 modules covering everything from first basics to advanced, job-ready work.
Order them BEGINNER, then INTERMEDIATE, then ADVANCED. Modules must not overlap.
If the learner already knows something, shorten or skip it and start at their level.
Follow the extra information closely: it decides the focus, tools and technologies.`,
    learner, 2500);

  const modules = [...outline.data.modules].sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
  const plan = modules.map((m, i) => `${i + 1}. ${m.title}`).join("\n");

  // Step 2: every topic, one module at a time to stay inside rate limits
  const topics = [];
  let tokensUsed = outline.tokens;
  // adds a topic below the given parents and returns its key
  const add = (topic, dependencies) => {
    const key = `t${topics.length}`;
    topics.push({ ...topic, key, dependencies, x: 0, y: topics.length * 100 });
    return key;
  };
  let previous = []; // the last project, which the next module follows

  for (const [i, module] of modules.entries()) {
    const { data, tokens } = await ask("module", moduleSchema,
      `You write one module of a syllabus in full detail.
Give 7-12 topics in learning order, specific enough that nothing important is missing.
"branch": split the topics into 2 or 3 related groups that can be studied side by side, and give each topic its group number.
"content": one sentence on why it matters, then a new line "Learn:" followed by 4-6 short lines, each starting with "- ".
End with one CHECKPOINT: a practical project for this module.
"estimatedHours": a realistic whole number.
"resources": at most one official documentation page whose URL you are sure of, otherwise empty.`,
      `${learner}\nAll modules:\n${plan}\nWrite module ${i + 1}: ${module.title} (${module.level}). ${module.summary}`, 3500);

    tokensUsed += tokens;
    const head = add({ title: module.title, kind: "MAIN", level: module.level, content: module.summary, estimatedHours: 0, resources: [] }, previous);
    const clean = ({ branch, ...t }) => ({
      ...t,
      level: module.level,
      estimatedHours: Math.max(1, Math.round(t.estimatedHours)),
      resources: t.resources.filter((r) => /^https:\/\/\S+$/.test(r.url)).slice(0, 1),
    });

    // each branch is its own chain hanging from the module heading
    const tips = new Map();
    for (const t of data.topics.filter((t) => t.kind !== "CHECKPOINT")) {
      tips.set(t.branch, add(clean(t), [tips.get(t.branch) ?? head]));
    }

    // the project joins the branches back together
    let end = tips.size ? [...tips.values()] : [head];
    for (const t of data.topics.filter((t) => t.kind === "CHECKPOINT")) end = [add(clean(t), end)];
    previous = end;
  }

  if (!topics.length) throw new Error("AI returned an empty roadmap");

  const { title, description, tags } = outline.data;
  return { roadmap: { title, description, tags: tags.slice(0, 6), topics }, tokensUsed };
}
