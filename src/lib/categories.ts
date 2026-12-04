// How each category tag is drawn: which illustration and which soft tint.
// Tag names come from the database and stay as they are; this only picks visuals.
// Kept free of app imports for Node tests.

export type CategoryArtKey =
  | "all"
  | "furniture"
  | "clothing"
  | "electronics"
  | "appliances"
  | "decor"
  | "books"
  | "kitchenware"
  | "free"
  | "moving"
  | "services"
  | "tag";

export type CategoryTintKey = "dorm" | "style" | "tech" | "free" | "transport" | "neutral";

const VISUALS: Record<string, { art: CategoryArtKey; tint: CategoryTintKey }> = {
  furniture: { art: "furniture", tint: "dorm" },
  decor: { art: "decor", tint: "style" },
  clothing: { art: "clothing", tint: "style" },
  electronics: { art: "electronics", tint: "tech" },
  appliances: { art: "appliances", tint: "tech" },
  books: { art: "books", tint: "dorm" },
  kitchenware: { art: "kitchenware", tint: "dorm" },
  free: { art: "free", tint: "free" },
  "moving sale": { art: "moving", tint: "transport" },
  services: { art: "services", tint: "neutral" },
};

/** The drawing and tint for a tag; tags without their own drawing get a price tag on neutral. */
export function categoryVisual(tag: string | null): { art: CategoryArtKey; tint: CategoryTintKey } {
  if (tag === null) return { art: "all", tint: "neutral" };
  return VISUALS[tag.trim().toLowerCase()] ?? { art: "tag", tint: "neutral" };
}

/** The visual for a listing with no photo: from its first tag that has a drawing. */
export function listingVisual(tags: readonly string[]) {
  for (const tag of tags) {
    const visual = VISUALS[tag.trim().toLowerCase()];
    if (visual) return visual;
  }
  return { art: "tag" as CategoryArtKey, tint: "neutral" as CategoryTintKey };
}
