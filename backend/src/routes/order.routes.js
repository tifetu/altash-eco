import { Router } from "express";
import { protectRoute } from "../middlewares/auth.middleware.js";
import {
  cancelMyOrder,
  createOrder,
  getMyOrderById,
  getMyOrders,
} from "../controllers/order.controller.js";

const router = Router();

router.use(protectRoute);
router.post("/", createOrder);
router.get("/", getMyOrders);
router.patch("/:id/cancel", cancelMyOrder);
router.get("/:id", getMyOrderById);

export default router;
