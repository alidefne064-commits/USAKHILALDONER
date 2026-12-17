import { createFileRoute } from "@tanstack/react-router";

import { ComingSoon } from "@/components/site/ComingSoon";
import { storefrontQuery } from "@/hooks/use-store";

export const Route = createFileRoute("/giris")({
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  head: () => ({
    meta: [
      { title: "Müşteri girişi — Hilal Döner" },
      { name: "description", content: "Hilal Döner Uşak: Müşteri girişi." },
      { property: "og:title", content: "Müşteri girişi — Hilal Döner" },
      { property: "og:description", content: "Hilal Döner Uşak: Müşteri girişi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: () => <p className="p-8 text-center">Sayfa yüklenemedi.</p>,
  notFoundComponent: () => <p className="p-8 text-center">Sayfa bulunamadı.</p>,
  component: () => <ComingSoon title="Müşteri girişi" />,
});