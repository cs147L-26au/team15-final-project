// Sample data for guest preview. Guests see the real screens filled with these,
// so the preview looks exactly like the app does after signing in.

import type { PickupSpot } from "./pickup-spots";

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
};

/** The guest, as a seller, so My Items has listings to show. */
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

export const PREVIEW_SELLERS: PreviewSeller[] = [
  { id: "preview-alex", name: "Alex Chen", paymentMethods: ["venmo", "cash"], venmoUsername: "alexchen", pickup: HUANG },
  { id: "preview-jordan", name: "Jordan Park", paymentMethods: ["cash", "zelle"], venmoUsername: null, pickup: TRESIDDER },
  { id: PREVIEW_YOU, name: "You", paymentMethods: ["venmo"], venmoUsername: null, pickup: GREEN_LIBRARY },
];

export const PREVIEW_LISTINGS: PreviewListing[] = [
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

/** Saved items and collections shown on Me and My items. */
export const PREVIEW_SAVED_IDS = ["preview-mini-fridge", "preview-chair", "preview-air-purifier"];
export const PREVIEW_COLLECTIONS = [
  { id: "preview-dorm", name: "Dorm ideas", listingIds: ["preview-mini-fridge", "preview-air-purifier"] },
  { id: "preview-study", name: "Study setup", listingIds: ["preview-chair"] },
];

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

/** The guest's own listings: what My items shows. */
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
      sellerId: listing.sellerId,
    });
  }
  return [...spots.values()].sort((a, b) => b.listings.length - a.listings.length || a.label.localeCompare(b.label));
}

/** Collection tiles: name, item count, and no cover (preview items have no photos). */
export function previewCollectionSummaries() {
  return PREVIEW_COLLECTIONS.map((c) => ({ id: c.id, name: c.name, itemCount: c.listingIds.length }));
}
