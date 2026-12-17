import { Heart, Plus, UtensilsCrossed } from "lucide-react";

import { useCart, useFavorites } from "@/hooks/use-store";
import { formatTL } from "@/lib/format";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

import { QuantityStepper } from "./bits";

export function ProductImage({ product, className }: { product: Pick<Product, "imageUrl" | "name">; className?: string }) {
  if (!product.imageUrl) {
    return (
      <div className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}>
        <UtensilsCrossed className="size-6" />
      </div>
    );
  }
  return (
    <img
      src={product.imageUrl}
      alt={product.name}
      loading="lazy"
      width={640}
      height={640}
      className={cn("bg-muted object-cover", className)}
    />
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { cart, add, setQuantity } = useCart();
  const { favorites, toggle } = useFavorites();
  const quantity = cart[product.id] ?? 0;
  const isFavorite = favorites.includes(product.id);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-card">
      <div className="relative">
        <ProductImage
          product={product}
          className={cn("aspect-[4/3] w-full", !product.isAvailable && "opacity-50 grayscale")}
        />
        {product.isPopular && product.isAvailable ? (
          <span className="absolute top-2 left-2 rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
            Popüler
          </span>
        ) : null}
        {!product.isAvailable ? (
          <span className="absolute top-2 left-2 rounded-full bg-foreground px-2 py-0.5 text-[11px] font-bold text-background">
            Tükendi
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => void toggle(product.id)}
          aria-label={isFavorite ? `${product.name} favorilerden çıkar` : `${product.name} favorilere ekle`}
          aria-pressed={isFavorite}
          className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-background/95 shadow-sm transition-transform hover:scale-110"
        >
          <Heart className={cn("size-4", isFavorite ? "fill-primary text-primary" : "text-foreground")} />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="text-sm leading-snug font-bold sm:text-[15px]">{product.name}</h3>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{product.description}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="text-[15px] font-extrabold tabular-nums">{formatTL(product.price)}</span>
          {!product.isAvailable ? null : quantity > 0 ? (
            <QuantityStepper
              size="sm"
              quantity={quantity}
              label={product.name}
              onChange={(q) => setQuantity(product.id, q)}
            />
          ) : (
            <button
              type="button"
              onClick={() => add(product.id)}
              aria-label={`${product.name} sepete ekle`}
              className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-transform hover:scale-105 active:scale-95"
            >
              <Plus className="size-4.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}