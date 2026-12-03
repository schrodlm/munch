"""PROTOTYPE: check the trial .cook files against the catalogue.

Prints each recipe the way a cook reads it, every problem found, and one
merged shopping list for all main recipes cooked for two people.
"""
import pathlib
import re
import sys
from fractions import Fraction

import yaml

HERE = pathlib.Path(__file__).parent
CATALOGUE = yaml.safe_load((HERE / "data/ingredients.yaml").read_text())
ONE = r"@([?&]*)([^@#~{}/|\n]+?)(?:\|([^{}\n]+?))?\{([^}]*)\}(?:\(([^)]*)\))?"
GROUP = re.compile(ONE + r"((?:/" + ONE + r")*)")
SINGLE = re.compile(ONE)
TIMER = re.compile(r"~\{([^}%]*)%?([^}]*)\}")
problems: list[str] = []


def amount(text: str) -> tuple[Fraction | None, Fraction | None, str]:
    """'2-3%ks' -> (2, 3, 'ks'); '' -> (None, None, '')."""
    if not text.strip():
        return None, None, ""
    value, _, unit = text.partition("%")
    low, _, high = value.replace("–", "-").partition("-")
    return Fraction(low.strip()), Fraction((high or low).strip()), unit.strip()


def shown(low, high, unit) -> str:
    if low is None:
        return "podle chuti"
    text = str(low) if low == high else f"{low}–{high}"
    return f"{text} {unit}".strip()


def to_measure(name: str, quantity: Fraction, unit: str, where: str) -> Fraction | None:
    entry = CATALOGUE[name]
    if unit == entry["measure"]:
        return quantity
    per = entry.get("per", {})
    if unit in per:
        return quantity * Fraction(str(per[unit]))
    problems.append(f"{where}: no conversion from '{unit}' to {entry['measure']} for '{name}'")
    return None


def parse(path: pathlib.Path) -> dict:
    _, front, body = path.read_text().split("---\n", 2)
    meta = yaml.safe_load(front)
    lines = []
    for match in GROUP.finditer(body):
        options = [SINGLE.match(match.group(0))] + list(SINGLE.finditer(match.group(6) or ""))
        parsed = []
        for option in options:
            modifiers, name, alias, quantity, note = option.groups()
            name = name.strip()
            if name not in CATALOGUE:
                problems.append(f"{path.name}: '{name}' is not in the catalogue")
                continue
            low, high, unit = amount(quantity)
            if not parsed and low is not None and unit != CATALOGUE[name]["unit"]:
                problems.append(f"{path.name}: '{name}' is written in '{unit}', catalogue says '{CATALOGUE[name]['unit']}'")
            parsed.append({"name": name, "low": low, "high": high, "unit": unit, "note": note,
                           "optional": "?" in modifiers})
        if parsed:
            first = parsed[0]
            for other in parsed[1:]:
                if other["low"] is None:
                    other.update(low=first["low"], high=first["high"], unit=first["unit"])
            lines.append(parsed)
    text = GROUP.sub(lambda m: " nebo ".join((o.group(3) or o.group(2)).strip()
                                               for o in [SINGLE.match(m.group(0))] + list(SINGLE.finditer(m.group(6) or ""))), body)
    text = TIMER.sub(lambda m: f"{m.group(1).replace('-', '–')} {m.group(2)}", text)
    steps = [s.strip().replace("\n", " ") for s in text.strip().split("\n\n") if s.strip()]
    return {"meta": meta, "lines": lines, "steps": steps, "file": path.name}


recipes = {r["meta"]["title"]: r for r in map(parse, sorted((HERE / "data/recipes").glob("*.cook")))}

for title, recipe in recipes.items():
    meta = recipe["meta"]
    for side in meta.get("sides", []):
        if side not in recipes or recipes[side]["meta"]["role"] != "příloha":
            problems.append(f"{recipe['file']}: side '{side}' is not a side recipe")
    if meta.get("needs side") and not meta.get("sides"):
        problems.append(f"{recipe['file']}: needs a side but lists none")
    if meta["role"] == "příloha":
        continue
    head = [f"{meta['servings']} porce", meta.get("time", ""), ", ".join(meta.get("meal types", []))]
    print(f"\n=== {title} ===\n" + " · ".join(h for h in head if h))
    for options in recipe["lines"]:
        first, rest = options[0], options[1:]
        text = f"  - {shown(first['low'], first['high'], first['unit'])} {first['name']}"
        if first["note"]:
            text += f" ({first['note']})"
        if rest:
            swaps = [o["name"] if (o["low"], o["unit"]) == (first["low"], first["unit"])
                     else f"{shown(o['low'], o['high'], o['unit'])} {o['name']}" for o in rest]
            text += " (nebo " + ", nebo ".join(swaps) + ")"
        if first["optional"]:
            text += " [volitelné]"
        print(text)
    for number, step in enumerate(recipe["steps"], 1):
        print(f"  {number}. {step}")
    if meta.get("sides"):
        print(("  Vyžaduje přílohu: " if meta.get("needs side") else "  Hodí se k tomu: ") + ", ".join(meta["sides"]))
    if meta.get("keeps for"):
        print(f"  Vydrží: {meta['keeps for']}. {meta.get('storage', '')}")

PEOPLE = 2
totals: dict[str, Fraction] = {}
unknown: set[str] = set()
for title, recipe in recipes.items():
    meta = recipe["meta"]
    if meta["role"] == "příloha":
        continue
    cooked = [recipe] + ([recipes[meta["sides"][0]]] if meta.get("needs side") else [])
    for part in cooked:
        factor = Fraction(PEOPLE, part["meta"]["servings"])
        for options in part["lines"]:
            line = options[0]
            if line["optional"]:
                continue
            if line["high"] is None:
                unknown.add(line["name"])
                continue
            value = to_measure(line["name"], line["high"] * factor, line["unit"], part["file"])
            if value is not None:
                totals[line["name"]] = totals.get(line["name"], 0) + value

print(f"\n=== Nákupní seznam: všech 5 jídel pro {PEOPLE} osoby (horní mez rozsahů, bez volitelných) ===")
by_section: dict[str, list[str]] = {}
for name, value in totals.items():
    entry = CATALOGUE[name]
    if entry.get("staple"):
        continue
    by_section.setdefault(entry["section"], []).append(f"{float(value):g} {entry['measure']} {name}")
for section, items in sorted(by_section.items()):
    print(f"  {section}: " + "; ".join(sorted(items, key=lambda i: i.split(' ', 2)[2])))
staples = sorted({n for n in list(totals) + list(unknown) if CATALOGUE[n].get("staple")})
print("  doma (nekupuje se): " + ", ".join(staples))
print("  bez množství: " + ", ".join(sorted(n for n in unknown if not CATALOGUE[n].get("staple"))))

used = {o["name"] for r in recipes.values() for line in r["lines"] for o in line}
print(f"\n{len(recipes)} recipes, {len(used)} catalogue entries used, {len(CATALOGUE) - len(used & set(CATALOGUE))} unused")
print(f"{len(problems)} problems")
for problem in problems:
    print("  PROBLEM", problem)
sys.exit(1 if problems else 0)
