export type ProductMediaItem = {
  id?: number;
  type: "image" | "video";
  url: string;
};

export type AdminProduct = {
  id: number;
  name: string;
  slug: string;
  description: string;
  category: string;
  brand: string;
  material: string;
  price: number;
  comparePrice: number | null;
  stock: number;
  imageUrl: string;
  media?: ProductMediaItem[];
  badge: string | null;
  featured: boolean;
};

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type AdminOrder = {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  createdAt: string;
  user?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  items: Array<{
    id: number;
    productName: string;
    quantity: number;
    lineTotal: number;
  }>;
};

export type AdminCategory = {
  id: number;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DashboardStats = {
  productCount: number;
  userCount: number;
  lowStockCount: number;
  unitCount: number;
  orderCount: number;
  revenue: number;
  categoryRows: Array<{ category: string; count: number }>;
};

export type AdminUser = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: "customer" | "admin";
  status: "active" | "suspended";
  createdAt: string;
  orderCount: number;
};
