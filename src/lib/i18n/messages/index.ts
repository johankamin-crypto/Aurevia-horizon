/**
 * Assemblage des espaces de messages par langue.
 * Chaque espace (common, labels, …) déclare fr / en / es côte à côte : la
 * complétude des clés est garantie à la compilation (defineMessages) et la
 * longueur des tableaux par les tests.
 */
import type { Locale } from "../config.ts";
import { common } from "./common.ts";
import { labels } from "./labels.ts";
import { account } from "./account.ts";
import { journal } from "./journal.ts";
import { assets } from "./assets.ts";
import { learn } from "./learn.ts";
import { reference } from "./reference.ts";
import { guide } from "./guide.ts";
import { realestate } from "./realestate.ts";
import { intensive } from "./intensive.ts";
import { dashboard } from "./dashboard.ts";

const NAMESPACES = { common, labels, learn, account, journal, assets, reference, guide, realestate, intensive, dashboard } as const;

type Namespaces = typeof NAMESPACES;
export type Messages = { [K in keyof Namespaces]: Namespaces[K]["fr"] };

const cache = new Map<Locale, Messages>();

export function getMessages(locale: Locale): Messages {
  let m = cache.get(locale);
  if (!m) {
    m = Object.fromEntries(Object.entries(NAMESPACES).map(([k, ns]) => [k, ns[locale]])) as Messages;
    cache.set(locale, m);
  }
  return m;
}

export const NAMESPACE_KEYS = Object.keys(NAMESPACES) as Array<keyof Namespaces>;
export function namespaceTriple(name: keyof Namespaces): Record<Locale, unknown> {
  return NAMESPACES[name];
}
