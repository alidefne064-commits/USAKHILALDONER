import { queryOptions, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { createLocalStore, useLocalStore } from "@/lib/local-store";
import type { Customer } from "@/lib/types";

export const customerTokenStore = createLocalStore<string | null>("hd.customer-token", null);
export const managerTokenStore = createLocalStore<string | null>("hd.manager-token", null);
export const cartStore = createLocalStore<Record<string, number>>("hd.cart", {});

export const storefrontQuery = queryOptions({
  queryKey: ["storefront"],
  queryFn: () => api.getStorefront(),
  staleTime: 30_000,
});

export const demoInfoQuery = queryOptions({
  queryKey: ["demo-info"],
  queryFn: () => api.getDemoInfo(),
  staleTime: 5 * 60_000,
});

export const useStorefront = () => useSuspenseQuery(storefrontQuery).data;

export const customerKey = (token: string | null) => ["customer", token] as const;

/** Giriş yapmış müşteri. `ready` false iken oturum henüz okunuyordur. */
export function useCustomer() {
  const token = useLocalStore(customerTokenStore);
  const query = useQuery({
    queryKey: customerKey(token),
    enabled: !!token,
    staleTime: 60_000,
    queryFn: async (): Promise<Customer | null> => {
      const c = await api.getCustomer(token ?? "");
      if (!c) customerTokenStore.set(null);
      return c;
    },
  });
  return {
    token: query.data ? token : null,
    customer: query.data ?? null,
    loading: !!token && query.isPending,
  };
}

export function useCart() {
  const cart = useLocalStore(cartStore);
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const setQuantity = useCallback((productId: string, quantity: number) => {
    const next = { ...cartStore.get() };
    if (quantity <= 0) delete next[productId];
    else next[productId] = Math.min(50, quantity);
    cartStore.set(next);
  }, []);
  const add = useCallback(
    (productId: string) => setQuantity(productId, (cartStore.get()[productId] ?? 0) + 1),
    [setQuantity],
  );
  const clear = useCallback(() => cartStore.set({}), []);
  return { cart, count, setQuantity, add, clear };
}

/** Favori ekleme/çıkarma; giriş yapılmamışsa kullanıcıyı bilgilendirir. */
export function useFavorites() {
  const { token, customer } = useCustomer();
  const qc = useQueryClient();
  const favorites = customer?.favorites ?? [];
  const toggle = useCallback(
    async (productId: string) => {
      if (!token || !customer) {
        toast.info("Favorilere eklemek için giriş yapın.");
        return;
      }
      const next = favorites.includes(productId)
        ? favorites.filter((f) => f !== productId)
        : [...favorites, productId];
      qc.setQueryData(customerKey(token), { ...customer, favorites: next });
      try {
        qc.setQueryData(customerKey(token), await api.updateCustomer(token, { favorites: next }));
      } catch (e) {
        qc.setQueryData(customerKey(token), customer);
        toast.error(e instanceof Error ? e.message : "Favori güncellenemedi.");
      }
    },
    [token, customer, favorites, qc],
  );
  return { favorites, toggle };
}