export const withTags = { tags: { include: { tag: true } } };

// [{ tag: { name } }] -> ["name"]
export const flattenTags = (roadmap) => ({
  ...roadmap,
  tags: roadmap.tags.map((t) => t.tag.name),
});
