import type { Metadata } from "next";
import { BikesPage } from "@/components/bikes-page";

export const metadata: Metadata = { title: "المميزة" };

export default function Page({ searchParams }: PageProps<"/bikes/featured">) {
  return <BikesPage scope="featured" title="المميزة" text="مختارات المعرض من الدراجات الجديدة والمستعملة." searchParams={searchParams} />;
}
