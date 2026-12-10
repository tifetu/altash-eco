import { Router } from "express";
import {
  changePassword,
  createUser,
  forgotPassword,
  getCurrentUser,
  login,
  logout,
  refreshSession,
  resendVerification,
  resetPassword,
  updateProfile,
  verifyEmail,
} from "../controllers/user.controller.js";
import { protectRoute } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/", createUser);
router.post("/login", login);
router.post("/logout", logout);
router.post("/refresh", refreshSession);
router.post("/verify-email", verifyEmail);
router.post("/verify-email/resend", resendVerification);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/me", protectRoute, getCurrentUser);
router.patch("/me", protectRoute, updateProfile);
router.patch("/me/password", protectRoute, changePassword);

export default router;
