// Server-only access to the Wazuh indexer (OpenSearch API).
// Credentials and the CA certificate come from environment variables and never reach the browser.
import "server-only";
import https from "node:https";
import { readFileSync } from "node:fs";
import { isIP } from "node:net";

type Json = Record<string, any>;

export type Alert = {
  id: string;
  time: string;
  level: number;
  rule: string;
  ruleId: string;
  agent: string;
  agentIp: string;
  srcIp: string;
};

export type AgentRow = { name: string; ip: string; count: number; last: string };
export type IncidentRow = {
  rule: string;
  ruleId: string;
  level: number;
  count: number;
  last: string;
  timeline: { start: number; count: number }[];
  reporters: { id: string; name: string; count: number; last: string }[];
};

export type ServiceRow = { protocol: string; port: string; application: string; count: number };
export type DestinationRow = { ip: string; protocol: string; port: string; count: number };

export type Overview = {
  total: number;
  levels: { level: number; count: number }[];
  agents: AgentRow[];
  incidents: IncidentRow[];
  services: ServiceRow[];
  destinations: DestinationRow[];
};

const INDEX = "wazuh-alerts-*";
const ROUTINE_AUTH_RULE_IDS = ["5501", "5502", "5715"];
const SURICATA_STUN = ["STUN", "STUN Binding Request", "STUN Binding Response"].map(
  (label) => `ET INFO Session Traversal Utilities for NAT (${label})`,
);

function config() {
  const url = new URL(process.env.WAZUH_INDEXER_URL ?? "https://localhost:9200");
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Use uma URL HTTPS sem credenciais para o indexer.");
  }
  const user = process.env.WAZUH_INDEXER_USER;
  const password = process.env.WAZUH_INDEXER_PASSWORD;
  const caPath = process.env.WAZUH_INDEXER_CA;
  if (!user || !password || !caPath) {
    throw new Error("Defina WAZUH_INDEXER_USER, WAZUH_INDEXER_PASSWORD e WAZUH_INDEXER_CA no ambiente do servidor.");
  }
  return { url, user, password, ca: readFileSync(caPath) };
}

function search(body: Json): Promise<Json> {
  const cfg = config();
  const payload = JSON.stringify(body);
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: cfg.url.hostname,
        port: cfg.url.port || 9200,
        path: `/${INDEX}/_search`,
        method: "POST",
        ca: cfg.ca,
        rejectUnauthorized: true,
        headers: {
          "content-type": "application/json",
          "content-length": Buffer.byteLength(payload),
          authorization: "Basic " + Buffer.from(`${cfg.user}:${cfg.password}`).toString("base64"),
        },
        timeout: 10_000,
      },
      (res) => {
        let data = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          if ((res.statusCode ?? 500) >= 300) {
            reject(new Error(`O indexer respondeu HTTP ${res.statusCode}.`));
            return;
          }
          try {
            resolve(JSON.parse(data));
          } catch {
            reject(new Error("Resposta inválida do indexer."));
          }
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error("O indexer não respondeu a tempo.")));
    req.on("error", reject);
    req.end(payload);
  });
}

const str = (v: unknown, fallback = "—") => (typeof v === "string" && v.length ? v : fallback);
const num = (v: unknown) => (typeof v === "number" ? v : 0);

function alertOrigin(...fields: unknown[]): string {
  return fields.map((field) => str(field, "").trim()).find((value) => isIP(value) !== 0) ?? "";
}

/** Most recent alerts for the Threats feed. Keep the overview query unfiltered. */
export async function recentAlerts(minLevel = 3, size = 50): Promise<Alert[]> {
  const res = await search({
    size,
    sort: [{ "@timestamp": { order: "desc" } }],
    query: {
      bool: {
        filter: [
          { range: { "@timestamp": { gte: "now-24h" } } },
          { range: { "rule.level": { gte: minLevel } } },
        ],
        must_not: [{
          bool: {
            filter: [{ term: { "rule.level": 3 } }],
            should: [
              { terms: { "rule.id": ROUTINE_AUTH_RULE_IDS } },
              { terms: { "data.alert.signature": SURICATA_STUN } },
              { terms: { "rule.description": SURICATA_STUN.flatMap((rule) => [rule, `Suricata: Alert - ${rule}`]) } },
            ],
            minimum_should_match: 1,
          },
        }],
      },
    },
  });
  return (res.hits?.hits ?? []).map((h: Json): Alert => {
    const s = h._source ?? {};
    return {
      id: h._id,
      time: str(s["@timestamp"], ""),
      level: num(s.rule?.level),
      rule: str(s.rule?.description),
      ruleId: str(s.rule?.id),
      agent: str(s.agent?.name),
      agentIp: str(s.agent?.ip, ""),
      srcIp: alertOrigin(s.data?.src_ip, s.data?.srcip, s.agent?.ip),
    };
  });
}

