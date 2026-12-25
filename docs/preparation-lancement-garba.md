# Horizon — préparation du lancement sans décaissement

État du 25 décembre 2026. **Ne pas confondre préparation et ouverture commerciale.** La production Vercel actuelle reste une préproduction de test. Les utilisateurs publics, paiements, e-mails, indexation et tâches planifiées restent désactivés.

## Résultats déjà vérifiés avant cette proposition

- Code principal : `cb875241ffe4c7e1c46e94b0df006d9c903157b9`. Les 17 migrations sont installées ; 19 tables protégées RLS.
- Stripe test : paiement annuel fictif de 142,89 EUR avec carte de test, webhook et activation de l'accès payant observés dans Supabase, retour et portail Stripe puis annulation du renouvellement. Le compte de contrôle a été supprimé ; aucun compte existant modifié. Guide local testé : réponses éditoriales et refus de conseil personnalisé ; 3 questions gratuites / 15 payantes.
- Stripe live : compte autorisé à encaisser et à virer les fonds, aucune exigence Stripe actuellement échue ; deux prix actifs EUR TTC (mensuel 12,99 EUR ; annuel 142,89 EUR). Le webhook réel est créé pour le domaine définitif mais **désactivé**. Son secret et les deux prix sont stockés séparément dans Vercel Production, sous `STRIPE_LIVE_*`. Les clés et identifiants test restent intacts. Aucune clé secrète live API n'a été créée : nécessite l'accès au tableau de bord Stripe (pas disponible dans le connecteur).

## Configuration live isolée

Les variables suivantes restent `false` sur Vercel : `BILLING_LIVE_ACTIVATED`, `BILLING_CHECKOUT_ENABLED`, `BILLING_NOTICES_ENABLED`, `OUTBOUND_EMAIL_ENABLED`, `PUBLIC_SIGNUP_ENABLED`, `PUBLIC_INDEXING_ENABLED`, `CRON_JOBS_ENABLED`, `WITHDRAWAL_REQUESTS_ENABLED`. `BILLING_CHECKOUT_MODE=test` ; routage Claude et robot immobilier fermés. Une clé test ne peut pas être utilisée en live, une clé live ne peut pas être utilisée en test, ni en preview. Un événement de mauvais mode est refusé avant la base. La confirmation d'une session asynchrone impayée ne donne pas de droits. La préparation n'est pas une autorisation d'encaisser.

Jour J uniquement, sur feu vert explicite :
1. Créer sur Stripe une clé **restreinte** live avec les seuls accès requis (lecture des prix, clients, abonnements, sessions et aperçus de factures ; écriture client, session Checkout et portail). Stocker uniquement en Vercel Production sensible sous `STRIPE_LIVE_SECRET_KEY`. Vérifier les permissions exactes sans effectuer de débit, ne jamais transmettre de clé par messagerie ni GitHub.
2. Relever les profils existants dotés d'identifiants Stripe de test. Faire une sauvegarde et distinguer précisément les identifiants de test des vrais avant toute dissociation ; préserver rôle admin, journal, progression et tout compte existant. Ne pas supprimer un compte appartenant à Johan. Ne pas faire une mise à jour massive ou réinitialiser des droits sans accord.
3. Vérifier TVA, prix TTC, identité éditrice, médiateur en place, CGV / droit de rétractation, protection des données et avis juridique. Le domaine définitif et les e-mails contractuels doivent fonctionner ; relecture juridique requise avant la vente.
4. Activer le webhook réel seulement après que le serveur est en mode live autorisé (et la clé et le secret dédiés en place). Conserver le checkout fermé pendant la vérification des événements et de l'accès. Mode live `BILLING_CHECKOUT_MODE=live`, `BILLING_LIVE_ACTIVATED=true` uniquement en Production. Le site et les clés test ne sont pas basculés en preview.
5. Vérifier les modèles de prix et leur comportement réel, le webhook, les délais de confirmation, et le rapprochement. Ouvrir le checkout/public uniquement après accord de Johan, sans créer de transaction réelle pour test sans son accord.

## Domaine (préparé, non raccordé)

Domaine existant : `horizon.aureviabuild.fr`. Vérification DNS du 25/12 : zone gérée par Gandi, aucun A ou CNAME pour `horizon`. Vercel recommande actuellement `horizon CNAME c9db251bc62636ac.vercel-dns-017.com.` ; vérifier la valeur le jour du raccordement. Aucun achat ni transfert de domaine requis. Ne changer ni les serveurs de noms, ni les MX/TXT existants, ni le site Build & Dealflow. Le domaine personnalisé n'est pas associé au projet ; l'URL actuelle est `aurevia-horizon.vercel.app`.

