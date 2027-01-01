import type { ReactNode } from "react";
import { getNav } from "@/lib/nav";
import { Footer } from "./footer";
import { Header } from "./header";

export async function Shell({ children }: { children: ReactNode }) {
  const links = await getNav();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:right-4 focus:top-4 focus:z-[60] focus:bg-gold focus:p-3 focus:text-obsidian">
        تخطَّ إلى المحتوى
      </a>
      <Header links={links} />
      <main id="main" className="flex-1">{children}</main>
      <Footer nav={links} />
    </>
  );
}
