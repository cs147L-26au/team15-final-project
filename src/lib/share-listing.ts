// Text for the Share sheet on a listing. Only what's on the listing itself:
// never the seller's email or payment handles.

export type ShareableListing = {
  name: string;
  priceCents: number;
  status: string;
  pickupName: string | null;
};

function formatSharePrice(cents: number) {
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export function listingShareMessage(listing: ShareableListing, url: string) {
  const status = listing.status === "sold" ? " (sold)" : listing.status === "reserved" ? " (reserved)" : "";
  const lines = [`${listing.name.trim()}, ${formatSharePrice(listing.priceCents)}${status}, on Selli`];
  if (listing.pickupName) lines.push(`Pickup: ${listing.pickupName}`);
  lines.push(`Open in Selli: ${url}`);
  return lines.join("\n");
}

// A listing someone opened from a shared link before signing in. It opens for
// them once they're signed in (and past onboarding).
let pendingListingId: string | null = null;

export function rememberSharedListing(id: string) {
  pendingListingId = id;
}

export function hasSharedListing() {
  return pendingListingId !== null;
}

export function takeSharedListing() {
  const id = pendingListingId;
  pendingListingId = null;
  return id;
}
