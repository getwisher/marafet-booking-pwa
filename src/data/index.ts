import type { DataApi } from "./api.ts";
import { memoryApi } from "./memoryApi.ts";
import { supabaseApi } from "./supabaseApi.ts";

/** memory — тестовый слой в браузере; supabase — облачная база. */
export const DATA_MODE: DataApi["mode"] = import.meta.env.VITE_DATA_MODE === "supabase" ? "supabase" : "memory";

export const api: DataApi = DATA_MODE === "supabase" ? supabaseApi : memoryApi;

export { ApiError } from "./api.ts";
export type { Studio, PublicSlot, DayAvailability, NewBooking } from "./api.ts";
