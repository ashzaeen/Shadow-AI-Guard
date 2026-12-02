import { join } from "node:path";
import { DEFAULT_POLICY, parsePolicy, type Policy, type ShadowEvent } from "@shadowguard/policy";

// node:sqlite is loaded at runtime so the bundler doesn't try to resolve it.
const { DatabaseSync } = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");

const g = globalThis as unknown as { __sgdb?: InstanceType<typeof DatabaseSync> };

export function getDb() {
  if (!g.__sgdb) {
    const db = new DatabaseSync(process.env.SHADOWGUARD_DB ?? join(process.cwd(), "shadowguard.db"));
    db.exec(`
      create table if not exists events (
        id integer primary key autoincrement,
        ts integer not null,
        site text not null,
        category text not null,
        subtype text not null,
        action text not null,
        count integer not null,
        user_id text not null
      );
      create index if not exists events_ts on events(ts);
      create table if not exists policy (id integer primary key check (id = 1), json text not null);
    `);
    g.__sgdb = db;
  }
  return g.__sgdb;
}

export function insertEvents(events: ShadowEvent[]) {
  const db = getDb();
  const st = db.prepare("insert into events (ts, site, category, subtype, action, count, user_id) values (?,?,?,?,?,?,?)");
  db.exec("begin");
  try {
    for (const e of events) st.run(e.ts, e.site, e.category, e.subtype, e.action, e.count, e.userId);
    db.exec("commit");
  } catch (err) {
    db.exec("rollback");
    throw err;
  }
}

export function eventsSince(sinceMs: number): ShadowEvent[] {
  const rows = getDb()
    .prepare("select ts, site, category, subtype, action, count, user_id from events where ts >= ? order by ts")
    .all(sinceMs) as Array<Record<string, any>>;
  return rows.map((r) => ({
    ts: r.ts, site: r.site, category: r.category, subtype: r.subtype,
    action: r.action, count: r.count, userId: r.user_id,
  }));
}

export function loadPolicy(): Policy {
  const row = getDb().prepare("select json from policy where id = 1").get() as { json: string } | undefined;
  if (!row) return DEFAULT_POLICY;
  try { return parsePolicy(JSON.parse(row.json)) ?? DEFAULT_POLICY; } catch { return DEFAULT_POLICY; }
}

export function savePolicy(p: Policy) {
  getDb()
    .prepare("insert into policy (id, json) values (1, ?) on conflict(id) do update set json = excluded.json")
    .run(JSON.stringify(p));
}
