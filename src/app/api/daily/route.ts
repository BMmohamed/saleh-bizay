import { handleSchedule } from "@vercel/schedules";
import { revalidateTag } from "next/cache";
import { deleteOldSoldBikes } from "@/lib/admin-db";
import { BIKES_TAG } from "@/lib/data";
import { purgeRejectedImages } from "@/lib/sell-db";
import { deleteImages } from "@/lib/storage";

/** مهمة يومية يشغّلها Vercel وحده (vercel.json). تكرارها لا يضر: تحذف ما حان وقته فقط */
export const POST = handleSchedule(async () => {
  const { count, images } = await deleteOldSoldBikes();
  if (count) revalidateTag(BIKES_TAG, { expire: 0 });
  await deleteImages(images);
  await purgeRejectedImages();
  console.log(`daily: deleted ${count} sold bikes`);
});
