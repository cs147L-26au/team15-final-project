// Payment info a seller can show buyers. Selli never processes payments: it
// shows which apps a seller takes and, once an offer is accepted, links the
// buyer to that app with the amount filled in where the app allows it.
// Kept free of app imports so it can be unit tested with plain Node.

export const PAYMENT_METHODS = ["cash", "venmo", "cashapp", "paypal", "zelle", "applepay"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** Methods that need a username, email or phone; cash doesn't. */
export const HANDLE_METHODS = ["venmo", "cashapp", "paypal", "zelle", "applepay"] as const;
export type HandleMethod = (typeof HANDLE_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  venmo: "Venmo",
  cashapp: "Cash App",
  paypal: "PayPal",
  zelle: "Zelle",
  applepay: "Apple Pay",
};

/** What to type for each handle, shown as the field's label and placeholder. */
export const HANDLE_PROMPTS: Record<HandleMethod, { label: string; placeholder: string }> = {
  venmo: { label: "Venmo username", placeholder: "your-username" },
  cashapp: { label: "$Cashtag", placeholder: "$yourtag" },
  paypal: { label: "PayPal.Me username", placeholder: "yourname" },
  zelle: { label: "Zelle email or phone", placeholder: "you@stanford.edu" },
  applepay: { label: "Apple Pay email or phone", placeholder: "(650) 555-0123" },
};

export function isHandleMethod(method: string): method is HandleMethod {
  return (HANDLE_METHODS as readonly string[]).includes(method);
}

// Mirrors the profiles_venmo_username_format check in the database.
const VENMO_USERNAME_PATTERN = /^[A-Za-z0-9_-]{5,30}$/;
const CASHTAG_PATTERN = /^[A-Za-z0-9_-]{1,20}$/;
const PAYPAL_PATTERN = /^[A-Za-z0-9]{1,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

/** Strip the decoration people paste: "@", "$", "paypal.me/", spaces in emails. */
export function normalizeHandle(method: HandleMethod, input: string) {
  const value = input.trim();
  switch (method) {
    case "venmo":
      return normalizeVenmoUsername(value);
    case "cashapp":
      return value.replace(/^(https?:\/\/)?(cash\.app\/)?\$*/i, "");
    case "paypal":
      return value.replace(/^(https?:\/\/)?(www\.)?(paypal\.me\/)?/i, "").replace(/\/.*$/, "");
    default:
      return value;
  }
}

function digits(value: string) {
  return value.replace(/\D/g, "");
}

/** A message when the handle isn't usable, or null. Empty is allowed here; the form decides if it's required. */
export function validateHandle(method: HandleMethod, input: string) {
  const handle = normalizeHandle(method, input);
  if (!handle) return null;
  switch (method) {
    case "venmo":
      return validateVenmoUsername(handle);
    case "cashapp":
      return CASHTAG_PATTERN.test(handle) && /[A-Za-z]/.test(handle)
        ? null
        : "A $Cashtag is up to 20 letters and numbers, with at least one letter.";
    case "paypal":
      return PAYPAL_PATTERN.test(handle) ? null : "A PayPal.Me username is up to 20 letters and numbers.";
    case "zelle":
    case "applepay":
      return EMAIL_PATTERN.test(handle) || digits(handle).length >= 10
        ? null
        : `Enter the email or phone number ${PAYMENT_METHOD_LABELS[method]} uses.`;
  }
}

/** Keeps only known methods, without duplicates, in display order. */
export function toPaymentMethods(value: readonly string[] | null | undefined): PaymentMethod[] {
  const chosen = new Set(value ?? []);
  return PAYMENT_METHODS.filter((method) => chosen.has(method));
}

/** Methods in display order with the preferred one first. */
export function orderByPreference(methods: readonly string[] | null | undefined, preferred?: string | null) {
  const list = toPaymentMethods(methods);
  if (!preferred || !list.includes(preferred as PaymentMethod)) return list;
  return [preferred as PaymentMethod, ...list.filter((m) => m !== preferred)];
}

/** "Venmo @gil-silva (preferred) · Cash · Zelle", or null when nothing is shared. */
export function formatPaymentSummary(
  methods: readonly string[] | null | undefined,
  venmoUsername?: string | null,
  preferred?: string | null,
) {
  const parts = orderByPreference(methods, preferred).map((method) => {
    const label =
      method === "venmo" && venmoUsername ? `${PAYMENT_METHOD_LABELS.venmo} @${venmoUsername}` : PAYMENT_METHOD_LABELS[method];
    return method === preferred ? `${label} (preferred)` : label;
  });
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

/** "12" for whole dollars, "12.50" otherwise: the form payment apps expect. */
export function amountForLink(cents: number) {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

export type PaymentLink = {
  /** Open this first; usually the app itself. */
  url: string;
  /** Open this if the first can't be opened (app not installed). */
  fallbackUrl?: string;
  /** False when the app can't take an amount from a link, so the buyer types it. */
  prefillsAmount: boolean;
};

/**
 * A link that opens the payment app ready to pay this seller, or null when the
 * app has no such link (Zelle, Apple Pay and cash: the buyer pays by hand).
 */
export function paymentLink(method: PaymentMethod, handle: string | null | undefined, cents: number, note: string): PaymentLink | null {
  if (!handle || !isHandleMethod(method)) return null;
  const who = encodeURIComponent(normalizeHandle(method, handle));
  const amount = amountForLink(cents);
  const memo = encodeURIComponent(note);
  switch (method) {
    case "venmo":
      return {
        url: `venmo://paycharge?txn=pay&recipients=${who}&amount=${amount}&note=${memo}`,
        fallbackUrl: `https://venmo.com/${who}?txn=pay&amount=${amount}&note=${memo}`,
        prefillsAmount: true,
      };
    case "cashapp":
      return { url: `https://cash.app/$${who}/${amount}`, prefillsAmount: true };
    case "paypal":
      return { url: `https://paypal.me/${who}/${amount}USD`, prefillsAmount: true };
    default:
      return null;
  }
}
