import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminEnabled } from "@/lib/admin-guard";
import { Admin } from "./admin";

export const metadata: Metadata = { title: "Edit portfolio", robots: { index: false } };

export default function Page() {
  if (!adminEnabled) notFound();
  return <Admin />;
}
