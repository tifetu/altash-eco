import { Op } from "sequelize";
import { Category } from "../config/database.js";

export const categoryRepository = {
  findAll({ search, isActive, limit, offset }) {
    const where = {
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { description: { contains: search } },
            ],
          }
        : {}),
      ...(isActive !== undefined ? { isActive } : {}),
    };

    const sequelizeWhere = {};
    if (search) sequelizeWhere[Op.or] = [{ name: { [Op.substring]: search } }, { description: { [Op.substring]: search } }];
    if (isActive !== undefined) sequelizeWhere.isActive = isActive;
    return Promise.all([
      Category.findAll({ where: sequelizeWhere, order: [["name", "ASC"]], offset, limit }).then((rows) => rows.map((row) => row.get({ plain: true }))),
      Category.count({ where: sequelizeWhere }),
    ]).then(([items, total]) => ({ items, total }));
  },
  findById(id) {
    return Category.findByPk(id).then((row) => row?.get({ plain: true }) ?? null);
  },
  findBySlug(slug) {
    return Category.findOne({ where: { slug } }).then((row) => row?.get({ plain: true }) ?? null);
  },
  existsNameOrSlug(name, slug, excludeId) {
    const where = excludeId
      ? { [Op.and]: [{ id: { [Op.ne]: excludeId } }, { [Op.or]: [{ name }, { slug }] }] }
      : { [Op.or]: [{ name }, { slug }] };
    return Category.findOne({ where, attributes: ["id"] }).then((row) => row?.get({ plain: true }) ?? null);
  },
  create(data) {
    return Category.create(data).then((row) => row.get({ plain: true }));
  },
  update(id, data) {
    return Category.update(data, { where: { id } }).then(async () => this.findById(id));
  },
  delete(id) {
    return Category.destroy({ where: { id } }).then((count) => count > 0);
  },
};
