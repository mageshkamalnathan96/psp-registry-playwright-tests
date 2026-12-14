import { test, expect } from "../support/fixtures";
import { USERS } from "../support/data";
import { RegistryApi } from "../support/api-client";

test.describe("Authentication and authorization @api", () => {
  test("health check is UP @smoke", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ status: "UP" });
  });

  for (const [role, creds] of Object.entries(USERS)) {
    test(`${role} can sign in and receives a token @smoke`, async ({ request }) => {
      const res = await request.post("/api/auth/login", { data: creds });
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.role).toBe(role);
      expect(body.token).toMatch(/^[a-f0-9]{48}$/);
    });
  }

  const badLogins = [
    { name: "wrong password", data: { email: USERS.analyst.email, password: "wrong" } },
    { name: "unknown user", data: { email: "nobody@demo.test", password: "Demo#Analyst1" } },
    { name: "empty body", data: {} },
  ];
  for (const c of badLogins) {
    test(`login is refused for ${c.name} @regression`, async ({ request }) => {
      const res = await request.post("/api/auth/login", { data: c.data });
      expect(res.status()).toBe(401);
      expect((await res.json()).error).toBe("Email or password is incorrect.");
    });
  }

  test("protected endpoints return 401 without a token @regression", async ({ request }) => {
    for (const [method, url] of [["get", "/api/applications"], ["get", "/api/applications/1001"], ["post", "/api/applications"], ["patch", "/api/applications/1001/status"]] as const) {
      const res = await request[method](url, { data: {} });
      expect(res.status(), `${method.toUpperCase()} ${url}`).toBe(401);
    }
  });

  test("a forged token is rejected @regression", async ({ request }) => {
    const res = await request.get("/api/applications", { headers: { Authorization: "Bearer " + "0".repeat(48) } });
    expect(res.status()).toBe(401);
  });

  test("an analyst cannot change application status (403) @regression", async ({ request }) => {
    const api = new RegistryApi(request);
    await api.login("analyst");
    const res = await api.setStatus(1002, "UNDER_REVIEW");
    expect(res.status()).toBe(403);
  });

  test("unknown API routes return JSON 404 @regression", async ({ request }) => {
    const res = await request.get("/api/does-not-exist");
    expect(res.status()).toBe(404);
    expect(res.headers()["content-type"]).toContain("application/json");
  });
});
