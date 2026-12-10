import { productRepository } from "../repositories/product.repository.js";

const serializeProduct = (product) => {
  const ratings = product.reviews ?? [];
  const reviewCount = ratings.length;
  const averageRating = reviewCount
    ? Number(
        (
          ratings.reduce((sum, review) => sum + review.rating, 0) / reviewCount
        ).toFixed(1),
      )
    : 0;
  const { reviews: _reviews, ...rest } = product;

  return {
    ...rest,
    price: Number(product.price),
    comparePrice:
      product.comparePrice == null ? null : Number(product.comparePrice),
    media: product.media ?? [],
    averageRating,
    reviewCount,
  };
};

export const productService = {
  async list({ search, category, featured, material, page, limit }) {
    const where = {
      ...(category && category !== "All" ? { category: String(category) } : {}),
      ...(material && material !== "All" ? { material: String(material) } : {}),
      ...(featured === "true" ? { featured: true } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: String(search) } },
              { brand: { contains: String(search) } },
              { category: { contains: String(search) } },
              { material: { contains: String(search) } },
            ],
          }
        : {}),
    };

    const parsedPage = Number(page);
    const parsedLimit = Number(limit);
    const hasPagination =
      (Number.isInteger(parsedPage) && parsedPage > 0) ||
      (Number.isInteger(parsedLimit) && parsedLimit > 0);

    if (!hasPagination) {
      const products = await productRepository.findMany(where);
      const serialized = products.map(serializeProduct);
      return {
        products: serialized,
        pagination: {
          page: 1,
          limit: serialized.length,
          total: serialized.length,
          totalPages: 1,
        },
      };
    }

    const safePage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const safeLimit =
      Number.isInteger(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 100)
        : 24;
    const skip = (safePage - 1) * safeLimit;

    const [products, total] = await Promise.all([
      productRepository.findMany(where, { skip, take: safeLimit }),
      productRepository.count(where),
    ]);

    return {
      products: products.map(serializeProduct),
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      },
    };
  },

  async getBySlug(slug) {
    const product = await productRepository.findBySlug(slug);
    return product ? serializeProduct(product) : null;
  },
};
