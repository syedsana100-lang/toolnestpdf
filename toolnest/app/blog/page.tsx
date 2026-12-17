import type { Metadata } from "next";
import { PageHead, PostGrid } from "@/components/ui";
export const metadata: Metadata = { title: "Blog", description: "Guides, tips and how-tos.", alternates: { canonical: "/blog" } };
export default function Page() {
  return (<><PageHead t="Blog" s="Guides, tips and how-tos." /><section className="w sec"><PostGrid /></section></>);
}
