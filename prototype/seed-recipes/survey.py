"""PROTOTYPE: print what is awkward in the fetched Kochwiki sources."""
import json
import pathlib
import re

SOURCES = pathlib.Path(__file__).parent / "sources"
UNITS = r"(g|kg|ml|l|cl|dl|EL|TL|Prise|Prisen|Stück|Bund|Dose|Dosen|Zehe|Zehen|Tasse|Tassen|Scheibe|Scheiben|Msp|Pck|Becher|Stange|Stangen|Zweig|Zweige|Blatt|Blätter)\b"


def field(text: str, name: str) -> str:
    match = re.search(r"\|\s*" + name + r"\s*=\s*(.*)", text)
    return match.group(1).strip() if match else ""


def section(text: str, heading: str) -> list[str]:
    match = re.search(r"==\s*" + heading + r"\s*==\n(.*?)(?=\n==[^=]|\Z)", text, re.S)
    return match.group(1).splitlines() if match else []


totals = {"lines": 0, "no_amount": 0, "number_unit": 0, "number_only": 0, "or": 0, "no_link": 0, "recipe_link": 0, "sub": 0}
ingredients: set[str] = set()
print(f"{'recipe':42} {'servings':14} {'time':12} lines noamt or sub reclink img")
for path in sorted(SOURCES.glob("*.json")):
    record = json.loads(path.read_text())
    text = record["wikitext"]
    raw = section(text, "Zutaten")
    subsections = sum(1 for line in raw if line.startswith("==="))
    lines = [line for line in raw if line.startswith("*")]
    no_amount = alternatives = recipe_links = 0
    for line in lines:
        body = re.sub(r"\{\{B\|(\d+)\|(\d+)\}\}", r"\1/\2", line.lstrip("* "))
        totals["lines"] += 1
        if re.match(r"(ca\.\s*)?[\d½¼¾]", body):
            if re.match(r"(ca\.\s*)?[\d½¼¾][\d.,/–\- ]*\s*" + UNITS, body):
                totals["number_unit"] += 1
            else:
                totals["number_only"] += 1
        else:
            no_amount += 1
        if re.search(r"\boder\b", body):
            alternatives += 1
        links = re.findall(r"\[\[([^\]|]+)", body)
        zutat = [l for l in links if l.startswith("Zutat:")]
        ingredients.update(zutat)
        if not links:
            totals["no_link"] += 1
        if any(not l.startswith(("Zutat:", ":Kategorie:", "Kategorie:", "Zubereitung:")) for l in links):
            recipe_links += 1
    totals["no_amount"] += no_amount
    totals["or"] += alternatives
    totals["recipe_link"] += recipe_links
    totals["sub"] += subsections
    print(f"{record['title'][:41]:42} {field(text, 'Menge')[:13]:14} {field(text, 'Zeit')[:11]:12} "
          f"{len(lines):5} {no_amount:5} {alternatives:2} {subsections:3} {recipe_links:7} {'no' if field(text, 'Bild') in ('', 'Kein_Bild.png') else 'yes'}")
print(totals)
print("distinct linked ingredients:", len(ingredients))
