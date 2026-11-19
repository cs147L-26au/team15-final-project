// Payment info a seller can show buyers. Selli never processes payments.
// Kept free of app imports so it can be unit tested with plain Node.

export const PAYMENT_METHODS = ["cash", "venmo", "zelle"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  venmo: "Venmo",
  zelle: "Zelle",
};

// Mirrors the profiles_venmo_username_format check in the database.
const VENMO_USERNAME_PATTERN = /^[A-Za-z0-9_-]{5,30}$/;

/** Accepts "@name" or "name" and returns the bare username. */
export function normalizeVenmoUsername(input: string) {
  return input.trim().replace(/^@+/, "");
}

export function validateVenmoUsername(input: string) {
  const username = normalizeVenmoUsername(input);
  if (!username) return null;
  if (!VENMO_USERNAME_PATTERN.test(username)) {
    return "Venmo usernames are 5–30 letters, numbers, hyphens, or underscores.";
  }
  return null;
}

/** Keeps only known methods, without duplicates, in display order. */
export function toPaymentMethods(value: readonly string[] | null | undefined): PaymentMethod[] {
  const chosen = new Set(value ?? []);
  return PAYMENT_METHODS.filter((method) => chosen.has(method));
}

/** "Cash · Venmo @gil-silva · Zelle", or null when nothing is shared. */
export function formatPaymentSummary(
  methods: readonly string[] | null | undefined,
  venmoUsername?: string | null,
) {
  const parts = toPaymentMethods(methods).map((method) =>
    method === "venmo" && venmoUsername
      ? `${PAYMENT_METHOD_LABELS.venmo} @${venmoUsername}`
      : PAYMENT_METHOD_LABELS[method],
  );
  return parts.length > 0 ? parts.join(" · ") : null;
}

/** What to save: the username is dropped when Venmo is not selected. */
export function paymentChanges(methods: readonly string[], venmoInput: string) {
  const payment_methods = toPaymentMethods(methods);
  const username = normalizeVenmoUsername(venmoInput);
  return {
    payment_methods,
    venmo_username: payment_methods.includes("venmo") && username ? username : null,
  };
}
