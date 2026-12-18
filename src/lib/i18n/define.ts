/**
 * Déclaration d'un espace de messages dans les 3 langues, côte à côte.
 * Le type est déduit du français ; l'anglais et l'espagnol DOIVENT avoir
 * exactement les mêmes clés (clé manquante ou en trop = erreur de compilation).
 * Les longueurs de tableaux sont vérifiées par les tests unitaires.
 */
import type { Locale } from "./config.ts";

export type MessageTree = string | readonly string[] | { readonly [key: string]: MessageTree };

export function defineMessages<T extends MessageTree>(m: { fr: T; en: NoInfer<T>; es: NoInfer<T> }): Record<Locale, T> {
  return m;
}
