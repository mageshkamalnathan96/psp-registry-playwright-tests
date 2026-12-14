import { test, expect } from "../support/fixtures";
import { buildApplication } from "../support/data";

// Lightweight performance smoke test. Not a full load test (use k6 or JMeter for that),
// but it catches big regressions on every build. Thresholds can be tuned with env vars.
const P95_LIMIT_MS = Number(process.env.P95_LIMIT_MS || 300);
const CONCURRENCY = Number(process.env.PERF_CONCURRENCY || 20);
const ROUNDS = Number(process.env.PERF_ROUNDS || 5);

function percentile(values: number[], p: number) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
}

test.describe("Performance smoke @perf", () => {
  test(`list endpoint: p95 under ${P95_LIMIT_MS} ms with ${CONCURRENCY} parallel users`, async ({ analystApi }, testInfo) => {
    const timings: number[] = [];
    let failures = 0;
    for (let round = 0; round < ROUNDS; round++) {
      await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
        const start = performance.now();
        const res = await analystApi.list({ q: "pay" });
        timings.push(performance.now() - start);
        if (res.status() !== 200) failures++;
      }));
    }
    const result = { requests: timings.length, failures, p50: percentile(timings, 50), p95: percentile(timings, 95), max: Math.max(...timings) };
    await testInfo.attach("latency.json", { body: JSON.stringify(result, null, 2), contentType: "application/json" });
    console.log(`GET /api/applications ${JSON.stringify(result, (k, v) => (typeof v === "number" ? Math.round(v * 10) / 10 : v))}`);
    expect(failures, "error rate").toBe(0);
    expect(result.p95, "p95 latency (ms)").toBeLessThan(P95_LIMIT_MS);
  });

  test(`create endpoint: ${CONCURRENCY} parallel submissions all succeed with unique IDs`, async ({ analystApi }) => {
    const responses = await Promise.all(Array.from({ length: CONCURRENCY }, () => analystApi.create(buildApplication())));
    expect(responses.map((r) => r.status())).toEqual(Array(CONCURRENCY).fill(201));
    const ids = await Promise.all(responses.map(async (r) => (await r.json()).id));
    expect(new Set(ids).size).toBe(CONCURRENCY);
  });
});
