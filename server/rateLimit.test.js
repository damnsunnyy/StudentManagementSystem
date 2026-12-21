import test from "node:test";
import assert from "node:assert/strict";
import { createRateLimit } from "./rateLimit.js";

function response() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(value) { this.statusCode = value; return this; },
    json(value) { this.body = value; return this; },
  };
}

test("allows requests up to the configured limit and rejects the next request", () => {
  const middleware = createRateLimit({ limit: 2, windowMs: 60_000, now: () => 1000 });
  let passed = 0;
  for (let index = 0; index < 3; index += 1) {
    const res = response();
    middleware({ ip: "127.0.0.1" }, res, () => { passed += 1; });
    if (index === 2) {
      assert.equal(res.statusCode, 429);
      assert.equal(res.headers["Retry-After"], "60");
      assert.match(res.body.message, /Too many authentication attempts/);
    }
  }
  assert.equal(passed, 2);
});

test("tracks client buckets independently and resets expired windows", () => {
  let clock = 0;
  const middleware = createRateLimit({ limit: 1, windowMs: 1000, now: () => clock });
  const first = response();
  middleware({ ip: "client-a" }, first, () => {});
  const secondClient = response();
  middleware({ ip: "client-b" }, secondClient, () => {});
  assert.equal(secondClient.statusCode, 200);
  const blocked = response();
  middleware({ ip: "client-a" }, blocked, () => {});
  assert.equal(blocked.statusCode, 429);
  clock = 1001;
  const reset = response();
  middleware({ ip: "client-a" }, reset, () => {});
  assert.equal(reset.statusCode, 200);
});

test("rejects invalid rate-limit configuration", () => {
  assert.throws(() => createRateLimit({ limit: 0 }), /positive values/);
  assert.throws(() => createRateLimit({ windowMs: 0 }), /positive values/);
});
