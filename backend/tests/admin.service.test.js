import "./setupEnv.js";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { adminRepository } from "../src/repositories/admin.repository.js";
import { adminService } from "../src/services/admin.service.js";

describe("adminService", () => {
  afterEach((t) => {
    t.mock.restoreAll();
  });

  it("formats dashboard statistics cleanly", async (t) => {
    t.mock.method(adminRepository, "dashboard", async () => [
      18,
      42,
      3,
      { _sum: { stock: 240 } },
      [{ category: "Lighting", _count: { _all: 6 } }],
      15,
      { _sum: { totalAmount: "4250.75" } },
    ]);

    const stats = await adminService.dashboard();

    assert.deepEqual(stats, {
      productCount: 18,
      userCount: 42,
      lowStockCount: 3,
      unitCount: 240,
      orderCount: 15,
      revenue: 4250.75,
      categoryRows: [{ category: "Lighting", count: 6 }],
    });
  });

  it("maps user _count.orders to orderCount", async (t) => {
    t.mock.method(adminRepository, "users", async () => [
      { id: 1, email: "a@b.com", _count: { orders: 4 } },
    ]);

    const users = await adminService.users();
    assert.deepEqual(users, [{ id: 1, email: "a@b.com", orderCount: 4 }]);
  });
});
