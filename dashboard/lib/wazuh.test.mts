import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import https from "node:https";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { test, type TestContext } from "node:test";
import { passes, SEV_FILTERS } from "./data.ts";
import { overview, recentAlerts } from "./wazuh.ts";

function mockIndexer(t: TestContext, result: { status: number; body: object } | Error, inspect?: (payload: string) => void) {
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
        inspect?.(payload);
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
    assert.deepEqual(await overview(), { total: 1, levels: [{ level: 10, count: 1 }], agents: [], incidents: [], services: [], destinations: [] });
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

test("excludes level-3 routine authentication and STUN from the feed only", async (t) => {
  const signatures = [
    "ET INFO Session Traversal Utilities for NAT (STUN)",
    "ET INFO Session Traversal Utilities for NAT (STUN Binding Request)",
    "ET INFO Session Traversal Utilities for NAT (STUN Binding Response)",
  ];
  mockIndexer(t, { status: 200, body: {} }, (payload) => {
    const query = JSON.parse(payload);
    if (query.size === 0) {
      assert.equal(query.query.bool?.must_not, undefined);
      return;
    }
    assert.deepEqual(query.query.bool.must_not, [{
      bool: {
        filter: [{ term: { "rule.level": 3 } }],
        should: [
          { terms: { "rule.id": ["5501", "5502", "5715"] } },
          { terms: { "data.alert.signature": signatures } },
          { terms: { "rule.description": signatures.flatMap((rule) => [rule, `Suricata: Alert - ${rule}`]) } },
        ],
        minimum_should_match: 1,
      },
    }]);
  });
  await withIndexerEnv(async () => {
    await recentAlerts();
    await overview();
  });
});

test("uses a valid packet source IP before the reporting agent IP", async (t) => {
  const sources = [
    { data: { src_ip: "192.0.2.1", srcip: "198.51.100.1" }, agent: { ip: "203.0.113.1" } },
    { data: { src_ip: "", srcip: "2001:db8::2" }, agent: { ip: "203.0.113.2" } },
    { data: { src_ip: "-" }, agent: { ip: "203.0.113.3" } },
    { agent: { ip: "any" } },
  ];
  mockIndexer(t, {
    status: 200,
    body: { hits: { hits: sources.map((_source, _id) => ({ _source, _id })) } },
  });
  await withIndexerEnv(async () => {
    assert.deepEqual((await recentAlerts()).map(({ srcIp }) => srcIp), ["192.0.2.1", "2001:db8::2", "203.0.113.3", ""]);
  });
});

test("each visible severity filter passes its actual Wazuh levels", () => {
  const levels = [3, 4, 6, 7, 9, 10, 12, 13, 15];
  assert.deepEqual(SEV_FILTERS.map(({ id }) => levels.filter((level) => passes(level, id))), [
    [3, 4, 6, 7, 9, 10, 12, 13, 15],
    [7, 9, 10, 12, 13, 15],
    [10, 12, 13, 15],
    [13, 15],
  ]);
});

test("keeps rules with the same description separate and maps their hourly and agent counts", async (t) => {
  const hour = Date.parse("2026-12-20T08:00:00Z");
  const latest = "2026-12-20T08:47:30.000Z";
  const rule = (id: string, count: number) => ({
    key: [id, "Alerta prioritário"],
    doc_count: count,
    level: { value: 12 },
    last: { value_as_string: latest },
    timeline: { buckets: [{ key: hour, doc_count: count }] },
    reporters: { buckets: [{
      key: id === "1001" ? "001" : "002",
      doc_count: count,
      name: { buckets: [{ key: "sensor" }] },
      last: { value_as_string: latest },
    }] },
  });
  mockIndexer(t, {
    status: 200,
    body: { aggregations: { high: { rules: { buckets: [rule("1001", 4), rule("1002", 2)] } } } },
  }, (payload) => {
    const { high } = JSON.parse(payload).aggs;
    const { rules } = high.aggs;
    assert.deepEqual(high.filter, { range: { "rule.level": { gte: 10 } } });
    assert.deepEqual(rules.multi_terms.terms, [{ field: "rule.id" }, { field: "rule.description" }]);
    assert.deepEqual(rules.aggs.timeline.date_histogram, { field: "@timestamp", fixed_interval: "1h", min_doc_count: 1 });
    assert.equal(rules.aggs.reporters.terms.field, "agent.id");
  });
  await withIndexerEnv(async () => {
    const { incidents } = await overview();
    assert.deepEqual(incidents, [
      { ruleId: "1001", rule: "Alerta prioritário", level: 12, count: 4, last: latest,
        timeline: [{ start: hour, count: 4 }], reporters: [{ id: "001", name: "sensor", count: 4, last: latest }] },
      { ruleId: "1002", rule: "Alerta prioritário", level: 12, count: 2, last: latest,
        timeline: [{ start: hour, count: 2 }], reporters: [{ id: "002", name: "sensor", count: 2, last: latest }] },
    ]);
  });
});

test("maps Suricata destination and service aggregates without using the alert feed filter", async (t) => {
  mockIndexer(t, { status: 200, body: { aggregations: { suricata: {
    services: { buckets: [{ key: ["TCP", 443], doc_count: 21, applications: { buckets: [{ key: "tls" }] } }] },
    destinations: { buckets: [{ key: ["192.0.2.10", "TCP", "443"], doc_count: 12 }] },
  } } } }, (payload) => {
    const query = JSON.parse(payload);
    assert.deepEqual(query.aggs.suricata.filter, { exists: { field: "data.alert.signature" } });
    assert.equal(query.query.bool?.must_not, undefined);
  });
  await withIndexerEnv(async () => {
    const { services, destinations } = await overview();
    assert.deepEqual(services, [{ protocol: "TCP", port: "443", application: "tls", count: 21 }]);
    assert.deepEqual(destinations, [{ ip: "192.0.2.10", protocol: "TCP", port: "443", count: 12 }]);
  });
});
