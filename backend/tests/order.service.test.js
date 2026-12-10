import "./setupEnv.js";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { orderRepository } from "../src/repositories/order.repository.js";
import { orderService } from "../src/services/order.service.js";

describe("orderService", () => {
  afterEach((t) => {
    t.mock.restoreAll();
  });

  it("merges duplicate items, decrements stock transactionally, and serializes totals", async (t) => {
    let capturedOrderInput;

    t.mock.method(orderRepository, "withTransaction", async (callback) =>
      callback({}),
    );
    t.mock.method(
      orderRepository,
      "findProductsInTransaction",
      async (_tx, productIds) => {
        assert.deepEqual(productIds, [10]);
        return [{ id: 10, name: "Floor Lamp", price: "45.50", stock: 5 }];
      },
    );
    t.mock.method(
      orderRepository,
      "decrementStockInTransaction",
      async (_tx, productId, quantity) => {
        assert.equal(productId, 10);
        assert.equal(quantity, 3);
        return { count: 1 };
      },
    );
    t.mock.method(orderRepository, "createInTransaction", async (_tx, data) => {
      capturedOrderInput = data;
      return {
        id: 101,
        ...data,
        items: data.items.create,
      };
    });

    const order = await orderService.createForUser(
      7,
      {
        shippingName: "Jane Doe",
        shippingPhone: "0911223344",
        shippingAddress: "123 Bole Rd",
        shippingCity: "Addis Ababa",
        notes: null,
      },
      [
        { productId: 10, quantity: 1 },
        { productId: 10, quantity: 2 },
      ],
    );

    assert.match(capturedOrderInput.orderNumber, /^ALT-/);
    assert.equal(order.totalAmount, 136.5);
    assert.equal(order.items[0].quantity, 3);
    assert.equal(order.items[0].unitPrice, 45.5);
    assert.equal(order.items[0].lineTotal, 136.5);
  });

  it("throws 409 when stock is insufficient", async (t) => {
    t.mock.method(orderRepository, "withTransaction", async (callback) =>
      callback({}),
    );
    t.mock.method(orderRepository, "findProductsInTransaction", async () => [
      { id: 10, name: "Floor Lamp", price: "45.50", stock: 1 },
    ]);
    t.mock.method(
      orderRepository,
      "decrementStockInTransaction",
      async () => ({ count: 0 }),
    );

    await assert.rejects(
      () =>
        orderService.createForUser(
          7,
          {
            shippingName: "Jane Doe",
            shippingPhone: "0911223344",
            shippingAddress: "123 Bole Rd",
            shippingCity: "Addis Ababa",
          },
          [{ productId: 10, quantity: 2 }],
        ),
      (err) => err.statusCode === 409 && /Only 1 unit\(s\)/.test(err.message),
    );
  });

  it("handles order cancellation error states and serialization", async (t) => {
    t.mock.method(orderRepository, "cancelWithStockRestore", async (orderId) => {
      if (orderId === 1) return { status: "not-found" };
      if (orderId === 2) {
        return { status: "not-cancellable", currentStatus: "shipped" };
      }
      return {
        status: "cancelled",
        order: {
          id: 3,
          status: "cancelled",
          totalAmount: "90.00",
          items: [{ id: 1, unitPrice: "45.00", lineTotal: "90.00", quantity: 2 }],
        },
      };
    });

    await assert.rejects(
      () => orderService.cancelForUser(7, 1),
      (err) => err.statusCode === 404,
    );
    await assert.rejects(
      () => orderService.cancelForUser(7, 2),
      (err) => err.statusCode === 409,
    );

    const cancelled = await orderService.cancelForUser(7, 3);
    assert.equal(cancelled.status, "cancelled");
    assert.equal(cancelled.totalAmount, 90);
    assert.equal(cancelled.items[0].lineTotal, 90);
  });
});
