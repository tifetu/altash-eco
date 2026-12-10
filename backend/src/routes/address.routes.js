import { Router } from "express";
import { protectRoute } from "../middlewares/auth.middleware.js";
import {
  createAddress,
  deleteAddress,
  getAddresses,
  updateAddress,
} from "../controllers/address.controller.js";

const router = Router();

router.use(protectRoute);
router.get("/", getAddresses);
router.post("/", createAddress);
router.patch("/:id", updateAddress);
router.delete("/:id", deleteAddress);

export default router;
