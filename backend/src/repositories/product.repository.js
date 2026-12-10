import { prisma } from "../config/prisma.js";

export const productRepository = {
  findMany(where = {}, { skip, take } = {}) {
    return prisma.product.findMany({
      where,
      include: {
        reviews: { select: { rating: true } },
        media: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: { featured: "desc" },
      ...(skip !== undefined ? { skip } : {}),
      ...(take !== undefined ? { take } : {}),
    });
  },

  count(where = {}) {
    return prisma.product.count({ where });
  },

  findBySlug(slug) {
    return prisma.product.findUnique({
      where: { slug },
      include: {
        reviews: { select: { rating: true } },
        media: { orderBy: { sortOrder: "asc" } },
      },
    });
  },
};
