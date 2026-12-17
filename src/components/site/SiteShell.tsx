import { Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import type { ReactNode } from "react";

import { useCart, useStorefront } from "@/hooks/use-store";
import { formatTL } from "@/lib/format";
import { cn } from "@/lib/utils";

import { SiteFooter } from "./SiteFooter";
import { SiteHeader, type HeaderSearch } from "./SiteHeader";

export function SiteShell({
  children,
  search,
  cartBar = false,
}: {
  children: ReactNode;
  search?: HeaderSearch;
  cartBar?: boolean;
}) {
  const { products } = useStorefront();
  const { cart, count } = useCart();
  const subtotal = products.reduce((sum, p) => sum + p.price * (cart[p.id] ?? 0), 0);
  const showBar = cartBar && count > 0;
  return (
    <div className={cn("flex min-h-screen flex-col", showBar && "pb-20 md:pb-0")}>
      {search ? <SiteHeader search={search} /> : <SiteHeader />}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5">{children}</main>
      <SiteFooter />
      {showBar ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background p-3 md:hidden">
          <Link
            to="/sepet"
            className="flex h-12 items-center justify-between rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground shadow-lg"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="size-5" /> Sepeti görüntüle ({count})
            </span>
            <span className="tabular-nums">{formatTL(subtotal)}</span>
          </Link>
        </div>
      ) : null}
    </div>
  );
}