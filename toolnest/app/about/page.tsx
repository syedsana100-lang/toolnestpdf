import type { Metadata } from "next";
import { Prose } from "@/components/ui";
export const metadata: Metadata = { title: "About", alternates: { canonical: "/about" } };
export default function Page() {
  return <Prose title="About ToolNest" paras={["ToolNest is a collection of free, fast and private online tools. Everything runs in your browser, so your files stay with you.", "Our goal is simple: give everyone a fast, private and free place to work with PDFs, images and numbers. This is placeholder text: replace it with your real story."]} />;
}
