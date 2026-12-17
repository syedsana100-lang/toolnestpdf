import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SITE, SITE_NAME } from "@/lib/data";

const nunito = Nunito({ subsets: ["latin"], weight: ["500", "600", "700", "800"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  applicationName: SITE_NAME,
  title: { default: `${SITE_NAME} – Free Online PDF, Image and Calculator Tools`, template: `%s | ${SITE_NAME}` },
  description: "Free online PDF tools, image tools, AI document tools and calculators. Merge, split, compress, convert, sign, summarize and edit files.",
  keywords: ["PDF tools", "merge PDF", "compress PDF", "PDF to Word", "AI summarizer", "image compressor", "EMI calculator"],
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  twitter: { card: "summary_large_image" },
  openGraph: { type: "website", siteName: SITE_NAME, url: SITE },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={nunito.className}>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
