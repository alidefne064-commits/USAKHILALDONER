export type InstallUrlKind = "live" | "preview" | "local";
export interface InstallUrl {
  url: string;
  kind: InstallUrlKind;
}

export function isValidHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * QR kodunun göstereceği adres. Yönetici bir yayın adresi kaydettiyse o kullanılır;
 * yoksa uygulamanın o an açıldığı adres kullanılır ve önizleme/yerel adresler işaretlenir.
 * Hiçbir zaman adres uydurulmaz.
 */
export function resolveInstallUrl(savedSiteUrl: string, origin: string): InstallUrl {
  const saved = savedSiteUrl.trim();
  if (saved && isValidHttpsUrl(saved)) return { url: saved.replace(/\/+$/, ""), kind: "live" };
  let host = "";
  try {
    host = new URL(origin).hostname.toLowerCase();
  } catch {
    return { url: origin, kind: "local" };
  }
  if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) {
    return { url: origin, kind: "local" };
  }
  const first = host.split(".")[0] ?? "";
  const preview =
    /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first) ||
    /^project--.+-dev$/.test(first) ||
    host.endsWith("lovableproject.com") ||
    host.endsWith("lovableproject-dev.com");
  return { url: origin, kind: preview ? "preview" : "live" };
}