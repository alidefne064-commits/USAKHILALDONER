import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Clock, Instagram, KeyRound, Lock, MapPin, Phone, Smartphone } from "lucide-react";

import { demoInfoQuery, useStorefront } from "@/hooks/use-store";
import { isValidHttpsUrl } from "@/lib/site-url";

import { DemoBadge } from "./bits";
import { Logo } from "./Logo";
import { QrInstall } from "./QrInstall";

export function DemoAccessNote() {
  const { data } = useQuery(demoInfoQuery);
  return (
    <div className="rounded-2xl border border-warning/30 bg-warning-soft p-4 text-sm">
      <p className="flex items-center gap-2 font-bold">
        <KeyRound className="size-4 text-warning" /> Demo erişimi
      </p>
      <ul className="mt-2 space-y-1.5 text-foreground/80">
        <li>
          <b>Müşteri girişi:</b> herhangi bir cep numarası + doğrulama kodu{" "}
          <code className="rounded bg-background px-1.5 py-0.5 font-bold">{data?.otpCode ?? "…"}</code> (gerçek SMS
          gönderilmez).
        </li>
        <li>
          <b>Yönetici girişi (Sait):</b>{" "}
          {data?.manager ? (
            <>
              kullanıcı adı <code className="rounded bg-background px-1.5 py-0.5 font-bold">{data.manager.username}</code>,
              şifre <code className="rounded bg-background px-1.5 py-0.5 font-bold">{data.manager.password}</code>
            </>
          ) : data ? (
            "özel şifre tanımlı, burada gösterilmez."
          ) : (
            "…"
          )}
        </li>
        <li>
          <b>Ödeme:</b> yalnızca kapıda nakit/kart seçimi; online ödeme alınmaz.
        </li>
      </ul>
    </div>
  );
}

export function SiteFooter() {
  const { settings } = useStorefront();
  const instagram = isValidHttpsUrl(settings.instagramUrl) ? settings.instagramUrl : null;
  return (
    <footer className="mt-12 border-t bg-muted/50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <Logo />
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            {settings.address ? (
              <li className="flex gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" /> {settings.address}
              </li>
            ) : null}
            {settings.phone ? (
              <li className="flex gap-2">
                <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
                <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className="hover:text-foreground">
                  {settings.phone}
                </a>
              </li>
            ) : null}
            {settings.workingHours ? (
              <li className="flex gap-2">
                <Clock className="mt-0.5 size-4 shrink-0 text-primary" /> {settings.workingHours}
              </li>
            ) : null}
            {instagram ? (
              <li className="flex gap-2">
                <Instagram className="mt-0.5 size-4 shrink-0 text-primary" />
                <a href={instagram} target="_blank" rel="noopener noreferrer" className="font-bold text-foreground hover:text-primary">
                  Instagram'da takip et
                </a>
              </li>
            ) : null}
          </ul>
        </div>
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Smartphone className="size-4 text-primary" /> Telefona kur
          </h2>
          <p className="mt-1 mb-3 text-xs text-muted-foreground">
            QR kodu okutun, siteyi ana ekranınıza ekleyin. Mağaza uygulaması değildir.{" "}
            <Link to="/yukle" className="font-bold text-primary hover:underline">
              Kurulum adımları
            </Link>
          </p>
          <QrInstall savedSiteUrl={settings.siteUrl} />
        </div>
        <div className="space-y-3">
          <DemoAccessNote />
          <p className="text-xs text-muted-foreground">
            <DemoBadge /> Bu site işletme sahibinin incelemesi için hazırlanmış bir demodur. Siparişler gerçek olarak
            işleme alınmaz.
          </p>
        </div>
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <Link to="/yonetim" className="inline-flex items-center gap-1.5 font-bold hover:text-foreground">
            <Lock className="size-3.5" /> Yönetici girişi
          </Link>
          <p data-testid="app-version">
            <span className="font-bold text-foreground">
              {settings.storeName} • Sürüm {settings.appVersion}
            </span>
            {settings.releaseNote ? <span> — {settings.releaseNote}</span> : null}
          </p>
        </div>
      </div>
    </footer>
  );
}