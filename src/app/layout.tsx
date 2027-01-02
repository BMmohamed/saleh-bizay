import type { Metadata, Viewport } from "next";
import { SiteAnalytics } from "@/components/analytics";
import { Cairo, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";

const cairo = Cairo({ variable: "--font-cairo", subsets: ["arabic", "latin"] });
const plex = IBM_Plex_Sans_Arabic({
  variable: "--font-plex",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "صالح البزيعي | دراجات نارية جديدة ومستعملة", template: "%s | صالح البزيعي" },
  description: "دراجات نارية جديدة ومستعملة في معرض صالح البزيعي، بالصور والمواصفات.",
  openGraph: { siteName: "صالح البزيعي", locale: "ar", type: "website", images: [{ url: "/share.jpg", width: 1200, height: 630 }] },
};

export const viewport: Viewport = { themeColor: "#0e0e0e" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${plex.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
