import { Review, Product, User } from "../config/database.js";

export const reviewRepository = {
  findByProduct(productId) {
    return Review.findAll({
      where: { productId },
      include: [{ model: User, as: "user", attributes: ["firstName", "lastName"] }],
      order: [["updatedAt", "DESC"]],
    }).then((rows) => rows.map((row) => row.get({ plain: true })));
  },

  findProduct(productId) {
    return Product.findByPk(productId, { attributes: ["id"] }).then((row) => row?.get({ plain: true }) ?? null);
  },

  async upsert(productId, userId, data) {
    const [review] = await Review.findOrCreate({
      where: { productId, userId },
      defaults: { productId, userId, ...data },
    });
    await Review.update(data, { where: { productId, userId } });
    await review.reload({ include: [{ model: User, as: "user", attributes: ["firstName", "lastName"] }] });
    return review.get({ plain: true });
  },

  findById(reviewId) {
    return Review.findByPk(reviewId).then((row) => row?.get({ plain: true }) ?? null);
  },

  delete(reviewId) {
    return Review.destroy({ where: { id: reviewId } }).then((count) => count > 0);
  },
};
