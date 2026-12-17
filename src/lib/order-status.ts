import type { Fulfillment, OrderStatus } from "./types";

export const STATUS_FLOW: OrderStatus[] = [
  "received",
  "confirmed",
  "preparing",
  "on_the_way",
  "completed",
];

export function statusLabel(status: OrderStatus, fulfillment: Fulfillment = "delivery"): string {
  switch (status) {
    case "received":
      return "Sipariş alındı";
    case "confirmed":
      return "Onaylandı";
    case "preparing":
      return "Hazırlanıyor";
    case "on_the_way":
      return fulfillment === "pickup" ? "Teslime hazır" : "Yolda";
    case "completed":
      return "Tamamlandı";
    case "cancelled":
      return "İptal edildi";
  }
}

export const isFinal = (s: OrderStatus) => s === "completed" || s === "cancelled";

/** Yönetici bir siparişi yalnızca ileri adımlara taşıyabilir veya iptal edebilir; biten sipariş değişmez. */
export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (isFinal(from) || from === to) return false;
  if (to === "cancelled") return true;
  return STATUS_FLOW.indexOf(to) > STATUS_FLOW.indexOf(from);
}

export function nextStatus(from: OrderStatus): OrderStatus | null {
  if (isFinal(from)) return null;
  return STATUS_FLOW[STATUS_FLOW.indexOf(from) + 1] ?? null;
}

/** Müşteri yalnızca henüz onaylanmamış siparişini iptal edebilir. */
export const customerCanCancel = (s: OrderStatus) => s === "received";