import { expect, type APIRequestContext } from "@playwright/test";
import { USERS, type Role, type ApplicationInput } from "./data";

// Thin API client so tests read like business steps, not HTTP plumbing.
export class RegistryApi {
  private token = "";
  constructor(private readonly request: APIRequestContext) {}

  async login(role: Role) {
    const res = await this.request.post("/api/auth/login", { data: USERS[role] });
    expect(res.status(), "login should succeed").toBe(200);
    const body = await res.json();
    this.token = body.token;
    return body as { token: string; role: string; name: string };
  }

  get session() { return this.token; }
  private headers(): Record<string, string> { return this.token ? { Authorization: `Bearer ${this.token}` } : {}; }

  list(params: Record<string, string> = {}) {
    return this.request.get("/api/applications", { params, headers: this.headers() });
  }
  get(id: number | string) {
    return this.request.get(`/api/applications/${id}`, { headers: this.headers() });
  }
  create(data: Partial<ApplicationInput> | Record<string, unknown>) {
    return this.request.post("/api/applications", { data, headers: this.headers() });
  }
  setStatus(id: number, status: string, reason?: string) {
    return this.request.patch(`/api/applications/${id}/status`, { data: { status, reason }, headers: this.headers() });
  }

  async createOk(data: Partial<ApplicationInput>) {
    const res = await this.create(data);
    expect(res.status(), await res.text()).toBe(201);
    return res.json();
  }
}
