import "./setupEnv.js";
import assert from "node:assert/strict";
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import { afterEach, describe, it } from "node:test";
import { userRepository } from "../src/repositories/user.repository.js";
import { loginUser, registerUser } from "../src/services/user.service.js";

const scrypt = promisify(scryptCallback);

const makeScryptHash = async (password) => {
  const salt = randomBytes(16).toString("hex");
  const derived = await scrypt(password, salt, 64);
  return `scrypt:${salt}:${derived.toString("hex")}`;
};

describe("userService auth & registration", () => {
  afterEach((t) => {
    t.mock.restoreAll();
  });

  it("rejects invalid registration input", async () => {
    await assert.rejects(
      () =>
        registerUser({
          firstName: "A",
          lastName: "B",
          email: "bad-email",
          phone: "0911223344",
          password: "password123",
        }),
      (err) => err.statusCode === 400 && err.message === "Invalid email format",
    );

    await assert.rejects(
      () =>
        registerUser({
          firstName: "A",
          lastName: "B",
          email: "user@example.com",
          phone: "123",
          password: "password123",
        }),
      (err) => err.statusCode === 400 && /10 digits/.test(err.message),
    );
  });

  it("registers a new user with scrypt hash and verification token", async (t) => {
    let createdPayload;
    let tokenUpdated = false;

    t.mock.method(userRepository, "findByEmail", async () => null);
    t.mock.method(userRepository, "create", async (data) => {
      createdPayload = data;
      return {
        id: 12,
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        phone: data.phone,
        role: "customer",
        status: "active",
      };
    });
    t.mock.method(userRepository, "updateFields", async (_id, data) => {
      assert.match(data.verificationTokenHash, /^[a-f0-9]{64}$/);
      tokenUpdated = true;
      return {};
    });

    const user = await registerUser({
      firstName: " Hana ",
      lastName: " Tesfaye ",
      email: "Hana@Example.com",
      phone: "0911223344",
      password: "strongpassword1",
    });

    assert.equal(user.id, 12);
    assert.equal(createdPayload.email, "hana@example.com");
    assert.match(createdPayload.password, /^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/);
    assert.equal(tokenUpdated, true);
  });

  it("locks account after 5th failed login attempt and resets on success", async (t) => {
    const passwordHash = await makeScryptHash("correct-pass");
    let lastUpdateData;

    t.mock.method(userRepository, "findByEmail", async () => ({
      id: 5,
      email: "hana@example.com",
      password: passwordHash,
      failed_login_attempts: 4,
      locked_until: null,
      role: "customer",
      status: "active",
    }));
    t.mock.method(userRepository, "updateFields", async (_id, data) => {
      lastUpdateData = data;
      return {};
    });

    await assert.rejects(
      () => loginUser({ email: "hana@example.com", password: "wrong-pass" }),
      (err) => err.statusCode === 423,
    );
    assert.equal(lastUpdateData.failedLoginAttempts, 5);
    assert.ok(lastUpdateData.lockedUntil instanceof Date);

    const safeUser = await loginUser({
      email: "hana@example.com",
      password: "correct-pass",
    });
    assert.equal(safeUser.password, undefined);
    assert.equal(lastUpdateData.failedLoginAttempts, 0);
    assert.equal(lastUpdateData.lockedUntil, null);
  });
});
