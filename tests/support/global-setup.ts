import { request, type FullConfig } from "@playwright/test";

// Reset the in-memory data once before the run so every run starts from the same seed.
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL as string;
  const ctx = await request.newContext({ baseURL });
  const res = await ctx.post("/api/test/reset");
  if (!res.ok()) throw new Error(`Test data reset failed: ${res.status()} ${await res.text()}`);
  await ctx.dispose();
}
