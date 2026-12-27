// يشغّله صاحب الموقع بنفسه: npm run vercel:setup
// يسجّل الدخول إلى Vercel، وينقل إلى المشروع المكتوب في .vercel/project.json القيم من .env.supabase.local. لا يطبع أي قيمة
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

// النسخة التجريبية فقط. نسخة الزبائن (production) تُضاف عند الإطلاق
const TARGET = "preview";
const KEYS = { DATABASE_URL: true, SUPABASE_SECRET_KEY: true, ADMIN_EMAIL: true, SUPABASE_URL: false, SUPABASE_PUBLISHABLE_KEY: false };

const values = parseEnv(readFileSync(".env.supabase.local", "utf8"));
const empty = Object.keys(KEYS).filter((key) => !values[key]);
if (empty.length) stop(`هذه الأسطر فارغة في .env.supabase.local: ${empty.join("، ")}`);

function stop(message) {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}
// كل المعاملات ثابتة هنا، والقيم تمر عبر stdin ولا تظهر في سطر الأمر
const vercel = (args, options) => spawnSync(`npx --yes vercel@latest ${args}`, { shell: true, encoding: "utf8", ...options });

if (vercel("whoami --non-interactive", { stdio: "ignore" }).status !== 0) {
  console.log("سجّل الدخول إلى Vercel من المتصفح:");
  if (vercel("login", { stdio: "inherit" }).status !== 0) stop("لم يكتمل الدخول. شغّل الأمر مرة ثانية.");
}
for (const [key, secret] of Object.entries(KEYS)) {
  const { status, stderr } = vercel(`env add ${key} --environment ${TARGET} --type ${secret ? "secret" : "config"} --force --yes`, { input: values[key] });
  if (status !== 0) stop(`لم يُضف ${key}. تأكد أنك دخلت بحساب BMmohamed. ${stderr.replaceAll(values[key], "***").trim().split("\n").at(-1)}`);
  console.log(`✓ ${key}`);
}
console.log("\nتم. ارجع إلى المحادثة واكتب: تم");
