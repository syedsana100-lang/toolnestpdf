import type { Metadata } from "next";
import ToolFinder from "@/components/ToolFinder";
import { PageHead } from "@/components/ui";
export const metadata: Metadata = {
  title: "All Tools – PDF, Image and Calculators",
  description: "Browse every free PDF tool, image tool and calculator in one place. Merge, split, compress, convert, edit, sign and more.",
  alternates: { canonical: "/tools" },
};
export default function Page() {
  return (<><PageHead t="All tools" s="Every PDF tool, image tool and calculator in one place." /><section className="w sec"><h2 className="sr">Browse all tools</h2><ToolFinder /></section></>);
}
