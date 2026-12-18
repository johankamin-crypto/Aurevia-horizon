# Contrôle anti-code fantôme — Brique 4

Vérifications exécutées : 143 assertions SQL sur PostgreSQL 16 (21 nouvelles), 28 tests unitaires (6 nouveaux), TypeScript strict, build de production, test de fumée HTTP (crons protégés, désabonnement : GET refusé, jeton falsifié refusé, jeton valide accepté).
**Non exécuté** : envoi réel via Resend et parcours contre un vrai projet Supabase (clés non disponibles ici).

## 1. Réellement implémenté et branché en base

| Volet | Fichiers |
|---|---|
| Migration | `supabase/migrations/20261217000004_brique4_alerts.sql` |
| Tests SQL | `supabase/tests/40_brique4_tests.sql` |
| Tests unitaires | `tests/brique4.test.ts` |
| Planification | `src/lib/alerts/planner.ts` → `enqueue_monthly_digests()`, `enqueue_daily_briefs()` |
| Envoi par lots | `src/lib/alerts/dispatcher.ts` → `claim_alert_batch()`, `complete_alert_batch()` |
| Gabarits | `src/lib/alerts/templates.ts` |
| Resend | `src/lib/connectors/email.ts` (429, 409, `idempotent-replayed`) |
| Crons | `src/app/api/cron/[job]/route.ts` (`alerts-plan`, `alerts-dispatch`), `vercel.json` |
| Désabonnement | `src/lib/alerts/unsubscribe.ts`, `src/app/api/email/unsubscribe/route.ts`, `src/app/desabonnement/page.tsx` |
| Rebonds / plaintes | `src/app/api/webhooks/email/route.ts` → `suppress_email_address()` + Redis |
| Bienvenue | `src/app/onboarding/actions.ts` (mise en file seulement) |
| Admin | `src/app/admin/alerts/page.tsx` → `admin_alert_metrics()`, `admin_alert_daily()` |
| Membre | `/account` : activer / couper les e-mails d'alerte, état d'exclusion |

Comportements couverts par les tests SQL :
- un seul récapitulatif pour deux lignes à J5 et J6 ; ligne à J20 traitée à part ; lignes inactives et `events_only` exclues ;
- aucun montant stocké dans la file (rendu à l'envoi depuis le journal) ;
- rejeu du cron, fenêtre suivante du même groupe, changement de fuseau (Paris → New York → UTC+14) : aucun doublon ; fenêtre recalculée dans le nouveau fuseau ; passage de mois ;
- même `dedup_key` rejouée → `skipped_duplicate` journalisé, original intact ;
- brief : un par jour local, pas avant 7 h ;
- verrou de lot, relance différée, plafond de 5 tentatives, reprise d'une tâche bloquée, double clôture ignorée ;
- événement de fiche : consigné pour tous les suiveurs, e-mail seulement en mode `events_only`, simple mise à jour sans e-mail ;
- opt-out et rebond dur : plus de planification, alertes en attente neutralisées ;
- métriques admin sans identifiant ni adresse ; membres sans accès aux fonctions serveur.

## 2. Reste en adaptateur / mock / Brique 5 / mise en production

- Brevo et Postmark : emplacements d'adaptateur (renvoient « non implémenté »).
- Sans `RESEND_API_KEY`, l'adaptateur « console » journalise au lieu d'envoyer.
- Aucune donnée de marché dans les briefs (connecteurs marchés toujours non configurés) : ils listent les lignes, les prochaines dates et les événements de fiche.
- Les événements consignés (canal `in_app`) n'ont pas encore d'écran dédié : ils apparaissent dans les récapitulatifs et briefs.
- Brique 5 : vérificateur d'overlap.
- Mise en production : domaine d'envoi vérifié (SPF, DKIM, DMARC), webhook Resend configuré, secrets, Upstash, offre Vercel autorisant un cron toutes les 5 min, éventuelle hausse du débit Resend.

## 3. Failles potentielles et cas limites à vérifier avant la Brique 5

**Pic à 20 000 utilisateurs**
- Planification : 2 000 membres par passage, 10 passages par exécution horaire → 20 000 récapitulatifs planifiables en une heure.
- Envoi : ~360 e-mails par exécution (8/s pendant 45 s) toutes les 5 min ≈ 4 300/h. Si 20 000 membres ont le même jour habituel, les derniers e-mails partent ~4 h 30 après l'ouverture de la fenêtre (toujours avant l'échéance des 24 h). Plus rapide : crons à la minute et/ou débit Resend relevé (`ALERTS_RATE_PER_SECOND`).
- Événements de fiche suivie par 20 000 membres : jusqu'à 40 000 insertions dans la transaction de l'admin (1–2 s).

**12 h / 24 h, cycles de 2 à 12 mois**
- Fenêtre stricte [J-48 h ; J-24 h[ : une panne des crons de plus de 24 h fait manquer le récapitulatif de la période (choix délibéré, pas de rattrapage hors fenêtre).
- Un membre qui ne modifie rien pendant 12 mois reçoit au plus ~4 récapitulatifs par mois (regroupement sur 7 jours) ; la couverture est mémorisée par ligne et par date.
- Purge des alertes après 400 jours (cron `cleanup`).

**Fuseaux horaires**
- Fenêtres calculées en heure locale réelle (heures d'été gérées par PostgreSQL).
- Changer de fuseau vers l'est pendant une fenêtre déjà ouverte peut faire sauter la fenêtre si l'envoi n'a pas encore eu lieu (cas rare : les crons horaires passent bien avant).
- Les séries de l'admin sont en jours UTC.

**Rebonds et exclusions**
- Rebond doux ignoré ; rebond dur et plainte excluent le profil (en base) et l'adresse (Redis). Aucun écran ne permet de lever une exclusion : intervention SQL par le support.
- Une exclusion porte sur le profil : si le membre change d'adresse e-mail, elle reste active.
- Le désabonnement coupe les alertes, pas l'e-mail de bienvenue (transactionnel). Changer `EMAIL_UNSUBSCRIBE_SECRET` invalide les anciens liens (repli vers `/account`).
- Webhook Resend vérifié (signature Svix, anti-rejeu 5 min) mais pas testé avec de vrais événements.

**Doublons**
- Un renvoi après crash porte la même clé d'idempotence : Resend le signale et la ligne passe en `skipped_duplicate`. Une réponse 409 (clé réutilisée avec un contenu différent) est traitée de même : si la première requête était encore en cours puis a échoué, ce message serait perdu (cas très rare).

**Devises**
- Totaux des récapitulatifs par devise via la même fonction que le journal ; jamais d'addition entre devises (testé). Les montants affichés sont ceux du journal au moment de l'envoi, pas de la planification.

**Droits**
- La politique RLS de la Brique 1 (`alerts_select_own_or_admin`) est conservée : un admin peut techniquement lire les lignes `alerts_log` (identifiants de lignes et dates, sans montant). L'écran admin n'utilise que des agrégats ; restreindre cette politique demanderait de modifier une règle existante.
