import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { mayReview, portrait } from "@/lib/portraitReview";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noimageindex",
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
};
export async function GET(_request: Request, { params }: { params: Promise<{id:string}> }) {
  const entry = portrait((await params).id);
  if (entry && await mayReview([entry.group])) {
    try {
      const bytes = await readFile(join(process.cwd(), ".hms", "portraits", entry.file));
      return new Response(new Uint8Array(bytes), { headers: { ...headers, "Content-Type": "image/webp" } });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return new Response(null, { status: 404, headers });
}
