import assert from "node:assert/strict";
import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { accountCorsOptions } from "../../routes/account_routes.ts";

for (const [path, method] of [
  ["/session/start", "POST"],
  ["/session/me", "GET"],
  ["/game-state/synthetic-game", "GET"],
  ["/accounts/sign-in", "POST"],
  ["/accounts/missions/state", "GET"],
]) {
  Deno.test(`function region CORS allows preflight for ${path}`, async () => {
    const app = new Hono();
    app.use("/*", cors(accountCorsOptions));
    let routeReached = false;
    app.all("/*", (c) => {
      routeReached = true;
      return c.text("Route must not handle preflight", 500);
    });

    const response = await app.request(`/make-server-825e19ab${path}`, {
      method: "OPTIONS",
      headers: {
        Origin: "https://example.test",
        "Access-Control-Request-Method": method,
        "Access-Control-Request-Headers": "x-region, x-session-token",
      },
    });

    assert.equal(response.status, 204);
    assert.equal(routeReached, false);
    assert.equal(response.headers.get("access-control-allow-origin"), "*");
    assert.equal(response.headers.get("access-control-max-age"), "600");
    assert.deepEqual(
      response.headers.get("access-control-allow-headers")?.toLowerCase()
        .split(/\s*,\s*/).sort(),
      [
        "content-type", "authorization", "apikey", "x-session-token",
        "x-account-token", "x-region",
      ].sort(),
    );
    assert.deepEqual(
      response.headers.get("access-control-allow-methods")?.split(/\s*,\s*/),
      ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    );
    assert.deepEqual(accountCorsOptions.exposeHeaders, [
      "Content-Length", "Retry-After",
    ]);
    assert.equal(await response.text(), "");
  });
}
