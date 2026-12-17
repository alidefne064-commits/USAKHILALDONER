import { describe, expect, it } from "vitest";

import { normalizePhone } from "@/lib/format";
import { canTransition, customerCanCancel } from "@/lib/order-status";
import { computeTotals } from "@/lib/pricing";
import { resolveInstallUrl } from "@/lib/site-url";

const rules = { deliveryFee: 25, minOrder: 150, freeDeliveryOver: 400 };

describe("sepet tutarı", () => {
  it("adrese teslimde teslimat ücreti eklenir", () => {
    const t = computeTotals([{ price: 220, quantity: 1 }], "delivery", rules);
    expect(t).toEqual({ subtotal: 220, deliveryFee: 25, total: 245, missingForMinimum: 0 });
  });
  it("ücretsiz teslimat eşiğinde ücret alınmaz", () => {
    expect(computeTotals([{ price: 200, quantity: 2 }], "delivery", rules).deliveryFee).toBe(0);
  });
  it("minimum tutarın altında eksik tutar bildirilir", () => {
    expect(computeTotals([{ price: 120, quantity: 1 }], "delivery", rules).missingForMinimum).toBe(30);
  });
  it("gel-al ücretsizdir ve alt limiti yoktur", () => {
    const t = computeTotals([{ price: 30, quantity: 1 }], "pickup", rules);
    expect(t).toEqual({ subtotal: 30, deliveryFee: 0, total: 30, missingForMinimum: 0 });
  });
});

describe("sipariş durumu", () => {
  it("yalnızca ileri adımlara veya iptale izin verir", () => {
    expect(canTransition("received", "confirmed")).toBe(true);
    expect(canTransition("preparing", "confirmed")).toBe(false);
    expect(canTransition("on_the_way", "cancelled")).toBe(true);
  });
  it("biten sipariş değiştirilemez", () => {
    expect(canTransition("completed", "cancelled")).toBe(false);
    expect(canTransition("cancelled", "received")).toBe(false);
  });
  it("müşteri yalnızca onaylanmamış siparişi iptal edebilir", () => {
    expect(customerCanCancel("received")).toBe(true);
    expect(customerCanCancel("confirmed")).toBe(false);
  });
});

describe("telefon numarası", () => {
  it("farklı yazımları 05XXXXXXXXX biçimine çevirir", () => {
    expect(normalizePhone("0532 123 45 67")).toBe("05321234567");
    expect(normalizePhone("+90 532 123 45 67")).toBe("05321234567");
    expect(normalizePhone("5321234567")).toBe("05321234567");
  });
  it("geçersiz numarayı reddeder", () => {
    expect(normalizePhone("0276 123 45 67")).toBeNull();
    expect(normalizePhone("12345")).toBeNull();
  });
});

describe("kurulum QR adresi", () => {
  it("kayıtlı yayın adresini kullanır", () => {
    expect(resolveInstallUrl("https://hilaldoner.com/", "http://localhost:8080")).toEqual({
      url: "https://hilaldoner.com",
      kind: "live",
    });
  });
  it("önizleme adresini önizleme olarak işaretler", () => {
    expect(resolveInstallUrl("", "https://id-preview--abc.lovable.app").kind).toBe("preview");
    expect(resolveInstallUrl("", "http://localhost:8080").kind).toBe("local");
  });
  it("yayınlanmış adresi canlı sayar", () => {
    expect(resolveInstallUrl("", "https://hilal-doner.pages.dev").kind).toBe("live");
  });
});