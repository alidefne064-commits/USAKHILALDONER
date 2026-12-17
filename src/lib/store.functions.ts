import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import * as S from "./store.server";

const token = z.string().min(20).max(200);
const id = z.string().uuid();
const withToken = z.object({ token });
const text = (max: number) => z.string().max(max);

const addressSchema = z.object({
  id: z.string().min(1).max(60),
  title: z.string().min(1).max(40),
  detail: z.string().min(10).max(300),
});

const optionalUrl = z
  .string()
  .max(300)
  .refine((v) => v.trim() === "" || /^https:\/\/\S+$/.test(v.trim()), "https adresi gerekli");

export const getStorefrontFn = createServerFn({ method: "GET" }).handler(() =>
  S.run(() => S.getStorefront()),
);

export const getDemoInfoFn = createServerFn({ method: "GET" }).handler(() =>
  S.run(() => S.getDemoInfo()),
);

export const customerLoginFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ phone: text(30), code: text(10), name: text(80) }).parse(d),
  )
  .handler(({ data }) => S.run(() => S.customerLogin(data)));

export const getCustomerFn = createServerFn({ method: "POST" })
  .inputValidator((d) => withToken.parse(d))
  .handler(({ data }) => S.run(() => S.getCustomer(data.token)));

export const updateCustomerFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        token,
        name: z.string().min(2).max(80).optional(),
        addresses: z.array(addressSchema).max(10).optional(),
        favorites: z.array(id).max(200).optional(),
      })
      .parse(d),
  )
  .handler(({ data }) =>
    S.run(() =>
      S.updateCustomer(data.token, {
        name: data.name,
        addresses: data.addresses,
        favorites: data.favorites,
      }),
    ),
  );

export const placeOrderFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        token,
        name: text(80),
        items: z
          .array(z.object({ productId: id, quantity: z.number().int().min(1).max(50) }))
          .min(1)
          .max(60),
        fulfillment: z.enum(["delivery", "pickup"]),
        payment: z.enum(["cash", "card"]),
        address: text(300),
        note: text(300),
      })
      .parse(d),
  )
  .handler(({ data }) => S.run(() => S.placeOrder(data)));

export const listMyOrdersFn = createServerFn({ method: "POST" })
  .inputValidator((d) => withToken.parse(d))
  .handler(({ data }) => S.run(() => S.listMyOrders(data.token)));

const orderRef = z.object({ token, orderId: id });

export const getMyOrderFn = createServerFn({ method: "POST" })
  .inputValidator((d) => orderRef.parse(d))
  .handler(({ data }) => S.run(() => S.getMyOrder(data.token, data.orderId)));

export const cancelMyOrderFn = createServerFn({ method: "POST" })
  .inputValidator((d) => orderRef.parse(d))
  .handler(({ data }) => S.run(() => S.cancelMyOrder(data.token, data.orderId)));

export const listMyNotificationsFn = createServerFn({ method: "POST" })
  .inputValidator((d) => withToken.parse(d))
  .handler(({ data }) => S.run(() => S.listMyNotifications(data.token)));

export const markMyNotificationsReadFn = createServerFn({ method: "POST" })
  .inputValidator((d) => withToken.parse(d))
  .handler(({ data }) => S.run(() => S.markMyNotificationsRead(data.token)));

export const logoutFn = createServerFn({ method: "POST" })
  .inputValidator((d) => withToken.parse(d))
  .handler(({ data }) => S.run(() => S.logout(data.token)));

export const managerLoginFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ username: text(60), password: text(100) }).parse(d))
  .handler(({ data }) => S.run(() => S.managerLogin(data.username, data.password)));

export const managerCheckFn = createServerFn({ method: "POST" })
  .inputValidator((d) => withToken.parse(d))
  .handler(({ data }) => S.run(() => S.managerCheck(data.token)));

export const managerDashboardFn = createServerFn({ method: "POST" })
  .inputValidator((d) => withToken.parse(d))
  .handler(({ data }) => S.run(() => S.managerDashboard(data.token)));

export const setOrderStatusFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        token,
        orderId: id,
        status: z.enum(["received", "confirmed", "preparing", "on_the_way", "completed", "cancelled"]),
      })
      .parse(d),
  )
  .handler(({ data }) => S.run(() => S.setOrderStatus(data.token, data.orderId, data.status)));

export const markManagerNotificationsFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ token, ids: z.array(id).max(200).nullable(), read: z.boolean() }).parse(d),
  )
  .handler(({ data }) =>
    S.run(() => S.markManagerNotifications(data.token, data.ids, data.read)),
  );

export const createDemoOrderFn = createServerFn({ method: "POST" })
  .inputValidator((d) => withToken.parse(d))
  .handler(({ data }) => S.run(() => S.createDemoOrder(data.token)));

export const saveProductFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        token,
        product: z.object({
          id: id.optional(),
          categoryId: id,
          name: z.string().trim().min(2).max(80),
          description: text(300),
          price: z.number().min(0).max(100000),
          imageUrl: text(500),
          isAvailable: z.boolean(),
          isPopular: z.boolean(),
          sortOrder: z.number().int().min(0).max(9999),
        }),
      })
      .parse(d),
  )
  .handler(({ data }) => S.run(() => S.saveProduct(data.token, data.product)));

export const deleteProductFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, id }).parse(d))
  .handler(({ data }) => S.run(() => S.deleteProduct(data.token, data.id)));

export const saveCategoryFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        token,
        category: z.object({
          id: id.optional(),
          name: z.string().trim().min(2).max(40),
          sortOrder: z.number().int().min(0).max(9999),
          isActive: z.boolean(),
        }),
      })
      .parse(d),
  )
  .handler(({ data }) => S.run(() => S.saveCategory(data.token, data.category)));

export const deleteCategoryFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, id }).parse(d))
  .handler(({ data }) => S.run(() => S.deleteCategory(data.token, data.id)));

export const saveSettingsFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        token,
        settings: z.object({
          storeName: z.string().trim().min(2).max(60),
          phone: text(40),
          address: text(200),
          deliveryArea: text(80),
          workingHours: text(80),
          instagramUrl: optionalUrl,
          siteUrl: optionalUrl,
          appVersion: z.string().trim().min(1).max(20),
          releaseNote: text(400),
          isOpen: z.boolean(),
          deliveryFee: z.number().min(0).max(10000),
          minOrder: z.number().min(0).max(100000),
          freeDeliveryOver: z.number().min(0).max(100000),
        }),
      })
      .parse(d),
  )
  .handler(({ data }) => S.run(() => S.saveSettings(data.token, data.settings)));