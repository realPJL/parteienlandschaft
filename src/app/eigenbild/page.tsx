import type { Metadata } from "next";
import { getSelfImage } from "@/lib/selfimage";
import SelfImage from "./SelfImage";

export const metadata: Metadata = {
  title: "Eigenbild und Fremdbild – Parteienlandschaft",
  description: "Wie sehen die eigenen Wählenden ihre Partei – und wie alle anderen?",
};
export const dynamic = "force-dynamic";

export default function Page() {
  return <SelfImage data={getSelfImage()} />;
}
