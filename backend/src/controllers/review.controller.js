import { z } from "zod";
import { reviewService } from "../services/review.service.js";

const reviewSchema = z.object({
  rating: z.coerce
    .number()
    .int()
    .min(1, "Rating must be between 1 and 5")
    .max(5, "Rating must be between 1 and 5"),
  comment: z
    .string()
    .trim()
    .min(3, "Review must be at least 3 characters")
    .max(1000),
});

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

export const getProductReviews = async (req, res) => {
  const productId = parseId(req.params.productId);
  if (!productId) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid product ID" });
  }

  try {
    const result = await reviewService.list(productId);
    return res.json({ success: true, ...result });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to load reviews" });
  }
};

export const upsertProductReview = async (req, res) => {
  const productId = parseId(req.params.productId);
  if (!productId) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid product ID" });
  }

  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid review data",
    });
  }

  try {
    const review = await reviewService.upsert(
      productId,
      req.user.id,
      parsed.data,
    );
    if (!review) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }

    return res.status(201).json({ success: true, review });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to save review" });
  }
};

export const deleteReview = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid review ID" });
  }

  try {
    const result = await reviewService.remove(id, req.user.id, req.user.role);
    if (result === "not-found") {
      return res
        .status(404)
        .json({ success: false, message: "Review not found" });
    }

    if (result === "forbidden") {
      return res
        .status(403)
        .json({
          success: false,
          message: "Not authorized to delete this review",
        });
    }

    return res.json({ success: true, message: "Review deleted" });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Unable to delete review" });
  }
};
