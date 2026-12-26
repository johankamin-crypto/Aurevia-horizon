# GARBA Market Data V3 — lot initial sans dépense
## Ce qui fonctionne
- Veille déterministe des publications SEC EDGAR, gratuite et sans clé/LLM. À partir du référentiel existant, vérifie CIK, dates, types de dépôts, dédoublonne et construit des liens officiels. Lots de 5, maximum une tentative par quart d'heure par environnement, cache partagé et erreurs visibles. La collecte initiale dans data/market/sec-initial.json est réelle et datée (pas un scénario fictif). Elle contient des métadonnées et liens, pas des copies de rapports ni des cotations.
- `/marches` dans la vitrine: FR/EN/ES, widgets TradingView désactivés tant que l’utilisateur n’a pas choisi de les afficher, isolés dans un iframe sandbox sans accès à l’origine Horizon. Graphiques d'exemple, marque et lien fournisseur conservés. Les marchés sont de latence variable, aucune extraction dans Horizon. Liens BRVM, Euronext, AMF/BDIF, SEC.
- `/admin/market-research`: collecte manuelle réservée à l'administrateur, séparée des autres fonctions. Ne fait rien si MARKET_RESEARCH_ENABLED n'est pas true ou si le contact SEC et le cache partagé ne sont pas configurés. La tâche `market-sync` respecte en plus CRON_JOBS_ENABLED et CRON_SECRET. Le contact SEC est celui de l'éditeur et n'est pas inclus dans les données publiées.
- Connecteur de cotations Twelve Data (USD actions US, EUR ETF si ticker et MIC vérifiés) code et tests; séparé de la collecte SEC. Désactivé jusqu'à approbation explicite du coût et des droits commerciaux pour chaque marché. Le connecteur ne permet pas la clé demo pour publier. Il exige le dernier timestamp réel (`last_quote_at`), la devise, le ticker et la place, jamais l'heure de réception utilisée comme heure du cours. Le flux US peut être partiel; aucune valeur n’est inventée. Les résultats restent étiquetés selon la cadence et l’heure de cotation; pas de trading.
- Hébergement/quotas: pas de nouvelle dépendance, pas d’appel LLM payant, pas de nouveau planning actif ni de modification des autres gates. Le Vercel Hobby actuel reste préproduction. Aucun contrat fournisseur signé. Les devises restent séparées.

## Source et droits (à relire avant l'ouverture)
- SEC API: https://www.sec.gov/search-filings/edgar-application-programming-interfaces — accès aux métadonnées de dépôts, sans clé. Fair access: https://www.sec.gov/about/developer-resources. Les dépôts sont des documents d’émetteurs; on conserve uniquement les métadonnées/liens, pas le texte.
- TradingView: https://www.tradingview.com/widget-docs/markets/ et https://www.tradingview.com/widget-docs/faq/data/ — affichage de widget seulement. Pas d'API de récupération, pas de calcul à partir du widget.
- Euronext: https://www.euronext.com/en/data/real-time-data/pricing-specs-agreements/market-data-pricing-policies — la diffusion commerciale nécessite une vérification des droits même si les données sont consultables gratuitement.
- BRVM: https://www.brvm.org/fr/flux-en-temps-reel et https://www.brvm.org/fr/donnees-de-fin-de-journee — pas d'aspiration de flux, aucune autorisation supposée.
- Twelve Data: https://twelvedata.com/pricing-business et https://support.twelvedata.com/en/articles/5335783-trial — le test avec `demo` est une évaluation, pas une source utilisable pour la publication commerciale.

## Vérifier gratuitement
`npm test` comprend garba-market-research.test.ts.
Collecte réelle isolée (une fois, cinq émetteurs, aucun débit) : `MARKET_RESEARCH_CONTACT=<contact-professionnel> node --experimental-strip-types scripts/market/sec-probe.mjs`.
`--write-initial` écrit explicitement un instantané de métadonnées publiques, éventuellement partiel, à revoir avant de le versionner.
Le test HTTP ponctuel de l'API Twelve Data avec `apikey=demo` a renvoyé un objet de cotation AAPL (HTTP 200, date de dernier cours 24/12/2026, MIC XNGS; séance fermée). Le prix n’a pas été conservé ni diffusé. Aucun flux en temps réel commercial n’a été validé.
Les résultats partiels ou anciens sont signalés. Aucun fallback vers un chiffre fictif.

## Conditions d'activation
`MARKET_RESEARCH_ENABLED=true` + `MARKET_RESEARCH_CONTACT` seulement sur la branche preview après validation; déclenchement admin et vérification. Pour automatiser, `market-sync` peut être planifié uniquement lorsque la capacité, les horaires et les quotas ont été validés (ne pas activer les autres tâches par effet de bord).
`MARKET_QUOTES_ENABLED=false`, et tous les flags `*_LICENSE_APPROVED=false` restent fermés. Une fois la licence et le budget validés, configurer provider, key et cadence par marché, vérifier les quotas et l'exactitude de la correspondance instrument/venue puis élargir progressivement aux portefeuilles actifs. Pas de flux BRVM tant qu'un fournisseur autorisé n'est pas intégré.

## Inventaire V3 vérifié
Lecture seule du projet aurevia-horizon-preprod le 26/12/2026 : 48 BRVM, 3 730 Europe, 5 555 USA (9 333 références actives). L'interface V3 offre une fiche d'identité dynamique à chaque référence existante; aucun dossier éditorial ou chiffre manquant n'est inventé. Les deux migrations V3 sont testées localement, pas installées sur le projet distant. La migration de suivi de portefeuille prévoit une première utilisation gratuite avec cours saisis manuellement et datés tant qu'un flux de valorisation commercial n'est pas autorisé.
