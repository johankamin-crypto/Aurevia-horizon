import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

/** Pagination par curseur (keyset) : stable et rapide même sur de gros volumes. */
export async function CursorPagination({
  basePath,
  nextCursor,
  hasPrevious,
  extraParams = {},
}: {
  basePath: string;
  nextCursor: string | null;
  hasPrevious: boolean;
  extraParams?: Record<string, string | undefined>;
}) {
  if (!nextCursor && !hasPrevious) return null;
  const { t } = await getI18n();
  const params = (cursor?: string) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(extraParams)) if (v) sp.set(k, v);
    if (cursor) sp.set("cursor", cursor);
    const s = sp.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  return (
    <nav className="mt-4 flex items-center justify-between text-sm" aria-label={t.common.pagination.label}>
      {hasPrevious ? (
        <Link href={params()} className="btn-secondary">
          {t.common.pagination.start}
        </Link>
      ) : (
        <span />
      )}
      {nextCursor && (
        <Link href={params(nextCursor)} className="btn-secondary">
          {t.common.pagination.next}
        </Link>
      )}
    </nav>
  );
}

/** Curseur composite (horodatage + id) encodé en base64url ; validé strictement au décodage. */
export function encodeCursor(createdAt: string, id: string | number): string {
  return Buffer.from(`${createdAt}|${id}`).toString("base64url");
}

const TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function decodeCursor(cursor: string | undefined, idKind: "uuid" | "int" = "uuid"): { createdAt: string; id: string } | null {
  if (!cursor || cursor.length > 200) return null;
  try {
    const [createdAt, id] = Buffer.from(cursor, "base64url").toString("utf8").split("|");
    if (!createdAt || !id || !TS_RE.test(createdAt)) return null;
    if (idKind === "uuid" ? !UUID_RE.test(id) : !/^\d{1,18}$/.test(id)) return null;
    return { createdAt, id };
  } catch {
    return null;
  }
}

/** Filtre PostgREST « strictement après le curseur » pour un tri (created_at desc, id desc). */
export function keysetFilter(c: { createdAt: string; id: string }): string {
  return `created_at.lt."${c.createdAt}",and(created_at.eq."${c.createdAt}",id.lt.${c.id})`;
}
