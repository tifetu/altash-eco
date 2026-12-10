import { randomBytes } from "node:crypto";
import { orderRepository } from "../repositories/order.repository.js";

const serializeOrder = (order) => ({
  ...order,
  totalAmount: Number(order.totalAmount),
  items: (order.items ?? []).map((item) => ({
    ...item,
    unitPrice: Number(item.unitPrice),
    lineTotal: Number(item.lineTotal),
  })),
});

const generateOrderNumber = () => {
  const stamp = Date.now().toString(36).toUpperCase();
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `ALT-${stamp}-${suffix}`;
};

export const orderService = {
  async listForUser(userId) {
    const orders = await orderRepository.findByUser(userId);
    return orders.map(serializeOrder);
  },

  async getForUser(userId, orderId) {
    const order = await orderRepository.findByUserAndId(userId, orderId);
    return order ? serializeOrder(order) : null;
  },

  async cancelForUser(userId, orderId) {
    const result = await orderRepository.cancelWithStockRestore(
      orderId,
      userId,
    );

    if (result.status === "not-found") {
      const error = new Error("Order not found");
      error.statusCode = 404;
      throw error;
    }
    if (result.status === "not-cancellable") {
      const error = new Error(
        `Cannot cancel an order that is ${result.currentStatus}`,
      );
      error.statusCode = 409;
      throw error;
    }

    const order =
      result.status === "already-cancelled" ? result.order : result.order;
    return serializeOrder(order);
  },

  async createForUser(userId, shippingData, requestedItems) {
    const mergedMap = new Map();
    for (const item of requestedItems) {
      mergedMap.set(
        item.productId,
        (mergedMap.get(item.productId) ?? 0) + item.quantity,
      );
    }

    const order = await orderRepository.withTransaction(async (tx) => {
      const mergedItems = Array.from(mergedMap.entries()).map(
        ([productId, quantity]) => ({ productId, quantity }),
      );
      const products = await orderRepository.findProductsInTransaction(
        tx,
        mergedItems.map((item) => item.productId),
      );
      const productMap = new Map(
        products.map((product) => [product.id, product]),
      );
      let totalAmount = 0;
      const orderItemsData = [];

      for (const { productId, quantity } of mergedItems) {
        const product = productMap.get(productId);
        if (!product) {
          const error = new Error(`Product #${productId} no longer exists`);
          error.statusCode = 404;
          throw error;
        }

        const updated = await orderRepository.decrementStockInTransaction(
          tx,
          productId,
          quantity,
        );

        if (updated.count === 0) {
          const error = new Error(
            product.stock === 0
              ? `${product.name} is out of stock`
              : `Only ${product.stock} unit(s) of ${product.name} available`,
          );
          error.statusCode = 409;
          throw error;
        }

        const unitPrice = Number(product.price);
        const lineTotal = Number((unitPrice * quantity).toFixed(2));
        totalAmount = Number((totalAmount + lineTotal).toFixed(2));
        orderItemsData.push({
          productId,
          productName: product.name,
          unitPrice,
          quantity,
          lineTotal,
        });
      }

      return orderRepository.createInTransaction(tx, {
        orderNumber: generateOrderNumber(),
        userId,
        status: "pending",
        totalAmount,
        ...shippingData,
        items: { create: orderItemsData },
      });
    });

    return serializeOrder(order);
  },
};
