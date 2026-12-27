import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { backend, type Folder } from "./storage-backend.ts";

const fileName = /^[0-9a-f-]{36}\.webp$/;
const formats = ["jpeg", "png", "webp", "avif", "heif"];

/** يصغّر الصورة ويحوّلها إلى webp، ويحذف بياناتها المخفية مثل موقع التصوير. undefined = ليست صورة صالحة */
async function store(bytes: Buffer, folder: Folder): Promise<string | undefined> {
  let output: Buffer;
  try {
    const image = sharp(bytes, { limitInputPixels: 60_000_000 });
    if (!formats.includes((await image.metadata()).format ?? "")) return undefined;
    output = await image.rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  } catch {
    return undefined;
  }
  const name = `${randomUUID()}.webp`;
  await backend().put(folder, name, output);
  return name;
}

export async function saveImage(bytes: Buffer): Promise<string | undefined> {
  const name = await store(bytes, "bikes");
  return name && `/media/${name}`;
}

export const saveRequestImage = (bytes: Buffer) => store(bytes, "requests");

const read = async (folder: Folder, name: string) => (fileName.test(name) ? backend().get(folder, name) : undefined);
export const readImage = (name: string) => read("bikes", name);
export const readRequestImage = (name: string) => read("requests", name);

/** نسخ عامة لصور الطلب بعد تحويله إلى دراجة. الصورة المفقودة تُتجاوز */
export async function copyRequestImages(names: string[]): Promise<string[]> {
  const copies: string[] = [];
  for (const name of names.filter((n) => fileName.test(n))) {
    const copy = `${randomUUID()}.webp`;
    if (await backend().copy("requests", name, "bikes", copy)) copies.push(`/media/${copy}`);
  }
  return copies;
}

export async function deleteRequestImages(names: string[]) {
  await backend().remove("requests", names.filter((n) => fileName.test(n)));
}

/** الصور التجريبية داخل المشروع لا تُحذف */
export async function deleteImages(paths: string[]) {
  const names = paths.filter((p) => p.startsWith("/media/")).map((p) => p.slice(7));
  await backend().remove("bikes", names.filter((n) => fileName.test(n)));
}
