/**
 * Gabarits d'e-mails (fonctions pures, testées) en fr / en / es.
 * Ton : informatif et factuel. Chaque message rappelle des informations que le
 * membre a lui-même déclarées ; aucun ne contient d'injonction ni de promesse.
 * Totaux TOUJOURS séparés par devise (jamais d'addition EUR + USD + XOF).
 * Langue : ctx.locale (profil du membre, repli « fr »). Le français est inchangé
 * par rapport à la Brique 4 (tests existants conservés).
 */
import type { AccountWrapper, Currency, Horizon, LifecycleStatus, OnboardingPath } from "../domain/enums.ts";
import { formatMoney } from "../domain/money.ts";
import { totalsByCurrency } from "../domain/totals.ts";
import { formatIsoDate } from "../domain/dates.ts";
import { fmt, isLocale, type Locale } from "../i18n/config.ts";
import { labels as LABEL_TEXT } from "../i18n/messages/labels.ts";
import { EMAIL_TEXT } from "./email-i18n.ts";

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export interface EmailContext {
  appUrl: string;
  unsubscribeUrl: string;
  /** Langue du membre (profiles.locale) ; absente ou inconnue => fr. */
  locale?: Locale | string | null;
}

export interface DigestLine {
  entryId: string;
  assetName: string;
  isDemo: boolean;
  wrapper: AccountWrapper;
  horizon: Horizon;
  amount: number | string;
  currency: Currency;
  investmentDate: string; // AAAA-MM-JJ (fuseau du membre)
}

