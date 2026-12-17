// Sunucu tarafı veri erişimi. Yalnızca store.functions.ts tarafından kullanılır.
// Başka bir altyapıya (Cloudflare D1, kendi Supabase projeniz vb.) geçerken değişecek tek dosya budur.
import { supabase as publicDb } from "@/integrations/supabase/client";
import { supabaseAdmin as db } from "@/integrations/supabase/client.server";
import type { Database, Json } from "@/integrations/supabase/types";

import { normalizePhone, formatTL } from "./format";
import { canTransition, customerCanCancel, statusLabel } from "./order-status";
import { computeTotals } from "./pricing";
import type {
  Address,
  AppNotification,
  Category,
  Customer,
  DemoInfo,
  Fulfillment,
  ManagerDashboard,
  Order,
  OrderItem,
  OrderStatus,
  Payment,
  Product,
  Result,
  StatusEvent,
  StoreSettings,
  Storefront,
} from "./types";

type Rows = Database["public"]["Tables"];

export class AppError extends Error {}

export async function run<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof AppError) return { ok: false, error: e.message };
    console.error("[store]", e);
    return { ok: false, error: "Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin." };
  }
}

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  if (res.data === null) throw new Error("Kayıt bulunamadı");
  return res.data;
}

// ---------- eşleyiciler ----------
const mapSettings = (r: Rows["store_settings"]["Row"]): StoreSettings => ({
  storeName: r.store_name,
  phone: r.phone,
  address: r.address,
  deliveryArea: r.delivery_area,
  workingHours: r.working_hours,
  instagramUrl: r.instagram_url,
  siteUrl: r.site_url,
  appVersion: r.app_version,
  releaseNote: r.release_note,
  isOpen: r.is_open,
  deliveryFee: Number(r.delivery_fee),
  minOrder: Number(r.min_order),
  freeDeliveryOver: Number(r.free_delivery_over),
});

const mapCategory = (r: Rows["categories"]["Row"]): Category => ({
  id: r.id,
  name: r.name,
  sortOrder: r.sort_order,
  isActive: r.is_active,
});

const mapProduct = (r: Rows["products"]["Row"]): Product => ({
  id: r.id,
  categoryId: r.category_id,
  name: r.name,
  description: r.description,
  price: Number(r.price),
  imageUrl: r.image_url,
  isAvailable: r.is_available,
  isPopular: r.is_popular,
  sortOrder: r.sort_order,
});

const mapCustomer = (r: Rows["customers"]["Row"]): Customer => ({
  id: r.id,
  phone: r.phone,
  name: r.name,
  addresses: (Array.isArray(r.addresses) ? r.addresses : []) as unknown as Address[],
  favorites: (Array.isArray(r.favorites) ? r.favorites : []) as unknown as string[],
});

interface StoredItem {
  product_id: string;
  name: string;
  price: number;
  quantity: number;
}

