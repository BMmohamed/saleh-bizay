import assert from "node:assert/strict";
import { after, test } from "node:test";
import sharp from "sharp";
import { deleteBike, getAdminBike } from "../src/lib/admin-db.ts";
import { client, closeDb, queryBike } from "../src/lib/db.ts";
import * as sell from "../src/lib/sell-db.ts";
import { parseSell } from "../src/lib/sell-input.ts";
import { deleteImages, readImage, readRequestImage, saveRequestImage } from "../src/lib/storage.ts";

after(closeDb);
const valid = { name: "بائع تجريبي", phone: "٠٩٩١٢٣٤٥٦٧", brand: "ماركة", model: "Z9", year: "", mileageKm: "15,000", engineCc: "650", state: "جيدة", askingPrice: "٢٠٠٠٠", notes: "ملاحظة خاصة" };
const photo = async () => (await saveRequestImage(await sharp({ create: { width: 40, height: 30, channels: 3, background: "#333" } }).png().toBuffer()))!;
const add = async (images: string[]) => {
  const r = parseSell(valid);
  assert.ok(r.ok);
  return sell.insertRequest(r.data, images);
};

test("نموذج البيع: السنة والملاحظات فقط اختيارية", () => {
  const r = parseSell(valid);
  assert.ok(r.ok);
  assert.deepEqual([r.data.phone, r.data.mileageKm, r.data.askingPrice, r.data.year], ["963991234567", 15000, 20000, null]);
  const empty = parseSell({});
  assert.ok(!empty.ok);
  assert.deepEqual(Object.keys(empty.errors).sort(), ["askingPrice", "brand", "engineCc", "mileageKm", "model", "name", "phone", "state"]);
  for (const bad of [{ phone: "123" }, { state: "x" }, { askingPrice: "-5" }, { notes: "س".repeat(1001) }]) assert.ok(!parseSell({ ...valid, ...bad }).ok);
});

test("حد الإرسال يصمد أمام الطلبات المتزامنة", async () => {
  const many = await Promise.all(Array.from({ length: 12 }, (_, i) => sell.reserveAttempt("ip-a", `96650000${1000 + i}`)));
  assert.equal(many.filter(Boolean).length, 6);
  const phone = await Promise.all(Array.from({ length: 5 }, (_, i) => sell.reserveAttempt(`ip-${i}`, "966500000000")));
  assert.equal(phone.filter(Boolean).length, 3);
  await client()`update sell_attempts set created_at = now() - interval '2 days'`;
  assert.equal(await sell.reserveAttempt("ip-a", "966500000000"), true);
});

test("التحويل ينشئ مسودة واحدة بدون سعر البائع وملاحظاته، وصورها نسخ مستقلة", async () => {
  const image = await photo();
  const id = await add([image]);
  assert.equal(await readImage(image), undefined, "صورة الطلب لا تُفتح من الرابط العام");
  const [a, b] = await Promise.all([sell.convertRequest(id), sell.convertRequest(id)]);
  assert.ok(a && a === b);
  const bike = (await getAdminBike(a))!;
  assert.deepEqual([bike.published, bike.price, bike.about, bike.engineCc, bike.images.length], [false, null, null, 650, 1]);
  assert.equal(await queryBike(a), undefined);
  assert.ok(await readImage(bike.images[0].slice(7)));
  const saved = (await sell.listRequests()).find((r) => r.id === id)!;
  assert.deepEqual([saved.status, saved.bikeId], ["bought", a]);
  await deleteImages(await deleteBike(a));
  assert.equal((await sell.listRequests()).find((r) => r.id === id)?.bikeId, null);
  await sell.deleteRequest(id);
  assert.equal(await readRequestImage(image), undefined);
  assert.equal(await sell.convertRequest(id), undefined);
});

test("صور المرفوضة تُحذف بعد 30 يومًا ويبقى النص", async () => {
  const [oldImage, freshImage] = [await photo(), await photo()];
  const [old, fresh] = [await add([oldImage]), await add([freshImage])];
  await sell.setRequestStatus(old, "rejected");
  await sell.setRequestStatus(fresh, "rejected");
  await client()`update sell_requests set rejected_at = now() - interval '31 days' where id = ${old}`;
  await sell.purgeRejectedImages();
  assert.equal(await readRequestImage(oldImage), undefined);
  assert.ok(await readRequestImage(freshImage));
  const list = await sell.listRequests();
  assert.deepEqual(list.find((r) => r.id === old)?.images, []);
  await sell.setRequestStatus(fresh, "contacted");
  assert.equal(await sell.countNewRequests(), 0);
  await sell.deleteRequest(old);
  await sell.deleteRequest(fresh);
});
