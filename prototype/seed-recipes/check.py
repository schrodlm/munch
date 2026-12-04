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
# Czech needs three forms of a unit word: for 1, for 2-4, and for 5 or more.
# A fraction takes the fourth form if there is one ("1/2 svazku"), else the
# middle one ("1/2 lžičky"). Units missing here never change.
FORMS = {
    "lžíce": ("lžíce", "lžíce", "lžic"),
    "lžičky": ("lžička", "lžičky", "lžiček"),
    "stroužky": ("stroužek", "stroužky", "stroužků", "stroužku"),
    "snítky": ("snítka", "snítky", "snítek"),
    "kostky": ("kostka", "kostky", "kostek"),
    "plátky": ("plátek", "plátky", "plátků", "plátku"),
    "porce": ("porce", "porce", "porcí"),
    "svazek": ("svazek", "svazky", "svazků", "svazku"),
    "špetka": ("špetka", "špetky", "špetek"),
    "minut": ("minuta", "minuty", "minut"),
    "hodiny": ("hodina", "hodiny", "hodin"),
}


def worded(unit: str, quantity: Fraction) -> str:
    if unit not in FORMS:
        return unit
    one, few, many, *part = FORMS[unit]
    if quantity.denominator != 1:
        return part[0] if part else few
    return one if quantity == 1 else few if quantity < 5 else many


def amount(text: str) -> tuple[Fraction | None, Fraction | None, str]:
    """'2-3%ks' -> (2, 3, 'ks'); '' -> (None, None, '')."""
    if not text.strip():
        return None, None, ""
    value, _, unit = text.partition("%")
    low, _, high = value.replace("–", "-").partition("-")
    return Fraction(low.strip()), Fraction((high or low).strip()), unit.strip()


def plain(value: Fraction) -> str:
    """5/2 -> '2 1/2'; 1/2 -> '1/2'; 3 -> '3'."""
    whole, rest = divmod(value, 1)
    return " ".join(str(part) for part in (whole, rest) if part)


def shown(low, high, unit) -> str:
    if low is None:
        return "podle chuti"
    text = plain(low) if low == high else f"{plain(low)}–{plain(high)}"
    return f"{text} {worded(unit, high)}".strip()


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
    sides = []
    for side in meta.get("sides", []):  # sides are links, written like every other link to a recipe
        if not (isinstance(side, str) and side.startswith("[[") and side.endswith("]]")):
            problems.append(f"{path.name}: side {side!r} must be written as \"[[recipe name]]\"")
            continue
        sides.append(side[2:-2])
    if "sides" in meta:
        meta["sides"] = sides
    lines = []
    for match in GROUP.finditer(body):
        options = [SINGLE.match(match.group(0))] + list(SINGLE.finditer(match.group(6) or ""))
        parsed = []
        for option in options:
            modifiers, name, alias, quantity, note = option.groups()
            name = name.strip()
            low, high, unit = amount(quantity)
            if name.startswith("[[") and name.endswith("]]"):  # another recipe used as an ingredient
                if unit != "porce":
                    problems.append(f"{path.name}: linked recipe {name} needs an amount in 'porce'")
                    continue
                parsed.append({"name": name[2:-2], "low": low, "high": high, "unit": unit, "note": note,
                               "optional": "?" in modifiers, "recipe": True})
                continue
            if name not in CATALOGUE:
                problems.append(f"{path.name}: '{name}' is not in the catalogue")
                continue
            entry = CATALOGUE[name]
            allowed = {entry["unit"], entry["measure"], *entry.get("per", {})}
            if low is not None and unit not in allowed:
                problems.append(f"{path.name}: '{name}' is written in '{unit}', catalogue allows {sorted(allowed)}")
            parsed.append({"name": name, "low": low, "high": high, "unit": unit, "note": note,
                           "optional": "?" in modifiers, "recipe": False})
        if parsed:
            first = parsed[0]
            for other in parsed[1:]:
                if other["low"] is None:
                    other.update(low=first["low"], high=first["high"], unit=first["unit"])
            same = [l for l in lines if len(l) == 1 == len(parsed) and l[0]["name"] == first["name"]
                    and l[0]["unit"] == first["unit"] and None not in (l[0]["low"], first["low"])
                    and l[0]["optional"] == first["optional"]]
            if same:  # the same ingredient used in two steps is one line for the cook
                same[0][0]["low"] += first["low"]
                same[0][0]["high"] += first["high"]
            else:
                lines.append(parsed)
    text = GROUP.sub(lambda m: " nebo ".join((o.group(3) or o.group(2)).strip(" []")
                                               for o in [SINGLE.match(m.group(0))] + list(SINGLE.finditer(m.group(6) or ""))), body)
    text = TIMER.sub(lambda m: f"{m.group(1).replace('-', '–')} {worded(m.group(2), amount(m.group(1) + '%')[1])}", text)
    steps = [s.strip().replace("\n", " ") for s in text.strip().split("\n\n") if s.strip()]
    # an ingredient shown under another name may open a sentence
    steps = [re.sub(r"(^|[.!?] )(\w)", lambda m: m.group(1) + m.group(2).upper(), s) for s in steps]
    return {"meta": meta, "lines": lines, "steps": steps, "file": path.name}


