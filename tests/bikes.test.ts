import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeDb, queryBike, queryBikes, queryFacets, querySimilar } from "../src/lib/db.ts";
import { parseFilters, type RawParams } from "../src/lib/filters.ts";
import { priceMessage } from "../src/lib/bikes.ts";

after(closeDb);
const ids = async (raw: RawParams, scope: Parameters<typeof queryBikes>[0] = "all") =>
  (await queryBikes(scope, parseFilters(raw))).map((b) => b.id);

test("القوائم، والمباعة في الآخر", async () => {
  assert.deepEqual(await ids({}), [101, 102, 103, 104, 201, 202, 203, 204]);
  assert.deepEqual(await ids({}, "used"), [201, 202, 203, 204]);
  assert.deepEqual(await ids({}, "featured"), [101, 102, 103, 202]);
});

test("البحث يتجاهل فروق الكتابة العربية والأرقام", async () => {
  assert.deepEqual(await ids({ q: "رياضيه" }), [101]);
  assert.deepEqual(await ids({ q: "وعره ماركه" }), [202]);
  assert.deepEqual(await ids({ q: "٤٠٠ سكوتر" }), [104, 203]);
  assert.deepEqual(await ids({ q: "r1000" }), [101]);
  assert.deepEqual(await ids({ q: "%" }), []);
  assert.deepEqual(await ids({ q: "'; drop table bikes; --" }), []);
});

test("الفلاتر، منفردة ومجتمعة", async () => {
  assert.deepEqual(await ids({ type: "كروزر" }), [103, 204]);
  assert.deepEqual(await ids({ brand: "ماركة ب" }), [102, 201]);
  assert.deepEqual(await ids({ priceMin: "٣٠,٠٠٠", priceMax: "42000" }), [102, 104, 201]);
  assert.deepEqual(await ids({ engine: "0-400" }), [104, 203]);
  assert.deepEqual(await ids({ engine: "1001-" }), [103]);
  assert.deepEqual(await ids({ yearMin: "2021", yearMax: "2025" }), [104, 201]);
  assert.deepEqual(await ids({ available: "1", type: "كروزر" }), []);
  assert.deepEqual(await ids({ type: "سكوتر", yearMax: "2020" }, "used"), [203]);
});

test("الترتيب، وبدون سعر بعد المسعّرة", async () => {
  assert.deepEqual(await ids({ sort: "price-asc" }), [203, 104, 201, 102, 103, 101, 202, 204]);
  assert.deepEqual((await ids({ sort: "price-desc" })).slice(0, 2), [101, 103]);
});

test("القيم غير الصالحة تُهمل", async () => {
  assert.equal((await ids({ priceMin: "abc", engine: "constructor", sort: "x", yearMin: "-5" })).length, 8);
});

test("الدراجة والمشابهة والخيارات", async () => {
  const bike = await queryBike(101);
  assert.equal(bike?.colors[1].name, "أحمر");
  assert.equal(bike?.images.length, 4);
  assert.equal(await queryBike(999), undefined);
  assert.equal((await querySimilar(bike!, 4)).some((b) => b.id === 101 || b.availability === "sold"), false);
  assert.deepEqual((await queryFacets("new")).years, [2026, 2025]);
});

test("رسالة واتساب", () => {
  const b = { id: 101, name: "رياضية 1000", price: 78000 };
  assert.equal(priceMessage(b, "https://x.test/"), "السلام عليكم، أستفسر عن آخر سعر رياضية 1000، رقم 101\nhttps://x.test/bikes/101");
  assert.equal(priceMessage({ ...b, price: null }, ""), "السلام عليكم، أستفسر عن سعر رياضية 1000، رقم 101");
});

test("المباعة تختفي من القوائم بعد 14 يومًا ويبقى رابطها", async () => {
  const { default: postgres } = await import("postgres");
  const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
  await sql`update bikes set sold_at = now() - interval '15 days' where id = 204`;
  await sql.end();
  assert.equal((await ids({})).includes(204), false);
  assert.equal((await queryBike(204))?.availability, "sold");
});
