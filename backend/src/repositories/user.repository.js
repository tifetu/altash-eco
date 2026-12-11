import { Op } from "sequelize";
import { User } from "../config/database.js";

export const userRepository = {
  // Find user by ID
  async findById(userId) {
    const user = await User.findByPk(Number(userId), {
      attributes: ["id", "firstName", "lastName", "email", "phone", "role", "status", "emailVerified", "createdAt"],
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
    const user = await User.findOne({ where: { email } });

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

    const user = await User.create({
      firstName: first_name,
      lastName: last_name,
      email,
      phone,
      password,
      role,
    });

    return this.findById(user.id);
  },

  // Update user
  async update(userId, userData) {
    const { first_name, last_name, phone } = userData;

    await User.update({
      firstName: first_name,
      lastName: last_name,
      phone,
    }, {
      where: { id: Number(userId) },
    });

    return this.findById(userId);
  },

  updateFields(userId, data) {
    return User.update(data, { where: { id: Number(userId) } }).then(async () => this.findById(userId));
  },

  findRawByEmail(email) {
    return User.findOne({ where: { email } }).then((row) => row?.get({ plain: true }) ?? null);
  },

  findByValidVerificationToken(tokenHash) {
    return User.findOne({
      where: {
        verificationTokenHash: tokenHash,
        verificationExpires: { [Op.gt]: new Date() },
      },
    }).then((row) => row?.get({ plain: true }) ?? null);
  },

  findByValidResetToken(tokenHash) {
    return User.findOne({
      where: {
        resetTokenHash: tokenHash,
        resetExpires: { [Op.gt]: new Date() },
      },
    }).then((row) => row?.get({ plain: true }) ?? null);
  },

  // Delete user
  async delete(userId) {
    const count = await User.destroy({ where: { id: Number(userId) } });
    return count > 0;
  },
};