Après autorisation spécifique de raccordement : associer le sous-domaine au projet Vercel Horizon exclusivement, créer le CNAME dans Gandi, vérifier propagation et HTTPS, aligner `NEXT_PUBLIC_APP_URL` (Production), Site URL / redirect URLs Supabase (sans supprimer les URL de preview nécessaires), et URL du webhook. Ne pas activer l'indexation ou les inscriptions par effet de bord.

## Automatisation et e-mails

Les modèles FR/EN/ES de rappel et résiliation ont des tests de fenêtres de dates, dédoublonnage, contenu, absence de conseil et respect de l'éligibilité. Le gabarit `docs/vercel-crons.launch.json` contient un programme UTC pour les tâches utiles ; il n'est pas chargé par Vercel. Aucun cron ne peut travailler lorsque `CRON_JOBS_ENABLED` est faux (même avec un secret valide). Le fichier actif `vercel.json` ne contient aucune planification. Le robot immobilier et les flux de données non implémentés ne sont pas planifiés.

Après mise en conformité et passage sur une offre commerciale : conserver l'authentification `CRON_SECRET`, valider les tests d'e-mails avec destinataire de contrôle, vérifier limites Resend et Upstash et le DNS SMTP, activer explicitement les e-mails d'abonnement et le dispatcher, puis seulement transférer le gabarit dans `vercel.json` et vérifier les journaux de la première exécution. Ne jamais copier le secret de cron sur un planificateur tiers non autorisé. L'envoi réel est distinct de la préparation.

## Budget

- Configuration actuelle, préparation du webhook, tests, DNS du domaine existant, guide local sans appel de modèle : aucun euro dépensé.
- Vercel Hobby est réservé au non commercial ; passer à une offre autorisant les ventes (ou migrer vers un hébergeur approprié) avant première vente. Ne souscrire à rien sans accord.
- Supabase Pro : recommandé avant des abonnements réels pour sauvegardes quotidiennes, protection des mots de passe et disponibilité ; garder Free pour les tests. Les sauvegardes actuellement disponibles ne constituent pas une sauvegarde intégrale.
- Claude distant et robot : facultatifs et coupés, aucun crédit acheté.
- Références : https://vercel.com/legal/terms ; https://supabase.com/docs/guides/platform/backups ; https://stripe.com/fr/pricing ; https://entreprendre.service-public.gouv.fr/vosdroits/F23455 ; https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053310520/2026-07-12.

Contrôle de la messagerie : la configuration Resend et ses variables sensibles sont présentes pour production et preview. Les enregistrements publics DKIM `resend._domainkey.horizon.aureviabuild.fr`, SPF et MX `send.horizon.aureviabuild.fr` sont présents ; DMARC est présent au niveau du domaine parent. Aucun message réel n'a été émis ; cela ne prouve pas une livraison jusqu'à une boîte de réception. Le code refuse dorénavant un faux succès d'envoi console/clé absente et ne traite plus les HTTP 409 Resend comme des messages envoyés. Le fournisseur ne garde les clés d'idempotence que 24 h : avant lancement, vérifier la stratégie de reprise en cas d'incident prolongé et les cas de blocage. Source : https://resend.com/changelog/idempotency-keys.

Supabase Advisor (lecture seule 25/12) : 0 erreur, 21 avertissements (20 fonctions SECURITY DEFINER accessibles au rôle authentifié, 1 protection des mots de passe divulgués désactivée sur Free). Les fonctions destinées aux admins/membres gardent leurs contrôles de droits internes ; l'avertissement n'est pas à lui seul une vulnérabilité exploitable. Une migration additive distincte retire l'accès RPC direct à trois fonctions internes (deux triggers et journal d'audit), sans toucher les données ni révoquer des fonctions métier nécessaires. Les tests existants doivent continuer de passer. Ne l'appliquer à la préproduction qu'après tests et autorisation.

Description Stripe live proposée (non publiée, validation spécifique requise) : « Aurevia Horizon : journal d’investissement déclaratif, fiches détaillées, comparateur de chevauchement d’ETF, alertes et formation intensive (24 cours). Outil d’information et d’éducation financière ; aucun conseil en investissement personnalisé ni recommandation d’achat ou de vente. » Aucun changement de prix ni de TVA.
