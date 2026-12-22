import { copyFile, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { isAllowed } from "@/lib/admin-guard";
import { findProblem } from "@/lib/content";

const FILE = path.join(process.cwd(), "content", "content.json");

export async function GET(req: Request) {
  if (!isAllowed(req)) return new Response("Not found", { status: 404 });
  return Response.json(JSON.parse(await readFile(FILE, "utf8")), {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function PUT(req: Request) {
  if (!isAllowed(req)) return new Response("Not found", { status: 404 });
  const body = await req.json().catch(() => null);
  const problem = findProblem(body);
  if (problem) return Response.json({ error: problem }, { status: 400 });

  // Keep the previous version, then swap the new file in whole.
  await copyFile(FILE, FILE.replace(".json", ".backup.json"));
  await writeFile(`${FILE}.tmp`, JSON.stringify(body, null, 2) + "\n");
  await rename(`${FILE}.tmp`, FILE);
  return Response.json({ ok: true });
}
