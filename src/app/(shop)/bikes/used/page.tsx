import type { Metadata } from "next";
import { BikesPage } from "@/components/bikes-page";

export const metadata: Metadata = { title: "دراجات مستعملة" };

export default function Page({ searchParams }: PageProps<"/bikes/used">) {
  return <BikesPage scope="used" title="دراجات مستعملة" text="دراجات نارية مستعملة جاهزة للمعاينة في المعرض." searchParams={searchParams} />;
}
