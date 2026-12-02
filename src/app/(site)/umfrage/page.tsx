import type { Metadata } from "next";
import Survey from "./Survey";

export const metadata: Metadata = { title: "Mitmachen – Parteienlandschaft" };

export default function Page() {
  return <Survey />;
}
