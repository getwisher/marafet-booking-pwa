/**
 * Слой данных приложения. Две реализации с одним интерфейсом:
 *  - memory   — тестовая, в браузере (localStorage), для разработки интерфейса без базы;
 *  - supabase — облачная база, серверные функции и вход владельца.
 * Переключается переменной окружения VITE_DATA_MODE.
 */
import type { AssistantReply, ChatMessage } from "@core/assistant.ts";
import type { BookingFull, BookingPublic, BookingStatus, CustomerInput, Payment, PaymentInput } from "@core/booking.ts";
import type { Slot } from "@core/slots.ts";
import type { Box, GalleryItem, Service, StudioConfig, StudioEditable } from "@core/studioSchema.ts";

/** Студия для интерфейса: пути к картинкам уже превращены в URL. */
export type Studio = StudioConfig;

export type PublicSlot = Omit<Slot, "freeBoxIds">;

export interface DayAvailability {
  date: string;
  open: boolean;
  free: number;
  /** окна дня — приходят вместе с днями одним запросом, чтобы выбор дня не ждал сеть (сервер в ЕС, ~1,5 с на запрос) */
  slots?: PublicSlot[];
}

export class ApiError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export interface NewBooking extends CustomerInput {
  serviceId: string;
  start: string;
  idempotencyKey: string;
  /** акция, по которой пришёл клиент */
  promoId?: string;
}

export interface OwnerSession {
  /** логин владельца (не почта — см. core/ownerLogin.ts) */
  login: string;
  studioSlug: string;
}

export interface DataApi {
  mode: "memory" | "supabase";

  listStudios(): Promise<{ slug: string; name: string; tagline: string; status: Studio["status"] }[]>;
  getStudio(slug: string): Promise<Studio>;
  getDays(slug: string, serviceId: string): Promise<DayAvailability[]>;
  getSlots(slug: string, serviceId: string, date: string): Promise<PublicSlot[]>;
  createBooking(slug: string, input: NewBooking): Promise<BookingPublic>;
  getMyBooking(slug: string, id: string, token: string): Promise<BookingPublic>;
  cancelMyBooking(slug: string, id: string, token: string): Promise<BookingPublic>;
  askAssistant(slug: string, messages: ChatMessage[]): Promise<AssistantReply>;

  // ---- владелец ----
  ownerSession(slug: string): Promise<OwnerSession | null>;
  signIn(slug: string, login: string, password: string): Promise<OwnerSession>;
  signOut(): Promise<void>;
  listBookings(slug: string, fromIso: string, toIso: string): Promise<BookingFull[]>;
  listPayments(slug: string, fromIso: string, toIso: string): Promise<Payment[]>;
  createManualBooking(slug: string, input: NewBooking & { boxId?: string }): Promise<BookingFull>;
  rescheduleBooking(slug: string, id: string, start: string): Promise<BookingFull>;
  setBookingStatus(slug: string, id: string, status: BookingStatus): Promise<void>;
  addPayment(slug: string, input: PaymentInput): Promise<void>;
  updateStudio(slug: string, patch: Partial<StudioEditable>): Promise<void>;
  saveServices(slug: string, services: Service[]): Promise<void>;
  saveBoxes(slug: string, boxes: Box[]): Promise<void>;
  uploadBrandImage(slug: string, kind: "logo" | "heroPhoto", file: File): Promise<void>;
  addGalleryItem(slug: string, file: File, caption: string): Promise<void>;
  replaceGalleryPhoto(slug: string, id: string, file: File): Promise<void>;
  updateGalleryCaption(slug: string, id: string, caption: string): Promise<void>;
  removeGalleryItem(slug: string, id: string): Promise<void>;
  askOwnerAssistant(slug: string, messages: ChatMessage[]): Promise<AssistantReply>;

  // уведомления на телефон владельца (Web Push через «сейф»); в тестовом режиме недоступны
  /** открытый ключ VAPID, если уведомления настроены; иначе null */
  pushKey: string | null;
  pushSubscribe(slug: string, subscription: PushSubscriptionJSON): Promise<void>;
  pushUnsubscribe(slug: string, endpoint: string): Promise<void>;
  /** пробное уведомление на этот телефон; число доставленных */
  pushTest(slug: string, endpoint: string): Promise<number>;
}

export type { GalleryItem };
