// Browse filters. Pure functions with no app imports, so they can be unit
// tested with plain Node. Listings are filtered on the device: Browse already
// loads every published listing, and campus-sized data keeps that fast.

export type SortOption = "newest" | "price_asc" | "price_desc";
export type PriceOption = "any" | "free" | "under_10" | "under_25" | "under_50" | "under_100";
export type ListingCondition = "new" | "like_new" | "good" | "fair";
export type ListingStatus = "available" | "reserved" | "sold";

export type ListingFilters = {
  /** Category tag name, or null for all categories. */
  tag: string | null;
  sort: SortOption;
  price: PriceOption;
  /** Empty means any condition. */
  conditions: ListingCondition[];
  /** Empty means any availability. */
  statuses: ListingStatus[];
};

export type FilterableListing = {
  name: string;
  priceCents: number;
  condition: string;
  status: string;
  tags: string[];
  createdAt: string;
};

export const DEFAULT_FILTERS: ListingFilters = {
  tag: null,
  sort: "newest",
  price: "any",
  conditions: [],
  statuses: [],
};

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

export const PRICE_OPTIONS: { value: PriceOption; label: string; maxCents: number | null }[] = [
  { value: "any", label: "Any price", maxCents: null },
  { value: "free", label: "Free", maxCents: 0 },
  { value: "under_10", label: "Under $10", maxCents: 999 },
  { value: "under_25", label: "Under $25", maxCents: 2499 },
  { value: "under_50", label: "Under $50", maxCents: 4999 },
  { value: "under_100", label: "Under $100", maxCents: 9999 },
];

export const CONDITION_OPTIONS: { value: ListingCondition; label: string }[] = [
  { value: "new", label: "New" },
  { value: "like_new", label: "Like new" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
];

export const STATUS_OPTIONS: { value: ListingStatus; label: string }[] = [
  { value: "available", label: "Available" },
  { value: "reserved", label: "Reserved" },
  { value: "sold", label: "Sold" },
];

function maxCentsFor(price: PriceOption) {
  return PRICE_OPTIONS.find((option) => option.value === price)?.maxCents ?? null;
}

/** Number of filters set in the Filters sheet (category chips are shown separately). */
export function countActiveFilters(filters: ListingFilters) {
  return (
    (filters.sort !== "newest" ? 1 : 0) +
    (filters.price !== "any" ? 1 : 0) +
    (filters.conditions.length > 0 ? 1 : 0) +
    (filters.statuses.length > 0 ? 1 : 0)
  );
}

export function hasActiveFilters(filters: ListingFilters, query = "") {
  return filters.tag !== null || countActiveFilters(filters) > 0 || query.trim().length > 0;
}

/** Adds or removes a value from a multi-select filter. */
export function toggleValue<T>(values: readonly T[], value: T): T[] {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}

/** Search (name or category), filter, then sort. Does not modify the input. */
export function applyListingFilters<T extends FilterableListing>(
  listings: readonly T[],
  filters: ListingFilters,
  query = "",
): T[] {
  const search = query.trim().toLowerCase();
  const maxCents = maxCentsFor(filters.price);
  const tag = filters.tag?.toLowerCase() ?? null;

  const matching = listings.filter((listing) => {
    const tags = listing.tags.map((t) => t.toLowerCase());
    if (search && !listing.name.toLowerCase().includes(search) && !tags.some((t) => t.includes(search))) {
      return false;
    }
    if (tag && !tags.includes(tag)) return false;
    if (maxCents !== null && listing.priceCents > maxCents) return false;
    if (filters.conditions.length > 0 && !filters.conditions.includes(listing.condition as ListingCondition)) {
      return false;
    }
    if (filters.statuses.length > 0 && !filters.statuses.includes(listing.status as ListingStatus)) {
      return false;
    }
    return true;
  });

  const newestFirst = (a: T, b: T) => b.createdAt.localeCompare(a.createdAt);
  return matching.sort((a, b) => {
    if (filters.sort === "price_asc") return a.priceCents - b.priceCents || newestFirst(a, b);
    if (filters.sort === "price_desc") return b.priceCents - a.priceCents || newestFirst(a, b);
    return newestFirst(a, b);
  });
}
