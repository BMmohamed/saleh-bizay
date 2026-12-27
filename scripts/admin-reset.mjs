// نسيت كلمة المرور: يحذف كلمة المرور فقط، ثم تكتب واحدة جديدة من صفحة الدخول. بيانات الدراجات لا تتأثر
import postgres from "postgres";
if (process.env.LOCAL_DB !== "1") throw new Error("هذا الأمر للنسخة المحلية فقط");
const sql = postgres(process.env.DATABASE_URL, { max: 1 });
await sql`delete from admin_account`;
await sql.end();
console.log("تم. افتح /admin واكتب كلمة مرور جديدة.");
