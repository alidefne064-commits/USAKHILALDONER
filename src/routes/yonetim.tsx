import { createFileRoute } from "@tanstack/react-router";

import { ComingSoon } from "@/components/site/ComingSoon";
import { storefrontQuery } from "@/hooks/use-store";

export const Route = createFileRoute("/yonetim")({
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  head: () => ({
    meta: [
      { title: "Yönetici paneli — Hilal Döner" },
      { name: "description", content: "Hilal Döner Uşak: Yönetici paneli." },
      { property: "og:title", content: "Yönetici paneli — Hilal Döner" },
      { property: "og:description", content: "Hilal Döner Uşak: Yönetici paneli." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: () => <p className="p-8 text-center">Sayfa yüklenemedi.</p>,
  notFoundComponent: () => <p className="p-8 text-center">Sayfa bulunamadı.</p>,
  component: () => <ComingSoon title="Yönetici paneli" />,
});