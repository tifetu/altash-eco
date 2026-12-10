import jwt from "jsonwebtoken";
import {
  changeUserPassword,
  loginUser,
  registerUser,
  requestPasswordReset,
  resendVerificationEmail,
  resetPasswordWithToken,
  updateUserProfile,
  verifyEmailToken,
} from "../services/user.service.js";

const isDatabaseUnavailable = (error) =>
  [
    "ECONNREFUSED",
    "P1001",
    "P1002",
    "P1008",
    "P1009",
    "P1017",
    "ER_CON_COUNT_ERROR",
    "PROTOCOL_CONNECTION_LOST",
    "ETIMEDOUT",
  ].includes(error?.code);

const sendError = (res, error) => {
  if (isDatabaseUnavailable(error)) {
    return res.status(503).json({
      success: false,
      message: "Database unavailable",
    });
  }

  const statusCode = error.statusCode ?? 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? "Internal server error" : error.message,
  });
};

const setAccessToken = (res, userId) => {
  const accessToken = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

export const createUser = async (req, res) => {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication is not configured",
      });
    }

    const user = await registerUser(req.body);
    setAccessToken(res, user.id);

    return res.status(201).json({ success: true, user });
  } catch (error) {
    return sendError(res, error);
  }
};

export const login = async (req, res) => {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Authentication is not configured",
      });
    }

    const user = await loginUser(req.body);
    setAccessToken(res, user.id);
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return sendError(res, error);
  }
};

export const refreshSession = (req, res) => {
  try {
    const token = req.cookies?.accessToken;
    if (!token)
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    setAccessToken(res, decoded.userId);
    return res
      .status(200)
      .json({ success: true, message: "Session refreshed" });
  } catch (error) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired session" });
  }
};

export const logout = (req, res) => {
  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
  return res
    .status(200)
    .json({ success: true, message: "Logged out successfully" });
};

export const getCurrentUser = (req, res) => {
  return res.status(200).json({ success: true, user: req.user });
};

export const verifyEmail = async (req, res) => {
  try {
    await verifyEmailToken(req.body?.token ?? req.query?.token);
    return res
      .status(200)
      .json({ success: true, message: "Email verified successfully" });
  } catch (error) {
    return sendError(res, error);
  }
};

export const resendVerification = async (req, res) => {
  try {
    await resendVerificationEmail(req.body?.email);
    return res
      .status(200)
      .json({
        success: true,
        message: "If the account exists, a verification email was sent",
      });
  } catch (error) {
    return sendError(res, error);
  }
};

export const forgotPassword = async (req, res) => {
  try {
    await requestPasswordReset(req.body?.email);
    return res
      .status(200)
      .json({
        success: true,
        message: "If the account exists, a reset email was sent",
      });
  } catch (error) {
    return sendError(res, error);
  }
};

export const resetPassword = async (req, res) => {
  try {
    await resetPasswordWithToken({
      token: req.body?.token,
      password: req.body?.password,
    });
    return res
      .status(200)
      .json({ success: true, message: "Password reset successfully" });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateProfile = async (req, res) => {
  try {
    const user = await updateUserProfile(req.user.id, req.body ?? {});
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return sendError(res, error);
  }
};

export const changePassword = async (req, res) => {
  try {
    await changeUserPassword(req.user.email, req.body ?? {});
    return res
      .status(200)
      .json({ success: true, message: "Password updated successfully" });
  } catch (error) {
    return sendError(res, error);
  }
};
