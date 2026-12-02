import { join } from "node:path";
import { neon } from "@neondatabase/serverless";
import { DEFAULT_POLICY, parsePolicy, type Policy, type ShadowEvent } from "@shadowguard/policy";

/**
 * Two storage backends behind one async API:
 *  - DATABASE_URL set (Vercel + Neon Postgres): hosted Postgres, survives serverless restarts.
 *  - otherwise: a local SQLite file (node:sqlite), which is what the one-click local setup uses.
 * Only metadata is ever stored (see the strict event schema in @shadowguard/policy).
 */

const EVENT_COLS = 7;
type Row = { ts: number | string; site: string; category: string; subtype: string; action: string; count: number; user_id: string };

// ---------- Postgres (Neon) ----------
let pg: ReturnType<typeof neon> | undefined;
let pgReady: Promise<void> | undefined;

function postgres() {
  pg ??= neon(process.env.DATABASE_URL as string);
  pgReady ??= (async () => {
    await pg!.query(`create table if not exists events (
      id bigserial primary key, ts bigint not null, site text not null, category text not null,
      subtype text not null, action text not null, count integer not null, user_id text not null)`);
    await pg!.query("create index if not exists events_ts on events(ts)");
    await pg!.query("create table if not exists policy (id integer primary key check (id = 1), json text not null)");
  })();
  return pgReady.then(() => pg!);
}

// ---------- SQLite (local) ----------
type Sqlite = InstanceType<typeof import("node:sqlite").DatabaseSync>;
const g = globalThis as unknown as { __sgdb?: Sqlite };

function sqlite(): Sqlite {
  if (!g.__sgdb) {
    // Loaded lazily and at runtime so the bundler never resolves it, and Postgres deployments never touch it.
    const { DatabaseSync } = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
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

const usePostgres = () => Boolean(process.env.DATABASE_URL);

export function storageKind(): "postgres" | "sqlite" {
  return usePostgres() ? "postgres" : "sqlite";
}

export async function insertEvents(events: ShadowEvent[]): Promise<void> {
  if (events.length === 0) return;
  if (usePostgres()) {
    const sql = await postgres();
    const params: unknown[] = [];
    const tuples = events.map((e, i) => {
      params.push(e.ts, e.site, e.category, e.subtype, e.action, e.count, e.userId);
      const b = i * EVENT_COLS;
      return `($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5},$${b + 6},$${b + 7})`;
    });
    // One statement, so the whole batch is stored or none of it is.
    await sql.query(`insert into events (ts, site, category, subtype, action, count, user_id) values ${tuples.join(",")}`, params);
    return;
  }
  const db = sqlite();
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

export async function eventsSince(sinceMs: number): Promise<ShadowEvent[]> {
  let rows: Row[];
  if (usePostgres()) {
    const sql = await postgres();
    rows = (await sql.query(
      "select ts, site, category, subtype, action, count, user_id from events where ts >= $1 order by ts",
      [sinceMs],
    )) as Row[];
  } else {
    rows = sqlite()
      .prepare("select ts, site, category, subtype, action, count, user_id from events where ts >= ? order by ts")
      .all(sinceMs) as unknown as Row[];
  }
  return rows.map((r) => ({
    ts: Number(r.ts), site: r.site, category: r.category, subtype: r.subtype,
    action: r.action, count: Number(r.count), userId: r.user_id,
  })) as ShadowEvent[];
}

export async function eventCount(): Promise<number> {
  if (usePostgres()) {
    const sql = await postgres();
    const rows = (await sql.query("select count(*) as n from events")) as Array<{ n: number | string }>;
    return Number(rows[0]?.n ?? 0);
  }
  const row = sqlite().prepare("select count(*) as n from events").get() as { n: number };
  return row.n;
}

export async function loadPolicy(): Promise<Policy> {
  let json: string | undefined;
  if (usePostgres()) {
    const sql = await postgres();
    json = ((await sql.query("select json from policy where id = 1")) as Array<{ json: string }>)[0]?.json;
  } else {
    json = (sqlite().prepare("select json from policy where id = 1").get() as { json: string } | undefined)?.json;
  }
  if (!json) return DEFAULT_POLICY;
  try { return parsePolicy(JSON.parse(json)) ?? DEFAULT_POLICY; } catch { return DEFAULT_POLICY; }
}

export async function savePolicy(p: Policy): Promise<void> {
  const json = JSON.stringify(p);
  if (usePostgres()) {
    const sql = await postgres();
    await sql.query("insert into policy (id, json) values (1, $1) on conflict (id) do update set json = excluded.json", [json]);
    return;
  }
  sqlite()
    .prepare("insert into policy (id, json) values (1, ?) on conflict(id) do update set json = excluded.json")
    .run(json);
}
