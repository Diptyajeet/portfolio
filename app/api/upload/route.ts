import { writeFile } from "node:fs/promises";
import path from "node:path";
import { isAllowed } from "@/lib/admin-guard";

const MAX = 8 * 1024 * 1024;
const startsWith = (b: Buffer, sig: string, at = 0) =>
  b.subarray(at, at + sig.length).toString("latin1") === sig;

/** Decide the type from the bytes, not from the file name. */
function extension(kind: string | null, b: Buffer) {
  if (kind === "resume") return startsWith(b, "%PDF-") ? "pdf" : null;
  if (kind !== "photo") return null;
  if (startsWith(b, "\x89PNG")) return "png";
  if (startsWith(b, "\xff\xd8\xff")) return "jpg";
  if (startsWith(b, "RIFF") && startsWith(b, "WEBP", 8)) return "webp";
  return null;
}

export async function POST(req: Request) {
  if (!isAllowed(req)) return new Response("Not found", { status: 404 });
  const kind = new URL(req.url).searchParams.get("kind");
  const bytes = Buffer.from(await req.arrayBuffer());
  if (bytes.length > MAX) return Response.json({ error: "That file is over 8 MB." }, { status: 400 });
  const ext = extension(kind, bytes);
  if (!ext)
    return Response.json(
      { error: kind === "resume" ? "The CV must be a PDF." : "The photo must be a PNG, JPG or WebP." },
      { status: 400 },
    );
  // A new name each time, so browsers never show the old file from cache.
  const name = `${kind}-${Date.now()}.${ext}`;
  await writeFile(path.join(process.cwd(), "public", name), bytes);
  return Response.json({ path: `/${name}` });
}
