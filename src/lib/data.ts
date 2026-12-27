import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Bike } from "./bikes";
import { type BikeScope, queryBike, queryBikes, queryFacets, querySettings, querySimilar } from "./db";
import type { Filters } from "./filters";

/** لوحة التحكم تُحدّث هذا الوسم بعد كل تعديل فتظهر التغييرات فورًا */
export const BIKES_TAG = "bikes";

export const SETTINGS_TAG = "settings";

export async function getSettings() {
  "use cache";
  cacheLife("minutes");
  cacheTag(SETTINGS_TAG);
  return querySettings();
}

export async function getBikes(scope: BikeScope, filters?: Filters) {
  "use cache";
  cacheLife("minutes");
  cacheTag(BIKES_TAG);
  return [...(await queryBikes(scope, filters))];
}

export async function getFacets(scope: BikeScope) {
  "use cache";
  cacheLife("minutes");
  cacheTag(BIKES_TAG);
  return queryFacets(scope);
}

export async function getBike(id: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(BIKES_TAG);
  return /^\d{1,9}$/.test(id) ? queryBike(Number(id)) : undefined;
}

export async function getSimilarBikes(bike: Pick<Bike, "id" | "type" | "condition">) {
  "use cache";
  cacheLife("minutes");
  cacheTag(BIKES_TAG);
  return [...(await querySimilar(bike, 4))];
}
