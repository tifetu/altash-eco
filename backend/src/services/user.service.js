import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { userRepository } from "../repositories/user.repository.js";
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "./email.service.js";

const scrypt = promisify(scryptCallback);
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

const hashToken = (token) => createHash("sha256").update(token).digest("hex");

const verifyPassword = async (password, storedPassword) => {
  if (
    typeof storedPassword !== "string" ||
    !storedPassword.startsWith("scrypt:")
  ) {
    return false;
  }

  const [, salt, hashHex] = storedPassword.split(":");
  if (!salt || !/^[a-f0-9]+$/i.test(hashHex)) {
    return false;
  }

  const suppliedHash = await scrypt(password, salt, 64);
  const storedHash = Buffer.from(hashHex, "hex");

  return (
    storedHash.length === suppliedHash.length &&
    timingSafeEqual(storedHash, suppliedHash)
  );
};

export const registerUser = async (userData) => {
  const { firstName, lastName, email, phone, password } = userData ?? {};
  const normalizedFirstName =
    typeof firstName === "string" ? firstName.trim() : "";
  const normalizedLastName =
    typeof lastName === "string" ? lastName.trim() : "";
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";

  if (
    !normalizedFirstName ||
    !normalizedLastName ||
    !normalizedEmail ||
    !phone ||
    !password
  ) {
    const error = new Error("All fields are required");
    error.statusCode = 400;
    throw error;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    const error = new Error("Invalid email format");
    error.statusCode = 400;
    throw error;
  }

  if (typeof phone !== "string" || !/^\d{10}$/.test(phone)) {
    const error = new Error(
      "Invalid phone number format. It should be 10 digits.",
    );
    error.statusCode = 400;
    throw error;
  }

  if (typeof password !== "string" || password.length < 8) {
    const error = new Error("Password must be at least 8 characters long");
    error.statusCode = 400;
    throw error;
  }

  if (await userRepository.findByEmail(normalizedEmail)) {
    const error = new Error("Email already exists");
    error.statusCode = 409;
    throw error;
  }

  const salt = randomBytes(16).toString("hex");
  const passwordHash = await scrypt(password, salt, 64);

  try {
    const created = await userRepository.create({
      first_name: normalizedFirstName,
      last_name: normalizedLastName,
      email: normalizedEmail,
      phone,
      password: `scrypt:${salt}:${passwordHash.toString("hex")}`,
    });

    const verificationToken = randomBytes(32).toString("hex");
    await userRepository.updateFields(created.id, {
      verificationTokenHash: hashToken(verificationToken),
      verificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
    await sendVerificationEmail(normalizedEmail, verificationToken);
    return created;
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY" || error.code === "P2002") {
      const duplicateError = new Error("Email already exists");
      duplicateError.statusCode = 409;
      throw duplicateError;
    }
    throw error;
  }
};

export const loginUser = async ({ email, password }) => {
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!normalizedEmail || typeof password !== "string") {
    const error = new Error("Email and password are required");
    error.statusCode = 400;
    throw error;
  }

  const user = await userRepository.findByEmail(normalizedEmail);
  if (!user) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
    const error = new Error("Account temporarily locked. Try again later.");
    error.statusCode = 423;
    throw error;
  }

  if (!(await verifyPassword(password, user.password))) {
    const attempts = (user.failed_login_attempts || 0) + 1;
    await userRepository.updateFields(user.id, {
      failedLoginAttempts: attempts,
      lockedUntil:
        attempts >= MAX_FAILED_ATTEMPTS
          ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
          : null,
    });
    const error = new Error(
      attempts >= MAX_FAILED_ATTEMPTS
        ? "Account temporarily locked. Try again later."
        : "Invalid email or password",
    );
    error.statusCode = attempts >= MAX_FAILED_ATTEMPTS ? 423 : 401;
    throw error;
  }

  await userRepository.updateFields(user.id, {
    failedLoginAttempts: 0,
    lockedUntil: null,
  });

  const { password: _password, ...safeUser } = user;
  return safeUser;
};

