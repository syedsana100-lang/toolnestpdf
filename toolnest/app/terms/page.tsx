import type { Metadata } from "next";
import { Prose } from "@/components/ui";
export const metadata: Metadata = { title: "Terms of Use", alternates: { canonical: "/terms" } };
export default function Page() {
  return <Prose title="Terms of Use" paras={["This is demo text. The tools are provided as is, without warranty. Calculator results are estimates and not financial advice.", "Replace this with your final terms before launch."]} />;
}
