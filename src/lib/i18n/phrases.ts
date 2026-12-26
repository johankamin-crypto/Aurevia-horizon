/**
 * Traduction des messages renvoyés par le serveur (server actions, validation,
 * erreurs base). Ils sont rédigés en français à la source — c'est la langue des
 * journaux et des tests existants — et traduits au moment de l'affichage.
 * Un message inconnu est affiché tel quel (jamais vide).
 * Module PUR, partagé serveur / client.
 */
import type { Locale } from "./config.ts";

type Pair = { en: string; es: string };

export const PHRASES: Record<string, Pair> = {
  // ------------------------------------------------------------------ connexion, génériques
  "Adresse e-mail invalide.": { en: "Invalid email address.", es: "Dirección de correo electrónico no válida." },
  "Adresse e-mail invalide": { en: "Invalid email address", es: "Dirección de correo electrónico no válida" },
  "Trop de tentatives. Réessayez dans quelques minutes.": { en: "Too many attempts. Please try again in a few minutes.", es: "Demasiados intentos. Vuelva a intentarlo en unos minutos." },
  "Si cette adresse est valide, un lien de connexion vient de vous être envoyé.": {
    en: "If this address is valid, a sign-in link has just been sent to you.",
    es: "Si esta dirección es válida, acabamos de enviarle un enlace de acceso.",
  },
  "Si un compte existe pour cette adresse, un lien pour choisir un nouveau mot de passe vient de vous être envoyé.": {
    en: "If an account exists for this address, a link to choose a new password has just been sent to you.",
    es: "Si existe una cuenta con esta dirección, acabamos de enviarle un enlace para elegir una nueva contraseña.",
  },
  "E-mail ou mot de passe incorrect.": { en: "Incorrect email or password.", es: "Correo electrónico o contraseña incorrectos." },
  "Le mot de passe doit contenir au moins 10 caractères.": {
    en: "The password must contain at least 10 characters.",
    es: "La contraseña debe tener al menos 10 caracteres.",
  },
  "Les deux mots de passe ne correspondent pas.": { en: "The two passwords do not match.", es: "Las dos contraseñas no coinciden." },
  "Mot de passe enregistré.": { en: "Password saved.", es: "Contraseña guardada." },
  "Ce mot de passe est trop faible. Choisissez-en un plus long ou moins courant.": {
    en: "This password is too weak. Choose a longer or less common one.",
    es: "Esta contraseña es demasiado débil. Elija una más larga o menos común.",
  },
  "Choisissez un mot de passe différent de l'actuel.": {
    en: "Choose a password different from the current one.",
    es: "Elija una contraseña distinta de la actual.",
  },
  "Demande invalide.": { en: "Invalid request.", es: "Solicitud no válida." },
  "Données invalides.": { en: "Invalid data.", es: "Datos no válidos." },
  "Vérifiez le formulaire.": { en: "Please check the form.", es: "Revise el formulario." },
  "Vérifiez les champs.": { en: "Please check the fields.", es: "Revise los campos." },
  "Vérifiez les champs signalés.": { en: "Please check the highlighted fields.", es: "Revise los campos señalados." },
  "Action non autorisée.": { en: "Action not allowed.", es: "Acción no autorizada." },
  "Cet élément existe déjà.": { en: "This item already exists.", es: "Este elemento ya existe." },
  "Certaines valeurs sont invalides.": { en: "Some values are invalid.", es: "Algunos valores no son válidos." },
  "Une erreur technique est survenue. Réessayez dans un instant.": {
    en: "A technical error occurred. Please try again shortly.",
    es: "Se ha producido un error técnico. Vuelva a intentarlo en un momento.",
  },
  "Élément introuvable.": { en: "Item not found.", es: "Elemento no encontrado." },
  "Langue enregistrée.": { en: "Language saved.", es: "Idioma guardado." },

  // ------------------------------------------------------------------ compte
  "Préférences enregistrées.": { en: "Preferences saved.", es: "Preferencias guardadas." },
  "Fuseau horaire inconnu": { en: "Unknown time zone", es: "Zona horaria desconocida" },

  // ------------------------------------------------------------------ journal
  "Trop d'actions rapprochées. Patientez une minute.": { en: "Too many actions in a short time. Please wait a minute.", es: "Demasiadas acciones seguidas. Espere un minuto." },
  "Ligne introuvable.": { en: "Line not found.", es: "Línea no encontrada." },
  "Ligne mise à jour.": { en: "Line updated.", es: "Línea actualizada." },
  "Cochez la case de confirmation : la suppression efface aussi les révisions.": {
    en: "Tick the confirmation box: deleting also erases the reviews.",
    es: "Marque la casilla de confirmación: la eliminación también borra las revisiones.",
  },
  "Révision enregistrée.": { en: "Review saved.", es: "Revisión guardada." },
  "Le Journal est réservé à l'offre payante. Vos données sont conservées : vous pouvez les retrouver en reprenant un abonnement depuis « Passer à l'offre payante ».": {
    en: "The Journal is part of the paid plan. Your data is kept: you can get it back by subscribing again from “Switch to the paid plan”.",
    es: "El Diario forma parte de la oferta de pago. Sus datos se conservan: puede recuperarlos suscribiéndose de nuevo desde «Pasar a la oferta de pago».",
  },
  "Identifiant invalide": { en: "Invalid identifier", es: "Identificador no válido" },
  "Montant invalide (2 décimales max)": { en: "Invalid amount (2 decimals max)", es: "Importe no válido (2 decimales como máximo)" },
  "Montant invalide": { en: "Invalid amount", es: "Importe no válido" },
  "Le montant doit être strictement positif": { en: "The amount must be greater than zero", es: "El importe debe ser mayor que cero" },
  "Jour entier attendu": { en: "A whole day number is expected", es: "Se espera un día entero" },
  "Jour entre 1 et 28": { en: "Day between 1 and 28", es: "Día entre 1 y 28" },
  "Jour entre 1 et 28 (identique tous les mois, février compris)": {
    en: "Day between 1 and 28 (same every month, February included)",
    es: "Día entre 1 y 28 (igual todos los meses, febrero incluido)",
  },
  "Un PEA est un compte en euros (EUR)": { en: "A PEA is a euro account (EUR)", es: "Un PEA es una cuenta en euros (EUR)" },
  "Mois invalide (AAAA-MM)": { en: "Invalid month (YYYY-MM)", es: "Mes no válido (AAAA-MM)" },
  "La note est obligatoire": { en: "The note is required", es: "La nota es obligatoria" },
  "Indiquez le montant ET la devise, ou aucun des deux": { en: "Enter both the amount AND the currency, or neither", es: "Indique el importe Y la divisa, o ninguno de los dos" },

  // ------------------------------------------------------------------ signalements
  "Trop de signalements récents. Réessayez plus tard.": { en: "Too many recent reports. Please try again later.", es: "Demasiados avisos recientes. Vuelva a intentarlo más tarde." },
  "Merci. Votre signalement a été transmis à l'équipe éditoriale.": {
    en: "Thank you. Your report has been sent to the editorial team.",
    es: "Gracias. Su aviso se ha enviado al equipo editorial.",
  },
  "Fiche inconnue": { en: "Unknown asset", es: "Ficha desconocida" },
  "Cours inconnu": { en: "Unknown course", es: "Curso desconocido" },
  "Précisez le problème (10 caractères min.)": { en: "Describe the problem (10 characters min.)", es: "Precise el problema (10 caracteres mín.)" },

  // ------------------------------------------------------------------ quiz
  "Cours introuvable.": { en: "Course not found.", es: "Curso no encontrado." },
  "Tentative invalide : rechargez la page.": { en: "Invalid attempt: please reload the page.", es: "Intento no válido: vuelva a cargar la página." },
  "Beaucoup de tentatives rapprochées. Réessayez dans quelques minutes.": {
    en: "Many attempts in a short time. Please try again in a few minutes.",
    es: "Muchos intentos seguidos. Vuelva a intentarlo en unos minutos.",
  },
  "Votre résultat s'affiche, mais n'a pas pu être enregistré. Réessayez plus tard.": {
    en: "Your result is shown, but it could not be saved. Please try again later.",
    es: "Su resultado se muestra, pero no se ha podido guardar. Vuelva a intentarlo más tarde.",
  },
  "Résultat affiché mais non enregistré. Réessayez plus tard.": { en: "Result shown but not saved. Please try again later.", es: "Resultado mostrado pero no guardado. Vuelva a intentarlo más tarde." },
  "Cette tentative était déjà enregistrée (double envoi ignoré).": {
    en: "This attempt was already saved (duplicate submission ignored).",
    es: "Este intento ya estaba guardado (envío duplicado ignorado).",
  },

  // ------------------------------------------------------------------ erreurs base (membre)
  "Cet actif n'est pas éligible au PEA. Choisissez une autre enveloppe.": {
    en: "This asset is not PEA-eligible. Choose another account type.",
    es: "Este activo no es elegible para el PEA. Elija otra cuenta.",
  },
  "Cet actif n'est pas disponible dans le catalogue publié.": { en: "This asset is not available in the published catalogue.", es: "Este activo no está disponible en el catálogo publicado." },
  "Limite de 200 lignes de journal atteinte. Supprimez des lignes archivées.": {
    en: "Limit of 200 journal lines reached. Delete some archived lines.",
    es: "Se ha alcanzado el límite de 200 líneas de diario. Elimine líneas archivadas.",
  },
  "Trop de signalements récents. Réessayez dans une heure.": { en: "Too many recent reports. Please try again in an hour.", es: "Demasiados avisos recientes. Vuelva a intentarlo dentro de una hora." },
  "Cette fiche n'existe pas ou n'est pas publiée.": { en: "This asset does not exist or is not published.", es: "Esta ficha no existe o no está publicada." },
  "Une révision existe déjà pour cette ligne et ce mois.": { en: "A review already exists for this line and this month.", es: "Ya existe una revisión para esta línea y este mes." },
  "Vous avez déjà un signalement ouvert sur cet élément. Il est en cours de traitement.": {
    en: "You already have an open report on this item. It is being processed.",
    es: "Ya tiene un aviso abierto sobre este elemento. Se está tramitando.",
  },
  "Un PEA est un compte en euros : la devise doit être EUR.": { en: "A PEA is a euro account: the currency must be EUR.", es: "Un PEA es una cuenta en euros: la divisa debe ser EUR." },
  "Le jour d'investissement doit être compris entre 1 et 28.": { en: "The investment day must be between 1 and 28.", es: "El día de inversión debe estar entre 1 y 28." },

  "Positions dupliquées : données à vérifier.": { en: "Duplicate holdings: data need verification.", es: "Posiciones duplicadas: datos por verificar." },
  "Date de composition invalide ou future.": { en: "Invalid or future composition date.", es: "Fecha de composición no válida o futura." },
  "Somme des poids incohérente : données à vérifier.": { en: "Inconsistent total weight: data need verification.", es: "Suma de pesos incoherente: datos por verificar." },

  // ------------------------------------------------------------------ vérificateur d'overlap (compute.ts)
  "Composition non publiée": { en: "Composition not published", es: "Composición no publicada" },
  "Composition sans date de référence": { en: "Composition without a reference date", es: "Composición sin fecha de referencia" },
  "Poids manquants pour certaines positions": { en: "Missing weights for some holdings", es: "Faltan pesos de algunas posiciones" },
  "Composition indisponible pour au moins un des deux ETF": {
    en: "Composition unavailable for at least one of the two ETFs",
    es: "Composición no disponible para al menos uno de los dos ETF",
  },
  "Poids inconnus pour certaines positions communes": { en: "Unknown weights for some common holdings", es: "Pesos desconocidos para algunas posiciones comunes" },
  "Recouvrement minimal observé sur les positions publiées": {
    en: "Minimum overlap observed on the published holdings",
    es: "Solapamiento mínimo observado en las posiciones publicadas",
  },
};