export const verifyEmailToken = async (token) => {
  if (typeof token !== "string" || token.length < 32) {
    const error = new Error("Invalid or expired verification token");
    error.statusCode = 400;
    throw error;
  }

  const user = await userRepository.findByValidVerificationToken(
    hashToken(token),
  );

  if (!user) {
    const error = new Error("Invalid or expired verification token");
    error.statusCode = 400;
    throw error;
  }

  await userRepository.updateFields(user.id, {
    emailVerified: true,
    verificationTokenHash: null,
    verificationExpires: null,
  });
};

export const resendVerificationEmail = async (email) => {
  if (typeof email !== "string") return;
  const normalizedEmail = email.trim().toLowerCase();
  const user = await userRepository.findRawByEmail(normalizedEmail);
  if (!user || user.emailVerified) return;

  const token = randomBytes(32).toString("hex");
  await userRepository.updateFields(user.id, {
    verificationTokenHash: hashToken(token),
    verificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
  await sendVerificationEmail(normalizedEmail, token);
};

export const requestPasswordReset = async (email) => {
  if (typeof email !== "string") return;
  const normalizedEmail = email.trim().toLowerCase();
  const user = await userRepository.findRawByEmail(normalizedEmail);
  if (!user) return;

  const token = randomBytes(32).toString("hex");
  await userRepository.updateFields(user.id, {
    resetTokenHash: hashToken(token),
    resetExpires: new Date(Date.now() + 60 * 60 * 1000),
  });
  await sendPasswordResetEmail(normalizedEmail, token);
};

export const resetPasswordWithToken = async ({ token, password }) => {
  if (typeof token !== "string" || token.length < 32) {
    const error = new Error("Invalid or expired reset token");
    error.statusCode = 400;
    throw error;
  }
  if (typeof password !== "string" || password.length < 8) {
    const error = new Error("Password must be at least 8 characters long");
    error.statusCode = 400;
    throw error;
  }

  const user = await userRepository.findByValidResetToken(hashToken(token));
  if (!user) {
    const error = new Error("Invalid or expired reset token");
    error.statusCode = 400;
    throw error;
  }

  const salt = randomBytes(16).toString("hex");
  const passwordHash = await scrypt(password, salt, 64);
  await userRepository.updateFields(user.id, {
    password: `scrypt:${salt}:${passwordHash.toString("hex")}`,
    resetTokenHash: null,
    resetExpires: null,
    failedLoginAttempts: 0,
    lockedUntil: null,
  });
};

export const updateUserProfile = async (
  userId,
  { firstName, lastName, phone },
) => {
  const normalizedFirstName =
    typeof firstName === "string" ? firstName.trim() : "";
  const normalizedLastName =
    typeof lastName === "string" ? lastName.trim() : "";

  if (!normalizedFirstName || !normalizedLastName || !phone) {
    const error = new Error("First name, last name, and phone are required");
    error.statusCode = 400;
    throw error;
  }

  if (typeof phone !== "string" || !/^\d{10}$/.test(phone)) {
    const error = new Error(
      "Invalid phone number format. It should be 10 digits.",
    );
    error.statusCode = 400;
    throw error;
  }

  return userRepository.update(userId, {
    first_name: normalizedFirstName,
    last_name: normalizedLastName,
    phone,
  });
};

export const changeUserPassword = async (
  email,
  { currentPassword, newPassword },
) => {
  if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
    const error = new Error("Current and new passwords are required");
    error.statusCode = 400;
    throw error;
  }

  if (newPassword.length < 8) {
    const error = new Error("New password must be at least 8 characters long");
    error.statusCode = 400;
    throw error;
  }

  const user = await userRepository.findByEmail(email);
  if (!user || !(await verifyPassword(currentPassword, user.password))) {
    const error = new Error("Current password is incorrect");
    error.statusCode = 401;
    throw error;
  }

  const salt = randomBytes(16).toString("hex");
  const passwordHash = await scrypt(newPassword, salt, 64);

  await userRepository.updateFields(user.id, {
    password: `scrypt:${salt}:${passwordHash.toString("hex")}`,
  });
};
