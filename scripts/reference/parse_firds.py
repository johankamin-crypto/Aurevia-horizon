"""Extrait les ETF d'un fichier FIRDS FULINS_C (ESMA) pour une place donnée.

Usage : python3 -I parse_firds.py <fichier.xml> <MIC> <date_donnees> <nom_fichier_source> <sortie.json>
Garde : CFI commençant par « CE » (fonds cotés), place = MIC, sans date de fin de négociation passée.
Une ligne par ISIN (première occurrence pour la place).
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from datetime import date

src, mic, as_of, source_file, out = sys.argv[1:6]
today = date.fromisoformat(as_of)
ISIN_RE = re.compile(r"^[A-Z]{2}[A-Z0-9]{9}[0-9]$")
LEI_RE = re.compile(r"^[A-Z0-9]{20}$")


def local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def child(el, name):
    for c in el:
        if local(c.tag) == name:
            return c
    return None


def text(el, name):
    c = child(el, name) if el is not None else None
    return c.text.strip() if c is not None and c.text else None


rows: dict[str, dict] = {}
seen = 0
for _, el in ET.iterparse(src, events=("end",)):
    if local(el.tag) != "RefData":
        continue
    seen += 1
    gen = child(el, "FinInstrmGnlAttrbts")
    venue = child(el, "TradgVnRltdAttrbts")
    cfi = text(gen, "ClssfctnTp") or ""
    venue_mic = text(venue, "Id")
    if cfi.startswith("CE") and venue_mic == mic:
        isin = text(gen, "Id")
        end = text(venue, "TermntnDt")
        ended = bool(end) and date.fromisoformat(end[:10]) < today
        if isin and ISIN_RE.match(isin) and not ended and isin not in rows:
            name = (text(gen, "FullNm") or "").strip()
            lei = text(el, "Issr")
            first = text(venue, "FrstTradDt")
            rows[isin] = {
                "isin": isin,
                "name": name[:350] or isin,
                "short_name": (text(gen, "ShrtNm") or None) and text(gen, "ShrtNm")[:120],
                "cfi_code": cfi if re.match(r"^[A-Z]{6}$", cfi) else None,
                "currency": (text(gen, "NtnlCcy") or "").upper(),
                "venue_mic": mic,
                "issuer_lei": lei if lei and LEI_RE.match(lei) else None,
                "first_trade_date": first[:10] if first else None,
                "source_file": source_file,
                "data_as_of": as_of,
            }
    el.clear()

valid = [r for r in rows.values() if re.match(r"^[A-Z]{3}$", r["currency"])]
json.dump(valid, open(out, "w"), ensure_ascii=False)
print(f"enregistrements lus: {seen}, ETF retenus pour {mic}: {len(valid)}")
