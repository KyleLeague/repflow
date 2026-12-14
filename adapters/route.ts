// Optional server-side adapter. A trusted authentication layer must supply
// the verified user ID. Do not accept a user ID from the request body.
import { journal } from "../app/model.ts";
interface Database {
  prepare(sql: string): {
    bind(...args: (number | string)[]): { first<T>(): Promise<T | null> };
  };
}
function reply(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private,no-store" },
  });
}
export async function handleJournal(
  req: Request,
  db: Database,
  verifiedUserId: string | null,
) {
  if (!verifiedUserId) return reply({}, 401);
  if (req.method === "GET") {
    const row = await db
      .prepare("SELECT revision,data FROM journals WHERE owner=?")
      .bind(verifiedUserId)
      .first<{ revision: number; data: string }>();
    return reply({
      cache: await cacheKey(verifiedUserId),
      revision: row?.revision ?? 0,
      data: row ? JSON.parse(row.data) : null,
    });
  }
  if (req.method !== "PUT") return reply({}, 405);
  const origin = req.headers.get("origin");
  if (
    (origin && origin !== new URL(req.url).origin) ||
    !req.headers.get("content-type")?.includes("application/json")
  )
    return reply({}, 403);
  const body = await req.json().catch(() => null);
  const parsed = journal.safeParse(body?.data);
  if (
    !parsed.success ||
    !Number.isSafeInteger(body.revision) ||
    body.revision < 0
  )
    return reply({}, 400);
  const data = JSON.stringify(parsed.data);
  if (new TextEncoder().encode(data).length > 1850000) return reply({}, 413);
  const row =
    body.revision === 0
      ? await db
          .prepare(
            "INSERT INTO journals(owner,revision,data) VALUES (?,1,?) ON CONFLICT(owner) DO NOTHING RETURNING revision",
          )
          .bind(verifiedUserId, data)
          .first()
      : await db
          .prepare(
            "UPDATE journals SET revision=revision+1,data=? WHERE owner=? AND revision=? RETURNING revision",
          )
          .bind(data, verifiedUserId, body.revision)
          .first();
  return row ? reply(row) : reply({}, 409);
}
async function cacheKey(id: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(id),
  );
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
