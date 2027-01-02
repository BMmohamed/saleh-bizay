import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { after, test } from "node:test";
import sharp from "sharp";
import * as admin from "../src/lib/admin-db.ts";
import * as auth from "../src/lib/auth-local.ts";
import { type BikeInput, missingFields, parseBike } from "../src/lib/bike-input.ts";
import { mileageLabel } from "../src/lib/bikes.ts";
import { client, closeDb, queryBike, queryBikes, querySettings } from "../src/lib/db.ts";
import { normalizeWhatsapp, parseSettings } from "../src/lib/settings.ts";
import { deleteImages, readImage, saveImage } from "../src/lib/storage.ts";

after(closeDb);

const valid = {
  name: "دراجة اختبار", brand: "ماركة", model: "T1", type: "ستريت", condition: "used", year: "٢٠٢٢", showYear: true, availability: "available",
  featured: false, published: true, engineCc: "600", mileageKm: "١٢,٥٠٠", price: "20,000", priceHidden: false,
  colors: [{ name: "أسود", hex: "#141414" }, { name: "خطأ", hex: "red;}" }], images: ["/bikes/naked.webp", "https://evil.test/x.webp", "/media/../secret.webp"],
  extras: { accidents: { on: true, text: "بدون حوادث" }, owners: { on: false, text: "مالك واحد" }, hack: { on: true, text: "x" } },
};
const parse = (over: object = {}): BikeInput => {
  const r = parseBike({ ...valid, ...over });
  assert.ok(r.ok, JSON.stringify(r));
  return r.data;
};

test("النموذج: أرقام عربية وتنظيف القيم الغريبة", () => {
  const b = parse();
  assert.deepEqual([b.year, b.mileageKm, b.price], [2022, 12500, 20000]);
  assert.deepEqual(b.images, ["/bikes/naked.webp"]);
  assert.deepEqual(b.colors.map((c) => c.name), ["أسود"]);
  assert.deepEqual(Object.keys(b.extras), ["accidents", "owners"]);
});

test("النموذج: المنشورة تحتاج الأساسية، والمسودة تكفيها الاسم", () => {
  const bad = parseBike({ name: "س", published: true });
  assert.ok(!bad.ok);
  assert.deepEqual(Object.keys(bad.errors).sort(), ["brand", "engineCc", "images", "model", "type"]);
  assert.ok(parseBike({ name: "س", published: false }).ok);
  assert.ok(!parseBike({ published: false }).ok);
  for (const over of [{ price: "abc" }, { year: "20" }, { videoUrl: "javascript:alert(1)" }, { extras: { owners: { on: true, text: " " } } }]) {
    assert.ok(!parseBike({ ...valid, ...over }).ok, JSON.stringify(over));
  }
  assert.ok(!missingFields(parse({ year: "" })).some((f) => f === "السنة"));
});

test("المخفي لا يصل للزبون ولا يُكشف بالبحث أو الفلاتر", async () => {
  const id = await admin.insertBike(parse({ priceHidden: true, showYear: false }));
  assert.ok(id > 1000);
  const b = await queryBike(id);
  assert.deepEqual([b?.price, b?.year, b?.extras], [null, null, { accidents: "بدون حوادث" }]);
  const found = async (f: object) => (await queryBikes("all", { sort: "newest", ...f })).some((x) => x.id === id);
  assert.equal(await found({ q: "اختبار" }), true);
  assert.equal(await found({ q: "اختبار 2022" }), false);
  assert.equal(await found({ priceMin: 1 }), false);
  assert.equal(await found({ yearMin: 1900 }), false);
  const saved = await admin.getAdminBike(id);
  assert.deepEqual([saved?.price, saved?.year, saved?.extras.owners], [20000, 2022, { on: false, text: "مالك واحد" }]);

  const removed = await admin.updateBike(id, parse({ images: ["/bikes/sport.webp"], availability: "sold" }));
  assert.deepEqual(removed, ["/bikes/naked.webp"]);
  const soldAt = (await admin.getAdminBike(id))?.soldAt;
  assert.ok(soldAt);
  await admin.setAvailability(id, "sold");
  assert.deepEqual((await admin.getAdminBike(id))?.soldAt, soldAt);
  await admin.setAvailability(id, "available");
  assert.equal((await admin.getAdminBike(id))?.soldAt, null);
  await admin.hideBike(id);
  assert.equal(await queryBike(id), undefined);
  assert.deepEqual(await admin.deleteBike(id), ["/bikes/sport.webp"]);
  assert.equal(await admin.updateBike(id, parse()), undefined);
});

test("المسودة الناقصة تُحفظ، والقاعدة نفسها ترفض نشر الناقصة", async () => {
  const id = await admin.insertBike(parse({ published: false, brand: "", engineCc: "", mileageKm: "", images: [], colors: [], extras: {} }));
  await assert.rejects(client()`update bikes set published = true where id = ${id}`, /bikes_published_complete/);
  await admin.deleteBike(id);
});

test("الممشى غير المعروف: تُنشر الدراجة ولا يظهر، والصفر يبقى ظاهرًا، وترتيبها آخر القائمة", async () => {
  const id = await admin.insertBike(parse({ mileageKm: "" }));
  const bike = await queryBike(id);
  assert.ok(bike);
  assert.equal(mileageLabel(bike), null);
  assert.equal(mileageLabel({ ...bike, mileageKm: 0 }), "0 كم");
  assert.ok(missingFields(parse({ mileageKm: "" })).includes("الممشى"));
  const sorted = (await queryBikes("all", { sort: "mileage-asc" })).filter((b) => b.availability !== "sold");
  assert.equal(sorted.at(-1)?.id, id);
  await admin.deleteBike(id);
});

