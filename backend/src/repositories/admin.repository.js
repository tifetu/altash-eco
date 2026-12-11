import { fn, col, Op } from "sequelize";
import { sequelize, Product, ProductMedia, User, Order, OrderItem, Review } from "../config/database.js";

export const adminRepository = {
  dashboard() {
    return Promise.all([
      Product.count(),
      User.count({ where: { role: "customer" } }),
      Product.count({ where: { stock: { [Op.lte]: 10 } } }),
      Product.sum("stock").then((value) => ({ _sum: { stock: value } })),
      Product.findAll({
        attributes: ["category", [fn("COUNT", col("id")), "count"]],
        group: ["category"],
        order: [[fn("COUNT", col("id")), "DESC"]],
      }).then((rows) => rows.map((row) => {
        const plain = row.get({ plain: true });
        return { category: plain.category, _count: { _all: Number(plain.count) } };
      })),
      Order.count(),
      Order.sum("totalAmount", { where: { status: { [Op.ne]: "cancelled" } } }).then((value) => ({ _sum: { totalAmount: value } })),
    ]);
  },
  products() {
    return Product.findAll({
      include: [{ model: ProductMedia, as: "media", attributes: ["id", "type", "url", "sortOrder"] }],
      order: [["updatedAt", "DESC"]],
    }).then((rows) => rows.map((row) => row.get({ plain: true })));
  },
  createProduct({ media = [], ...data }) {
    return sequelize.transaction(async (transaction) => {
      const product = await Product.create(data, { transaction });
      if (media.length) {
        await ProductMedia.bulkCreate(media.map((item, idx) => ({
          productId: product.id,
          type: item.type,
          url: item.url,
          sortOrder: idx,
        })), { transaction });
      }
      const plain = await Product.findByPk(product.id, {
        include: [{ model: ProductMedia, as: "media" }],
        transaction,
      });
      return plain.get({ plain: true });
    });
  },
  updateProduct(id, { media, ...data }) {
    return sequelize.transaction(async (transaction) => {
      await Product.update(data, { where: { id }, transaction });
      if (media !== undefined) {
        await ProductMedia.destroy({ where: { productId: id }, transaction });
        if (media.length) {
          await ProductMedia.bulkCreate(media.map((item, idx) => ({
            productId: id,
            type: item.type,
            url: item.url,
            sortOrder: idx,
          })), { transaction });
        }
      }
      const product = await Product.findByPk(id, {
        include: [{ model: ProductMedia, as: "media" }],
        transaction,
      });
      return product?.get({ plain: true }) ?? null;
    });
  },
  deleteProduct(id) {
    return Product.destroy({ where: { id } }).then((count) => count > 0);
  },
  orders() {
    return Order.findAll({
      include: [
        { model: OrderItem, as: "items" },
        { model: User, as: "user", attributes: ["id", "firstName", "lastName", "email"] },
      ],
      order: [["createdAt", "DESC"]],
    }).then((rows) => rows.map((row) => row.get({ plain: true })));
  },
  updateOrderStatus(id, status) {
    return sequelize.transaction(async (transaction) => {
      const existing = await Order.findByPk(id, {
        include: [{ model: OrderItem, as: "items" }],
        transaction,
      });
      if (!existing) return { status: "not-found" };
      const existingPlain = existing.get({ plain: true });
      if (existingPlain.status === "cancelled" && status !== "cancelled")
        return { status: "reopened" };
      if (status === "cancelled" && existingPlain.status !== "cancelled") {
        for (const item of existingPlain.items ?? []) {
          await Product.increment("stock", {
            by: item.quantity,
            where: { id: item.productId },
            transaction,
          });
        }
      }
      await Order.update({ status }, { where: { id }, transaction });
      const order = await Order.findByPk(id, {
        include: [
          { model: OrderItem, as: "items" },
          { model: User, as: "user", attributes: ["id", "firstName", "lastName", "email"] },
        ],
        transaction,
      });
      return { status: "updated", order: order.get({ plain: true }) };
    });
  },
  users() {
    return User.findAll({
      attributes: ["id", "firstName", "lastName", "email", "phone", "role", "status", "createdAt"],
      include: [{ model: Order, as: "orders", attributes: ["id"] }],
      order: [["createdAt", "DESC"]],
    }).then((rows) => rows.map((row) => {
      const plain = row.get({ plain: true });
      return { ...plain, _count: { orders: plain.orders?.length ?? 0 }, orders: undefined };
    }));
  },
  updateUser(id, data) {
    return User.update(data, { where: { id } }).then(async () => User.findByPk(id).then((row) => row?.get({ plain: true }) ?? null));
  },
};
