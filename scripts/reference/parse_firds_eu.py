"""Extrait les ETF (CFI « CE ») des places réglementées européennes retenues, une ligne par ISIN.

Usage : python3 -I parse_firds_eu.py <fichier.xml> <date_donnees> <nom_fichier_source> <sortie.json>
Place principale : la première de PRIORITY où l'ETF est coté ; « venues » = toutes les places retenues.
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from datetime import date

src, as_of, source_file, out = sys.argv[1:5]
today = date.fromisoformat(as_of)
# Places réglementées principales, par ordre de préférence pour un investisseur en France
PRIORITY = ["XPAR", "XETA", "ETFP", "XAMS", "XBRU", "XLIS", "XMAD", "XWBO", "XHEL"]  # places de la zone euro : cotation en euros
ISIN_RE = re.compile(r"^[A-Z]{2}[A-Z0-9]{9}[0-9]$")


def local(tag):
    return tag.rsplit("}", 1)[-1]


def child(el, name):
    return next((c for c in el if local(c.tag) == name), None) if el is not None else None


def text(el, name):
    c = child(el, name)
    return c.text.strip() if c is not None and c.text else None


rows = {}
for _, el in ET.iterparse(src, events=("end",)):
    if local(el.tag) != "RefData":
        continue
    gen, ven = child(el, "FinInstrmGnlAttrbts"), child(el, "TradgVnRltdAttrbts")
    cfi = text(gen, "ClssfctnTp") or ""
    mic = text(ven, "Id")
    if cfi.startswith("CE") and mic in PRIORITY:
        isin = text(gen, "Id")
        end = text(ven, "TermntnDt")
        if isin and ISIN_RE.match(isin) and not (end and date.fromisoformat(end[:10]) < today):
            ccy = (text(gen, "NtnlCcy") or "").upper()
            first = text(ven, "FrstTradDt")
            r = rows.setdefault(isin, {
                "isin": isin,
                "name": " ".join((text(gen, "FullNm") or isin).split())[:350],
                "currency": ccy,
                "venues": [],
                "first": {},
            })
            if mic not in r["venues"]:
                r["venues"].append(mic)
            if first:
                r["first"][mic] = first[:10]
    el.clear()

result = []
for r in rows.values():
    if not re.match(r"^[A-Z]{3}$", r["currency"]):
        continue
    venues = sorted(r["venues"], key=PRIORITY.index)
    primary = venues[0]
    result.append({
        "isin": r["isin"], "name": r["name"], "currency": r["currency"],
        "venue_mic": primary, "venues": venues,
        "first_trade_date": r["first"].get(primary),
    })
result.sort(key=lambda x: x["isin"])
json.dump(result, open(out, "w"), ensure_ascii=False, separators=(",", ":"))
from collections import Counter
print(len(result), Counter(x["venue_mic"] for x in result).most_common())
