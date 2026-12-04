// Development-only data for visual review of the redesign: real product photos and
// populated offers, purchases, alerts and collections, shown in guest preview.
//
// Loaded only when the app is started with EXPO_PUBLIC_UI_FIXTURES=1. lib/preview-data.ts
// requires this file behind that check, so production builds never include it or its
// photos. Nothing here is written to Supabase or shown in the live marketplace.
// See DESIGN_SYSTEM.md, "Visual testing".

import { Image } from "react-native";

import type { ListingAlert } from "../lib/listing-alerts";
import type { OfferEvent, OfferSummary } from "../lib/offers";
import type { PreviewListing, PreviewPickup, PreviewSeller } from "../lib/preview-data";

/** A bundled image as a URI, so screens can treat it like a signed photo URL. */
function uri(mod: unknown): string {
  if (typeof mod === "string") return mod;
  if (mod && typeof mod === "object" && "uri" in mod) return String((mod as { uri: unknown }).uri);
  const resolve = (Image as unknown as { resolveAssetSource?: (m: unknown) => { uri?: string } | null }).resolveAssetSource;
  return resolve?.(mod)?.uri ?? "";
}

/* eslint-disable @typescript-eslint/no-require-imports */
const PHOTOS = {
  bomber: uri(require("../../assets/dev-fixtures/bomber.jpg")),
  cabinet1: uri(require("../../assets/dev-fixtures/cabinet-1.jpg")),
  cabinet2: uri(require("../../assets/dev-fixtures/cabinet-2.jpg")),
  deskLamp1: uri(require("../../assets/dev-fixtures/desk-lamp-1.jpg")),
  deskLamp2: uri(require("../../assets/dev-fixtures/desk-lamp-2.jpg")),
  deskOrganizer: uri(require("../../assets/dev-fixtures/desk-organizer.jpg")),
  filingCabinet: uri(require("../../assets/dev-fixtures/filing-cabinet.jpg")),
  glassLamp: uri(require("../../assets/dev-fixtures/glass-lamp.jpg")),
  jeanJacket: uri(require("../../assets/dev-fixtures/jean-jacket.jpg")),
  ledLamp: uri(require("../../assets/dev-fixtures/led-lamp.jpg")),
  officeChair1: uri(require("../../assets/dev-fixtures/office-chair-1.jpg")),
  officeChair2: uri(require("../../assets/dev-fixtures/office-chair-2.jpg")),
  penCup: uri(require("../../assets/dev-fixtures/pen-cup.jpg")),
  rockingChair: uri(require("../../assets/dev-fixtures/rocking-chair.jpg")),
  shelf: uri(require("../../assets/dev-fixtures/shelf.jpg")),
  sideTable: uri(require("../../assets/dev-fixtures/side-table.jpg")),
  sneakers: uri(require("../../assets/dev-fixtures/sneakers.jpg")),
  sofa1: uri(require("../../assets/dev-fixtures/sofa-1.jpg")),
  sofa2: uri(require("../../assets/dev-fixtures/sofa-2.jpg")),
  deskFrame: uri(require("../../assets/dev-fixtures/standing-desk-frame.jpg")),
  storageBin: uri(require("../../assets/dev-fixtures/storage-bin.jpg")),
  sweater: uri(require("../../assets/dev-fixtures/sweater.jpg")),
  whiteDesk: uri(require("../../assets/dev-fixtures/white-desk.jpg")),
};
/* eslint-enable @typescript-eslint/no-require-imports */

const YOU = "preview-you";

const pickup = (id: string, label: string, address: string, latitude: number, longitude: number): PreviewPickup => ({
  id,
  label,
  address,
  instructions: "Text me when you're close",
  latitude,
  longitude,
});

const HUANG = pickup("preview-spot-huang", "Huang Engineering Center", "475 Via Ortega, Stanford, CA", 37.4277, -122.1775);
const TRESIDDER = pickup("preview-spot-tresidder", "Tresidder Union", "459 Lagunita Dr, Stanford, CA", 37.4243, -122.1706);
const GREEN = pickup("preview-spot-green", "Green Library", "557 Escondido Mall, Stanford, CA", 37.4268, -122.1672);
const ROBLE = pickup("preview-spot-roble", "Roble Hall", "374 Santa Teresa St, Stanford, CA", 37.4258, -122.1749);