/** Totals, level distribution, agents that reported, and high-level rules, for the last 24 hours. */
export async function overview(): Promise<Overview> {
  const res = await search({
    size: 0,
    track_total_hits: true,
    query: { range: { "@timestamp": { gte: "now-24h" } } },
    aggs: {
      levels: { terms: { field: "rule.level", size: 20 } },
      agents: {
        terms: { field: "agent.name", size: 50 },
        aggs: {
          ip: { terms: { field: "agent.ip", size: 1 } },
          last: { max: { field: "@timestamp" } },
        },
      },
      suricata: {
        filter: { exists: { field: "data.alert.signature" } },
        aggs: {
          services: {
            multi_terms: { terms: [{ field: "data.proto" }, { field: "data.dest_port" }], size: 10 },
            aggs: { applications: { terms: { field: "data.app_proto", size: 1, exclude: ["", "failed", "unknown"] } } },
          },
          destinations: {
            multi_terms: { terms: [{ field: "data.dest_ip" }, { field: "data.proto" }, { field: "data.dest_port" }], size: 10 },
          },
        },
      },
      high: {
        filter: { range: { "rule.level": { gte: 10 } } },
        aggs: {
          rules: {
            multi_terms: { terms: [{ field: "rule.id" }, { field: "rule.description" }], size: 20 },
            aggs: {
              timeline: { date_histogram: { field: "@timestamp", fixed_interval: "1h", min_doc_count: 1 } },
              reporters: {
                terms: { field: "agent.id", size: 20 },
                aggs: {
                  name: { terms: { field: "agent.name", size: 1 } },
                  last: { max: { field: "@timestamp" } },
                },
              },
              level: { max: { field: "rule.level" } },
              last: { max: { field: "@timestamp" } },
            },
          },
        },
      },
    },
  });

  const aggs = res.aggregations ?? {};
  return {
    total: num(res.hits?.total?.value),
    levels: (aggs.levels?.buckets ?? []).map((b: Json) => ({ level: num(b.key), count: num(b.doc_count) })),
    agents: (aggs.agents?.buckets ?? []).map((b: Json): AgentRow => ({
      name: str(b.key),
      ip: str(b.ip?.buckets?.[0]?.key, ""),
      count: num(b.doc_count),
      last: str(b.last?.value_as_string, ""),
    })),
    services: (aggs.suricata?.services?.buckets ?? []).map((b: Json): ServiceRow => ({
      protocol: str(b.key[0]),
      port: String(b.key[1]),
      application: str(b.applications?.buckets?.[0]?.key, ""),
      count: num(b.doc_count),
    })),
    destinations: (aggs.suricata?.destinations?.buckets ?? []).map((b: Json): DestinationRow => ({
      ip: str(b.key[0]),
      protocol: str(b.key[1]),
      port: String(b.key[2]),
      count: num(b.doc_count),
    })),
    incidents: (aggs.high?.rules?.buckets ?? []).map((b: Json): IncidentRow => ({
      rule: str(b.key[1]),
      ruleId: str(b.key[0]),
      level: num(b.level?.value),
      count: num(b.doc_count),
      last: str(b.last?.value_as_string, ""),
      timeline: (b.timeline?.buckets ?? []).map((hour: Json) => ({ start: num(hour.key), count: num(hour.doc_count) })),
      reporters: (b.reporters?.buckets ?? []).map((agent: Json) => ({
        id: str(agent.key),
        name: str(agent.name?.buckets?.[0]?.key, ""),
        count: num(agent.doc_count),
        last: str(agent.last?.value_as_string, ""),
      })),
    })),
  };
}
