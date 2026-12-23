# Données du référentiel

- `etf-zone-euro.json` : ETF admis à la négociation sur les places réglementées de la zone euro
  (Euronext Paris, Xetra, Borsa Italiana ETFplus, Euronext Amsterdam, etc.), une ligne par ISIN.
  Source : ESMA, registre public FIRDS, fichier `FULINS_C_20261219_01of01.zip` (données au 19/12/2026).
  Extraction : `python3 -I scripts/reference/parse_firds_eu.py <xml> 2026-12-19 <fichier> data/reference/etf-zone-euro.json`.
- Aucune donnée de cours, aucune analyse : uniquement l'identité des instruments.
