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

// Mirrors the profiles_contact_phone_format check in the database.
const E164_PATTERN = /^\+[0-9]{7,15}$/;
const PHONE_CHARACTERS = /^\+?[0-9\s().-]+$/;

/**
 * Turns what a seller typed into the stored form: "+" and digits only. Ten-digit
 * numbers (and 11 digits starting with 1) are treated as US numbers. Returns ""
 * for blank input. Use validateContactPhone first to reject anything else.
 */
export function normalizeContactPhone(input: string) {
  const trimmed = input.trim();
  if (!trimmed) return "";
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) return `+${digits}`;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return digits;
}

export function validateContactPhone(input: string) {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (!PHONE_CHARACTERS.test(trimmed)) return "Enter a phone number using digits only, or leave it blank.";
  if (!E164_PATTERN.test(normalizeContactPhone(trimmed))) {
    return "Enter a 10-digit US phone number, or include the country code (like +44…).";
  }
  return null;
}

/** "+16505550123" → "(650) 555-0123"; other countries stay as stored. */
export function formatContactPhone(phone: string) {
  const us = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(phone);
  return us ? `(${us[1]}) ${us[2]}-${us[3]}` : phone;
}

/** A buyer can reach this seller in Selli only with an email or a phone. */
export function hasContactMethod(contact: { contact_email?: string | null; contact_phone?: string | null }) {
  return Boolean(contact.contact_email?.trim() || contact.contact_phone?.trim());
}

/**
 * A text message to the seller, pre-filled like the email. iOS reads the body
 * after "&", Android after "?".
 */
export function sellerSmsUrl(
  phone: string,
  listingName: string,
  sellerName: string | null | undefined,
  platform: "ios" | "android",
) {
  const greeting = sellerName ? `Hi ${sellerName.split(" ")[0]},` : "Hi,";
  const body = `${greeting} I saw "${listingName}" on Selli. Is it still available?`;
  return `sms:${phone}${platform === "ios" ? "&" : "?"}body=${encodeURIComponent(body)}`;
}

export function sellerCallUrl(phone: string) {
  return `tel:${phone}`;
}

export function venmoProfileUrl(username: string) {
  return `https://venmo.com/u/${encodeURIComponent(username.replace(/^@+/, ""))}`;
}

export function mapsSearchUrl(place: { address: string; latitude?: number | null; longitude?: number | null }) {
  const destination =
    place.latitude != null && place.longitude != null ? `${place.latitude},${place.longitude}` : place.address;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
}

/** After an offer is accepted: a text to the other person about meeting up. */
export function dealSmsUrl(phone: string, listingName: string, otherName: string | null | undefined, platform: "ios" | "android") {
  const greeting = otherName ? `Hi ${otherName.split(" ")[0]},` : "Hi,";
  const body = `${greeting} it's about "${listingName}" on Selli. When works for the pickup?`;
  return `sms:${phone}${platform === "ios" ? "&" : "?"}body=${encodeURIComponent(body)}`;
}

/** After an offer is accepted: an email to the other person about meeting up. */
export function dealEmailUrl(email: string, listingName: string, otherName: string | null | undefined) {
  const greeting = otherName ? `Hi ${otherName.split(" ")[0]},` : "Hi,";
  const subject = `Selli: ${listingName}`;
  const body = `${greeting}\n\nIt's about "${listingName}" on Selli. When works for the pickup?\n\nThanks!`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
