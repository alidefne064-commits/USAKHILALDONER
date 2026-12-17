// VERİ KATMANI — arayüzün arka uçla konuştuğu tek yer.
// Bileşenler yalnızca bu dosyadaki `api` nesnesini kullanır. Arka ucu değiştirmek için
// (ör. Cloudflare Workers + D1) buradaki çağrıları yeni uç noktalara yönlendirmek yeterlidir.
import * as F from "./store.functions";
import type { Address, Category, Fulfillment, OrderStatus, Payment, Product, Result, StoreSettings } from "./types";

async function call<T>(p: Promise<Result<T>>): Promise<T> {
  let r: Result<T>;
  try {
    r = await p;
  } catch {
    throw new Error("Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.");
  }
  if (!r.ok) throw new Error(r.error);
  return r.data;
}

export const api = {
  getStorefront: () => call(F.getStorefrontFn()),
  getDemoInfo: () => call(F.getDemoInfoFn()),

  customerLogin: (data: { phone: string; code: string; name: string }) =>
    call(F.customerLoginFn({ data })),
  getCustomer: (token: string) => call(F.getCustomerFn({ data: { token } })),
  updateCustomer: (
    token: string,
    patch: { name?: string; addresses?: Address[]; favorites?: string[] },
  ) => call(F.updateCustomerFn({ data: { token, ...patch } })),
  placeOrder: (data: {
    token: string;
    name: string;
    items: { productId: string; quantity: number }[];
    fulfillment: Fulfillment;
    payment: Payment;
    address: string;
    note: string;
  }) => call(F.placeOrderFn({ data })),
  listMyOrders: (token: string) => call(F.listMyOrdersFn({ data: { token } })),
  getMyOrder: (token: string, orderId: string) =>
    call(F.getMyOrderFn({ data: { token, orderId } })),
  cancelMyOrder: (token: string, orderId: string) =>
    call(F.cancelMyOrderFn({ data: { token, orderId } })),
  listMyNotifications: (token: string) => call(F.listMyNotificationsFn({ data: { token } })),
  markMyNotificationsRead: (token: string) =>
    call(F.markMyNotificationsReadFn({ data: { token } })),
  logout: (token: string) => call(F.logoutFn({ data: { token } })),

  managerLogin: (username: string, password: string) =>
    call(F.managerLoginFn({ data: { username, password } })),
  managerCheck: (token: string) => call(F.managerCheckFn({ data: { token } })),
  managerDashboard: (token: string) => call(F.managerDashboardFn({ data: { token } })),
  setOrderStatus: (token: string, orderId: string, status: OrderStatus) =>
    call(F.setOrderStatusFn({ data: { token, orderId, status } })),
  markManagerNotifications: (token: string, ids: string[] | null, read: boolean) =>
    call(F.markManagerNotificationsFn({ data: { token, ids, read } })),
  createDemoOrder: (token: string) => call(F.createDemoOrderFn({ data: { token } })),
  saveProduct: (token: string, product: Omit<Product, "id"> & { id?: string }) =>
    call(F.saveProductFn({ data: { token, product } })),
  deleteProduct: (token: string, id: string) => call(F.deleteProductFn({ data: { token, id } })),
  saveCategory: (token: string, category: Omit<Category, "id"> & { id?: string }) =>
    call(F.saveCategoryFn({ data: { token, category } })),
  deleteCategory: (token: string, id: string) =>
    call(F.deleteCategoryFn({ data: { token, id } })),
  saveSettings: (token: string, settings: StoreSettings) =>
    call(F.saveSettingsFn({ data: { token, settings } })),
};