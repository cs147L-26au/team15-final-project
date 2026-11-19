// Helpers for reaching a seller outside Selli. Kept free of app imports so they
// can be unit tested with plain Node.

// Mirrors the profiles_contact_email_format check in the database.
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function normalizeContactEmail(input: string) {
  return input.trim().toLowerCase();
}

export function validateContactEmail(input: string) {
  const email = normalizeContactEmail(input);
  if (!email) return null;
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return "Enter a valid contact email, or leave it blank.";
  }
  return null;
}

/** A pre-filled email asking whether the listing is still available. */
export function sellerEmailUrl(email: string, listingName: string, sellerName?: string | null) {
  const subject = `Selli: ${listingName}`;
  const greeting = sellerName ? `Hi ${sellerName.split(" ")[0]},` : "Hi,";
  const body = `${greeting}\n\nI saw "${listingName}" on Selli. Is it still available? When could I pick it up?\n\nThanks!`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function venmoProfileUrl(username: string) {
  return `https://venmo.com/u/${encodeURIComponent(username.replace(/^@+/, ""))}`;
}

export function mapsSearchUrl(place: { address: string; latitude?: number | null; longitude?: number | null }) {
  const destination =
    place.latitude != null && place.longitude != null ? `${place.latitude},${place.longitude}` : place.address;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
}
