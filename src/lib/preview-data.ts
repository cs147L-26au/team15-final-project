// Sample data for guest preview. Guests see the real screens filled with these,
// so the preview looks exactly like the app does after signing in.

import type { PickupSpot } from "./pickup-spots";
import type { ListingAlert } from "./listing-alerts";
import type { OfferEvent, OfferSummary } from "./offers";

/**
 * Development-only visual fixtures (real product photos, populated offers, purchases,
 * alerts and collections). On only when the app starts with EXPO_PUBLIC_UI_FIXTURES=1.
 * The check is written inline at the require so production bundles drop the file and
 * its photos entirely. See DESIGN_SYSTEM.md, "Visual testing".
 */
const FIXTURES: typeof import("../dev/ui-fixtures") | null =
  process.env.EXPO_PUBLIC_UI_FIXTURES === "1"
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("../dev/ui-fixtures")
    : null;

/** True in a fixture build: guest preview is filled with photos and populated states. */
export const UI_FIXTURES = FIXTURES !== null;

export type ListingStatus = "available" | "reserved" | "sold";
export type ListingCondition = "new" | "like_new" | "good" | "fair";

export type PreviewPickup = {
  id: string;
  label: string;
  address: string;
  instructions: string;
  latitude: number;
  longitude: number;
};

export type PreviewSeller = {
  id: string;
  name: string;
  paymentMethods: string[];
  venmoUsername: string | null;
  pickup: PreviewPickup;
};

export type PreviewListing = {
  id: string;
  name: string;
  priceCents: number;
  status: ListingStatus;
  condition: ListingCondition;
  description: string;
  tags: string[];
  /** How long ago it was posted, so "Posted 2 hours ago" stays believable. */
  hoursAgo: number;
  sellerId: string;
  /** Photo URLs. Only fixture builds have any; the regular preview uses category drawings. */
  photos?: string[];
};

/** The guest, as a seller, so Me has listings to show. */
export const PREVIEW_YOU = "preview-you";

/** Categories shown in the preview listing form, matching the live tag list. */
export const PREVIEW_TAGS = [
  "Appliances",
  "Books",
  "Clothing",
  "Decor",
  "Electronics",
  "Free",
  "Furniture",
  "Kitchenware",
  "Moving sale",
  "Services",
] as const;

const HUANG: PreviewPickup = {
  id: "preview-spot-huang",
  label: "Huang Engineering Center",
  address: "475 Via Ortega, Stanford, CA",
  instructions: "Text me when you're in the lobby",
  latitude: 37.4277,
  longitude: -122.1775,
};

const TRESIDDER: PreviewPickup = {
  id: "preview-spot-tresidder",
  label: "Tresidder Union",
  address: "459 Lagunita Dr, Stanford, CA",
  instructions: "Meet by the front entrance",
  latitude: 37.4243,
  longitude: -122.1706,
};

const GREEN_LIBRARY: PreviewPickup = {
  id: "preview-spot-green",
  label: "Green Library",
  address: "557 Escondido Mall, Stanford, CA",
  instructions: "Outside the main entrance",
  latitude: 37.4268,
  longitude: -122.1672,
};

const BASE_SELLERS: PreviewSeller[] = [
  { id: "preview-alex", name: "Alex Chen", paymentMethods: ["venmo", "cash"], venmoUsername: "alexchen", pickup: HUANG },
  { id: "preview-jordan", name: "Jordan Park", paymentMethods: ["cash", "zelle"], venmoUsername: null, pickup: TRESIDDER },
  { id: PREVIEW_YOU, name: "You", paymentMethods: ["venmo"], venmoUsername: null, pickup: GREEN_LIBRARY },
];

const BASE_LISTINGS: PreviewListing[] = [
  {
    id: "preview-desk-lamp",
    name: "IKEA desk lamp",
    priceCents: 1500,
    status: "available",
    condition: "like_new",
    description: "White IKEA desk lamp, used for one year. Works perfectly, no scratches.",
    tags: ["Furniture", "Moving sale"],
    hoursAgo: 2,
    sellerId: "preview-alex",
  },
  {
    id: "preview-mini-fridge",
    name: "Mini fridge",
    priceCents: 8000,
    status: "reserved",
    condition: "good",
    description: "Compact 1.7 cu ft mini fridge. Perfect for a dorm room, runs quietly.",
    tags: ["Appliances", "Moving sale"],
    hoursAgo: 5,
    sellerId: "preview-jordan",
  },
  {
    id: "preview-hoodie",
    name: "Stanford hoodie",
    priceCents: 2500,
    status: "available",
    condition: "good",
    description: "Size M cardinal hoodie. Worn a handful of times.",
    tags: ["Clothing"],
    hoursAgo: 20,
    sellerId: "preview-alex",
  },
  {
    id: "preview-chair",
    name: "Ergonomic chair",
    priceCents: 6000,
    status: "available",
    condition: "like_new",
    description: "Adjustable office chair with lumbar support. Comfortable for long study sessions.",
    tags: ["Furniture"],
    hoursAgo: 30,
    sellerId: "preview-alex",
  },
  {
    id: "preview-air-purifier",
    name: "Air purifier",
    priceCents: 4500,
    status: "available",
    condition: "like_new",
    description: "LEVOIT air purifier, used for 6 months. Includes one extra filter.",
    tags: ["Appliances"],
    hoursAgo: 48,
    sellerId: "preview-jordan",
  },
  {
    id: "preview-textbook",
    name: "Calculus textbook",
    priceCents: 2000,
    status: "sold",
    condition: "good",
    description: "Stewart Calculus, 8th edition. Some highlighting in chapters 1–3.",
    tags: ["Books"],
    hoursAgo: 72,
    sellerId: "preview-jordan",
  },
  {
    id: "preview-desk-fan",
    name: "Desk fan",
    priceCents: 0,
    status: "available",
    condition: "good",
    description: "Small desk fan, free to a good home before move-out.",
    tags: ["Free", "Moving sale"],
    hoursAgo: 3,
    sellerId: PREVIEW_YOU,
  },
  {
    id: "preview-bookshelf",
    name: "Bookshelf",
    priceCents: 3500,
    status: "available",
    condition: "good",
    description: "Five-shelf bookcase, easy to take apart for moving.",
    tags: ["Furniture"],
    hoursAgo: 26,
    sellerId: PREVIEW_YOU,
  },
];

