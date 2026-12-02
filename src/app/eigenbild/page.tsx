import type { Metadata } from "next";
import { getSelfImage } from "@/lib/selfimage";
import { resolveData } from "@/lib/demo";
import SelfImage from "./SelfImage";

export const metadata: Metadata = {
  title: "Eigenbild und Fremdbild – Parteienlandschaft",
  description: "Wie sehen die eigenen Wählenden ihre Partei – und wie alle anderen?",
};
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { echt } = await searchParams;
  const { db, mode } = resolveData(echt === "1");
  return <SelfImage data={getSelfImage(db)} mode={mode} />;
}
