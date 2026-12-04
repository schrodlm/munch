"""PROTOTYPE: how much of the catalogue Open Food Facts can fill in.

The nutrition values themselves come from the French Ciqual table, read from
the copy in the Open Food Facts repository (sources/ciqual-2025.csv).

For every entry linked in data/off-links.yaml, report whether the ingredient
taxonomy gives a nutrition table code (Ciqual) and a weight per piece, and
compare that weight with the estimate in the catalogue.
"""
import csv
import json
import pathlib
import urllib.request

import yaml

HERE = pathlib.Path(__file__).parent
URL = "https://static.openfoodfacts.org/data/taxonomies/ingredients.json"
CACHE = HERE / "sources/off-ingredients.json"  # not committed
if not CACHE.exists():
    request = urllib.request.Request(URL, headers={"User-Agent": "recipe-research/0.1"})
    CACHE.write_bytes(urllib.request.urlopen(request).read())
TAXONOMY = json.loads(CACHE.read_text())
CATALOGUE = yaml.safe_load((HERE / "data/ingredients.yaml").read_text())
LINKS = yaml.safe_load((HERE / "data/off-links.yaml").read_text())
CIQUAL_URL = ("https://raw.githubusercontent.com/openfoodfacts/openfoodfacts-server/main/"
              "external-data/ciqual/ciqual/CIQUAL2025_ENG_2025_11_03.csv")
CIQUAL_FILE = HERE / "sources/ciqual-2025.csv"  # not committed
if not CIQUAL_FILE.exists():
    request = urllib.request.Request(CIQUAL_URL, headers={"User-Agent": "recipe-research/0.1"})
    CIQUAL_FILE.write_bytes(urllib.request.urlopen(request).read())
with CIQUAL_FILE.open(encoding="utf-8-sig", newline="") as handle:
    table = list(csv.reader(handle, delimiter="\t"))
HEADER = [" ".join(cell.split()) for cell in table[0]]
FOODS = {row[HEADER.index("alim_code")]: row for row in table[1:]}
WANTED = {"kcal": "Energy, Regulation EU No 1169 2011 (kcal 100g)", "protein": "Protein (g 100g)",
          "vit C": "Vitamin C (mg 100g)"}


def values(code: str) -> list[str]:
    """Energy, protein and vitamin C per 100 g, '?' where the table has no number."""
    if code not in FOODS:
        return ["not in table"] * len(WANTED)
    cells = [FOODS[code][HEADER.index(column)].strip() for column in WANTED.values()]
    return [cell if cell not in ("", "-") else "?" for cell in cells]


def ciqual(key: str, depth: int = 0) -> tuple[str, str] | None:
    """The nutrition code of the entry, or of its nearest parent that has one."""
    entry = TAXONOMY[key]
    for field, how in (("ciqual_food_code", "own"), ("ciqual_proxy_food_code", "stand-in")):
        if field in entry:
            return entry[field]["en"], how if depth == 0 else f"from {key}"
    for parent in entry.get("parents", []):
        if found := ciqual(parent, depth + 1):
            return found
    return None


rows = []
for name, entry in CATALOGUE.items():
    key = LINKS.get(name)
    if key is None:
        rows.append((name, "-", "no entry", "", "", [""] * len(WANTED), ""))
        continue
    code = ciqual(key)
    theirs = TAXONOMY[key].get("average_weight_per_unit", {}).get("en", "")
    ours = entry.get("per", {}).get("ks", "")
    numbers = values(code[0]) if code else [""] * len(WANTED)
    food = FOODS[code[0]][HEADER.index("alim_nom_eng")] if code and code[0] in FOODS else ""
    rows.append((name, key, f"{code[0]} ({code[1]})" if code else "none", str(ours), theirs, numbers, food))

print(f"{'ingredient':28} {'Open Food Facts':26} {'nutrition code':34} {'our g/ks':9} their g/ks")
for row in rows:
    print(f"{row[0]:28} {row[1]:26} {row[2]:34} {row[3]:9} {row[4]}")
linked = [r for r in rows if r[1] != "-"]
print(f"\n{'ingredient':28} {'kcal':>8} {'protein':>8} {'vit C':>8}  food in the nutrition table")
for row in rows:
    print(f"{row[0]:28} {row[5][0]:>8} {row[5][1]:>8} {row[5][2]:>8}  {row[6]}")
complete = sum(bool(r[6]) and "?" not in r[5] for r in rows)
print(f"\n{sum(bool(r[6]) for r in rows)} entries found in the nutrition table, {complete} with all three values")
print(f"\n{len(rows)} entries, {len(linked)} linked,"
      f" {sum('own' in r[2] or 'stand-in' in r[2] for r in rows)} with their own nutrition code,"
      f" {sum('from' in r[2] for r in rows)} only through a parent,"
      f" {sum(r[2] == 'none' for r in rows)} linked without any")
print(f"{sum(bool(r[3]) for r in rows)} entries need a weight per piece, Open Food Facts has it for {sum(bool(r[3] and r[4]) for r in rows)}")
