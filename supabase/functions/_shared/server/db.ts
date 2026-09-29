/**
 * Доступ к базе из серверных функций. Ключ service_role есть только в окружении функций
 * (Supabase подставляет его сам) и никогда не попадает в код сайта.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { addDays } from "date-fns";
import type { BusyRange, SlotRules } from "../core/slots.ts";
import { BLOCKING_STATUSES, studioFromRows, type BoxRow, type GalleryRow, type ServiceRow, type StudioRow } from "../core/rows.ts";
import type { StudioConfig } from "../core/studioSchema.ts";

function env(name: string): string | undefined {
  return Deno.env.get(name) ?? undefined;
}

export function serviceClient(): SupabaseClient {
  const url = env("SUPABASE_URL");
  const key = env("SUPABASE_SERVICE_ROLE_KEY") ?? env("SUPABASE_SECRET_KEY");
  if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY не заданы");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Клиент от имени пользователя (для проверки его токена). */
export function userClient(req: Request): SupabaseClient {
  const url = env("SUPABASE_URL")!;
  const anon = env("SUPABASE_ANON_KEY") ?? env("SUPABASE_PUBLISHABLE_KEY")!;
  return createClient(url, anon, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface LoadedStudio {
  id: string;
  config: StudioConfig;
}

export async function loadStudio(db: SupabaseClient, slug: string): Promise<LoadedStudio | null> {
  const { data: studio, error } = await db.from("studios").select("*").eq("slug", slug).eq("published", true).maybeSingle<StudioRow>();
  if (error) throw error;
  if (!studio) return null;
  const [services, boxes, gallery] = await Promise.all([
    db.from("services").select("*").eq("studio_id", studio.id).returns<ServiceRow[]>(),
    db.from("boxes").select("*").eq("studio_id", studio.id).returns<BoxRow[]>(),
    db.from("gallery_items").select("*").eq("studio_id", studio.id).returns<GalleryRow[]>(),
  ]);
  for (const r of [services, boxes, gallery]) if (r.error) throw r.error;
  return { id: studio.id, config: studioFromRows(studio, services.data ?? [], boxes.data ?? [], gallery.data ?? []) };
}

export function slotRules(c: StudioConfig): SlotRules {
  return {
    timezone: c.timezone,
    schedule: c.schedule,
    slotStepMinutes: c.booking.slotStepMinutes,
    bufferMinutes: c.booking.bufferMinutes,
    minLeadMinutes: c.booking.minLeadMinutes,
    horizonDays: c.booking.horizonDays,
  };
}

/** Занятость боксов, пересекающая окно [from, to). Запас в 7 дней ловит многодневные работы. */
export async function loadBusy(db: SupabaseClient, studioId: string, from: Date, to: Date): Promise<BusyRange[]> {
  const { data, error } = await db
    .from("bookings")
    .select("box_id, starts_at, blocked_until")
    .eq("studio_id", studioId)
    .in("status", BLOCKING_STATUSES)
    .lt("starts_at", addDays(to, 1).toISOString())
    .gt("blocked_until", addDays(from, -7).toISOString());
  if (error) throw error;
  return (data ?? []).map((b: { box_id: string; starts_at: string; blocked_until: string }) => ({
    boxId: b.box_id,
    start: new Date(b.starts_at),
    end: new Date(b.blocked_until),
  }));
}

export function activeBoxIds(c: StudioConfig): string[] {
  return c.boxes.filter((b) => b.active).map((b) => b.id);
}
