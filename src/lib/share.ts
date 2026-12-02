// Teilen über das System-Menü (Handy) oder – als Fallback – Kopieren in die Zwischenablage
export type ShareResult = "shared" | "copied" | "cancelled" | "error";

export async function shareLink(text: string, url: string): Promise<ShareResult> {
  try {
    if (navigator.share) {
      await navigator.share({ title: "Parteienlandschaft", text, url });
      return "shared";
    }
    await navigator.clipboard.writeText(`${text} ${url}`);
    return "copied";
  } catch (e) {
    return (e as Error)?.name === "AbortError" ? "cancelled" : "error";
  }
}
