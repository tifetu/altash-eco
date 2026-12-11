import { Op } from "sequelize";
import { Product, Review, ProductMedia } from "../config/database.js";

const toPlain = (rows) => rows.map((row) => row.get({ plain: true }));

const buildWhere = (where = {}) => {
  const result = {};
  for (const [key, value] of Object.entries(where)) {
    if (key === "OR") {
      result[Op.or] = value.map((condition) => {
        const [field, rule] = Object.entries(condition)[0];
        return { [field]: { [Op.substring]: rule.contains } };
      });
    } else if (value && typeof value === "object" && "in" in value) {
      result[key] = { [Op.in]: value.in };
    } else if (value && typeof value === "object" && "lte" in value) {
      result[key] = { [Op.lte]: value.lte };
    } else {
      result[key] = value;
    }
  }
  return result;
};

export const productRepository = {
  findMany(where = {}, { skip, take } = {}) {
    return Product.findAll({
      where: buildWhere(where),
      include: [
        { model: Review, as: "reviews", attributes: ["rating"] },
        { model: ProductMedia, as: "media", attributes: ["id", "type", "url", "sortOrder"], order: [["sortOrder", "ASC"]] },
      ],
      order: [["featured", "DESC"], ["id", "ASC"]],
      ...(skip !== undefined ? { offset: skip } : {}),
      ...(take !== undefined ? { limit: take } : {}),
    }).then(toPlain);
  },

  count(where = {}) {
    return Product.count({ where: buildWhere(where) });
  },

  findBySlug(slug) {
    return Product.findOne({
      where: { slug },
      include: [
        { model: Review, as: "reviews", attributes: ["rating"] },
        { model: ProductMedia, as: "media", attributes: ["id", "type", "url", "sortOrder"], order: [["sortOrder", "ASC"]] },
      ],
    }).then((row) => row?.get({ plain: true }) ?? null);
  },
};