recipes = {r["meta"]["title"]: r for r in map(parse, sorted((HERE / "data/recipes").glob("*.cook")))}

for title, recipe in recipes.items():
    meta = recipe["meta"]
    for side in meta.get("sides", []):
        if side not in recipes or recipes[side]["meta"]["role"] != "příloha":
            problems.append(f"{recipe['file']}: side '{side}' is not a side recipe")
    for line in recipe["lines"]:
        for option in line:
            if option["recipe"] and option["name"] not in recipes:
                problems.append(f"{recipe['file']}: linked recipe '{option['name']}' does not exist")
    if meta.get("needs side") and not meta.get("sides"):
        problems.append(f"{recipe['file']}: needs a side but lists none")
    if meta["role"] == "příloha":
        continue
    head = [f"{meta['servings']} porce", meta.get("time", ""), ", ".join(meta.get("meal types", []))]
    print(f"\n=== {title} ===\n" + " · ".join(h for h in head if h))
    for options in recipe["lines"]:
        first, rest = options[0], options[1:]
        text = f"  - {shown(first['low'], first['high'], first['unit'])} {first['name']}"
        if first["recipe"]:
            text += " → recept"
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


def buy(recipe: dict, servings: Fraction) -> None:
    """Add what the recipe needs for that many servings, following links to other recipes."""
    factor = servings / recipe["meta"]["servings"]
    for options in recipe["lines"]:
        line = options[0]
        if line["optional"]:
            continue
        if line["recipe"]:
            if line["name"] in recipes:
                buy(recipes[line["name"]], line["high"] * factor)
        elif line["high"] is None:
            unknown.add(line["name"])
        else:
            value = to_measure(line["name"], line["high"] * factor, line["unit"], recipe["file"])
            if value is not None:
                totals[line["name"]] = totals.get(line["name"], 0) + value


for title, recipe in recipes.items():
    meta = recipe["meta"]
    if meta["role"] == "příloha":
        continue
    buy(recipe, Fraction(PEOPLE))
    if meta.get("needs side"):
        buy(recipes[meta["sides"][0]], Fraction(PEOPLE))

mains = sum(r["meta"]["role"] != "příloha" for r in recipes.values())
print(f"\n=== Nákupní seznam: všech {mains} jídel pro {PEOPLE} osoby (horní mez rozsahů, bez volitelných) ===")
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

used = {o["name"] for r in recipes.values() for line in r["lines"] for o in line if not o["recipe"]}
print(f"\n{len(recipes)} recipes, {len(used)} catalogue entries used, {len(CATALOGUE) - len(used & set(CATALOGUE))} unused")
print(f"{len(problems)} problems")
for problem in problems:
    print("  PROBLEM", problem)
sys.exit(1 if problems else 0)
