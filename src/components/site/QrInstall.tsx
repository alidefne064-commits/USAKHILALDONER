import { useHydrated } from "@tanstack/react-router";
import { QRCodeSVG } from "qrcode.react";

import { resolveInstallUrl, type InstallUrl } from "@/lib/site-url";

import { DemoBadge } from "./bits";

export function useInstallUrl(savedSiteUrl: string): InstallUrl | null {
  const hydrated = useHydrated();
  if (!hydrated) return null;
  return resolveInstallUrl(savedSiteUrl, window.location.origin);
}

export function kindNote(kind: InstallUrl["kind"]): string {
  if (kind === "live") return "Bu QR, uygulamanın yayın adresini açar.";
  if (kind === "preview")
    return "Önizleme QR'ı: şu an açık olan önizleme adresini gösterir, herkese açık olmayabilir. Yayın adresi belli olunca yönetici ayarlardan girer.";
  return "Yerel adres: bu QR yalnızca bu cihazda çalışır. Yayın sonrası gerçek adres gösterilecek.";
}

export function QrInstall({ savedSiteUrl }: { savedSiteUrl: string }) {
  const install = useInstallUrl(savedSiteUrl);
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        {(["Android", "iPhone"] as const).map((device) => (
          <div key={device} className="flex flex-col items-center rounded-2xl border bg-card p-3 text-center">
            <div className="flex aspect-square w-full max-w-36 items-center justify-center rounded-lg bg-background">
              {install ? (
                <QRCodeSVG value={install.url} size={144} className="h-full w-full" title={`${device} için kurulum QR kodu`} />
              ) : (
                <div className="size-full animate-pulse rounded-lg bg-muted" />
              )}
            </div>
            <p className="mt-2 text-sm font-bold">{device}</p>
            <p className="text-xs text-muted-foreground">
              {device === "Android" ? "Chrome ile aç → Ana ekrana ekle" : "Safari ile aç → Ana Ekrana Ekle"}
            </p>
          </div>
        ))}
      </div>
      {install ? (
        <div className="mt-3 text-xs text-muted-foreground">
          {install.kind !== "live" ? (
            <span className="mr-1.5">
              <DemoBadge>{install.kind === "preview" ? "Önizleme QR" : "Yerel QR"}</DemoBadge>
            </span>
          ) : null}
          {kindNote(install.kind)}
          <span className="mt-1 block font-mono break-all text-foreground/70">{install.url}</span>
        </div>
      ) : null}
    </div>
  );
}