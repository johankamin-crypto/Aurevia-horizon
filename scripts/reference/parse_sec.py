"""Actions cotées au Nasdaq et au NYSE d'après la liste officielle de la SEC (company_tickers_exchange.json).

Usage : python3 -I parse_sec.py <company_tickers_exchange.json> <date_donnees> <sortie.json>
- une ligne par société (CIK) : le premier symbole listé par la SEC, qui est la ligne principale ;
- exclusion des fonds et ETF (non proposés aux particuliers européens) d'après leur nom ;
- symbole normalisé : « BRK-B » devient « BRK.B ».
"""
import json
import re
import sys
from collections import Counter

src, as_of, out = sys.argv[1:4]
data = json.load(open(src))
fields = data["fields"]
rows = [dict(zip(fields, r)) for r in data["data"]]
MIC = {"Nasdaq": "XNAS", "NYSE": "XNYS"}
FUND = re.compile(
    r"\b(ETF|ETFS|FUNDS?|ISHARES|SPDR|PROSHARES|ETN|ETNS|Municipal|Commodity|Commodities|STRATS|Depositor|Series \d{4}|Physical|Allowance"
    r"|(Term|Bond|Credit|Strategy|Strategic|Dividend|Opportunities|Equity|Income|Infrastructure|Utility|Gold|Silver|Bitcoin|Ether|Ethereum|Crypto|Currency|Select) Trust)\b",
    re.I,
)
# Sociétés de gestion dont les « Trust » cotés sont des fonds (fonds fermés, trusts sur matières premières)
SPONSOR = re.compile(
    r"\b(BlackRock|Nuveen|Eaton Vance|PIMCO|Cohen & Steers|Calamos|Gabelli|Western Asset|Invesco|abrdn|Aberdeen|Templeton"
    r"|MFS|Putnam|Kayne|Tortoise|Virtus|Allspring|Neuberger|John Hancock|DoubleLine|Saba|Clough|Grayscale|GraniteShares"
    r"|Sprott|Teucrium|Amplify|Global X|Direxion|VanEck|WisdomTree|First Trust|Bitwise|Franklin|Royce|Liberty All-Star"
    r"|Adams|Tekla|Highland|Nuveen|PGIM|Flaherty|Brookfield Real Assets|Duff & Phelps|Reaves|Ellsworth|Bancroft|BNY Mellon)\b.*\b(Trust|Income|Fund)\b",
    re.I,
)
TICKER = re.compile(r"^[A-Z0-9.]{1,12}$")

seen, result = set(), []
for r in rows:
    cik, name, exch = r["cik"], (r["name"] or "").strip(), r["exchange"]
    ticker = (r["ticker"] or "").upper().replace("-", ".")
    if exch not in MIC or cik in seen or not name or FUND.search(name) or SPONSOR.search(name) or not TICKER.match(ticker):
        continue
    seen.add(cik)
    result.append({
        "ticker": ticker,
        "name": " ".join(name.split())[:350],
        "venue_mic": MIC[exch],
        "source_url": f"https://www.sec.gov/edgar/browse/?CIK={int(cik)}",
        "data_as_of": as_of,
    })

# Un symbole ne doit apparaître qu'une fois (contrainte marché + symbole)
uniq = {}
for x in result:
    uniq.setdefault(x["ticker"], x)
final = sorted(uniq.values(), key=lambda x: x["ticker"])
json.dump(final, open(out, "w"), ensure_ascii=False, separators=(",", ":"))
print(len(rows), "lignes SEC ->", len(final), "actions", Counter(x["venue_mic"] for x in final))
