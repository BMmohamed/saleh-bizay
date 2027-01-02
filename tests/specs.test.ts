import assert from "node:assert/strict";
import { after, test } from "node:test";
import { exportAll, getAdminBike, listAdminBikes, setAvailability } from "../src/lib/admin-db.ts";
import { closeDb, queryBike } from "../src/lib/db.ts";
import { parseSpecs } from "../src/lib/specs.ts";
import { getFillToken, listSpecs, saveSpecs, setFillLink } from "../src/lib/specs-db.ts";

after(closeDb);
const input = { name: "اسم جديد", model: "M1", condition: "used", year: "٢٠٢٥", mileageKm: "1,200", colors: [{ name: "عنابي", hex: "#800020" }, { name: "خطأ", hex: "red;}" }], videoUrl: "youtu.be/abc", brand: "ماركة جديدة", type: "سكوتر", wheels: "دبل سياخ", meter: "ديجيتال", security: "إنذار", engineCc: "١٢٥", gears: " 5 غيارات ", cooling: "تبريد هوائي", brakes: "فرام عادي", warranty: "بدون ضمان", about: "" };
const parsed = parseSpecs({ ...input, price: 1, images: ["/media/x.webp"], availability: "sold", published: false });
assert.ok(parsed.ok);
const specs = parsed.data;

test("التعبئة: تنظيف القيم، ولا تمر خانة خارج المواصفات", () => {
  assert.deepEqual(specs, { name: "اسم جديد", model: "M1", condition: "used", year: 2025, mileageKm: 1200, colors: [{ name: "عنابي", hex: "#800020" }], videoUrl: "https://youtu.be/abc", brand: "ماركة جديدة", type: "سكوتر", wheels: "دبل سياخ", meter: "ديجيتال", security: "إنذار", engineCc: 125, gears: "5 غيارات", cooling: "تبريد هوائي", brakes: "فرام عادي", warranty: "بدون ضمان", about: null });
  for (const bad of [{ engineCc: "" }, { engineCc: "0" }, { engineCc: "abc" }, { brand: " " }, { type: "" }, { name: "" }, { model: "" }, { mileageKm: "abc" }, { year: "20" }, { videoUrl: "javascript:alert(1)" }, { gears: "س".repeat(41) }]) assert.ok(!parseSpecs({ ...input, ...bad }).ok);
  assert.ok(!parseSpecs(null).ok);
});

test("الرابط: يعمل برمزه فقط، ويتوقف فورًا، والحفظ لا يلمس بقية المعلومات", async () => {
  const [bike] = (await listAdminBikes()).filter((b) => b.published && b.availability === "available");
  assert.equal(await getFillToken(), null);
  for (const t of [null, undefined, "", "null", "x".repeat(32)]) {
    assert.equal(await listSpecs(t), undefined);
    assert.equal(await saveSpecs(t, bike.id, specs), false);
  }
  const token = await setFillLink(true);
  assert.match(token!, /^[\w-]{32}$/);
  assert.ok((await listSpecs(token))!.some((b) => b.id === bike.id));
  for (const id of [0, -1, 1.5, "1", 999999, 2 ** 31]) assert.equal(await saveSpecs(token, id, specs), false);
  assert.equal(await saveSpecs(token, bike.id, specs), true);
  assert.deepEqual(await getAdminBike(bike.id), { ...bike, ...specs });
  const shown = (await queryBike(bike.id))!;
  assert.deepEqual([shown.name, shown.colors[0].name, shown.year, shown.brand, shown.type, shown.wheels, shown.meter, shown.security], ["اسم جديد", "عنابي", 2025, "ماركة جديدة", "سكوتر", "دبل سياخ", "ديجيتال", "إنذار"]);
  assert.equal((await exportAll()).settings.fill_token, undefined);

  await setAvailability(bike.id, "sold");
  assert.equal(await saveSpecs(token, bike.id, specs), false);
  await setAvailability(bike.id, "available");

  const second = await setFillLink(true);
  assert.notEqual(second, token);
  assert.equal(await listSpecs(token), undefined);
  await setFillLink(false);
  assert.equal(await listSpecs(second), undefined);
  assert.equal(await saveSpecs(second, bike.id, specs), false);
});
