# Tâches planifiées avec un planificateur externe (cron-job.org)

Choix retenu pour la préproduction : **pas de Vercel Pro**. Les tâches planifiées ne sont donc plus déclarées dans `vercel.json`, car l'offre Hobby refuse tout déploiement contenant une tâche plus fréquente qu'une fois par jour. Elles sont appelées par **cron-job.org**, un service gratuit qui accepte une fréquence d'une minute et des en-têtes personnalisés.

GitHub Actions a été écarté. Sur un dépôt **privé**, chaque exécution est facturée au moins une minute ; la seule tâche `alerts-dispatch` (toutes les 5 minutes) consommerait environ 8 640 minutes par mois, bien au-delà du quota gratuit.

## Les 5 tâches à créer

Chaque tâche utilise :
- l'URL `https://<domaine-preprod>/api/cron/<tâche>` ;
- la méthode **GET** ;
- l'en-tête `Authorization: Bearer <CRON_SECRET>` (la même valeur que la variable `CRON_SECRET` de Vercel) ;
- le fuseau **UTC** dans les réglages de la tâche.

| Tâche cron-job.org | Chemin | Fréquence (UTC) | Rôle |
|---|---|---|---|
| Aurevia · envoi alertes | `/api/cron/alerts-dispatch` | toutes les 5 min (`*/5 * * * *`) | envoie les alertes en file, débit limité |
| Aurevia · planification alertes | `/api/cron/alerts-plan` | chaque heure à :41 (`41 * * * *`) | récapitulatifs mensuels (fenêtre J-48 h à J-24 h, fuseau du membre) et briefs quotidiens |
| Aurevia · réconciliation Stripe | `/api/cron/stripe-reconcile` | chaque heure à :07 (`7 * * * *`) | rattrape un webhook Stripe perdu |
| Aurevia · synchro marché | `/api/cron/market-sync` | toutes les 6 h à :23 (`23 */6 * * *`) | fournisseur `none` aujourd'hui : aucun appel externe |
| Aurevia · nettoyage | `/api/cron/cleanup` | chaque jour à 03:17 (`17 3 * * *`) | purge des données expirées |

Gardez exactement ces fréquences : la fenêtre du récapitulatif mensuel et l'anti-doublon sont calculés pour elles.

## Pas à pas
1. Créez un compte sur cron-job.org (gratuit).
2. Pour chaque ligne du tableau : **Create cronjob** → titre et URL → planification « Custom » avec l'expression indiquée → onglet **Advanced** :
   - Request method : `GET` ;
   - Headers : `Authorization` = `Bearer <CRON_SECRET>` ;
   - Time zone : `UTC` ;
   - « Treat redirects with HTTP 3xx status code as success » : **décoché**.
3. Activez les notifications d'échec (onglet Notifications) : vous êtes prévenu si une tâche échoue plusieurs fois de suite.
4. Faites un **Test run** sur `cleanup` : réponse `200` avec un petit JSON `{ "ok": true, … }`.

`CRON_SECRET` est saisi par vous seul dans cron-job.org et dans Vercel. Ne le collez jamais dans une conversation ni dans le dépôt.

## Ce qu'il faut savoir
- **Délai d'attente de 30 secondes.** cron-job.org abandonne la requête au-delà de 30 s, alors qu'une tâche peut durer jusqu'à 60 s (`maxDuration`). Une tâche longue peut donc apparaître « en échec » dans l'historique alors qu'elle s'est terminée côté serveur : vérifiez dans les logs Vercel (`/api/cron/...`) avant de conclure à une panne. Le moteur d'alertes est conçu pour ces cas : verrou par lot, reprise des alertes bloquées depuis plus de 10 minutes, clé d'idempotence Resend. Une interruption ne crée donc jamais de doublon.
- **Sécurité.** Sans en-tête valide, chaque route répond `401`, et elle répond aussi `401` tant que `CRON_SECRET` est vide côté Vercel. Si le secret fuit : changez-le dans Vercel, redéployez, puis mettez à jour les 5 tâches.
- **Protection Vercel.** Si la « Vercel Authentication » reste active sur les adresses `*.vercel.app`, cron-job.org recevra un refus. Utilisez un domaine personnalisé (non protégé par défaut) ou désactivez cette protection sur ce projet.
- **Retour à Vercel Cron.** Si vous passez plus tard à Vercel Pro, recopiez le tableau ci-dessus dans la clé `crons` de `vercel.json` et désactivez les tâches cron-job.org, pour ne jamais appeler deux fois la même tâche.
