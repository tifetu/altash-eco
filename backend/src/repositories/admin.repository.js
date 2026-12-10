import { prisma } from "../config/prisma.js";

export const adminRepository = {
  dashboard() {
    return Promise.all([
      prisma.product.count(),
      prisma.user.count({ where: { role: "customer" } }),
      prisma.product.count({ where: { stock: { lte: 10 } } }),
      prisma.product.aggregate({ _sum: { stock: true } }),
      prisma.product.groupBy({
        by: ["category"],
        _count: { _all: true },
        orderBy: { _count: { category: "desc" } },
      }),
      prisma.order.count(),
      prisma.order.aggregate({
        where: { status: { not: "cancelled" } },
        _sum: { totalAmount: true },
      }),
    ]);
  },
  products() {
    return prisma.product.findMany({
      include: { media: { orderBy: { sortOrder: "asc" } } },
      orderBy: { updatedAt: "desc" },
    });
  },
  createProduct({ media = [], ...data }) {
    return prisma.product.create({
      data: {
        ...data,
        ...(media.length
          ? {
              media: {
                create: media.map((item, idx) => ({
                  type: item.type,
                  url: item.url,
                  sortOrder: idx,
                })),
              },
            }
          : {}),
      },
      include: { media: { orderBy: { sortOrder: "asc" } } },
    });
  },
  updateProduct(id, { media, ...data }) {
    return prisma.product.update({
      where: { id },
      data: {
        ...data,
        ...(media !== undefined
          ? {
              media: {
                deleteMany: {},
                create: media.map((item, idx) => ({
                  type: item.type,
                  url: item.url,
                  sortOrder: idx,
                })),
              },
            }
          : {}),
      },
      include: { media: { orderBy: { sortOrder: "asc" } } },
    });
  },
  deleteProduct(id) {
    return prisma.product.delete({ where: { id } });
  },
  orders() {
    return prisma.order.findMany({
      include: {
        items: true,
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },
  updateOrderStatus(id, status) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!existing) return { status: "not-found" };
      if (existing.status === "cancelled" && status !== "cancelled")
        return { status: "reopened" };
      if (status === "cancelled" && existing.status !== "cancelled") {
        for (const item of existing.items)
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
      }
      const order = await tx.order.update({
        where: { id },
        data: { status },
        include: {
          items: true,
          user: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
        },
      });
      return { status: "updated", order };
    });
  },
  users() {
    return prisma.user.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  },
  updateUser(id, data) {
    return prisma.user.update({ where: { id }, data });
  },
};
