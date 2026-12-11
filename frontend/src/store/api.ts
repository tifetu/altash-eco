import type {
  Address,
  AddressPayload,
  CreateOrderPayload,
  Order,
  PaginationInfo,
  Product,
  Review,
} from "./types";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const api = {
  async categories(): Promise<
    Array<{ id: number; name: string; slug: string }>
  > {
    const response = await fetch(
      `${API_URL}/api/v1/categories?limit=100&isActive=true`,
    );
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to load categories");
    return data.items ?? [];
  },
  async products(category = "All", search = ""): Promise<Product[]> {
    const params = new URLSearchParams();
    if (category !== "All") params.set("category", category);
    if (search.trim()) params.set("search", search.trim());

    const response = await fetch(`${API_URL}/api/v1/products?${params}`);
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to load products");
    return data.products ?? [];
  },

  async productsPage(
    category = "All",
    search = "",
    page = 1,
    limit = 12,
  ): Promise<{ products: Product[]; pagination: PaginationInfo }> {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (category !== "All") params.set("category", category);
    if (search.trim()) params.set("search", search.trim());

    const response = await fetch(`${API_URL}/api/v1/products?${params}`);
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to load products");
    const products: Product[] = data.products ?? [];
    return {
      products,
      pagination: data.pagination ?? {
        page,
        limit,
        total: products.length,
        totalPages: 1,
      },
    };
  },

  async productBySlug(slug: string): Promise<Product | null> {
    const response = await fetch(
      `${API_URL}/api/v1/products/${encodeURIComponent(slug)}`,
    );
    if (response.status === 404) return null;
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to load product");
    return data.product ?? null;
  },

  async session() {
    const response = await fetch(`${API_URL}/api/v1/users/me`, {
      credentials: "include",
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.user ?? null;
  },

  async authenticate(
    path: "login" | "register",
    payload: Record<string, unknown>,
  ) {
    const response = await fetch(
      `${API_URL}/api/v1/users${path === "login" ? "/login" : ""}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      },
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Request failed");
    return data.user;
  },

  async refreshSession() {
    const response = await fetch(`${API_URL}/api/v1/users/refresh`, {
      method: "POST",
      credentials: "include",
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to refresh session");
    return data;
  },

  async forgotPassword(email: string) {
    const response = await fetch(`${API_URL}/api/v1/users/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to request password reset");
    return data;
  },

  async resetPassword(token: string, password: string) {
    const response = await fetch(`${API_URL}/api/v1/users/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to reset password");
    return data;
  },

  async verifyEmail(token: string) {
    const response = await fetch(`${API_URL}/api/v1/users/verify-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to verify email");
    return data;
  },

  async resendVerification(email: string) {
    const response = await fetch(
      `${API_URL}/api/v1/users/verify-email/resend`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      },
    );
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to resend verification");
    return data;
  },

  async logout() {
    await fetch(`${API_URL}/api/v1/users/logout`, {
      method: "POST",
      credentials: "include",
    });
  },

  async createOrder(payload: CreateOrderPayload): Promise<Order> {
    const response = await fetch(`${API_URL}/api/v1/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to place order");
    return data.order;
  },

  async cancelOrder(orderId: number): Promise<Order> {
    const response = await fetch(`${API_URL}/api/v1/orders/${orderId}/cancel`, {
      method: "PATCH",
      credentials: "include",
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to cancel order");
    return data.order;
  },

  async orders(): Promise<Order[]> {
    const response = await fetch(`${API_URL}/api/v1/orders`, {
      credentials: "include",
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to load orders");
    return data.orders ?? [];
  },

  async updateProfile(payload: {
    firstName: string;
    lastName: string;
    phone: string;
  }) {
    const response = await fetch(`${API_URL}/api/v1/users/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to update profile");
    return data.user;
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }) {
    const response = await fetch(`${API_URL}/api/v1/users/me/password`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to update password");
    return data;
  },

  async addresses(): Promise<Address[]> {
    const response = await fetch(`${API_URL}/api/v1/addresses`, {
      credentials: "include",
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to load addresses");
    return data.addresses ?? [];
  },

  async createAddress(payload: AddressPayload): Promise<Address> {
    const response = await fetch(`${API_URL}/api/v1/addresses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to save address");
    return data.address;
  },

  async updateAddress(
    id: number,
    payload: Partial<AddressPayload>,
  ): Promise<Address> {
    const response = await fetch(`${API_URL}/api/v1/addresses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to update address");
    return data.address;
  },

  async deleteAddress(id: number): Promise<void> {
    const response = await fetch(`${API_URL}/api/v1/addresses/${id}`, {
      method: "DELETE",
      credentials: "include",
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to delete address");
  },
};

export const reviewsApi = {
  async list(productId: number): Promise<{
    averageRating: number;
    reviewCount: number;
    reviews: Review[];
  }> {
    const response = await fetch(
      `${API_URL}/api/v1/reviews/product/${productId}`,
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to load reviews");
    return {
      averageRating: data.averageRating ?? 0,
      reviewCount: data.reviewCount ?? 0,
      reviews: data.reviews ?? [],
    };
  },

  async submit(
    productId: number,
    payload: { rating: number; comment: string },
  ): Promise<Review> {
    const response = await fetch(
      `${API_URL}/api/v1/reviews/product/${productId}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      },
    );
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.message || "Unable to submit review");
    return data.review;
  },
};
