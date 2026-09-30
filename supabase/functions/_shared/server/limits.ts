/**
 * Лимиты частоты и расходов на модель. Настраиваются секретами функций:
 *   AI_CLIENT_PER_10MIN (15), AI_OWNER_PER_10MIN (40), AI_DAILY_TOKENS_PER_STUDIO (150000),
 *   BOOKING_PER_10MIN (8), BOOKING_ACTIVE_PER_PHONE (3), BOOKING_PER_HOUR_STUDIO (30).
 */
import type { SupabaseClient } from "@supabase/supabase-js";

const num = (name: string, def: number) => {
  const v = Number(Deno.env.get(name));
  return Number.isFinite(v) && v > 0 ? v : def;
};

export const LIMITS = {
  clientPer10Min: num("AI_CLIENT_PER_10MIN", 15),
  ownerPer10Min: num("AI_OWNER_PER_10MIN", 40),
  dailyTokensPerStudio: num("AI_DAILY_TOKENS_PER_STUDIO", 150_000),
  bookingPer10Min: num("BOOKING_PER_10MIN", 8),
  // не зависят от IP (его можно подменить): спам не займёт весь график студии
  bookingActivePerPhone: num("BOOKING_ACTIVE_PER_PHONE", 3),
  bookingPerHourStudio: num("BOOKING_PER_HOUR_STUDIO", 30),
};

type Scope = "client" | "owner" | "booking";

export async function recentCount(db: SupabaseClient, studioId: string, scope: Scope, key: string, minutes = 10): Promise<number> {
  const since = new Date(Date.now() - minutes * 60_000).toISOString();
  const { count, error } = await db
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("studio_id", studioId)
    .eq("scope", scope)
    .eq("client_key", key)
    .gte("created_at", since);
  if (error) throw error;
  return count ?? 0;
}

export async function tokensToday(db: SupabaseClient, studioId: string): Promise<number> {
  const since = new Date(Date.now() - 24 * 3_600_000).toISOString();
  const { data, error } = await db.from("ai_usage").select("tokens").eq("studio_id", studioId).neq("scope", "booking").gte("created_at", since);
  if (error) throw error;
  return (data ?? []).reduce((s: number, r: { tokens: number }) => s + (r.tokens ?? 0), 0);
}

export async function recordUsage(db: SupabaseClient, studioId: string, scope: Scope, key: string, tokens = 0): Promise<void> {
  const { error } = await db.from("ai_usage").insert({ studio_id: studioId, scope, client_key: key, tokens });
  if (error) console.error("ai_usage insert", error);
}
