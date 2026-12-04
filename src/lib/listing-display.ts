// Presentation helpers for listings, free of app imports so they can be unit
// tested with plain Node.

/** How a listing's status reads in the app. */
export type Status = "Available" | "Reserved" | "Sold";

// Category icons (Ionicons names). "Free" and "Moving sale" describe the deal,
// not the item, so a real category wins when a listing has both.
const CATEGORY_ICONS: Record<string, string> = {
  appliances: "tv-outline",
  books: "book-outline",
  clothing: "shirt-outline",
  decor: "flower-outline",
  electronics: "laptop-outline",
  furniture: "bed-outline",
  kitchenware: "restaurant-outline",
  services: "construct-outline",
};
const DEAL_ICONS: Record<string, string> = {
  free: "gift-outline",
  "moving sale": "cube-outline",
};
export const DEFAULT_LISTING_ICON = "pricetag-outline";

/** Icon that stands in for a listing's photo, chosen from its tags. */
export function listingIconName(tags: readonly string[]) {
  const keys = tags.map((t) => t.trim().toLowerCase());
  for (const key of keys) if (CATEGORY_ICONS[key]) return CATEGORY_ICONS[key];
  for (const key of keys) if (DEAL_ICONS[key]) return DEAL_ICONS[key];
  return DEFAULT_LISTING_ICON;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "Posted 3 days ago", falling back to a date after four weeks. */
export function formatPostedAgo(iso: string | null | undefined, now: Date = new Date()) {
  if (!iso) return null;
  const posted = new Date(iso);
  if (Number.isNaN(posted.getTime())) return null;
  const elapsed = now.getTime() - posted.getTime();
  if (elapsed < HOUR) return "Posted just now";
  if (elapsed < DAY) {
    const hours = Math.floor(elapsed / HOUR);
    return `Posted ${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  }
  const days = Math.floor(elapsed / DAY);
  if (days === 1) return "Posted yesterday";
  if (days < 7) return `Posted ${days} days ago`;
  if (days < 28) {
    const weeks = Math.floor(days / 7);
    return `Posted ${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
  }
  const sameYear = posted.getFullYear() === now.getFullYear();
  return `Posted ${posted.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  })}`;
}

/** One short label for a card: the first tag, plus how many more ("Furniture +2"). */
export function tagSummary(tags: readonly string[]) {
  if (tags.length === 0) return null;
  return tags.length === 1 ? tags[0] : `${tags[0]} +${tags.length - 1}`;
}

/** Compact age for cards: "Just now", "5h", "3d", "2w", or "Nov 12". */
export function shortAgo(iso: string | null | undefined, now: Date = new Date()) {
  if (!iso) return null;
  const posted = new Date(iso);
  if (Number.isNaN(posted.getTime())) return null;
  const elapsed = now.getTime() - posted.getTime();
  if (elapsed < HOUR) return "Just now";
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}h`;
  if (elapsed < 7 * DAY) return `${Math.floor(elapsed / DAY)}d`;
  if (elapsed < 28 * DAY) return `${Math.floor(elapsed / (7 * DAY))}w`;
  return posted.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** The quiet line under a card's name: category, then where to pick it up or how new it is. */
export function cardDetail(tags: readonly string[], pickupName: string | null | undefined, ago: string | null) {
  return [tags[0], pickupName || ago].filter(Boolean).join(" · ");
}
