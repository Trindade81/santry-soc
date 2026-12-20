import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import https from "node:https";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { test, type TestContext } from "node:test";
import { overview, recentAlerts } from "./wazuh.ts";

function mockIndexer(t: TestContext, result: { status: number; body: object } | Error) {
  t.mock.method(https, "request", (options: https.RequestOptions, respond: (response: unknown) => void) => {
    assert.equal(options.hostname, "indexer.example");
    assert.equal(options.path, "/wazuh-alerts-*/_search");
    assert.equal(options.method, "POST");
    assert.equal(options.rejectUnauthorized, true);
    assert.equal((options.headers as Record<string, string>)?.authorization, "Basic " + Buffer.from("fixture-reader:fixture-password").toString("base64"));

    const request = new EventEmitter();
    return Object.assign(request, {
      end(payload: string) {
        assert.match(payload, /now-24h/);
        queueMicrotask(() => {
          if (result instanceof Error) {
            request.emit("error", result);
            return;
          }
          respond(Object.assign(Readable.from([JSON.stringify(result.body)]), { statusCode: result.status }));
        });
      },
    });
  });
}

const fixture = {
  WAZUH_INDEXER_URL: "https://indexer.example:9200",
  WAZUH_INDEXER_USER: "fixture-reader",
  WAZUH_INDEXER_PASSWORD: "fixture-password",
  WAZUH_INDEXER_CA: fileURLToPath(import.meta.url),
};

async function withIndexerEnv(run: () => Promise<void>) {
  const keys = Object.keys(fixture);
  const old = keys.map((key) => process.env[key]);
  Object.assign(process.env, fixture);
  try {
    await run();
  } finally {
    keys.forEach((key, index) => {
      if (old[index] === undefined) delete process.env[key];
      else process.env[key] = old[index];
    });
  }
}

test("maps alerts and overview from a successful indexer response", async (t) => {
  mockIndexer(t, {
    status: 200,
    body: {
      hits: {
        total: { value: 1 },
        hits: [{ _id: "a1", _source: { rule: { level: 10, id: "100", description: "Test alert" } } }],
      },
      aggregations: { levels: { buckets: [{ key: 10, doc_count: 1 }] } },
    },
  });
  await withIndexerEnv(async () => {
    const [alert] = await recentAlerts();
    assert.equal(alert.id, "a1");
    assert.equal(alert.rule, "Test alert");
    assert.equal(alert.level, 10);
    assert.deepEqual(await overview(), { total: 1, levels: [{ level: 10, count: 1 }], agents: [], incidents: [] });
  });
});

test("rejects invalid credentials with HTTP 401", async (t) => {
  mockIndexer(t, { status: 401, body: { error: "unauthorized" } });
  await withIndexerEnv(async () => {
    await assert.rejects(recentAlerts(), /HTTP 401/);
  });
});

test("rejects when the indexer is unavailable", async (t) => {
  mockIndexer(t, Object.assign(new Error("Connection refused"), { code: "ECONNREFUSED" }));
  await withIndexerEnv(async () => {
    await assert.rejects(overview(), { code: "ECONNREFUSED" });
  });
});
