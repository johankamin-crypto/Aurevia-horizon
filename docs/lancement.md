# Aurevia Horizon — liste de contrôle du lancement

> Additif GARBA du 25/12/2026 : voir [préparation actualisée](preparation-lancement-garba.md). Les états et la procédure Stripe de l’ancienne checklist ci-dessous sont historiques ; les interrupteurs réels sont fermés et les tests Stripe et guide local ont depuis réussi.

Mise à jour : 24/12/2026. À suivre dans l'ordre, le jour du passage en production.
Légende : **[Johan]** = à faire par toi (compte, paiement, décision) · **[Claude]** = je peux le faire avec ton accord.

## 1. Avant le jour J (sans urgence)

- [x] **[Johan]** Supabase → Authentication → Emails → SMTP Settings : nom d'expéditeur `Aurevia Horizon` enregistré (confirmé par Johan le 24/12/2026).
- [x] **[Claude]** Relecture juridique des trois documents (24/12/2026) : « EI » après le nom, téléphone des hébergeurs, formulaire type de rétractation, rappel de reconduction (L215-1) et confirmation de résiliation (L215-1-1), programme intensif, guide IA, mention « Publicité » sur les liens de parrainage, accès réservé aux majeurs, données d'apprentissage et du guide dans la confidentialité. Bouton renommé « Résilier ou gérer mon abonnement ».
- [x] **[Claude]** Téléphone publié dans les mentions légales et l'en-tête des CGV (24/12/2026) : 06 66 31 69 23.
- [ ] **[Johan]** TVA `FR56908351018` : confirmée par Johan le 24/12/2026, mais le service européen VIES la donne « non valide » le même jour. Vérifier auprès du SIE (service des impôts des entreprises) que le numéro est attribué et activé.
- [ ] **[Johan]** Faire relire les documents par un avocat ou un juriste avant la première vente (la relecture de Claude ne remplace pas un conseil juridique), ainsi que les contenus réglementaires des cours et les conditions de parrainage Bricks et Tantiem.
- [ ] **[Johan]** Adhérer à un médiateur de la consommation (recommandé : CM2C, cm2c.net), puis me donner son nom, son adresse et son site pour les CGV.
- [x] **[Claude]** E-mails exigés par les CGV programmés le 24/12/2026, **désactivés** : rappel de reconduction de l'abonnement annuel (L215-1, envoyé entre 85 et 32 jours avant l'échéance, date limite dans un encadré) et confirmation de résiliation avec sa date d'effet (L215-1-1, déclenchée par le webhook Stripe). Interrupteur : variable `BILLING_NOTICES_ENABLED` (absente = coupé).
- [x] **[Claude]** Paiement en euros uniquement : Adaptive Pricing désactivé dans le code de la session Checkout (24/12/2026), page de paiement dans la langue du membre.
- [ ] **[Johan]** Stripe (test) : corriger la description du produit de test (elle ne mentionne pas la formation intensive) — le connecteur ne donne plus accès au mode test.
- [ ] **[Johan]** Stripe en mode réel : finir l'activation du compte (identité, IBAN) si Stripe le demande.
- [x] **[Claude]** 16 fiches rédigées en brouillon le 24/12/2026 (7 ETF éligibles au PEA, 4 ETF hors PEA, 5 valeurs BRVM en XOF), sourcées et datées, contrôle anti-injonction passé.
- [x] **[Claude]** Relecture stricte puis publication des 16 fiches le 24/12/2026 (autorisée par Johan) : 17 fiches publiées au total.

## 2. Jour J — paiements en mode réel

Les prix réels existent déjà (créés le 24/12/2026) :

| Élément | Identifiant |
|---|---|
| Produit « Aurevia Horizon » | `prod_VrolkJNzaywr9s` |
| Mensuel 12,99 € TTC | `price_1Uq58FLcvFKHrbkibbf9zfBH` |
| Annuel 142,89 € TTC (un mois offert) | `price_1Uq58FLcvFKHrbkil9YFc08m` |

- [ ] **[Johan]** Stripe (mode réel) → Développeurs → Clés API : copier la clé secrète live et la coller toi-même dans Vercel (`STRIPE_SECRET_KEY`, type « sensible », Production). Ne jamais l'envoyer dans le chat.
- [ ] **[Claude]** Créer le webhook Stripe live vers `https://<domaine>/api/webhooks/stripe` (mêmes événements que le webhook de test).
- [ ] **[Johan]** Copier le secret de signature du webhook live dans Vercel (`STRIPE_WEBHOOK_SECRET`, sensible).
- [ ] **[Claude]** Vercel : `STRIPE_PRICE_INVESTOR_MONTHLY` et `STRIPE_PRICE_INVESTOR_YEARLY` ← identifiants ci-dessus ; vider `STRIPE_PRICE_INVESTOR_LEGACY` (anciens prix de test).
- [ ] **[Claude]** Redéployer, puis vérifier la page Offre et le portail client.
- [ ] **[Johan]** Faire un vrai abonnement avec ta propre carte, vérifier l'accès, puis le résilier ou le rembourser depuis Stripe.

