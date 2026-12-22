import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import data from "@/content/content.json";
import "./globals.css";

const main = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-main" });

export const metadata: Metadata = {
  title: data.profile.name,
  description: data.profile.headline,
  icons: { icon: data.profile.photo },
};
export const viewport: Viewport = { themeColor: "#000000" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={main.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
