import "./setupEnv.js";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { productRepository } from "../src/repositories/product.repository.js";
import { productService } from "../src/services/product.service.js";

describe("productService", () => {
  afterEach((t) => {
    t.mock.restoreAll();
  });

  it("serializes decimals and computes rating aggregates when unpaginated", async (t) => {
    t.mock.method(productRepository, "findMany", async () => [
      {
        id: 1,
        name: "Oak Chair",
        slug: "oak-chair",
        price: "149.50",
        comparePrice: "199.00",
        reviews: [{ rating: 5 }, { rating: 4 }],
      },
    ]);

    const result = await productService.list({ category: "All" });

    assert.equal(result.products.length, 1);
    assert.deepEqual(result.products[0], {
      id: 1,
      name: "Oak Chair",
      slug: "oak-chair",
      price: 149.5,
      comparePrice: 199,
      media: [],
      averageRating: 4.5,
      reviewCount: 2,
    });
    assert.deepEqual(result.pagination, {
      page: 1,
      limit: 1,
      total: 1,
      totalPages: 1,
    });
  });

  it("applies skip/take pagination and caps limit at 100", async (t) => {
    let capturedOptions;
    t.mock.method(productRepository, "findMany", async (_where, options) => {
      capturedOptions = options;
      return [];
    });
    t.mock.method(productRepository, "count", async () => 12);

    const paginated = await productService.list({ page: "2", limit: "5" });
    assert.deepEqual(capturedOptions, { skip: 5, take: 5 });
    assert.deepEqual(paginated.pagination, {
      page: 2,
      limit: 5,
      total: 12,
      totalPages: 3,
    });

    await productService.list({ page: "1", limit: "500" });
    assert.deepEqual(capturedOptions, { skip: 0, take: 100 });
  });

  it("getBySlug returns null when missing and serialized product when found", async (t) => {
    t.mock.method(productRepository, "findBySlug", async (slug) =>
      slug === "missing"
        ? null
        : {
            id: 2,
            name: "Desk Lamp",
            slug,
            price: "59.99",
            comparePrice: null,
            reviews: [],
          },
    );

    assert.equal(await productService.getBySlug("missing"), null);
    const found = await productService.getBySlug("desk-lamp");
    assert.equal(found.price, 59.99);
    assert.equal(found.comparePrice, null);
    assert.equal(found.averageRating, 0);
  });
});
