"use client";

import { Analytics } from "@vercel/analytics/next";

// رابط التعبئة يحمل رمزًا سريًا في العنوان، وصفحات الإدارة ليست زيارات زبائن: لا يُرسل منها شيء
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => (/^\/(fill|admin)(\/|$)/.test(new URL(event.url).pathname) ? null : event)} />;
}
