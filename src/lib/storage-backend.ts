import { copyFile, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

/** bikes = صور الدراجات. requests = صور البائعين، لا يفتحها إلا صاحب المحل */
export type Folder = "bikes" | "requests";

interface Backend {
  put(folder: Folder, name: string, bytes: Buffer): Promise<void>;
  /** undefined = غير موجودة */
  get(folder: Folder, name: string): Promise<Buffer | undefined>;
  /** false = الأصل غير موجود */
  copy(from: Folder, name: string, to: Folder, copy: string): Promise<boolean>;
  remove(folder: Folder, names: string[]): Promise<void>;
}

const root = () => resolve(/* turbopackIgnore: true */ process.env.LOCAL_UPLOADS_DIR ?? ".local-uploads");
const path = (folder: Folder, name: string) => (folder === "bikes" ? join(root(), name) : join(root(), folder, name));

const disk: Backend = {
  async put(folder, name, bytes) {
    await mkdir(path(folder, ""), { recursive: true });
    await writeFile(path(folder, name), bytes);
  },
  get: (folder, name) => readFile(path(folder, name)).catch(() => undefined),
  copy: (from, name, to, copy) => copyFile(path(from, name), path(to, copy)).then(() => true, () => false),
  async remove(folder, names) {
    for (const name of names) await unlink(path(folder, name)).catch(() => {});
  },
};

/** مخزن خاص: لا رابط عام له، وكل صورة تمر عبر الموقع. المفتاح السري على الخادم فقط */
export const PHOTOS_BUCKET = "photos";
let cached: ReturnType<typeof connect> | undefined;
function connect() {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) throw new Error("SUPABASE_URL أو SUPABASE_SECRET_KEY غير موجود");
  return createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
const bucket = () => (cached ??= connect()).storage.from(PHOTOS_BUCKET);
const missing = (error: { message: string; status?: number; statusCode?: string }) =>
  error.status === 404 || error.statusCode === "404" || /not.?found/i.test(error.message);

const supabase: Backend = {
  async put(folder, name, bytes) {
    const { error } = await bucket().upload(`${folder}/${name}`, bytes, { contentType: "image/webp", cacheControl: "31536000" });
    if (error) throw error;
  },
  async get(folder, name) {
    const { data, error } = await bucket().download(`${folder}/${name}`);
    if (!error) return Buffer.from(await data.arrayBuffer());
    if (missing(error)) return undefined;
    throw error;
  },
  async copy(from, name, to, copy) {
    const { error } = await bucket().copy(`${from}/${name}`, `${to}/${copy}`);
    if (error && !missing(error)) throw error;
    return !error;
  },
  /** فشل الحذف لا يوقف العملية: يبقى ملف زائد فقط */
  async remove(folder, names) {
    if (!names.length) return;
    const { error } = await bucket().remove(names.map((name) => `${folder}/${name}`));
    if (error) console.error("photo delete failed", error.message);
  },
};

export const backend = (): Backend => (process.env.LOCAL_DB === "1" ? disk : supabase);
