import "./setupEnv.js";
import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import app from "../src/app.js";

describe("Express app HTTP layer", () => {
  let server;
  let baseUrl;

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  it("GET /api/v1/health returns 200", async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.message, "ALTASH Backend is running");
  });

  it("returns 404 JSON for unknown routes", async () => {
    const res = await fetch(`${baseUrl}/api/v1/unknown-endpoint`);
    const body = await res.json();

    assert.equal(res.status, 404);
    assert.equal(body.success, false);
    assert.equal(body.message, "Route not found: GET /api/v1/unknown-endpoint");
  });

  it("returns 400 JSON for malformed JSON payloads", async () => {
    const res = await fetch(`${baseUrl}/api/v1/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.equal(body.message, "Invalid JSON payload");
  });

  it("returns 401 when accessing protected routes without a session cookie", async () => {
    const res = await fetch(`${baseUrl}/api/v1/orders`);
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.equal(body.success, false);
    assert.equal(body.message, "Authentication required");
  });
});
