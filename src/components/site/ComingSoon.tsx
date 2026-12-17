import { Link } from "@tanstack/react-router";
import { Hammer } from "lucide-react";

import { EmptyState } from "./bits";
import { SiteShell } from "./SiteShell";

export function ComingSoon({ title }: { title: string }) {
  return (
    <SiteShell>
      <EmptyState icon={Hammer} title={`${title} — hazırlanıyor`} text="Bu bölüm demo sürümünde henüz tamamlanmadı.">
        <Link to="/" className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground">
          Menüye dön
        </Link>
      </EmptyState>
    </SiteShell>
  );
}