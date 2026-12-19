import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("Database RLS Migration Coverage", () => {
  it("enables Row Level Security on every core table", () => {
    const tablesSql = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/0002_core_tables.sql"),
      "utf8"
    );
    const rlsSql = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/0003_rls_policies.sql"),
      "utf8"
    );

    const tableMatches = [...tablesSql.matchAll(/create table if not exists public\.([a-z_]+)/g)];
    const tableNames = tableMatches.map((m) => m[1]);

    expect(tableNames.length).toBeGreaterThanOrEqual(25);

    for (const table of tableNames) {
      expect(rlsSql).toContain(`alter table public.${table} enable row level security;`);
    }
  });
});

