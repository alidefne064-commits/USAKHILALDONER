// Uygulamanın alan (domain) tipleri. Arayüz yalnızca bu tipleri ve src/lib/api.ts dosyasını bilir.
export type OrderStatus =
  | "received"
  | "confirmed"
  | "preparing"
  | "on_the_way"
  | "completed"
  | "cancelled";
export type Fulfillment = "delivery" | "pickup";
export type Payment = "cash" | "card";

export interface StoreSettings {
  storeName: string;
  phone: string;
  address: string;
  deliveryArea: string;
  workingHours: string;
  instagramUrl: string;
  siteUrl: string;
  appVersion: string;
  releaseNote: string;
  isOpen: boolean;
  deliveryFee: number;
  minOrder: number;
  freeDeliveryOver: number;
}

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  isPopular: boolean;
  sortOrder: number;
}

export interface Address {
  id: string;
  title: string;
  detail: string;
}

export interface Customer {
  id: string;
  phone: string;
  name: string;
  addresses: Address[];
  favorites: string[];
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface StatusEvent {
  status: OrderStatus;
  at: string;
}

export interface Order {
  id: string;
  orderNo: number;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  fulfillment: Fulfillment;
  payment: Payment;
  address: string;
  note: string;
  status: OrderStatus;
  statusHistory: StatusEvent[];
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  orderId: string | null;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface Storefront {
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
}

export interface ManagerDashboard {
  orders: Order[];
  notifications: AppNotification[];
  unreadCount: number;
}

export interface DemoInfo {
  otpCode: string;
  manager: { username: string; password: string } | null;
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };