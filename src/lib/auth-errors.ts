// Turns Supabase Auth errors into plain language. Kept free of app imports so
// it can be unit tested with plain Node.

type AuthErrorLike = { message?: string; code?: string; status?: number; name?: string };

export function friendlyAuthError(error: AuthErrorLike, mode: "sign-in" | "sign-up") {
  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();

  if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
    return "That email and password don't match. Check for typos, or create an account if you're new.";
  }
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return "Confirm your email first. Open the link we sent you, then sign in.";
  }
  if (
    code === "over_email_send_rate_limit" ||
    message.includes("email rate limit") ||
    (message.includes("rate limit") && mode === "sign-up")
  ) {
    return "We've sent too many sign-up emails in the last hour. Please try again in about an hour.";
  }
  if (code === "over_request_rate_limit" || message.includes("too many requests") || error.status === 429) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (code === "user_already_exists" || message.includes("already registered")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (code === "weak_password" || message.includes("password should be")) {
    return "Choose a stronger password: at least 6 characters, mixing letters and numbers.";
  }
  if (code === "email_address_invalid" || (message.includes("email address") && message.includes("invalid"))) {
    return "That email address doesn't look right. Check it and try again.";
  }
  if (code === "signup_disabled" || message.includes("signups not allowed")) {
    return "New sign-ups are paused right now. Please try again later.";
  }
  if (
    error.name === "AuthRetryableFetchError" ||
    error.status === 0 ||
    message.includes("network request failed") ||
    message.includes("failed to fetch")
  ) {
    return "Can't reach Selli right now. Check your internet connection and try again.";
  }
  return mode === "sign-up"
    ? "We couldn't create your account. Please try again."
    : "We couldn't sign you in. Please try again.";
}