export const FIXTURE_SELLERS: PreviewSeller[] = [
  { id: "preview-alex", name: "Alex Chen", paymentMethods: ["venmo", "cash"], venmoUsername: "alexchen", pickup: HUANG },
  { id: "preview-jordan", name: "Jordan Park", paymentMethods: ["cash", "zelle"], venmoUsername: null, pickup: TRESIDDER },
  { id: "preview-maya", name: "Maya Okafor", paymentMethods: ["venmo", "zelle", "cash"], venmoUsername: "mayaok", pickup: ROBLE },
  { id: YOU, name: "You", paymentMethods: ["venmo"], venmoUsername: null, pickup: GREEN },
];

type FixtureListing = PreviewListing & { photos: string[] };

const listing = (l: Omit<FixtureListing, "id"> & { id: string }): FixtureListing => ({ ...l, id: `preview-${l.id}` });

// Mixed on purpose: room shots, white-background product shots, phone-style cut-outs,
// a small wide photo, and one listing with no photo at all.
export const FIXTURE_LISTINGS: FixtureListing[] = [
  listing({ id: "desk-lamp", name: "Black desk lamp", priceCents: 2200, status: "reserved", condition: "like_new", description: "Adjustable arm and head, warm bulb included. Great for late nights.", tags: ["Decor", "Moving sale"], hoursAgo: 1, sellerId: "preview-alex", photos: [PHOTOS.deskLamp1, PHOTOS.deskLamp2] }),
  listing({ id: "jean-jacket", name: "Denim jacket", priceCents: 3500, status: "available", condition: "good", description: "Light wash, size M. Pin not included.", tags: ["Clothing"], hoursAgo: 2, sellerId: "preview-maya", photos: [PHOTOS.jeanJacket] }),
  listing({ id: "office-chair", name: "Mesh office chair", priceCents: 6000, status: "available", condition: "good", description: "Adjustable height, arms and headrest. Rolls smoothly on carpet.", tags: ["Furniture"], hoursAgo: 4, sellerId: "preview-jordan", photos: [PHOTOS.officeChair1, PHOTOS.officeChair2] }),
  listing({ id: "side-table", name: "Round side table", priceCents: 0, status: "available", condition: "good", description: "Free before move-out. Small scratch on the top.", tags: ["Free", "Furniture"], hoursAgo: 5, sellerId: "preview-maya", photos: [PHOTOS.sideTable] }),
  listing({ id: "sofa", name: "Teal loveseat", priceCents: 12000, status: "available", condition: "good", description: "Two-seater, fits a dorm common room. Needs two people to carry.", tags: ["Furniture", "Moving sale"], hoursAgo: 7, sellerId: "preview-maya", photos: [PHOTOS.sofa1, PHOTOS.sofa2] }),
  listing({ id: "mini-fridge", name: "Mini fridge", priceCents: 8000, status: "available", condition: "good", description: "Compact 1.7 cu ft. Quiet, freezer shelf works.", tags: ["Appliances", "Moving sale"], hoursAgo: 9, sellerId: "preview-jordan", photos: [] }),
  listing({ id: "shelf", name: "Wall shelf unit", priceCents: 3000, status: "available", condition: "good", description: "Three wood shelves on a steel frame. Comes apart flat.", tags: ["Furniture"], hoursAgo: 20, sellerId: "preview-alex", photos: [PHOTOS.shelf] }),
  listing({ id: "glass-lamp", name: "Green glass lamp", priceCents: 2000, status: "available", condition: "like_new", description: "Ribbed glass shade, soft light.", tags: ["Decor"], hoursAgo: 26, sellerId: "preview-jordan", photos: [PHOTOS.glassLamp] }),
  listing({ id: "bomber", name: "Rust bomber jacket", priceCents: 2800, status: "available", condition: "like_new", description: "Satin bomber, size S. Worn twice.", tags: ["Clothing"], hoursAgo: 30, sellerId: "preview-maya", photos: [PHOTOS.bomber] }),
  listing({ id: "desk-frame", name: "Standing desk frame", priceCents: 9000, status: "available", condition: "like_new", description: "Electric sit-stand frame with all hardware. Bring your own top.", tags: ["Furniture"], hoursAgo: 40, sellerId: "preview-jordan", photos: [PHOTOS.deskFrame] }),
  listing({ id: "white-desk", name: "White desk with drawers", priceCents: 4500, status: "available", condition: "good", description: "Desk with a five-drawer unit. Chair sold separately.", tags: ["Furniture", "Moving sale"], hoursAgo: 46, sellerId: "preview-alex", photos: [PHOTOS.whiteDesk] }),
  listing({ id: "sweater", name: "Brown knit sweater", priceCents: 1500, status: "sold", condition: "like_new", description: "Oversized fit, very soft.", tags: ["Clothing"], hoursAgo: 60, sellerId: "preview-alex", photos: [PHOTOS.sweater] }),
  listing({ id: "sneakers", name: "Canvas sneakers", priceCents: 2500, status: "available", condition: "fair", description: "Size 9. Fun colors, some wear on the toes.", tags: ["Clothing"], hoursAgo: 70, sellerId: "preview-jordan", photos: [PHOTOS.sneakers] }),
  listing({ id: "storage-bin", name: "Blue storage bin", priceCents: 800, status: "available", condition: "good", description: "Fits under a dorm bed.", tags: ["Decor"], hoursAgo: 80, sellerId: "preview-maya", photos: [PHOTOS.storageBin] }),
  // Yours
  listing({ id: "cabinet", name: "Oak cabinet", priceCents: 7000, status: "available", condition: "like_new", description: "Two doors, one shelf inside. Herringbone front.", tags: ["Furniture"], hoursAgo: 3, sellerId: YOU, photos: [PHOTOS.cabinet1, PHOTOS.cabinet2] }),
  listing({ id: "rocking-chair", name: "Rocking chair", priceCents: 4000, status: "reserved", condition: "good", description: "Solid wood. Rocks a little too well.", tags: ["Furniture"], hoursAgo: 28, sellerId: YOU, photos: [PHOTOS.rockingChair] }),
  listing({ id: "pen-cup", name: "Mesh pen cup", priceCents: 500, status: "available", condition: "new", description: "Still in the box.", tags: ["Decor"], hoursAgo: 50, sellerId: YOU, photos: [PHOTOS.penCup] }),
  listing({ id: "filing-cabinet", name: "Rolling file cabinet", priceCents: 3500, status: "sold", condition: "good", description: "Locks, key included.", tags: ["Furniture"], hoursAgo: 120, sellerId: YOU, photos: [PHOTOS.filingCabinet] }),
];

