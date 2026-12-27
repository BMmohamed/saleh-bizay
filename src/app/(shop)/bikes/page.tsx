import type { Metadata } from "next";
import { BikesPage } from "@/components/bikes-page";

export const metadata: Metadata = { title: "كل الدراجات" };

export default function Page({ searchParams }: PageProps<"/bikes">) {
  return <BikesPage scope="all" title="كل الدراجات" text="كل الدراجات الموجودة في المعرض، جديدة ومستعملة." searchParams={searchParams} />;
}
