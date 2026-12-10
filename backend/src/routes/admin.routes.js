import { Router } from "express";
import { protectRoute, requireAdmin } from "../middlewares/auth.middleware.js";
import {
  productMediaUpload,
  uploadProductMedia,
} from "../controllers/media.controller.js";
import {
  createProduct,
  deleteProduct,
  getDashboard,
  getOrders,
  getProducts,
  getUsers,
  updateOrderStatus,
  updateProduct,
  updateUser,
} from "../controllers/admin.controller.js";

const router = Router();

router.use(protectRoute, requireAdmin);
router.post("/media/upload", productMediaUpload, uploadProductMedia);
router.get("/dashboard", getDashboard);
router.get("/products", getProducts);
router.post("/products", createProduct);
router.patch("/products/:id", updateProduct);
router.delete("/products/:id", deleteProduct);
router.get("/orders", getOrders);
router.patch("/orders/:id", updateOrderStatus);
router.get("/users", getUsers);
router.patch("/users/:id", updateUser);

export default router;