export const FIXTURE_SAVED_IDS = ["preview-office-chair", "preview-sofa", "preview-glass-lamp", "preview-bomber", "preview-side-table", "preview-mini-fridge"];

export const FIXTURE_COLLECTIONS = [
  { id: "preview-dorm", name: "Dorm ideas", listingIds: ["preview-sofa", "preview-glass-lamp", "preview-side-table", "preview-mini-fridge"] },
  { id: "preview-study", name: "Study setup", listingIds: ["preview-office-chair", "preview-desk-lamp"] },
  { id: "preview-fits", name: "Fall fits", listingIds: ["preview-bomber"] },
];

// --- Offers ---------------------------------------------------------------

const H = 3_600_000;
const at = (hoursFromNow: number) => new Date(Date.now() + hoursFromNow * H).toISOString();

function offer(
  id: string,
  listingId: string,
  role: "buyer" | "seller",
  other: string,
  amountCents: number,
  status: OfferSummary["status"],
  extra: Partial<OfferSummary> = {},
): OfferSummary {
  const l = FIXTURE_LISTINGS.find((x) => x.id === listingId)!;
  return {
    id,
    listing_id: listingId,
    buyer_id: role === "buyer" ? YOU : other,
    seller_id: role === "seller" ? YOU : other,
    amount_cents: amountCents,
    status,
    created_at: at(-20),
    updated_at: at(-1),
    expires_at: at(28),
    extended: false,
    accepted_at: null,
    completed_at: null,
    buyer_paid_at: null,
    buyer_received_at: null,
    seller_delivered_at: null,
    seller_payment_received_at: null,
    listing: { id: l.id, name: l.name, status: l.status, price_cents: l.priceCents, imageUrl: l.photos[0] ?? null },
    ...extra,
  };
}

