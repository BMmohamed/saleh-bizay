// الاختبارات على قاعدة مؤقتة منفصلة، ولا تلمس بيانات .local-db
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const env = { ...process.env, LOCAL_DB_DIR: "memory://", LOCAL_DB_PORT: "54330", LOCAL_UPLOADS_DIR: mkdtempSync(join(tmpdir(), "bikes-test-")) };
delete env.DATABASE_URL;
delete env.LOCAL_DB;
const run = (port, ...files) =>
  new Promise((done) =>
    spawn(process.execPath, ["scripts/with-db.mjs", "--test", "--test-concurrency=1", ...files], { stdio: "inherit", env: { ...env, LOCAL_DB_PORT: port } }).on("exit", (code) => done(code ?? 1)),
  );
// اختبار Supabase يغيّر صلاحيات القاعدة، فله قاعدة مؤقتة وحده
const codes = await Promise.all([run("54330", "tests/bikes.test.ts", "tests/admin.test.ts", "tests/sell.test.ts", "tests/specs.test.ts"), run("54331", "tests/supabase.test.ts")]);
process.exit(Math.max(...codes));