test("معلومات المعرض", async () => {
  for (const n of ["0991234567", "٠٩٩١٢٣٤٥٦٧", "+963 991 234 567", "00963991234567", "991234567", "9630991234567"]) assert.equal(normalizeWhatsapp(n), "963991234567", n);
  for (const n of ["05347126472", "+90 534 712 6472", "00905347126472", "5347126472"]) assert.equal(normalizeWhatsapp(n), "905347126472", n);
  assert.equal(normalizeWhatsapp("+966 51 234 5678"), "966512345678");
  for (const n of ["05123", "0512345678", "96399123", "963112345678", "9021212345", "abc"]) assert.equal(normalizeWhatsapp(n), undefined, n);
  assert.ok(!parseSettings({ mapUrl: "javascript:alert(1)" }).ok);
  assert.ok(!parseSettings({ faqs: [{ q: "", a: "جواب" }] }).ok);
  const r = parseSettings({ whatsapp: "0991234567", mapUrl: "maps.app.goo.gl/abc", faqs: [{ q: "س؟", a: "ج" }, { q: "", a: "" }] });
  assert.ok(r.ok);
  await admin.saveSettings(r.data);
  assert.deepEqual(await querySettings(), { ...r.data, mapUrl: "https://maps.app.goo.gl/abc" });
  const backup = await admin.exportAll();
  assert.equal(backup.bikes.length, 8);
  assert.equal(backup.settings.whatsapp, "963991234567");
});

test("الدخول: حساب واحد، قفل بعد 5 محاولات، وجلسة تنتهي بالخروج", async () => {
  assert.equal(await auth.createAccount("test-password-1"), true);
  assert.equal(await auth.createAccount("another-password"), false);
  assert.equal(await auth.checkPassword("test-password-1"), "ok");
  const tries = await Promise.all(Array.from({ length: 9 }, () => auth.checkPassword("wrong")));
  assert.equal(tries.filter((t) => t === "wrong").length, 5);
  assert.equal(await auth.checkPassword("test-password-1"), "locked");
  await client()`update admin_account set locked_until = now() - interval '1 second'`;
  assert.equal(await auth.checkPassword("test-password-1"), "ok");
  const token = await auth.createSession();
  assert.equal(await auth.isValidSession(token), true);
  assert.equal(await auth.isValidSession("x"), false);
  await auth.deleteSession(token);
  assert.equal(await auth.isValidSession(token), false);
});

test("الصور: تصغير وحذف موقع التصوير ورفض ما ليس صورة", async () => {
  const photo = await sharp({ create: { width: 4000, height: 3000, channels: 3, background: "#884400" } })
    .withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "24/1 0/1 0/1" } }).jpeg().toBuffer();
  assert.ok((await sharp(photo).metadata()).exif);
  const path = await saveImage(photo);
  assert.match(path!, /^\/media\/[0-9a-f-]{36}\.webp$/);
  const meta = await sharp(await readImage(path!.slice(7))).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height, meta.exif], ["webp", 1600, 1200, undefined]);
  assert.equal(await saveImage(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg' width='9' height='9'/>")), undefined);
  assert.equal(await saveImage(Buffer.from("not an image")), undefined);
  assert.equal(await readImage("../../package.json"), undefined);
  await deleteImages([path!, "/bikes/hero.webp", "/media/../../package.json"]);
  assert.equal(readdirSync(process.env.LOCAL_UPLOADS_DIR!).length, 0);
  assert.ok(existsSync("public/bikes/hero.webp") && existsSync("package.json"));
});

test("المباعة تُحذف بصورها بعد 7 أيام، والإيقاف يمنع الحذف", async () => {
  const photo = await sharp({ create: { width: 40, height: 30, channels: 3, background: "#884400" } }).jpeg().toBuffer();
  const [own, shared] = [(await saveImage(photo))!, (await saveImage(photo))!];
  const add = async (days: number | null, images: string[]) => {
    const parsed = parseBike({ ...valid, availability: days === null ? "available" : "sold", images });
    assert.ok(parsed.ok);
    const id = await admin.insertBike(parsed.data);
    if (days !== null) await client()`update bikes set sold_at = now() - ${days}::int * interval '1 day' where id = ${id}`;
    return id;
  };
  const old = await add(8, [own, shared]);
  const recent = await add(6, ["/bikes/hero.webp"]);
  const available = await add(null, [shared]);
  const kept = async (id: number) => Boolean(await admin.getAdminBike(id));

  await client()`update shop_settings set delete_sold = false`;
  assert.deepEqual(await admin.deleteOldSoldBikes(), { count: 0, images: [] });
  assert.equal(await kept(old), true);

  await client()`update shop_settings set delete_sold = true`;
  assert.deepEqual(await admin.deleteOldSoldBikes(), { count: 1, images: [own] });
  assert.deepEqual([await kept(old), await kept(recent), await kept(available)], [false, true, true]);
  assert.equal((await admin.deleteOldSoldBikes()).count, 0);
  for (const id of [recent, available]) await admin.deleteBike(id);
  await deleteImages([own, shared]);
});