export const FIXTURE_OFFERS: OfferSummary[] = [
  // Buying
  offer("preview-offer-sofa", "preview-sofa", "buyer", "preview-maya", 11000, "countered", { expires_at: at(6), updated_at: at(-0.5) }),
  offer("preview-offer-chair", "preview-office-chair", "buyer", "preview-jordan", 5000, "pending", { expires_at: at(31) }),
  offer("preview-offer-lamp", "preview-desk-lamp", "buyer", "preview-alex", 2000, "accepted", { accepted_at: at(-5), buyer_paid_at: at(-2), expires_at: at(-1) }),
  offer("preview-offer-sweater", "preview-sweater", "buyer", "preview-alex", 1500, "completed", {
    accepted_at: at(-90), completed_at: at(-80), buyer_paid_at: at(-88), buyer_received_at: at(-86), seller_delivered_at: at(-86), seller_payment_received_at: at(-80), expires_at: at(-100), updated_at: at(-80),
  }),
  offer("preview-offer-frame", "preview-desk-frame", "buyer", "preview-jordan", 6000, "declined", { expires_at: at(-10), updated_at: at(-30) }),
  // Selling
  offer("preview-offer-cabinet", "preview-cabinet", "seller", "preview-jordan", 6000, "pending", { expires_at: at(40), updated_at: at(-0.2) }),
  offer("preview-offer-rocker", "preview-rocking-chair", "seller", "preview-maya", 4000, "accepted", {
    accepted_at: at(-26), buyer_paid_at: at(-3), seller_delivered_at: at(-3), expires_at: at(-20),
  }),
  offer("preview-offer-files", "preview-filing-cabinet", "seller", "preview-alex", 3000, "completed", {
    accepted_at: at(-130), completed_at: at(-118), buyer_paid_at: at(-120), buyer_received_at: at(-119), seller_delivered_at: at(-120), seller_payment_received_at: at(-118), expires_at: at(-140), updated_at: at(-118),
  }),
];

function event(offerId: string, kind: string, actor: string | null, amount: number | null, hoursAgo: number, message = ""): OfferEvent {
  return { id: `${offerId}-${kind}-${hoursAgo}`, offer_id: offerId, kind, actor_id: actor, amount_cents: amount, created_at: at(-hoursAgo), message };
}

export const FIXTURE_OFFER_EVENTS: Record<string, OfferEvent[]> = {
  "preview-offer-sofa": [
    event("preview-offer-sofa", "offered", YOU, 9500, 20, "Could pick up this weekend."),
    event("preview-offer-sofa", "countered", "preview-maya", 11000, 0.5, "Meet in the middle? It's in great shape."),
  ],
  "preview-offer-chair": [event("preview-offer-chair", "offered", YOU, 5000, 20)],
  "preview-offer-lamp": [
    event("preview-offer-lamp", "offered", YOU, 2000, 8),
    event("preview-offer-lamp", "accepted", "preview-alex", 2000, 5),
    event("preview-offer-lamp", "paid", YOU, null, 2),
  ],
  "preview-offer-cabinet": [event("preview-offer-cabinet", "offered", "preview-jordan", 6000, 0.2, "Is it still available? I can grab it tomorrow.")],
  "preview-offer-rocker": [
    event("preview-offer-rocker", "offered", "preview-maya", 4000, 30),
    event("preview-offer-rocker", "accepted", YOU, 4000, 26),
    event("preview-offer-rocker", "paid", "preview-maya", null, 3),
    event("preview-offer-rocker", "delivered", YOU, null, 3),
  ],
};

// --- Alerts ---------------------------------------------------------------

export const FIXTURE_ALERTS: ListingAlert[] = [
  { id: "preview-alert-lamp", keyword: "lamp", createdAt: at(-200) },
  { id: "preview-alert-desk", keyword: "desk", createdAt: at(-150) },
  { id: "preview-alert-bike", keyword: "bike", createdAt: at(-90) },
];