export interface EventLine {
  assetName: string;
  event: string;
  from: string | null;
  to: string | null;
  at: string;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Langue effective d'un e-mail (repli propre vers le français). */
export function emailLocale(ctx: Pick<EmailContext, "locale">): Locale {
  return isLocale(ctx.locale) ? ctx.locale : "fr";
}

/** Mention légale par langue (exclue du contrôle lexical : elle cite les termes pour les nier). */
export const DISCLAIMERS: Record<Locale, string> = {
  fr: EMAIL_TEXT.fr.disclaimer,
  en: EMAIL_TEXT.en.disclaimer,
  es: EMAIL_TEXT.es.disclaimer,
};
/** Mention légale française (compatibilité Brique 4). */
export const DISCLAIMER = DISCLAIMERS.fr;

const pl = (locale: Locale, n: number, one: string, other: string) => fmt((locale === "fr" ? n < 2 : n === 1) ? one : other, { n });

function layout(ctx: EmailContext, title: string, bodyHtml: string, bodyText: string, opts: { unsubscribable: boolean }): { html: string; text: string } {
  const locale = emailLocale(ctx);
  const T = EMAIL_TEXT[locale];
  // Désabonnement bien visible (taille de texte normale, contraste AA, souligné) :
  // il doit se trouver sans effort, au même niveau que le contenu.
  const footerLinks = opts.unsubscribable
    ? `<a href="${esc(ctx.unsubscribeUrl)}" style="color:#1f3a68;font-size:15px;font-weight:600;text-decoration:underline">${esc(T.unsubscribe)}</a> · <a href="${esc(ctx.appUrl)}/account" style="color:#1f3a68;font-size:15px;text-decoration:underline">${esc(T.preferences)}</a>`
    : `<a href="${esc(ctx.appUrl)}/account" style="color:#1f3a68;font-size:15px;text-decoration:underline">${esc(T.preferences)}</a>`;
  const html = `<!doctype html><html lang="${locale}"><body style="margin:0;background:#fbfaf7;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#0f1b2d">
<div style="max-width:600px;margin:0 auto;padding:24px">
<p style="font-weight:600;font-size:18px;margin:0 0 16px">Aurevia <span style="color:#b8893b">Horizon</span></p>
<h1 style="font-size:20px;margin:0 0 16px">${esc(title)}</h1>
${bodyHtml}
<p style="font-size:15px;line-height:1.5;border-top:1px solid #e2e8f0;padding-top:16px;margin-top:24px">${footerLinks}</p>
<p style="font-size:12px;color:#475569">${esc(DISCLAIMERS[locale])}</p>
</div></body></html>`;
  const text = `${title}\n\n${bodyText}\n\n---\n${DISCLAIMERS[locale]}\n${opts.unsubscribable ? `${T.unsubscribe} : ${ctx.unsubscribeUrl}\n` : ""}${T.preferences} : ${ctx.appUrl}/account\n`;
  return { html, text: locale === "fr" ? text : text.replace(/ : /g, ": ") };
}

const button = (href: string, label: string) =>
  `<p><a href="${esc(href)}" style="display:inline-block;background:#0f1b2d;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:600">${esc(label)}</a></p>`;

const p = (s: string) => `<p style="line-height:1.5">${esc(s)}</p>`;

// ------------------------------------------------------------------ bienvenue
const WELCOME_PATH: Record<OnboardingPath, string> = { full: "/learn/0-1", express: "/onboarding/express", direct: "/journal" };

export function renderWelcome(path: OnboardingPath, ctx: EmailContext): RenderedEmail {
  const W = EMAIL_TEXT[emailLocale(ctx)].welcome;
  const intro = { full: W.fullIntro, express: W.expressIntro, direct: W.directIntro }[path];
  const cta = { full: W.fullCta, express: W.expressCta, direct: W.directCta }[path];
  const title = W.title;
  const body = [p(intro), p(W.change), button(`${ctx.appUrl}${WELCOME_PATH[path]}`, cta), p(fmt(W.glossary, { url: `${ctx.appUrl}/glossaire` }))].join("\n");
  const text = `${intro}\n\n${W.change}\n\n${cta} : ${ctx.appUrl}${WELCOME_PATH[path]}\n${fmt(W.glossaryText, { url: `${ctx.appUrl}/glossaire` })}`;
  return { subject: title, ...layout(ctx, title, body, text, { unsubscribable: false }) };
}

// ------------------------------------------------------------------ événements
export function describeEvent(e: EventLine, locale: Locale = "fr"): string {
  const E = EMAIL_TEXT[locale].event;
  const lifecycle = LABEL_TEXT[locale].lifecycle as Record<LifecycleStatus, string>;
  switch (e.event) {
    case "lifecycle_change":
      return fmt(E.lifecycle, {
        from: lifecycle[e.from as LifecycleStatus] ?? e.from ?? "—",
        to: lifecycle[e.to as LifecycleStatus] ?? e.to ?? "—",
      });
    case "asset_archived":
      return E.archived;
    case "asset_updated":
      return E.updated;
    default:
      return E.other;
  }
}

export function renderAssetEvent(e: EventLine & { assetId: string }, ctx: EmailContext): RenderedEmail {
  const locale = emailLocale(ctx);
  const E = EMAIL_TEXT[locale].event;
  const title = fmt(E.title, { name: e.assetName });
  const what = describeEvent(e, locale);
  const link = e.event === "asset_archived" ? `${ctx.appUrl}/journal` : `${ctx.appUrl}/assets/${e.assetId}`;
  const changed = fmt(E.changedOn, { date: formatIsoDate(e.at) });
  const body = [
    p(changed),
    `<p style="line-height:1.5"><strong>${esc(e.assetName)}</strong> — ${esc(what)}</p>`,
    p(E.why),
    button(link, e.event === "asset_archived" ? E.viewJournal : E.viewAsset),
  ].join("\n");
  const text = `${changed}\n${e.assetName} — ${what}\n\n${E.why}\n${link}`;
  return { subject: title, ...layout(ctx, title, body, text, { unsubscribable: true }) };
}

// ------------------------------------------------------------------ récapitulatifs
function linesTable(lines: DigestLine[], locale: Locale): { html: string; text: string } {
  const T = EMAIL_TEXT[locale].table;
  const L = LABEL_TEXT[locale];
  const rows = lines
    .map(
      (l) =>
        `<tr><td style="padding:6px 8px;border-bottom:1px solid #e2e8f0">${esc(l.assetName)}${l.isDemo ? ` <em>${esc(T.demo)}</em>` : ""}<br><span style="color:#64748b;font-size:12px">${esc(L.wrapper[l.wrapper])} · ${esc(L.horizon[l.horizon])}</span></td>` +
        `<td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;white-space:nowrap">${esc(formatIsoDate(l.investmentDate))}</td>` +
        `<td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;text-align:right;white-space:nowrap">${esc(formatMoney(l.amount, l.currency, locale))}</td></tr>`,
    )
    .join("");
  const html = `<table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="text-align:left;color:#64748b;font-size:12px"><th style="padding:6px 8px">${esc(T.line)}</th><th style="padding:6px 8px">${esc(T.date)}</th><th style="padding:6px 8px;text-align:right">${esc(T.amount)}</th></tr></thead><tbody>${rows}</tbody></table>`;
  const text = lines
    .map((l) => `- ${l.assetName}${l.isDemo ? ` ${T.demo}` : ""} · ${L.wrapper[l.wrapper]} · ${formatIsoDate(l.investmentDate)} · ${formatMoney(l.amount, l.currency, locale)}`)
    .join("\n");
  return { html, text };
}

function totalsBlock(lines: DigestLine[], locale: Locale): { html: string; text: string } {
  const T = EMAIL_TEXT[locale].table;
  const totals = totalsByCurrency(lines.map((l) => ({ monthly_amount: l.amount, monthly_currency: l.currency, is_active: true })));
  const items = totals.map((t) => `${formatMoney(t.monthly, t.currency, locale)} (${pl(locale, t.lines, T.linesOne, T.linesOther)})`);
  const html = `<p style="line-height:1.5"><strong>${esc(T.totals)}</strong><br>${items.map(esc).join("<br>")}</p>${
    totals.length > 1 ? `<p style="font-size:12px;color:#64748b">${esc(T.noSum)}</p>` : ""
  }`;
  return { html, text: `${T.totals}\n${items.join("\n")}${totals.length > 1 ? `\n(${T.noSum})` : ""}` };
}

function eventsBlock(events: EventLine[], locale: Locale): { html: string; text: string } {
  if (!events.length) return { html: "", text: "" };
  const T = EMAIL_TEXT[locale].table;
  const sep = locale === "fr" ? " : " : ": ";
  const items = events.slice(0, 10).map((e) => `${e.assetName} (${formatIsoDate(e.at)})${sep}${describeEvent(e, locale)}`);
  return {
    html: `<p style="line-height:1.5"><strong>${esc(T.events)}</strong></p><ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`,
    text: `\n${T.events}\n${items.map((i) => `- ${i}`).join("\n")}`,
  };
}

export function renderMonthlyDigest(
  input: { anchorDate: string; timezone: string; lines: DigestLine[]; events: EventLine[] },
  ctx: EmailContext,
): RenderedEmail {
  const locale = emailLocale(ctx);
  const D = EMAIL_TEXT[locale].digest;
  const { anchorDate, timezone, lines, events } = input;
  const last = lines.map((l) => l.investmentDate).sort().at(-1) ?? anchorDate;
  const period =
    last === anchorDate ? fmt(D.periodOne, { date: formatIsoDate(anchorDate) }) : fmt(D.periodRange, { from: formatIsoDate(anchorDate), to: formatIsoDate(last) });
  const title = fmt(D.title, { period });
  const intro = fmt(locale === "fr" ? (lines.length > 1 ? D.introOther : D.introOne) : lines.length === 1 ? D.introOne : D.introOther, {
    n: lines.length,
    period,
    tz: timezone,
  });
  const table = linesTable(lines, locale);
  const totals = totalsBlock(lines, locale);
  const ev = eventsBlock(events, locale);
  const body = [p(intro), table.html, totals.html, ev.html, p(D.review), button(`${ctx.appUrl}/journal`, D.cta)].join("\n");
  const text = `${intro}\n\n${table.text}\n\n${totals.text}${ev.text}\n\n${D.review}\n${fmt(D.ctaText, { url: `${ctx.appUrl}/journal` })}`;
  return { subject: title, ...layout(ctx, title, body, text, { unsubscribable: true }) };
}

export function renderDailyBrief(
  input: { localDate: string; timezone: string; lines: DigestLine[]; events: EventLine[] },
  ctx: EmailContext,
): RenderedEmail {
  const locale = emailLocale(ctx);
  const B = EMAIL_TEXT[locale].brief;
  const D = EMAIL_TEXT[locale].digest;
  const { localDate, timezone, lines, events } = input;
  const title = fmt(B.title, { date: formatIsoDate(localDate) });
  const intro = fmt(locale === "fr" ? (lines.length > 1 ? B.introOther : B.introOne) : lines.length === 1 ? B.introOne : B.introOther, {
    n: lines.length,
    tz: timezone,
  });
  const table = linesTable(lines, locale);
  const ev = events.length ? eventsBlock(events, locale) : { html: p(B.noEvents), text: `\n${B.noEvents}` };
  const body = [p(intro), table.html, ev.html, button(`${ctx.appUrl}/journal`, D.cta)].join("\n");
  const text = `${intro}\n\n${table.text}${ev.text}\n\n${fmt(D.ctaText, { url: `${ctx.appUrl}/journal` })}`;
  return { subject: title, ...layout(ctx, title, body, text, { unsubscribable: true }) };
}

/** Prochaine date (AAAA-MM-JJ) d'un jour 1–28 à partir d'une date locale. */
export function nextDateForDay(fromLocalDate: string, day: number): string {
  const [y, m, d] = fromLocalDate.split("-").map(Number) as [number, number, number];
  let year = y;
  let month = m;
  if (d > day) {
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// ------------------------------------------------------------------ abonnement (e-mails contractuels)
/** Encadré apparent (exigé par l'art. L215-1 pour la date limite de non-reconduction). */
const box = (s: string) =>
  `<p style="line-height:1.5;border:2px solid #1f3a68;border-radius:8px;padding:12px 16px;font-weight:600;background:#eef2f8">${esc(s)}</p>`;

/**
 * Rappel de reconduction de l'abonnement annuel (art. L215-1). Dates AAAA-MM-JJ.
 * periodEnd = jour de l'échéance ; deadline = date limite affichée dans l'encadré (la veille).
 * price = montant réellement prévu par Stripe pour cette échéance, ou null (phrase sans montant).
 */
export function renderRenewalReminder(r: { periodEnd: string; deadline: string; price: string | null }, ctx: EmailContext): RenderedEmail {
  const B = EMAIL_TEXT[emailLocale(ctx)].billing;
  const date = formatIsoDate(r.periodEnd);
  const title = fmt(B.renewalTitle, { date });
  const intro = fmt(B.renewalIntro, { date });
  const tacit = r.price ? fmt(B.renewalTacit, { price: r.price }) : B.renewalTacitNoPrice;
  const boxed = fmt(B.renewalBox, { date: formatIsoDate(r.deadline) });
  const body = [p(intro), p(tacit), box(boxed), p(B.renewalHow), button(`${ctx.appUrl}/account`, B.manageCta), p(B.renewalLegal)].join("\n");
  const text = `${intro}\n\n${tacit}\n\n>>> ${boxed} <<<\n\n${B.renewalHow}\n${B.manageCta} : ${ctx.appUrl}/account\n\n${B.renewalLegal}`;
  return { subject: title, ...layout(ctx, title, body, text, { unsubscribable: false }) };
}

/** Confirmation de résiliation (art. L215-1-1). Dates AAAA-MM-JJ. */
export function renderCancellationConfirmation(c: { requestedOn: string; effectiveOn: string }, ctx: EmailContext): RenderedEmail {
  const B = EMAIL_TEXT[emailLocale(ctx)].billing;
  const title = B.cancelTitle;
  const intro = fmt(B.cancelIntro, { date: formatIsoDate(c.requestedOn) });
  const effective = fmt(B.cancelEffective, { date: formatIsoDate(c.effectiveOn) });
  const body = [p(intro), box(effective), p(B.cancelFree), p(B.cancelUndo), button(`${ctx.appUrl}/account`, B.accountCta), p(B.cancelLegal)].join("\n");
  const text = `${intro}\n\n${effective}\n\n${B.cancelFree}\n${B.cancelUndo}\n${B.accountCta} : ${ctx.appUrl}/account\n\n${B.cancelLegal}`;
  return { subject: title, ...layout(ctx, title, body, text, { unsubscribable: false }) };
}
