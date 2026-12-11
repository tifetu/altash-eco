import type { OrderStatus } from "./types";

const API_URL = import.meta.env.VITE_API_URL;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const request = async (path: string, options: RequestInit = {}) => {
  const response = await fetch(`${API_URL}/api/v1/admin${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json();
  if (!response.ok)
    throw new ApiError(data.message || "Request failed", response.status);
  return data;
};

export const adminApi = {
  dashboard: () => request("/dashboard"),
  categories: () => request("/categories?limit=100"),
  createCategory: (payload: Record<string, unknown>) =>
    request("/categories", { method: "POST", body: JSON.stringify(payload) }),
  updateCategory: (id: number, payload: Record<string, unknown>) =>
    request(`/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteCategory: (id: number) =>
    request(`/categories/${id}`, { method: "DELETE" }),
  products: () => request("/products"),
  createProduct: (payload: Record<string, unknown>) =>
    request("/products", { method: "POST", body: JSON.stringify(payload) }),
  updateProduct: (id: number, payload: Record<string, unknown>) =>
    request(`/products/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id: number) =>
    request(`/products/${id}`, { method: "DELETE" }),
  orders: () => request("/orders"),
  updateOrderStatus: (id: number, status: OrderStatus) =>
    request(`/orders/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  users: () => request("/users"),
  uploadMedia: async (file: File) => {
    const formData = new FormData();
    formData.append("media", file);
    const response = await fetch(`${API_URL}/api/v1/admin/media/upload`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    const data = await response.json();
    if (!response.ok)
      throw new ApiError(
        data.message || "Unable to upload media",
        response.status,
      );
    return data.media as { type: "image" | "video"; url: string };
  },
  updateUser: (
    id: number,
    payload: { role?: "customer" | "admin"; status?: "active" | "suspended" },
  ) =>
    request(`/users/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  async login(email: string, password: string) {
    const response = await fetch(`${API_URL}/api/v1/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    if (!response.ok)
      throw new ApiError(data.message || "Sign in failed", response.status);
    return data.user;
  },
};
