import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/config";
import { formatIsoDate } from "@/lib/domain/dates";
import { PLATFORMS, REAL_ESTATE_PLATFORMS } from "@/lib/realestate/sources";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.realestate.metaTitle };
}

interface ProjectRow {
  id: string;
  platform: "bricks" | "tantiem";
  source_url: string;
  title: string;
  location: string | null;
  asset_type: string | null;
  announced_rate: string | null;
  duration: string | null;
  min_ticket: string | null;
  summary: string;
  risks: unknown;
  published_at: string | null;
}

/** Rubrique immobilier : gratuite, réservée aux membres connectés. */
export default async function RealEstatePage() {
  await requireUser("/immobilier");
  const { t, locale } = await getI18n();
  const R = t.realestate;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("real_estate_projects")
    .select("id, platform, source_url, title, location, asset_type, announced_rate, duration, min_ticket, summary, risks, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(30);
  const projects = (data ?? []) as ProjectRow[];

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl">{R.title}</h1>
        <p className="max-w-2xl text-sm text-ink-soft">{R.intro}</p>
      </div>

      <p role="note" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
        {R.notAdvice}
      </p>

      <section className="space-y-3" aria-labelledby="mechanisms">
        <h2 id="mechanisms" className="text-xl">
          {R.learnTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card space-y-2">
            <h3 className="font-display text-lg font-bold">{R.crowdfundingTitle}</h3>
            <p className="text-sm text-ink-soft">{R.crowdfundingText}</p>
          </div>
          <div className="card space-y-2">
            <h3 className="font-display text-lg font-bold">{R.fractionalTitle}</h3>
            <p className="text-sm text-ink-soft">{R.fractionalText}</p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="card space-y-2">
          <h2 className="text-lg">{R.risksTitle}</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-soft">
            {R.risks.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
        <div className="card space-y-2">
          <h2 className="text-lg">{R.checkTitle}</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-soft">
            {R.check.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="platforms">
        <div>
          <h2 id="platforms" className="text-xl">
            {R.platformsTitle}
          </h2>
          <p className="text-sm text-ink-soft">{R.platformsIntro}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {REAL_ESTATE_PLATFORMS.map((id) => {
            const p = PLATFORMS[id];
            return (
              <div key={id} className="card flex flex-col gap-3">
                <div>
                  <h3 className="font-display text-xl font-bold">{p.name}</h3>
                  <p className="text-xs font-bold text-gold">{p.productType === "obligations" ? R.productObligations : R.productFractional}</p>
                </div>
                <p className="text-sm text-ink-soft">
                  {fmt(R.amf, { n: p.amfNumber, date: formatIsoDate(p.amfDate, locale) })}{" "}
                  <a href={p.amfRegisterUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-gold underline underline-offset-4">
                    {R.amfCheck}
                  </a>
                </p>
                <a href={p.website} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-gold underline underline-offset-4">
                  {R.website}
                </a>
                <div className="mt-auto space-y-1.5">
                  <a href={p.referralUrl} target="_blank" rel="sponsored noopener noreferrer" className="btn-secondary w-full justify-center">
                    {R.referralCta}
                  </a>
                  <p className="text-xs text-ink-soft">{R.referralNote}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="projects">
        <div>
          <h2 id="projects" className="text-xl">
            {R.projectsTitle}
          </h2>
          <p className="text-sm text-ink-soft">{R.projectsIntro}</p>
          {locale !== "fr" && <p className="text-xs text-ink-soft">{R.frenchOnly}</p>}
        </div>
        {projects.length === 0 ? (
          <p className="card text-sm text-ink-soft">{R.projectsEmpty}</p>
        ) : (
          <ul className="grid gap-4">
            {projects.map((pr) => {
              const risks = Array.isArray(pr.risks) ? pr.risks.filter((x): x is string => typeof x === "string") : [];
              return (
                <li key={pr.id} className="card space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-bold leading-snug">{pr.title}</h3>
                    <span className="badge bg-gold-soft text-ink">{PLATFORMS[pr.platform].name}</span>
                  </div>
                  <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                    {pr.location && (
                      <div className="flex gap-2">
                        <dt className="text-ink-soft">{R.location} :</dt>
                        <dd>{pr.location}</dd>
                      </div>
                    )}
                    {pr.announced_rate && (
                      <div className="flex gap-2">
                        <dt className="text-ink-soft">{R.rate} :</dt>
                        <dd>{pr.announced_rate}</dd>
                      </div>
                    )}
                    {pr.duration && (
                      <div className="flex gap-2">
                        <dt className="text-ink-soft">{R.duration} :</dt>
                        <dd>{pr.duration}</dd>
                      </div>
                    )}
                    {pr.min_ticket && (
                      <div className="flex gap-2">
                        <dt className="text-ink-soft">{R.ticket} :</dt>
                        <dd>{pr.min_ticket}</dd>
                      </div>
                    )}
                  </dl>
                  <p className="text-sm text-ink-soft">{pr.summary}</p>
                  {risks.length > 0 && (
                    <div>
                      <p className="text-xs font-bold text-ink-soft">{R.risksLabel}</p>
                      <ul className="list-disc pl-5 text-xs text-ink-soft">
                        {risks.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
                    <span>{pr.published_at ? fmt(R.seenOn, { date: formatIsoDate(pr.published_at.slice(0, 10), locale) }) : ""}</span>
                    <a href={pr.source_url} target="_blank" rel="noopener noreferrer" className="font-bold text-gold underline underline-offset-4">
                      {R.openSource}
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="text-xs text-slate-500">{R.sources}</p>
    </div>
  );
}
