"""PROTOTYPE: read energy, protein and vitamin C for every catalogue ingredient.

Uses the hand-picked codes in data/ciqual-links.yaml and the Ciqual 2025 table
(sources/ciqual-2025.csv, fetched by off.py). Reports what is missing.
"""
import csv
import pathlib
import sys

import yaml

HERE = pathlib.Path(__file__).parent
CATALOGUE = yaml.safe_load((HERE / "data/ingredients.yaml").read_text())
LINKS = yaml.safe_load((HERE / "data/ciqual-links.yaml").read_text())
with (HERE / "sources/ciqual-2025.csv").open(encoding="utf-8-sig", newline="") as handle:
    table = list(csv.reader(handle, delimiter="\t"))
HEADER = [" ".join(cell.split()) for cell in table[0]]
FOODS = {row[HEADER.index("alim_code")]: row for row in table[1:]}
WANTED = {"kcal": "Energy, Regulation EU No 1169 2011 (kcal 100g)", "protein": "Protein (g 100g)",
          "vit C": "Vitamin C (mg 100g)"}
problems = [f"'{name}' has no line in ciqual-links.yaml" for name in CATALOGUE if name not in LINKS]
problems += [f"'{name}' is linked but not in the catalogue" for name in LINKS if name not in CATALOGUE]

print(f"{'ingredient':28} {'kcal':>6} {'protein':>8} {'vit C':>7}  food in the table")
without, gaps = [], []
for name in CATALOGUE:
    code = LINKS.get(name)
    if code is None:
        without.append(name)
        continue
    if str(code) not in FOODS:
        problems.append(f"'{name}': code {code} is not in the table")
        continue
    row = FOODS[str(code)]
    cells = [row[HEADER.index(column)].strip() for column in WANTED.values()]
    cells = [cell if cell not in ("", "-") else "?" for cell in cells]
    if "?" in cells:
        gaps.append(name)
    print(f"{name:28} {cells[0]:>6} {cells[1]:>8} {cells[2]:>7}  {row[HEADER.index('alim_nom_eng')]}")

print(f"\n{len(CATALOGUE)} ingredients, {len(CATALOGUE) - len(without)} with a code, {len(without)} without: {', '.join(without)}")
print(f"{len(gaps)} with a code but a value missing: {', '.join(gaps)}")
for problem in problems:
    print("  PROBLEM", problem)
sys.exit(1 if problems else 0)
