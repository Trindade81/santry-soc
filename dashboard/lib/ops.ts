import "server-only";
import { readFile } from "node:fs/promises";
import type { OpsData } from "./data";

const PATH = "/run/santry-ops/status.json";
const MAX_AGE = 5 * 60_000;

export async function readOps(): Promise<OpsData | null> {
  try {
    const data: OpsData = JSON.parse(await readFile(PATH, "utf8"));
    const age = Date.now() - Date.parse(data.refreshedAt);
    return Number.isFinite(age) && age >= 0 && age <= MAX_AGE ? data : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.error("Santry ops:", error);
    return null;
  }
}