## 3. Jour J — fonctions d'IA (guide et robot immobilier)

Elles sont en « Bientôt disponible » tant que `AI_FEATURES_ENABLED` n'est pas à `true`.

- [ ] **[Johan]** Vercel → AI Gateway : acheter du crédit (budget du projet déjà plafonné à 5 $/mois, alertes à 50/75/100 %).
- [x] **[Claude]** Vercel : `AI_FEATURES_ENABLED=true` créé en Production et redéployé le 24/12/2026 (accord de Johan).
- [ ] **[Johan]** Question test au guide avec un compte gratuit (aucun compte gratuit n'existe encore ; création par lien e-mail).
- [ ] **[Claude]** Lancer une recherche du robot immobilier depuis l'admin et relire les brouillons avec toi.

## 4. Jour J — tâches automatiques (alertes, rituel mensuel, nettoyage, robot)

Elles sont toutes désactivées (aucune planification `crons` dans `vercel.json`).

- [ ] **[Johan]** Donner ton accord explicite pour l'envoi de vrais e-mails aux membres.
- [ ] **[Johan]** Feu vert pour les e-mails d'abonnement, puis **[Claude]** créer `BILLING_NOTICES_ENABLED=true` (Production) et redéployer. BLOQUANT avant la première vente.
- [ ] **[Claude]** Ajouter les planifications dans `vercel.json` (dont `billing-notices`, une fois par jour) : nettoyage, réconciliation Stripe, préparation et envoi des alertes, rituel mensuel, robot immobilier (hebdomadaire). Vérifier le premier passage dans les journaux Vercel.

## 5. Domaine et e-mails

- [x] **[Johan]** Domaine définitif confirmé le 24/12/2026 : `horizon.aureviabuild.fr` (sous-domaine de aureviabuild.fr, géré chez Gandi, déjà utilisé pour l'envoi des e-mails via Resend). À brancher le jour J seulement.
- [ ] **[Claude]** Brancher le domaine dans Vercel, mettre à jour `NEXT_PUBLIC_APP_URL`, les URL de redirection Supabase et le webhook Stripe.

## 6. Abonnés existants et nettoyage

- [ ] **[Johan]** Tout changement de prix pour de vrais abonnés : les prévenir au moins 30 jours avant l'échéance (CGV, article 3). L'appli ne le fait pas toute seule.
- [ ] **[Claude]** Nettoyage des comptes de test, AVANT de passer aux clés Stripe réelles, sans toucher aux données réelles :
  - `mema.kamin1@gmail.com` (administrateur) : **jamais supprimé**. Résilier seulement l'abonnement de test et effacer ses identifiants Stripe de test (client et abonnement) ; rôle admin, journal et progression conservés. Le rôle admin ne dépend pas de l'abonnement.
  - `mema.kamin1+gratuit@gmail.com` : résilier l'abonnement de test, puis supprimer le compte seulement avec l'accord de Johan.
  - `johankamin@gmail.com` : ne rien faire sans demander à Johan.
  - Raison : des identifiants Stripe de test restés sur un profil n'existent pas en mode réel et feraient échouer le rattrapage Stripe à chaque passage.
- [ ] **[Johan]** Supabase → Authentication : activer la protection contre les mots de passe divulgués (avertissement de sécurité restant).

## 7. Vérification finale

- [x] **[Claude]** Référencement prêt (titres, descriptions, aperçu de partage, sitemap, robots) : l'indexation s'ouvre automatiquement quand `NEXT_PUBLIC_APP_URL` pointe vers le domaine définitif ; d'ici là tout reste en « noindex ».

- [ ] **[Claude]** Parcours complet en ligne : inscription, connexion, cours gratuits, abonnement réel, formation intensive (démarrage, quiz), journal, alertes, désabonnement, guide.
- [ ] **[Claude]** Contrôle des alertes de sécurité Supabase et des erreurs Vercel des 24 premières heures.

## 8. v2 — livrée le 24/12/2026 (tableau de bord /dashboard, guide par profil, quota 3/15 par jour, migration 014)

- **Assistant IA par profil = prolongement du guide pédagogique existant**, pas un deuxième assistant. On garde le même socle : tables `learning_profiles` et `agent_messages`, RLS, conservation 30 jours, limite anti-abus, garde-fous anti-conseil, interrupteur `AI_FEATURES_ENABLED`.
  - Ajouts : (1) synthèse factuelle des déclarations du membre par enveloppe, totaux séparés par devise, sans appréciation ; (2) aide pour se repérer dans l'appli.
  - À changer : limite de questions selon la formule (aujourd'hui 4 par minute pour tous) ; lecture du journal du membre avec SES droits uniquement (jamais la clé de service) ; nouveaux tests anti-conseil dédiés au résumé de portefeuille.
- **Tableau de bord personnel multi-enveloppes** : accueil nominatif (`display_name`), vue par enveloppe (PEA, CTO, BRVM, Autre), totaux EUR / USD / XOF séparés, progression pédagogique, activité et alertes.
