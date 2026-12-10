import { prisma } from "../config/prisma.js";

export const addressRepository = {
  findByUser(userId) {
    return prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
    });
  },

  findOwnedAddress(addressId, userId) {
    return prisma.address.findFirst({ where: { id: addressId, userId } });
  },

  createForUser(userId, data) {
    return prisma.$transaction(async (tx) => {
      const existingCount = await tx.address.count({ where: { userId } });
      const shouldBeDefault = data.isDefault || existingCount === 0;
      if (shouldBeDefault)
        await tx.address.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      return tx.address.create({
        data: { ...data, isDefault: shouldBeDefault, userId },
      });
    });
  },

  updateOwnedAddress(addressId, userId, data) {
    return prisma.$transaction(async (tx) => {
      if (data.isDefault)
        await tx.address.updateMany({
          where: { userId },
          data: { isDefault: false },
        });
      return tx.address.update({ where: { id: addressId }, data });
    });
  },

  deleteOwnedAddress(addressId) {
    return prisma.address.delete({ where: { id: addressId } });
  },
};