export const PREVIEW_SELLERS: PreviewSeller[] = FIXTURES?.FIXTURE_SELLERS ?? BASE_SELLERS;
export const PREVIEW_LISTINGS: PreviewListing[] = FIXTURES?.FIXTURE_LISTINGS ?? BASE_LISTINGS;

/** Saved items and collections shown on Me. */
export const PREVIEW_SAVED_IDS: string[] = FIXTURES?.FIXTURE_SAVED_IDS ?? [
  "preview-mini-fridge",
  "preview-chair",
  "preview-air-purifier",
];
export const PREVIEW_COLLECTIONS: { id: string; name: string; listingIds: string[] }[] = FIXTURES?.FIXTURE_COLLECTIONS ?? [
  { id: "preview-dorm", name: "Dorm ideas", listingIds: ["preview-mini-fridge", "preview-air-purifier"] },
  { id: "preview-study", name: "Study setup", listingIds: ["preview-chair"] },
];

/** Populated offers, offer history and alerts: fixture builds only, empty otherwise. */
export const PREVIEW_OFFERS: OfferSummary[] = FIXTURES?.FIXTURE_OFFERS ?? [];
export const PREVIEW_OFFER_EVENTS: Record<string, OfferEvent[]> = FIXTURES?.FIXTURE_OFFER_EVENTS ?? {};
export const PREVIEW_ALERTS: ListingAlert[] = FIXTURES?.FIXTURE_ALERTS ?? [];

/** A sample listing's first photo, or null (always null outside fixture builds). */
export function previewPhoto(listing: Pick<PreviewListing, "photos"> | undefined): string | null {
  return listing?.photos?.[0] ?? null;
}

export function isPreviewId(id: string | null | undefined): boolean {
  return Boolean(id?.startsWith("preview-"));
}

export function previewListing(id: string): PreviewListing | undefined {
  return PREVIEW_LISTINGS.find((listing) => listing.id === id);
}

export function previewSeller(id: string): PreviewSeller | undefined {
  return PREVIEW_SELLERS.find((seller) => seller.id === id);
}

export function previewPostedAt(listing: PreviewListing, now = Date.now()): string {
  return new Date(now - listing.hoursAgo * 3_600_000).toISOString();
}

/** Other people's listings, newest first: what Browse shows. */
export function previewBrowseListings(): PreviewListing[] {
  return PREVIEW_LISTINGS.filter((l) => l.sellerId !== PREVIEW_YOU).sort((a, b) => a.hoursAgo - b.hoursAgo);
}

/** The guest's own listings: what Me shows under Your listings. */
export function previewMyListings(): PreviewListing[] {
  return PREVIEW_LISTINGS.filter((l) => l.sellerId === PREVIEW_YOU).sort((a, b) => a.hoursAgo - b.hoursAgo);
}

/** Pickup spots for the Map tab, built the same way as live ones (items for sale only, busiest first). */
export function previewPickupSpots(): PickupSpot[] {
  const spots = new Map<string, PickupSpot>();
  for (const listing of PREVIEW_LISTINGS) {
    if (listing.status === "sold") continue;
    const seller = previewSeller(listing.sellerId);
    if (!seller) continue;
    const place = seller.pickup;
    let spot = spots.get(place.id);
    if (!spot) {
      spot = { ...place, listings: [] };
      spots.set(place.id, spot);
    }
    spot.listings.push({
      id: listing.id,
      name: listing.name,
      priceCents: listing.priceCents,
      status: listing.status,
      imagePath: null,
      imageUrl: previewPhoto(listing),
      sellerId: listing.sellerId,
    });
  }
  return [...spots.values()].sort((a, b) => b.listings.length - a.listings.length || a.label.localeCompare(b.label));
}

/** Collection tiles: name, item count, and cover photos when the sample items have any. */
export function previewCollectionSummaries() {
  return PREVIEW_COLLECTIONS.map((c) => ({
    id: c.id,
    name: c.name,
    itemCount: c.listingIds.length,
    coverUrls: c.listingIds.map((id) => previewPhoto(previewListing(id))).filter((u): u is string => Boolean(u)).slice(0, 4),
  }));
}

/**
 * Sample saved listings shaped like lib/collections SavedListing. In fixture builds the
 * photo URL stands in for the storage path, so screens can map it to itself.
 */
export function previewSavedListings(ids: readonly string[] = PREVIEW_SAVED_IDS) {
  return ids
    .map((id) => previewListing(id))
    .filter((l): l is PreviewListing => Boolean(l))
    .map((l, i) => ({
      id: l.id,
      name: l.name,
      priceCents: l.priceCents,
      status: l.status,
      imagePath: previewPhoto(l),
      savedAt: new Date(Date.now() - (i + 1) * 3_600_000).toISOString(),
    }));
}
