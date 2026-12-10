import { prisma } from "../config/prisma.js";

export const userRepository = {
  // Find user by ID
  async findById(userId) {
    const user = await prisma.user.findUnique({
      where: { id: Number(userId) },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    if (!user) return null;

    return {
      id: user.id,
      first_name: user.firstName,
      last_name: user.lastName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      email_verified: user.emailVerified,
      created_at: user.createdAt,
    };
  },

  // Find user by email
  async findByEmail(email) {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) return null;

    return {
      id: user.id,
      first_name: user.firstName,
      last_name: user.lastName,
      email: user.email,
      phone: user.phone,
      password: user.password,
      role: user.role,
      status: user.status,
      email_verified: user.emailVerified,
      failed_login_attempts: user.failedLoginAttempts,
      locked_until: user.lockedUntil,
      verification_token_hash: user.verificationTokenHash,
      verification_expires: user.verificationExpires,
      reset_token_hash: user.resetTokenHash,
      reset_expires: user.resetExpires,
      created_at: user.createdAt,
    };
  },

  // Create new user
  async create(userData) {
    const {
      first_name,
      last_name,
      email,
      phone,
      password,
      role = "customer",
    } = userData;

    const user = await prisma.user.create({
      data: {
        firstName: first_name,
        lastName: last_name,
        email,
        phone,
        password,
        role,
      },
    });

    return this.findById(user.id);
  },

  // Update user
  async update(userId, userData) {
    const { first_name, last_name, phone } = userData;

    await prisma.user.update({
      where: { id: Number(userId) },
      data: {
        firstName: first_name,
        lastName: last_name,
        phone,
      },
    });

    return this.findById(userId);
  },

  updateFields(userId, data) {
    return prisma.user.update({
      where: { id: Number(userId) },
      data,
    });
  },

  findRawByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
  },

  findByValidVerificationToken(tokenHash) {
    return prisma.user.findFirst({
      where: {
        verificationTokenHash: tokenHash,
        verificationExpires: { gt: new Date() },
      },
    });
  },

  findByValidResetToken(tokenHash) {
    return prisma.user.findFirst({
      where: {
        resetTokenHash: tokenHash,
        resetExpires: { gt: new Date() },
      },
    });
  },

  // Delete user
  async delete(userId) {
    try {
      await prisma.user.delete({ where: { id: Number(userId) } });
      return true;
    } catch (error) {
      if (error.code === "P2025") return false;
      throw error;
    }
  },
};
