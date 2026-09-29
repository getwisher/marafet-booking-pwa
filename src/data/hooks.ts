import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { api } from "./index.ts";

export function useSlug(): string {
  return useParams().slug ?? "";
}

export function useStudio(slugArg?: string) {
  const fromUrl = useSlug();
  const slug = slugArg ?? fromUrl;
  return useQuery({ queryKey: ["studio", slug], queryFn: () => api.getStudio(slug), enabled: !!slug, staleTime: 60_000 });
}

export function useDays(slug: string, serviceId: string | undefined) {
  return useQuery({
    queryKey: ["days", slug, serviceId],
    queryFn: () => api.getDays(slug, serviceId!),
    enabled: !!serviceId,
    staleTime: 15_000,
  });
}

export function useSlots(slug: string, serviceId: string | undefined, date: string | undefined) {
  return useQuery({
    queryKey: ["slots", slug, serviceId, date],
    queryFn: () => api.getSlots(slug, serviceId!, date!),
    enabled: !!serviceId && !!date,
    staleTime: 10_000,
    refetchInterval: 30_000,
  });
}

export function useOwnerSession(slug: string) {
  return useQuery({ queryKey: ["owner-session", slug], queryFn: () => api.ownerSession(slug), staleTime: 60_000 });
}

/** Сброс кэша после изменений владельца. */
export function useInvalidateStudio(slug: string) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["studio", slug] }),
      qc.invalidateQueries({ queryKey: ["bookings", slug] }),
      qc.invalidateQueries({ queryKey: ["payments", slug] }),
      qc.invalidateQueries({ queryKey: ["slots", slug] }),
      qc.invalidateQueries({ queryKey: ["days", slug] }),
    ]);
}

export function useOwnerMutation<T>(slug: string, fn: (v: T) => Promise<unknown>) {
  const invalidate = useInvalidateStudio(slug);
  return useMutation({ mutationFn: fn, onSuccess: () => invalidate() });
}
