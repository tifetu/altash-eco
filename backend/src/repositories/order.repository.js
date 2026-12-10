import { prisma } from "../config/prisma.js";

export const orderRepository = {
  findByUser(userId) {
    return prisma.order.findMany({
      where: { userId },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
  },

  findByUserAndId(userId, id) {
    return prisma.order.findFirst({
      where: { id, userId },
      include: { items: true },
    });
  },

  createWithItems(orderData) {
    return prisma.order.create({
      data: orderData,
      include: { items: true },
    });
  },

  createInTransaction(tx, orderData) {
    return tx.order.create({
      data: orderData,
      include: { items: true },
    });
  },

  withTransaction(callback) {
    return prisma.$transaction(callback);
  },

  findProductsInTransaction(tx, productIds) {
    return tx.product.findMany({
      where: { id: { in: productIds } },
    });
  },

  decrementStockInTransaction(tx, productId, quantity) {
    return tx.product.updateMany({
      where: { id: productId, stock: { gte: quantity } },
      data: { stock: { decrement: quantity } },
    });
  },

  cancelWithStockRestore(orderId, userId) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.order.findFirst({
        where: { id: orderId, userId },
        include: { items: true },
      });

      if (!existing) return { status: "not-found" };
      if (existing.status === "cancelled")
        return { status: "already-cancelled", order: existing };
      if (["shipped", "delivered"].includes(existing.status)) {
        return { status: "not-cancellable", currentStatus: existing.status };
      }

      for (const item of existing.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      const order = await tx.order.update({
        where: { id: orderId },
        data: { status: "cancelled" },
        include: { items: true },
      });

      return { status: "cancelled", order };
    });
  },
};
