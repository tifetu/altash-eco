import { adminRepository } from "../repositories/admin.repository.js";

const serializeProduct = (product) => ({
  ...product,
  price: Number(product.price),
  comparePrice:
    product.comparePrice == null ? null : Number(product.comparePrice),
});

const serializeOrder = (order) => ({
  ...order,
  totalAmount: Number(order.totalAmount),
  items: (order.items ?? []).map((item) => ({
    ...item,
    unitPrice: Number(item.unitPrice),
    lineTotal: Number(item.lineTotal),
  })),
});

export const adminService = {
  async dashboard() {
    const [
      productCount,
      userCount,
      lowStockCount,
      inventory,
      categories,
      orderCount,
      revenueAgg,
    ] = await adminRepository.dashboard();
    return {
      productCount,
      userCount,
      lowStockCount,
      unitCount: inventory._sum.stock ?? 0,
      orderCount,
      revenue: Number(revenueAgg._sum.totalAmount ?? 0),
      categoryRows: categories.map((row) => ({
        category: row.category,
        count: row._count._all,
      })),
    };
  },
  async products() {
    return (await adminRepository.products()).map(serializeProduct);
  },
  async createProduct(data) {
    return serializeProduct(await adminRepository.createProduct(data));
  },
  async updateProduct(id, data) {
    return serializeProduct(await adminRepository.updateProduct(id, data));
  },
  async deleteProduct(id) {
    await adminRepository.deleteProduct(id);
  },
  async orders() {
    return (await adminRepository.orders()).map(serializeOrder);
  },
  async updateOrderStatus(id, status) {
    const result = await adminRepository.updateOrderStatus(id, status);
    if (result.status === "not-found") return "not-found";
    if (result.status === "reopened") return "reopened";
    return serializeOrder(result.order);
  },
  async users() {
    const users = await adminRepository.users();
    return users.map(({ _count, ...user }) => ({
      ...user,
      orderCount: _count.orders,
    }));
  },
  async updateUser(id, data) {
    return adminRepository.updateUser(id, data);
  },
};