/** Messages à paramètre numérique (« 2000 caractères maximum », « Répondez aux 4 questions… »). */
const PATTERNS: Array<{ re: RegExp; en: string; es: string }> = [
  { re: /^(\d+) caractères maximum$/, en: "$1 characters maximum", es: "$1 caracteres como máximo" },
  { re: /^Répondez aux (\d+) questions avant de valider\.$/, en: "Answer all $1 questions before submitting.", es: "Responda a las $1 preguntas antes de enviar." },
  {
    re: /^Seules les principales positions sont publiées \(([\d,]+) % du fonds\)$/,
    en: "Only the top holdings are published ($1% of the fund)",
    es: "Solo se publican las principales posiciones ($1 % del fondo)",
  },
  { re: /^Composition datée de plus de (\d+) jours$/, en: "Composition dated more than $1 days ago", es: "Composición con más de $1 días de antigüedad" },
  {
    re: /^Compositions de dates éloignées \(([^/]+) \/ ([^)]+)\) : date à vérifier$/,
    en: "Compositions with distant dates ($1 / $2): date to check",
    es: "Composiciones con fechas alejadas ($1 / $2): fecha por verificar",
  },
];

export function translatePhrase(message: string | null | undefined, locale: Locale): string {
  if (!message) return "";
  if (locale === "fr") return message;
  const exact = PHRASES[message];
  if (exact) return exact[locale];
  for (const p of PATTERNS) {
    if (p.re.test(message)) return message.replace(p.re, p[locale]);
  }
  return message;
}

/** Pour les tests : la liste des phrases connues. */
export function knownPhrases(): string[] {
  return Object.keys(PHRASES);
}
