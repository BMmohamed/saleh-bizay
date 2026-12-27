// يشغّل قاعدة البيانات المحلية ثم الأمر المطلوب: node scripts/with-db.mjs next dev
// إذا كان DATABASE_URL لقاعدة خارجية (Supabase) يشغّل الأمر مباشرة بدون قاعدة محلية.
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { connect } from "node:net";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const PORT = Number(process.env.LOCAL_DB_PORT ?? 54329);
const DIR = process.env.LOCAL_DB_DIR ?? "./.local-db";
const external = Boolean(process.env.DATABASE_URL);
if (!external) process.env.LOCAL_DB = "1";
process.env.DATABASE_URL ??= `postgres://postgres:postgres@127.0.0.1:${PORT}/postgres?sslmode=disable`;

const running = () =>
  new Promise((resolve) => {
    const s = connect(PORT, "127.0.0.1");
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
  });

async function migrate(db) {
  await db.exec("create table if not exists _local_migrations (name text primary key)");
  const done = new Set((await db.query("select name from _local_migrations")).rows.map((r) => r.name));
  const files = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort().map((f) => `migrations/${f}`);
  for (const name of [...files, "seed.sql", "local/auth.sql"]) {
    if (done.has(name)) continue;
    await db.transaction(async (tx) => {
      await tx.exec(readFileSync(`supabase/${name}`, "utf8"));
      await tx.query("insert into _local_migrations values ($1)", [name]);
    });
    console.log(`db: ${name}`);
  }
}

let db, server;
if (!external && !(await running())) {
  db = await PGlite.create(DIR);
  await migrate(db);
  server = new PGLiteSocketServer({ db, port: PORT, host: "127.0.0.1", maxConnections: 100 });
  await server.start();
}

const [cmd, ...args] = process.argv.slice(2);
const bin = { next: "node_modules/next/dist/bin/next" }[cmd];
const child = spawn(process.execPath, bin ? [bin, ...args] : [cmd, ...args], { stdio: "inherit" });
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
child.on("exit", async (code) => {
  await server?.stop();
  await db?.close();
  process.exit(code ?? 1);
});
