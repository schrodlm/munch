"""PROTOTYPE: how much of the catalogue Open Food Facts can fill in.

For every entry linked in data/off-links.yaml, report whether the ingredient
taxonomy gives a nutrition table code (Ciqual) and a weight per piece, and
compare that weight with the estimate in the catalogue.
"""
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
        rows.append((name, "-", "no entry", "", ""))
        continue
    code = ciqual(key)
    theirs = TAXONOMY[key].get("average_weight_per_unit", {}).get("en", "")
    ours = entry.get("per", {}).get("ks", "")
    rows.append((name, key, f"{code[0]} ({code[1]})" if code else "none", str(ours), theirs))

print(f"{'ingredient':28} {'Open Food Facts':26} {'nutrition code':34} {'our g/ks':9} their g/ks")
for row in rows:
    print(f"{row[0]:28} {row[1]:26} {row[2]:34} {row[3]:9} {row[4]}")
linked = [r for r in rows if r[1] != "-"]
print(f"\n{len(rows)} entries, {len(linked)} linked,"
      f" {sum('own' in r[2] or 'stand-in' in r[2] for r in rows)} with their own nutrition code,"
      f" {sum('from' in r[2] for r in rows)} only through a parent,"
      f" {sum(r[2] == 'none' for r in rows)} linked without any")
print(f"{sum(bool(r[3]) for r in rows)} entries need a weight per piece, Open Food Facts has it for {sum(bool(r[3] and r[4]) for r in rows)}")
