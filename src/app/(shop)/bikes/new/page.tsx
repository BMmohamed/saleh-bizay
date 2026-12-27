import type { Metadata } from "next";
import { BikesPage } from "@/components/bikes-page";

export const metadata: Metadata = { title: "دراجات جديدة" };

export default function Page({ searchParams }: PageProps<"/bikes/new">) {
  return <BikesPage scope="new" title="دراجات جديدة" text="دراجات نارية جديدة، مع الألوان المتوفرة لكل دراجة." searchParams={searchParams} />;
}
