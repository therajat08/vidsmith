import { readFileSync } from "fs";
import { jobConfigSchema, JobConfig } from "./schema";

export function loadConfig(path: string): JobConfig {
  const raw = readFileSync(path, "utf-8");
  const parsed = JSON.parse(raw);
  const result = jobConfigSchema.safeParse(parsed);

  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid config file "${path}":\n${issues}`);
  }

  return result.data;
}