import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";

type Client = SupabaseClient<Database>;

export const REPORT_REASONS = [
  { value: "prohibited", label: "Prohibited item", hint: "Weapons, alcohol, drugs, or anything unsafe" },
  { value: "scam", label: "Scam or misleading", hint: "Fake photos, wrong condition, or asks to pay first" },
  { value: "offensive", label: "Offensive or harassing", hint: "Hateful, threatening, or inappropriate" },
  { value: "no_show", label: "Didn't show up", hint: "Missed a pickup without saying so" },
  { value: "other", label: "Something else", hint: "Tell us what happened below" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];
export const MAX_REPORT_DETAILS = 1000;

export type ReportSubject = { listingId?: string | null; userId?: string | null };

/** File a report on a listing, a seller, or both. "Something else" needs a description. */
export async function submitReport(
  client: Client,
  subject: ReportSubject,
  reason: ReportReason,
  details: string,
) {
  const note = details.trim();
  if (reason === "other" && !note) throw new Error("Describe what happened so the team can look into it.");
  if (!subject.listingId && !subject.userId) throw new Error("Nothing to report.");
  const { error } = await client.from("reports").insert({
    listing_id: subject.listingId ?? null,
    reported_user_id: subject.userId ?? null,
    reason,
    details: note.slice(0, MAX_REPORT_DETAILS),
  });
  if (error) throw error;
}
