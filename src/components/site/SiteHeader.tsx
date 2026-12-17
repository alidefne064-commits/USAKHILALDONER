import { Link, useNavigate } from "@tanstack/react-router";
import { MapPin, Search, ShoppingBag, User, X } from "lucide-react";
import { useState } from "react";

import { useCart, useCustomer, useStorefront } from "@/hooks/use-store";

import { Logo } from "./Logo";

export interface HeaderSearch {
  value: string;
  onChange: (value: string) => void;
}

export function SiteHeader({ search }: { search?: HeaderSearch }) {
  const { settings } = useStorefront();
  const { count } = useCart();
  const { customer } = useCustomer();
  const navigate = useNavigate();
  const [draft, setDraft] = useState("");
  const value = search ? search.value : draft;
  const setValue = search ? search.onChange : setDraft;

  const searchBox = (
    <form
      role="search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        if (!search) void navigate({ to: "/", search: draft.trim() ? { q: draft.trim() } : {} });
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Döner, dürüm, içecek ara…"
        aria-label="Menüde ara"
        className="h-11 w-full rounded-full border border-transparent bg-muted pr-10 pl-10 text-sm outline-hidden transition-colors placeholder:text-muted-foreground focus:border-primary focus:bg-background [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => setValue("")}
          aria-label="Aramayı temizle"
          className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-background"
        >
          <X className="size-4" />
        </button>
      ) : null}
    </form>
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex h-16 items-center gap-3">
          <Link to="/" aria-label="Hilal Döner ana sayfa" className="shrink-0">
            <Logo />
          </Link>
          <div className="hidden min-w-0 items-center gap-2 border-l pl-3 sm:flex">
            <MapPin className="size-4 shrink-0 text-primary" />
            <div className="min-w-0 leading-tight">
              <p className="text-[11px] text-muted-foreground">Teslimat bölgesi</p>
              <p className="truncate text-sm font-bold">{settings.deliveryArea || "Uşak"}</p>
            </div>
          </div>
          <div className="hidden flex-1 md:block md:px-2">{searchBox}</div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {customer ? (
              <Link
                to="/hesap"
                className="flex h-10 items-center gap-2 rounded-full border px-3 text-sm font-bold transition-colors hover:bg-muted"
              >
                <User className="size-4 text-primary" />
                <span className="max-w-24 truncate">{customer.name.split(" ")[0] || "Hesabım"}</span>
              </Link>
            ) : (
              <Link
                to="/giris"
                className="flex h-10 items-center gap-2 rounded-full border px-3 text-sm font-bold transition-colors hover:bg-muted"
              >
                <User className="size-4 text-primary" />
                Giriş yap
              </Link>
            )}
            <Link
              to="/sepet"
              aria-label={`Sepet, ${count} ürün`}
              className="relative flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105"
            >
              <ShoppingBag className="size-5" />
              {count > 0 ? (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-background bg-foreground px-1 text-[11px] font-bold text-background">
                  {count}
                </span>
              ) : null}
            </Link>
          </div>
        </div>
        <div className="flex items-center gap-2 pb-2 text-sm sm:hidden">
          <MapPin className="size-4 shrink-0 text-primary" />
          <span className="text-muted-foreground">Teslimat bölgesi:</span>
          <span className="truncate font-bold">{settings.deliveryArea || "Uşak"}</span>
        </div>
        <div className="pb-3 md:hidden">{searchBox}</div>
      </div>
    </header>
  );
}