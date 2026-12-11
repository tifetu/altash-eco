import { Op } from "sequelize";
import { sequelize, Order, OrderItem, Product } from "../config/database.js";

export const orderRepository = {
  findByUser(userId) {
    return Order.findAll({
      where: { userId },
      include: [{ model: OrderItem, as: "items" }],
      order: [["createdAt", "DESC"]],
    }).then((rows) => rows.map((row) => row.get({ plain: true })));
  },

  findByUserAndId(userId, id) {
    return Order.findOne({
      where: { id, userId },
      include: [{ model: OrderItem, as: "items" }],
    }).then((row) => row?.get({ plain: true }) ?? null);
  },

  createWithItems(orderData) {
    return Order.create(orderData, { include: [{ model: OrderItem, as: "items" }] }).then((row) => row.get({ plain: true }));
  },

  createInTransaction(tx, orderData) {
    const { items, ...orderFields } = orderData;
    return (async () => {
      const order = await Order.create(orderFields, { transaction: tx });
      if (items?.create?.length) {
        await OrderItem.bulkCreate(
          items.create.map((item) => ({ ...item, orderId: order.id })),
          { transaction: tx },
        );
      }
      const plain = await Order.findByPk(order.id, {
        include: [{ model: OrderItem, as: "items" }],
        transaction: tx,
      });
      return plain.get({ plain: true });
    })();
  },

  withTransaction(callback) {
    return sequelize.transaction(callback);
  },

  findProductsInTransaction(tx, productIds) {
    return Product.findAll({
      where: { id: { [Op.in]: productIds } },
      transaction: tx,
    }).then((rows) => rows.map((row) => row.get({ plain: true })));
  },

  decrementStockInTransaction(tx, productId, quantity) {
    return Product.update(
      { stock: sequelize.literal(`stock - ${Number(quantity)}`) },
      { where: { id: productId, stock: { [Op.gte]: quantity } }, transaction: tx },
    ).then(([count]) => ({ count }));
  },

  cancelWithStockRestore(orderId, userId) {
    return sequelize.transaction(async (transaction) => {
      const existing = await Order.findOne({
        where: { id: orderId, userId },
        include: [{ model: OrderItem, as: "items" }],
        transaction,
      });
      if (!existing) return { status: "not-found" };
      const existingPlain = existing.get({ plain: true });

      if (existingPlain.status === "cancelled")
        return { status: "already-cancelled", order: existingPlain };
      if (["shipped", "delivered"].includes(existingPlain.status)) {
        return { status: "not-cancellable", currentStatus: existingPlain.status };
      }

      for (const item of existingPlain.items ?? []) {
        await Product.increment("stock", {
          by: item.quantity,
          where: { id: item.productId },
          transaction,
        });
      }

      await Order.update({ status: "cancelled" }, { where: { id: orderId, userId }, transaction });
      const order = await Order.findByPk(orderId, {
        include: [{ model: OrderItem, as: "items" }],
        transaction,
      });

      return { status: "cancelled", order: order.get({ plain: true }) };
    });
  },
};
