import type { LiveData } from "@/lib/data";
import { readOps } from "@/lib/ops";
import { overview, recentAlerts } from "@/lib/wazuh";

export const runtime = "nodejs";
const responseHeaders = { "Cache-Control": "private, no-store" };
const ttl = 10_000;
let cached: { data: LiveData; expiresAt: number } | undefined;
let pending: Promise<LiveData> | undefined;

function getLiveData() {
  if (cached && Date.now() < cached.expiresAt) return Promise.resolve(cached.data);
  pending ??= Promise.all([overview(), recentAlerts(), readOps()])
    .then(([totals, alerts, ops]) => {
      const now = Date.now();
      const data = { ...totals, alerts, ops, refreshedAt: new Date(now).toISOString() };
      cached = { data, expiresAt: now + ttl };
      return data;
    })
    .finally(() => { pending = undefined; });
  return pending;
}

export async function GET() {
  try {
    return Response.json(await getLiveData(), { headers: responseHeaders });
  } catch (error) {
    console.error("Wazuh live:", error);
    return Response.json({ error: "Wazuh indisponível." }, { status: 503, headers: responseHeaders });
  }
}
