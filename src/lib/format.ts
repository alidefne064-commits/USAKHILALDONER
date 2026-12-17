const tl = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  minimumFractionDigits: 2,
});
export const formatTL = (n: number) => tl.format(n);

const dt = new Intl.DateTimeFormat("tr-TR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Istanbul",
});
export const formatDateTime = (iso: string) => dt.format(new Date(iso));

/** Türkiye cep telefonu: 05XXXXXXXXX biçimine çevirir, geçersizse null döner. */
export function normalizePhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.startsWith("90") && d.length === 12) d = d.slice(2);
  if (d.length === 10 && d.startsWith("5")) d = "0" + d;
  return /^05\d{9}$/.test(d) ? d : null;
}

export const prettyPhone = (p: string) =>
  /^05\d{9}$/.test(p) ? `${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7, 9)} ${p.slice(9)}` : p;