import { reviewRepository } from "../repositories/review.repository.js";

const serializeReview = (review) => ({
  id: review.id,
  productId: review.productId,
  userId: review.userId,
  rating: review.rating,
  comment: review.comment,
  createdAt: review.createdAt,
  authorName: review.user
    ? `${review.user.firstName} ${review.user.lastName}`
    : "Customer",
});

export const reviewService = {
  async list(productId) {
    const reviews = await reviewRepository.findByProduct(productId);
    const reviewCount = reviews.length;
    const averageRating = reviewCount
      ? Number(
          (
            reviews.reduce((sum, review) => sum + review.rating, 0) /
            reviewCount
          ).toFixed(1),
        )
      : 0;
    return {
      averageRating,
      reviewCount,
      reviews: reviews.map(serializeReview),
    };
  },
  async upsert(productId, userId, data) {
    if (!(await reviewRepository.findProduct(productId))) return null;
    const review = await reviewRepository.upsert(productId, userId, data);
    return serializeReview(review);
  },
  async remove(reviewId, userId, role) {
    const review = await reviewRepository.findById(reviewId);
    if (!review) return "not-found";
    if (review.userId !== userId && role !== "admin") return "forbidden";
    await reviewRepository.delete(reviewId);
    return "deleted";
  },
};
