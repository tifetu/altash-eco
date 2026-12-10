import { prisma } from "../config/prisma.js";

export const reviewRepository = {
  findByProduct(productId) {
    return prisma.review.findMany({
      where: { productId },
      include: { user: { select: { firstName: true, lastName: true } } },
      orderBy: { updatedAt: "desc" },
    });
  },

  findProduct(productId) {
    return prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
  },

  upsert(productId, userId, data) {
    return prisma.review.upsert({
      where: { productId_userId: { productId, userId } },
      update: data,
      create: { productId, userId, ...data },
      include: { user: { select: { firstName: true, lastName: true } } },
    });
  },

  findById(reviewId) {
    return prisma.review.findUnique({ where: { id: reviewId } });
  },

  delete(reviewId) {
    return prisma.review.delete({ where: { id: reviewId } });
  },
};
