/** Записи клиента хранятся только в его браузере: id + секретный токен для просмотра и отмены. */
export interface MyBookingRef {
  id: string;
  token: string;
  start: string;
}

const key = (slug: string) => `detailing-booking:my:${slug}`;

export function listMyBookings(slug: string): MyBookingRef[] {
  try {
    return JSON.parse(localStorage.getItem(key(slug)) ?? "[]") as MyBookingRef[];
  } catch {
    return [];
  }
}

export function rememberBooking(slug: string, ref: MyBookingRef) {
  const list = listMyBookings(slug).filter((b) => b.id !== ref.id);
  list.unshift(ref);
  localStorage.setItem(key(slug), JSON.stringify(list.slice(0, 20)));
}

export function forgetBooking(slug: string, id: string) {
  localStorage.setItem(key(slug), JSON.stringify(listMyBookings(slug).filter((b) => b.id !== id)));
}
