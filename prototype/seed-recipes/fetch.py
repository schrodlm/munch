"""PROTOTYPE: download the trial recipes from Kochwiki into sources/."""
import json
import pathlib
import time
import urllib.parse
import urllib.request

API = "https://www.kochwiki.org/w/api.php"
OUT = pathlib.Path(__file__).parent / "sources"

BREAKFASTS = [
    "Shakshouka", "Fruchtiger Porridge", "Schottische Pfannkuchen", "Rührtofu",
    "Bubble and squeak", "Matzebrei", "Crumpets",
]
MAINS = [
    "Chili con Carne", "Jambalaya", "Huhn mit Cashewnüssen", "Grünes Spargelrisotto",
    "Khoresht-e Alu (Fleischeintopf mit Mirabellen)", "Burritos (TexMex-Wraps)",
    "Chop Suey mit Hühnchen", "Braune Bohnen mit Reis", "Quiche mit Spargel und Schinken",
    "Janssons Versuchung", "Lammragout mit Zucchini und Broccoli", "Pilze mit Kichererbsen",
]


def get(params: dict) -> dict:
    url = API + "?" + urllib.parse.urlencode({**params, "format": "json"})
    request = urllib.request.Request(url, headers={"User-Agent": "recipe-research/0.1"})
    with urllib.request.urlopen(request, timeout=40) as response:
        return json.load(response)


def fetch(title: str, meal: str) -> None:
    data = get({
        "action": "query", "titles": title, "redirects": 1,
        "prop": "revisions|categories", "cllimit": 100,
        "rvprop": "content|ids|timestamp", "rvslots": "main",
    })
    page = next(iter(data["query"]["pages"].values()))
    if "revisions" not in page:
        print("MISSING", title)
        return
    revision = page["revisions"][0]
    record = {
        "title": page["title"],
        "meal": meal,
        "pageid": page["pageid"],
        "revid": revision["revid"],
        "timestamp": revision["timestamp"],
        "categories": [c["title"] for c in page.get("categories", [])],
        "wikitext": revision["slots"]["main"]["*"],
    }
    name = page["title"].replace("/", "_") + ".json"
    (OUT / name).write_text(json.dumps(record, ensure_ascii=False, indent=1))
    print("ok", page["title"], revision["revid"])


def main() -> None:
    OUT.mkdir(exist_ok=True)
    omelettes = get({
        "action": "query", "list": "categorymembers",
        "cmtitle": "Kategorie:Omelett", "cmnamespace": 0, "cmlimit": 20,
    })["query"]["categorymembers"]
    print("omelette candidates:", [m["title"] for m in omelettes])
    breakfasts = BREAKFASTS + [omelettes[0]["title"]]
    for title in breakfasts:
        fetch(title, "breakfast")
        time.sleep(1)
    for title in MAINS:
        fetch(title, "main")
        time.sleep(1)


if __name__ == "__main__":
    main()
