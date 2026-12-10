import { Router } from "express";
import { protectRoute } from "../middlewares/auth.middleware.js";
import {
  deleteReview,
  getProductReviews,
  upsertProductReview,
} from "../controllers/review.controller.js";

const router = Router();

router.get("/product/:productId", getProductReviews);
router.post("/product/:productId", protectRoute, upsertProductReview);
router.delete("/:id", protectRoute, deleteReview);

export default router;
