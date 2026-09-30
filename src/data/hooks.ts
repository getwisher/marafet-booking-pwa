import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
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

/** Дни приходят вместе с окнами — раскладываем окна по дням в кэш, выбор дня не ждёт сеть. */
function daysQuery(qc: QueryClient, slug: string, serviceId: string) {
  return {
    queryKey: ["days", slug, serviceId],
    queryFn: async () => {
      const days = await api.getDays(slug, serviceId);
      for (const d of days) if (d.slots) qc.setQueryData(["slots", slug, serviceId, d.date], d.slots);
      return days;
    },
    staleTime: 15_000,
  };
}

export function useDays(slug: string, serviceId: string | undefined) {
  const qc = useQueryClient();
  return useQuery({ ...daysQuery(qc, slug, serviceId ?? ""), enabled: !!serviceId });
}

/** Начать загрузку дней заранее — при касании кнопки услуги, до того как палец отпущен. */
export function usePrefetchDays(slug: string) {
  const qc = useQueryClient();
  return (serviceId: string) => void qc.prefetchQuery(daysQuery(qc, slug, serviceId));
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
