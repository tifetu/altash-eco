import { sequelize, Address } from "../config/database.js";

export const addressRepository = {
  findByUser(userId) {
    return Address.findAll({
      where: { userId },
      order: [["isDefault", "DESC"], ["updatedAt", "DESC"]],
    }).then((rows) => rows.map((row) => row.get({ plain: true })));
  },

  findOwnedAddress(addressId, userId) {
    return Address.findOne({ where: { id: addressId, userId } }).then((row) => row?.get({ plain: true }) ?? null);
  },

  createForUser(userId, data) {
    return sequelize.transaction(async (transaction) => {
      const existingCount = await Address.count({ where: { userId }, transaction });
      const shouldBeDefault = data.isDefault || existingCount === 0;
      if (shouldBeDefault)
        await Address.update({ isDefault: false }, { where: { userId }, transaction });
      const address = await Address.create({ ...data, isDefault: shouldBeDefault, userId }, { transaction });
      return address.get({ plain: true });
    });
  },

  updateOwnedAddress(addressId, userId, data) {
    return sequelize.transaction(async (transaction) => {
      if (data.isDefault)
        await Address.update({ isDefault: false }, { where: { userId }, transaction });
      await Address.update(data, { where: { id: addressId, userId }, transaction });
      return Address.findOne({ where: { id: addressId, userId }, transaction }).then((row) => row?.get({ plain: true }) ?? null);
    });
  },

  deleteOwnedAddress(addressId) {
    return Address.destroy({ where: { id: addressId } }).then((count) => count > 0);
  },
};
