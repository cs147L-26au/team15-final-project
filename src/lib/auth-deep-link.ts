import { supabase } from "./supabase";

export const AUTH_REDIRECT_URL = "cs147l-26au-team15://auth/callback";

type AuthCallbackParams = {
  accessToken: string | null;
  error: string | null;
  refreshToken: string | null;
};

export function parseAuthCallbackUrl(url: string): AuthCallbackParams {
  const parsedUrl = new URL(url);
  const queryParams = parsedUrl.searchParams;
  const fragmentParams = new URLSearchParams(parsedUrl.hash.replace(/^#/, ""));
  const getParam = (key: string) => fragmentParams.get(key) ?? queryParams.get(key);

  return {
    accessToken: getParam("access_token"),
    error: getParam("error_description") ?? getParam("error"),
    refreshToken: getParam("refresh_token"),
  };
}

export async function createSessionFromAuthUrl(url: string) {
  if (!url.startsWith(AUTH_REDIRECT_URL)) return false;

  const { accessToken, error: callbackError, refreshToken } = parseAuthCallbackUrl(url);
  if (callbackError) throw new Error(callbackError);
  if (!accessToken || !refreshToken) {
    throw new Error("The confirmation link is incomplete or has expired.");
  }

  const { error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) throw error;

  return true;
}
