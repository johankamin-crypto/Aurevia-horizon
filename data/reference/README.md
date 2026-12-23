# Données du référentiel

- `etf-zone-euro.json` : ETF admis à la négociation sur les places réglementées de la zone euro
  (Euronext Paris, Xetra, Borsa Italiana ETFplus, Euronext Amsterdam, etc.), une ligne par ISIN.
  Source : ESMA, registre public FIRDS, fichier `FULINS_C_20261219_01of01.zip` (données au 19/12/2026).
  Extraction : `python3 -I scripts/reference/parse_firds_eu.py <xml> 2026-12-19 <fichier> data/reference/etf-zone-euro.json`.
- Aucune donnée de cours, aucune analyse : uniquement l'identité des instruments.
- `actions-us.json` : sociétés cotées au Nasdaq et au NYSE (une ligne par société, symbole principal),
  hors fonds, ETF, trusts de matières premières et produits structurés (filtre sur le nom).
  Source : SEC, `company_tickers_exchange.json` (téléchargé le 23/12/2026).
  Extraction : `python3 -I scripts/reference/parse_sec.py <json> 2026-12-23 data/reference/actions-us.json`.
