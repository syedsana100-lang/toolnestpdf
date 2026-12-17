import type { Metadata } from "next";
import { Prose } from "@/components/ui";
export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };
export default function Page() {
  return <Prose title="Privacy Policy" paras={["This is a demo policy. Files you use in our PDF and image tools are processed in your browser and are not uploaded.", "Replace this with your final policy, including analytics and advertising disclosures, before launch."]} />;
}
