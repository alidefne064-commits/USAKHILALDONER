import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { Bike, Clock, Heart, SearchX, Wallet } from "lucide-react";

import { EmptyState } from "@/components/site/bits";
import { ProductCard } from "@/components/site/ProductCard";
import { SiteShell } from "@/components/site/SiteShell";
import { storefrontQuery, useFavorites, useStorefront } from "@/hooks/use-store";
import { formatTL } from "@/lib/format";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { q?: string; kategori?: string } => ({
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {}),
    ...(typeof search["kategori"] === "string" && search["kategori"]
      ? { kategori: search["kategori"] }
      : {}),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  head: () => ({
    meta: [
      { title: "Hilal Döner Uşak — Online Döner Siparişi" },
      {
        name: "description",
        content: "Hilal Döner Uşak menüsü: et döner, tavuk döner, dürüm, İskender ve daha fazlası. Online sipariş verin.",
      },
      { property: "og:title", content: "Hilal Döner Uşak — Online Döner Siparişi" },
      { property: "og:description", content: "Et döner, dürüm, İskender. Uşak Merkez'e online sipariş." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ error }: ErrorComponentProps) => (
    <p className="p-8 text-center text-sm text-muted-foreground">Menü yüklenemedi: {error.message}</p>
  ),
  notFoundComponent: () => <p className="p-8 text-center">Sayfa bulunamadı.</p>,
  component: Storefront,
});

const lower = (s: string) => s.toLocaleLowerCase("tr-TR");

function Storefront() {
  const { settings, categories, products } = useStorefront();
  const { favorites } = useFavorites();
  const { q = "", kategori = "tumu" } = Route.useSearch();
  const navigate = Route.useNavigate();

  const active = categories.filter((c) => c.isActive);
  const activeIds = new Set(active.map((c) => c.id));
  const term = lower(q.trim());
  const visible = products.filter(
    (p) =>
      activeIds.has(p.categoryId) &&
      (!term || lower(p.name).includes(term) || lower(p.description).includes(term)),
  );
  const pills = [
    { id: "tumu", name: "Tümü" },
    { id: "populer", name: "Popüler" },
    { id: "favoriler", name: "Favoriler" },
    ...active.map((c) => ({ id: c.id, name: c.name })),
  ];
  const filtered: Product[] =
    kategori === "tumu"
      ? visible
      : kategori === "populer"
        ? visible.filter((p) => p.isPopular)
        : kategori === "favoriler"
          ? visible.filter((p) => favorites.includes(p.id))
          : visible.filter((p) => p.categoryId === kategori);
  const groups =
    kategori === "tumu"
      ? active
          .map((c) => ({ title: c.name, items: filtered.filter((p) => p.categoryId === c.id) }))
          .filter((g) => g.items.length > 0)
      : [{ title: pills.find((p) => p.id === kategori)?.name ?? "Menü", items: filtered }];

  return (
    <SiteShell
      cartBar
      search={{
        value: q,
        onChange: (value) =>
          void navigate({
            to: ".",
            replace: true,
            search: (prev) => ({ ...(prev.kategori ? { kategori: prev.kategori } : {}), ...(value ? { q: value } : {}) }),
          }),
      }}
    >
      <section className="relative overflow-hidden rounded-3xl border bg-card shadow-card">
        <img
          src="/menu/hero.jpg"
          alt="Döner dürüm, İskender, patates ve ayran"
          width={1600}
          height={900}
          fetchPriority="high"
          className="absolute inset-0 size-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-linear-to-r from-background via-background/85 to-transparent" />
        <div className="relative max-w-md px-5 py-8 sm:px-10 sm:py-14">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
              settings.isOpen ? "bg-success-soft text-success" : "bg-muted text-muted-foreground",
            )}
          >
            <span className={cn("size-1.5 rounded-full", settings.isOpen ? "bg-success" : "bg-muted-foreground")} />
            {settings.isOpen ? "Şu an açık" : "Şu an kapalı"}
          </span>
          <h1 className="mt-3 text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">
            Uşak'ın döneri <span className="text-primary">kapında</span>
          </h1>
          <p className="mt-2 text-sm text-foreground/75 sm:text-base">
            {settings.freeDeliveryOver > 0
              ? `${formatTL(settings.freeDeliveryOver)} ve üzeri siparişlerde teslimat ücretsiz.`
              : "Sıcacık döner, hızlı teslimat."}
          </p>
          <a
            href="#menu"
            className="mt-5 inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-sm transition-transform hover:scale-[1.02]"
          >
            Menüyü gör
          </a>
        </div>
      </section>

      <ul className="mt-4 grid grid-cols-3 gap-2 text-xs sm:text-sm">
        <li className="flex flex-col items-center gap-1 rounded-2xl border p-3 text-center sm:flex-row sm:text-left">
          <Clock className="size-5 shrink-0 text-primary" />
          <span className="font-semibold">{settings.workingHours || "Her gün açık"}</span>
        </li>
        <li className="flex flex-col items-center gap-1 rounded-2xl border p-3 text-center sm:flex-row sm:text-left">
          <Bike className="size-5 shrink-0 text-primary" />
          <span className="font-semibold">Teslimat {formatTL(settings.deliveryFee)}</span>
        </li>
        <li className="flex flex-col items-center gap-1 rounded-2xl border p-3 text-center sm:flex-row sm:text-left">
          <Wallet className="size-5 shrink-0 text-primary" />
          <span className="font-semibold">Min. sepet {formatTL(settings.minOrder)}</span>
        </li>
      </ul>

      <nav
        id="menu"
        aria-label="Kategoriler"
        className="no-scrollbar sticky top-[150px] z-30 -mx-4 mt-5 flex scroll-mt-40 gap-2 overflow-x-auto bg-background px-4 py-2.5 md:top-16"
      >
        {pills.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={kategori === p.id}
            onClick={() =>
              void navigate({
                to: ".",
                replace: true,
                resetScroll: false,
                search: (prev) => ({ ...(prev.q ? { q: prev.q } : {}), ...(p.id === "tumu" ? {} : { kategori: p.id }) }),
              })
            }
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-bold transition-colors",
              kategori === p.id
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-background hover:border-primary hover:text-primary",
            )}
          >
            {p.id === "favoriler" ? <Heart className="size-3.5" /> : null}
            {p.name}
          </button>
        ))}
      </nav>

      {filtered.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={kategori === "favoriler" && !term ? Heart : SearchX}
            title={kategori === "favoriler" && !term ? "Henüz favoriniz yok" : "Ürün bulunamadı"}
            text={
              kategori === "favoriler" && !term
                ? "Beğendiğiniz ürünlerdeki kalbe dokunarak favorilerinize ekleyin."
                : "Aramanızı veya kategori seçiminizi değiştirmeyi deneyin."
            }
          />
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.title} className="mt-5">
            <h2 className="text-xl font-extrabold tracking-tight">{g.title}</h2>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {g.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        ))
      )}
    </SiteShell>
  );
}