const mapOrder = (r: Rows["orders"]["Row"]): Order => ({
  id: r.id,
  orderNo: r.order_no,
  customerName: r.customer_name,
  customerPhone: r.customer_phone,
  items: ((Array.isArray(r.items) ? r.items : []) as unknown as StoredItem[]).map(
    (i): OrderItem => ({
      productId: i.product_id,
      name: i.name,
      price: Number(i.price),
      quantity: Number(i.quantity),
    }),
  ),
  subtotal: Number(r.subtotal),
  deliveryFee: Number(r.delivery_fee),
  total: Number(r.total),
  fulfillment: r.fulfillment as Fulfillment,
  payment: r.payment as Payment,
  address: r.address,
  note: r.note,
  status: r.status as OrderStatus,
  statusHistory: (Array.isArray(r.status_history) ? r.status_history : []) as unknown as StatusEvent[],
  isDemo: r.is_demo,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const mapNotification = (r: Rows["notifications"]["Row"]): AppNotification => ({
  id: r.id,
  orderId: r.order_id,
  title: r.title,
  body: r.body,
  isRead: r.is_read,
  createdAt: r.created_at,
});

const json = (v: unknown) => v as Json & {};

// ---------- oturumlar ----------
const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

async function hashToken(token: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return hex(new Uint8Array(buf));
}

async function createSession(
  role: "manager" | "customer",
  customerId: string | null,
  hours: number,
): Promise<string> {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const res = await db.from("sessions").insert({
    token_hash: await hashToken(token),
    role,
    customer_id: customerId,
    expires_at: new Date(Date.now() + hours * 3600_000).toISOString(),
  });
  if (res.error) throw new Error(res.error.message);
  return token;
}

async function findSession(token: string, role: "manager" | "customer") {
  const res = await db
    .from("sessions")
    .select("*")
    .eq("token_hash", await hashToken(token))
    .eq("role", role)
    .maybeSingle();
  if (res.error) throw new Error(res.error.message);
  if (!res.data || new Date(res.data.expires_at).getTime() < Date.now()) return null;
  return res.data;
}

async function requireManager(token: string): Promise<void> {
  if (!(await findSession(token, "manager"))) {
    throw new AppError("Yönetici oturumu sona erdi. Lütfen tekrar giriş yapın.");
  }
}

async function findCustomer(token: string): Promise<Customer | null> {
  const s = await findSession(token, "customer");
  if (!s?.customer_id) return null;
  const res = await db.from("customers").select("*").eq("id", s.customer_id).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data ? mapCustomer(res.data) : null;
}

async function requireCustomer(token: string): Promise<Customer> {
  const c = await findCustomer(token);
  if (!c) throw new AppError("Oturumunuz sona erdi. Lütfen tekrar giriş yapın.");
  return c;
}

export async function logout(token: string): Promise<true> {
  await db.from("sessions").delete().eq("token_hash", await hashToken(token));
  return true;
}

// ---------- demo bilgileri ----------
const DEMO_OTP = "1234";
const DEMO_CUSTOMER_PHONE = "05550000000";

function managerCredentials() {
  const username = process.env["MANAGER_USERNAME"];
  const password = process.env["MANAGER_PASSWORD"];
  if (username && password) return { username, password, isDemo: false };
  return { username: "sait", password: "hilal2026", isDemo: true };
}

export async function getDemoInfo(): Promise<DemoInfo> {
  const c = managerCredentials();
  return {
    otpCode: DEMO_OTP,
    manager: c.isDemo ? { username: c.username, password: c.password } : null,
  };
}

// ---------- vitrin ----------
async function readSettings(): Promise<StoreSettings> {
  return mapSettings(must(await publicDb.from("store_settings").select("*").eq("id", 1).single()));
}

export async function getStorefront(): Promise<Storefront> {
  const [settings, cats, prods] = await Promise.all([
    readSettings(),
    publicDb.from("categories").select("*").order("sort_order").order("id"),
    publicDb.from("products").select("*").order("sort_order").order("id"),
  ]);
  return {
    settings,
    categories: must(cats).map(mapCategory),
    products: must(prods).map(mapProduct),
  };
}

// ---------- müşteri ----------
export async function customerLogin(input: {
  phone: string;
  code: string;
  name: string;
}): Promise<{ token: string; customer: Customer }> {
  const phone = normalizePhone(input.phone);
  if (!phone) throw new AppError("Geçerli bir cep telefonu numarası girin (05XX XXX XX XX).");
  if (input.code !== DEMO_OTP) throw new AppError("Doğrulama kodu hatalı.");
  const existing = await db.from("customers").select("*").eq("phone", phone).maybeSingle();
  if (existing.error) throw new Error(existing.error.message);
  let row = existing.data;
  if (!row) {
    row = must(
      await db.from("customers").insert({ phone, name: input.name.trim() }).select("*").single(),
    );
  } else if (!row.name && input.name.trim()) {
    row = must(
      await db
        .from("customers")
        .update({ name: input.name.trim() })
        .eq("id", row.id)
        .select("*")
        .single(),
    );
  }
  const token = await createSession("customer", row.id, 24 * 30);
  return { token, customer: mapCustomer(row) };
}

export const getCustomer = (token: string) => findCustomer(token);

export async function updateCustomer(
  token: string,
  patch: { name?: string | undefined; addresses?: Address[] | undefined; favorites?: string[] | undefined },
): Promise<Customer> {
  const c = await requireCustomer(token);
  const update: Rows["customers"]["Update"] = {};
  if (patch.name !== undefined) update.name = patch.name.trim();
  if (patch.addresses !== undefined) update.addresses = json(patch.addresses);
  if (patch.favorites !== undefined) update.favorites = json(patch.favorites);
  return mapCustomer(
    must(await db.from("customers").update(update).eq("id", c.id).select("*").single()),
  );
}

async function notify(n: Rows["notifications"]["Insert"]): Promise<void> {
  const res = await db.from("notifications").insert(n);
  if (res.error) throw new Error(res.error.message);
}

const fulfillmentText = (f: Fulfillment) => (f === "pickup" ? "Gel-al" : "Adrese teslim");

async function insertOrder(o: {
  customer: Customer;
  lines: { productId: string; quantity: number }[];
  fulfillment: Fulfillment;
  payment: Payment;
  address: string;
  note: string;
  isDemo: boolean;
  enforceRules: boolean;
}): Promise<Order> {
  const settings = await readSettings();
  if (o.enforceRules && !settings.isOpen) {
    throw new AppError("Mağaza şu anda sipariş almıyor. Lütfen daha sonra tekrar deneyin.");
  }
  if (o.lines.length === 0) throw new AppError("Sepetiniz boş.");
  const ids = o.lines.map((l) => l.productId);
  const products = must(await publicDb.from("products").select("*").in("id", ids)).map(mapProduct);
  const items: OrderItem[] = o.lines.map((l) => {
    const p = products.find((x) => x.id === l.productId);
    if (!p) throw new AppError("Sepetinizdeki bir ürün artık menüde yok. Sepeti güncelleyin.");
    if (!p.isAvailable) throw new AppError(`"${p.name}" şu anda tükendi. Sepetten çıkarın.`);
    return { productId: p.id, name: p.name, price: p.price, quantity: l.quantity };
  });
  const totals = computeTotals(items, o.fulfillment, settings);
  if (o.enforceRules && totals.missingForMinimum > 0) {
    throw new AppError(
      `Adrese teslimde minimum sepet tutarı ${formatTL(settings.minOrder)}. ${formatTL(totals.missingForMinimum)} daha ekleyin.`,
    );
  }
  if (o.fulfillment === "delivery" && o.address.trim().length < 10) {
    throw new AppError("Lütfen açık teslimat adresinizi girin.");
  }
  const now = new Date().toISOString();
  const row = must(
    await db
      .from("orders")
      .insert({
        customer_id: o.customer.id,
        customer_name: o.customer.name,
        customer_phone: o.customer.phone,
        items: json(
          items.map((i) => ({
            product_id: i.productId,
            name: i.name,
            price: i.price,
            quantity: i.quantity,
          })),
        ),
        subtotal: totals.subtotal,
        delivery_fee: totals.deliveryFee,
        total: totals.total,
        fulfillment: o.fulfillment,
        payment: o.payment,
        address: o.fulfillment === "delivery" ? o.address.trim() : "",
        note: o.note.trim(),
        status: "received",
        status_history: json([{ status: "received", at: now }]),
        is_demo: o.isDemo,
      })
      .select("*")
      .single(),
  );
  const order = mapOrder(row);
  await notify({
    audience: "manager",
    order_id: order.id,
    title: `${o.isDemo ? "Demo sipariş" : "Yeni sipariş"} #${order.orderNo}`,
    body: `${order.customerName} • ${order.items.length} ürün çeşidi • ${formatTL(order.total)} • ${fulfillmentText(order.fulfillment)}`,
  });
  return order;
}

export async function placeOrder(input: {
  token: string;
  name: string;
  items: { productId: string; quantity: number }[];
  fulfillment: Fulfillment;
  payment: Payment;
  address: string;
  note: string;
}): Promise<Order> {
  let customer = await requireCustomer(input.token);
  const name = input.name.trim();
  if (name.length < 2) throw new AppError("Lütfen adınızı ve soyadınızı girin.");
  if (name !== customer.name) customer = await updateCustomer(input.token, { name });
  return insertOrder({
    customer,
    lines: input.items,
    fulfillment: input.fulfillment,
    payment: input.payment,
    address: input.address,
    note: input.note,
    isDemo: false,
    enforceRules: true,
  });
}

export async function listMyOrders(token: string): Promise<Order[]> {
  const c = await requireCustomer(token);
  return must(
    await db
      .from("orders")
      .select("*")
      .eq("customer_id", c.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ).map(mapOrder);
}

export async function getMyOrder(token: string, orderId: string): Promise<Order | null> {
  const c = await requireCustomer(token);
  const res = await db
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .eq("customer_id", c.id)
    .maybeSingle();
  if (res.error) throw new Error(res.error.message);
  return res.data ? mapOrder(res.data) : null;
}

async function applyStatus(row: Rows["orders"]["Row"], status: OrderStatus): Promise<Order> {
  const history = [
    ...((Array.isArray(row.status_history) ? row.status_history : []) as unknown as StatusEvent[]),
    { status, at: new Date().toISOString() },
  ];
  return mapOrder(
    must(
      await db
        .from("orders")
        .update({ status, status_history: json(history), updated_at: new Date().toISOString() })
        .eq("id", row.id)
        .select("*")
        .single(),
    ),
  );
}

export async function cancelMyOrder(token: string, orderId: string): Promise<Order> {
  const c = await requireCustomer(token);
  const res = await db
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .eq("customer_id", c.id)
    .maybeSingle();
  if (res.error) throw new Error(res.error.message);
  if (!res.data) throw new AppError("Sipariş bulunamadı.");
  if (!customerCanCancel(res.data.status as OrderStatus)) {
    throw new AppError("Onaylanan sipariş uygulamadan iptal edilemez. Lütfen bizi arayın.");
  }
  const order = await applyStatus(res.data, "cancelled");
  await notify({
    audience: "manager",
    order_id: order.id,
    title: `Sipariş #${order.orderNo} müşteri tarafından iptal edildi`,
    body: `${order.customerName} • ${formatTL(order.total)}`,
  });
  return order;
}

export async function listMyNotifications(token: string): Promise<AppNotification[]> {
  const c = await requireCustomer(token);
  return must(
    await db
      .from("notifications")
      .select("*")
      .eq("audience", "customer")
      .eq("customer_id", c.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ).map(mapNotification);
}

export async function markMyNotificationsRead(token: string): Promise<true> {
  const c = await requireCustomer(token);
  const res = await db
    .from("notifications")
    .update({ is_read: true })
    .eq("audience", "customer")
    .eq("customer_id", c.id)
    .eq("is_read", false);
  if (res.error) throw new Error(res.error.message);
  return true;
}

// ---------- yönetici ----------
export async function managerLogin(username: string, password: string): Promise<{ token: string }> {
  const c = managerCredentials();
  if (username.trim().toLowerCase() !== c.username.toLowerCase() || password !== c.password) {
    throw new AppError("Kullanıcı adı veya şifre hatalı.");
  }
  return { token: await createSession("manager", null, 12) };
}

export async function managerCheck(token: string): Promise<boolean> {
  return (await findSession(token, "manager")) !== null;
}

export async function managerDashboard(token: string): Promise<ManagerDashboard> {
  await requireManager(token);
  const [orders, notifications, unread] = await Promise.all([
    db.from("orders").select("*").order("created_at", { ascending: false }).limit(100),
    db
      .from("notifications")
      .select("*")
      .eq("audience", "manager")
      .order("created_at", { ascending: false })
      .limit(100),
    db
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("audience", "manager")
      .eq("is_read", false),
  ]);
  if (unread.error) throw new Error(unread.error.message);
  return {
    orders: must(orders).map(mapOrder),
    notifications: must(notifications).map(mapNotification),
    unreadCount: unread.count ?? 0,
  };
}

export async function setOrderStatus(
  token: string,
  orderId: string,
  status: OrderStatus,
): Promise<Order> {
  await requireManager(token);
  const res = await db.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (res.error) throw new Error(res.error.message);
  if (!res.data) throw new AppError("Sipariş bulunamadı.");
  if (!canTransition(res.data.status as OrderStatus, status)) {
    throw new AppError("Bu sipariş için bu durum değişikliği yapılamaz.");
  }
  const order = await applyStatus(res.data, status);
  if (res.data.customer_id) {
    await notify({
      audience: "customer",
      customer_id: res.data.customer_id,
      order_id: order.id,
      title: `Sipariş #${order.orderNo}: ${statusLabel(status, order.fulfillment)}`,
      body:
        status === "cancelled"
          ? "Siparişiniz işletme tarafından iptal edildi."
          : "Sipariş durumunuz güncellendi.",
    });
  }
  return order;
}

export async function markManagerNotifications(
  token: string,
  ids: string[] | null,
  read: boolean,
): Promise<true> {
  await requireManager(token);
  let q = db.from("notifications").update({ is_read: read }).eq("audience", "manager");
  if (ids) q = q.in("id", ids);
  const res = await q;
  if (res.error) throw new Error(res.error.message);
  return true;
}

export async function createDemoOrder(token: string): Promise<Order> {
  await requireManager(token);
  const existing = await db
    .from("customers")
    .select("*")
    .eq("phone", DEMO_CUSTOMER_PHONE)
    .maybeSingle();
  if (existing.error) throw new Error(existing.error.message);
  const customerRow =
    existing.data ??
    must(
      await db
        .from("customers")
        .insert({ phone: DEMO_CUSTOMER_PHONE, name: "Ayşe Yılmaz (Demo)" })
        .select("*")
        .single(),
    );
  const available = must(
    await publicDb.from("products").select("id").eq("is_available", true).limit(200),
  );
  if (available.length === 0) throw new AppError("Demo sipariş için satışta ürün yok.");
  const picked = [...available].sort(() => Math.random() - 0.5).slice(0, 2);
  return insertOrder({
    customer: mapCustomer(customerRow),
    lines: picked.map((p, i) => ({ productId: p.id, quantity: i === 0 ? 2 : 1 })),
    fulfillment: "delivery",
    payment: Math.random() > 0.5 ? "cash" : "card",
    address: "Kemalöz Mah. 3. Sokak No: 8 Daire: 4, Merkez / Uşak",
    note: "Bu bir demo sipariştir.",
    isDemo: true,
    enforceRules: false,
  });
}

export async function saveProduct(
  token: string,
  p: Omit<Product, "id"> & { id?: string | undefined },
): Promise<Product> {
  await requireManager(token);
  const values = {
    category_id: p.categoryId,
    name: p.name.trim(),
    description: p.description.trim(),
    price: p.price,
    image_url: p.imageUrl.trim(),
    is_available: p.isAvailable,
    is_popular: p.isPopular,
    sort_order: p.sortOrder,
  };
  const res = p.id
    ? await db.from("products").update(values).eq("id", p.id).select("*").single()
    : await db.from("products").insert(values).select("*").single();
  return mapProduct(must(res));
}

export async function deleteProduct(token: string, id: string): Promise<true> {
  await requireManager(token);
  const res = await db.from("products").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
  return true;
}

export async function saveCategory(
  token: string,
  c: Omit<Category, "id"> & { id?: string | undefined },
): Promise<Category> {
  await requireManager(token);
  const values = { name: c.name.trim(), sort_order: c.sortOrder, is_active: c.isActive };
  const res = c.id
    ? await db.from("categories").update(values).eq("id", c.id).select("*").single()
    : await db.from("categories").insert(values).select("*").single();
  return mapCategory(must(res));
}

export async function deleteCategory(token: string, id: string): Promise<true> {
  await requireManager(token);
  const used = await db
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);
  if (used.error) throw new Error(used.error.message);
  if ((used.count ?? 0) > 0) {
    throw new AppError("Bu kategoride ürün var. Önce ürünleri silin veya başka kategoriye taşıyın.");
  }
  const res = await db.from("categories").delete().eq("id", id);
  if (res.error) throw new Error(res.error.message);
  return true;
}

export async function saveSettings(token: string, s: StoreSettings): Promise<StoreSettings> {
  await requireManager(token);
  return mapSettings(
    must(
      await db
        .from("store_settings")
        .update({
          store_name: s.storeName.trim(),
          phone: s.phone.trim(),
          address: s.address.trim(),
          delivery_area: s.deliveryArea.trim(),
          working_hours: s.workingHours.trim(),
          instagram_url: s.instagramUrl.trim(),
          site_url: s.siteUrl.trim(),
          app_version: s.appVersion.trim(),
          release_note: s.releaseNote.trim(),
          is_open: s.isOpen,
          delivery_fee: s.deliveryFee,
          min_order: s.minOrder,
          free_delivery_over: s.freeDeliveryOver,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1)
        .select("*")
        .single(),
    ),
  );
}