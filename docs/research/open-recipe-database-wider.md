# A wider search for an open recipe database

Research for issue #18. It follows the first search, [Open recipe sets usable in Czech](https://github.com/schrodlm/foodplanner/blob/research/open-recipe-sets/docs/research/open-recipe-sets.md) (issue #5), and does not repeat it.

Question: is there an open, community-maintained recipe database comparable to OpenStreetMap, or any open source the first search missed, that could seed about 300 breakfasts and 300 main dishes in Czech, with ingredients split into ingredient, amount and unit? And would such a database have to be built before this app?

All facts were checked on 2026-12-03. Each one is marked **fetched** (I opened the licence text, the API or a sample record myself) or **read about** (a search result or a secondary page only).

## Answer

**There is no "OpenStreetMap for recipes".** Nothing found is at once openly licensed, community-maintained, large, structured and multilingual. Nothing openly licensed is in Czech beyond the 69 recipes found in the first search.

**But the first search undersold one source.** The German **Kochwiki** has 9,210 recipes under CC BY-SA 3.0, in metric units, every sampled recipe with servings, with about 990 recipes under its breakfast category tree and about 3,970 under main dishes. It is a better base than the English Wikibooks Cookbook recommended in the first search, because the unit conversion and the missing servings, the two hardest steps there, mostly disappear. Translation is still needed, from German instead of English.

**The app does not need the database to exist first.** It needs 600 recipes, and a one-off pipeline over Kochwiki produces them. See the verdict at the end.

## Comparison

"Verified" says how the licence was checked. Sizes are recipe counts unless noted.

### Recipe sources

| Source | Licence | Verified? | Size | Language | Metric? | Ingredient structure | Meal-type signal | Alive? |
|---|---|---|---|---|---|---|---|---|
| **Kochwiki** (kochwiki.org) | CC BY-SA 3.0; the licence page carries the German CC BY-SA 3.0 text and lists no exceptions | Fetched: site API and licence page | 9,210 pages use the recipe template; 11,434 content pages | German | Yes | Free-text lines. In 150 sampled recipes (1,518 lines): 74% start with a number, 94% link the ingredient to one of 2,599 ingredient pages. Servings filled in 150 of 150 | Category trees: breakfast 988 recipes, main dishes 3,969, dinner 1,013, soups 789, starters 2,736 | Barely: 3 active users, last edits 2026-11-23 to 25. API and XML export work |
| **open-recipe-corpus** (GitHub, Rippy1911) | Data CC BY-SA 4.0, code Apache-2.0 | Fetched: README, manifest, data file | 3,013 | Polish; 1,561 machine-translated to English | Yes | **Structured**: amount and unit per ingredient, units from a fixed list. Of 24,680 lines, 24% have no amount ("to taste") and 24% are counted in pieces | Category: dinner 1,113, lunch 314, breakfast 79. Dish type: main 920, soup 319, breakfast 57 | Yes, but one month old (first commit 2026-11-03), 2 stars, run by one company |
| **NHS Healthier Families recipes** | Open Government Licence v3.0, images and logos excluded | Fetched: NHS terms, all 183 recipe pages | 183 | English | Yes | schema.org data on every page. 1,793 lines, 96% start with an amount. Servings on all | Category on every recipe: breakfast 33, lunch 67, dinner 89 | Yes |
| Dutch Wikibooks, Kookboek | CC BY-SA 4.0 | Fetched | 1,053 subpages (not all are recipes) | Dutch | Yes | Infobox with servings and a dish category; ingredients wrapped in a template (`{{Kb\|suiker}}`) | Dish category in the infobox | 31 active users on the whole wiki |
| French Wikibooks, Livre de cuisine | CC BY-SA 4.0 | Fetched | 1,491 subpages | French | Yes | Ingredients wrapped in a template (`{{i\|pesto}}`); servings in prose | Categories by ingredient; "Plat principal" holds 110 | 43 active users on the whole wiki |
| Spanish Wikibooks, Artes culinarias | CC BY-SA 4.0 | Fetched | 1,043 recipe subpages | Spanish | Yes | One template per recipe with servings, time, difficulty; ingredients wrapped in `{{ing}}` | Not checked | 45 active users on the whole wiki |
| Portuguese, Polish, Italian, German, Swedish Wikibooks cookbooks | CC BY-SA 4.0 (Wikimedia-wide) | Sizes fetched; licence field not re-fetched for these five (rate limit) | Subpages: pt 2,058, pl 1,015, it 742, de 901, sv 419 | Various | Yes | Not sampled | Not checked | Not checked |
| Cookipedia (cookipedia.co.uk) | **Contradictory**: the site API and page menu say CC BY 4.0, the copyright page says GFDL 1.2 or later | Fetched: API; copyright page from a web archive copy | 3,382 recipes by its own count | English (UK) | Yes | Free text, servings given | Categories: breakfast 92, main courses 1,377 | Site refused connections for most of the day; 0 active users |
| Cooklang Federation (recipes.cooklang.org) | None of its own. It indexes 130 personal feeds; each owner keeps their rights and most state no licence | Fetched: about page, stats API | 8,392 indexed | English 5,797, Dutch 1,175, French 323, German 139; no Czech | Mixed | **Structured** (Cooklang: ingredient, amount, unit) | Free tags | Yes |
| Recidemia (recidemia.com) | CC BY-SA 3.0 | Fetched: about page | 17,798 | English | Mostly US units | Free text | Own taxonomy of dish types | Yes, one editor. Text comes from Wikibooks and the old Recipes Wiki; steps were rewritten with AI and "not yet fact-checked" |
| Recipe Commons (recipecommons.org) | CC0 | Fetched: site, GitHub organisation | **No recipes**: a file format and an editor, last commit 2026-06-07 | n/a | n/a | Markdown with loose amounts | n/a | Stalled |
| USDA MyPlate Kitchen | No public-domain statement. The site requires attribution and says some recipes come from partners | Fetched from a web archive copy; the live site did not resolve from here | Not verified; secondary pages say roughly 860 to 2,000 | English, some Spanish | No, US cups | Free text | Course filter | Yes |
| Canada's Food Guide recipes | Non-commercial reproduction only without written permission | Fetched: canada.ca terms | Not counted | English, French | Mixed | Not checked | Not checked | Yes |
| Manger Bouger (France) | All rights reserved; short extracts for non-commercial use | Fetched: legal notice | Not counted | French | Yes | Not checked | Not checked | Yes |
| Eat for Health (Australia) | Not verified, site timed out three times | No | Unknown | English | Yes | Unknown | Unknown | Unknown |
| Czech public bodies (SZÚ, health ministry school-catering recipes) | No open licence found; SZÚ booklets carry "© Státní zdravotní ústav" | Read about; ministry home page fetched, no licence statement on it | Booklets of tens of recipes, many sized for 50 portions | Czech | Yes | Free text | School lunches only | Yes |
| Nová pražská kuchařka, 1877, on Czech Wikisource | Public domain (author died over 70 years ago) | Fetched | Over 500 transcribed pages; the book's subtitle promises 720 recipes | Czech of 1877 | Old units (the text itself converts "2 mázy" to litres) | Prose, no ingredient list | Chapters (soups, sauces, ...) | Transcription finished |
| Foodista | Reported CC BY 3.0 | **Not verified**, HTTP 429 again | Unknown | English | Unknown | Free text | Unknown | Unknown |
| Project Gutenberg cookbooks | Public domain in the US | **Not verified**, site returned HTTP 503 | Hundreds of books (read about) | Mostly English | No, old US and UK units | Prose | No | Yes |
| wikiHow | CC BY-NC-SA | Read about | Large | English | Mixed | Free text | Categories | NonCommercial: not usable |
| Recipe managers: Mealie, Tandoor, Grocy, Nextcloud Cookbook, KitchenOwl, RecipeSage, Open Recipe Format | Software licences only | Fetched: repository metadata | **None ships or hosts a shared recipe collection** | n/a | n/a | n/a | n/a | Yes, except Open Recipe Format (last commit 2022) |

### Ingredient and dish backbones (not recipe sources)

| Source | Licence | Verified? | Size | Czech coverage | Use |
|---|---|---|---|---|---|
| Open Food Facts ingredient taxonomy | ODbL for the database, DbCL for contents | Fetched: terms of use, taxonomy file | 6,899 ingredients | 1,684 have a Czech name (German: 4,010) | Ingredient list with parents, vegan and vegetarian flags, Wikidata links (1,928), some average weights per piece (an onion: 150 g) |
| Wikidata dishes | CC0 | Fetched through the QLever mirror; the official query service was limiting to 1 request a minute | 7,753 dish items; 3,057 list ingredients (3.7 each on average); **8** carry any amount | 368 dishes have a Czech label (English: 5,830) | A list of world dishes with country (3,828), cuisine (1,289) and course (535). Not a recipe source: ingredients have no amounts and no steps |
| Wikidata items with an Open Food Facts ingredient ID | CC0 | Fetched, same mirror | 1,203 | 695 have a Czech label | Bridge from the taxonomy above to Czech names |
| Open Tandoor Data | ODbL schema, DbCL contents, per its README (no licence file) | Fetched | 391 foods, 14 units, 163 unit conversions, 22 shop categories | 107 foods translated (Slovak: 390) | Volume-to-weight conversions per food and shop-aisle categories, linked to USDA food IDs |
| Mealie seed foods | AGPL-3.0, the application's licence | Fetched | 580 foods in 20 categories | 266 translated | Small, and AGPL is awkward for a data file |
| Kochwiki ingredient pages | CC BY-SA 3.0 | Fetched | 2,599 | None, German | Every recipe line links here, so ingredient names need translating once, not per recipe |
| USDA FoodData Central | CC0 | Read about (search snippet of the USDA statement) | Large | None | Nutrition values |
| FoodOn, FooDB | Not verified (FooDB returned HTTP 403; reported as CC BY-NC) | No | n/a | None | Ontologies; no need found |

## Notes per lead

### Kochwiki

- **Licence.** The API reports `https://creativecommons.org/licenses/by-sa/3.0/`. The page `Koch-Wiki:Lizenzbestimmungen` (the first search got a 404 on a different URL) is the imprint followed by the full German CC BY-SA 3.0 text, 19,947 characters, with no extra clauses and no list of exceptions. Images are separate files with their own licence notes and were not checked.
- **Share-alike.** The licence text on that page lets an adaptation be released under "einer späteren Version dieser Lizenz mit denselben Lizenzelementen" (a later version with the same elements), so a translated seed file can be CC BY-SA 4.0 and sit beside Wikibooks material.
- **Size.** 9,210 pages embed the recipe template `Vorlage:Rezept`, counted through the API.
- **Structure.** The template holds servings (`Menge`), time, difficulty and an alcohol flag. Sample: `Menge = 4 Personen`, then lines such as `* 300 g frischen, jungen [[Zutat:Spinat|Blattspinat]]`. The amount and unit are free text, but the ingredient is a link, which gives a stable ingredient identity for 94% of lines. Half the lines match a number followed by a known unit; a quarter have no number ("Salz", "Pfeffer").
- **Servings.** Filled in all 150 sampled recipes, but not always in people: values such as "16 Stück", "1 Liter" or "500 g" occur and must be filtered or converted.
- **Meal types.** Counted by walking the category tree four levels deep and keeping only pages with the recipe template. Breakfast (`Frühstück`) gives 988, but the tree includes bread, spreads, muesli, omelettes and smoothies, so not all 988 are a breakfast on their own. Main dishes (`Hauptspeisen`) give 3,969. There is also `Schnelle Gerichte` (quick dishes, 328), vegetarian (4,853) and a tree by country of origin.
- **Quality signal.** 36 recipes are marked `Exzellent`.
- **Risk.** The community is nearly gone (3 active users). That does not matter for a one-off pull, but nobody will fix errors upstream.
- **Access.** MediaWiki 1.43 API and `Spezial:Exportieren` both answered. No ready-made dump was found.

### open-recipe-corpus

The closest thing to what the owner expected to exist, and it appeared a month ago.

- It takes openly licensed recipes, structures them, checks them and publishes JSON Lines plus a free API. Its README invites translations into other languages.
- Release 0.1.0 holds 3,013 recipes: 947 from the Polish Wikibooks cookbook and 2,066 adapted from public-domain Polish cookbooks of 1752 to 1941 on Polish Wikisource. The English Wikibooks Cookbook (3,833 pages) is harvested but not yet released.
- 75% are tagged Polish cuisine; 2 are tagged Czech.
- Every recipe has servings, a category, a dish type and provenance with the source revision.
- The method steps were rewritten ("structured into fields and edited for clarity"), and the README says AI is used. I did not test the accuracy of the amounts against the source pages.
- For this app: 920 mains and 319 soups are plausible lunch and dinner candidates, close to Czech cooking. Breakfast (57 to 79) is far short.
- Risk: one maintainer, one month of history. Take a pinned release, do not depend on the API.

### NHS recipes

- NHS terms, section 3.3: copyright and database rights in NHS website content "are released free-of-charge under the current version of the Open Government Licence". Section 3.5 excludes logos, images and third-party content. Section 3.6: adapted content must carry "Contains public sector information licensed under the Open Government Licence v3.0" and must not be attributed to the NHS.
- OGL has no share-alike. It is commonly described as compatible with CC BY 4.0; I did not fetch the OGL text itself.
- Small but the cleanest set found: metric, servings, a meal category on every recipe, and dishes from many cuisines ("Bajan cou cou", "Bariis iskukaris", "Bengali-style chicken curry").
- The three meal categories overlap: one recipe can be both lunch and dinner.
- UK spoon measures and tins ("400g tin chopped tomatoes") need light adaptation.

### Other wiki cookbooks

- The Wikibooks cookbooks in Dutch, French, Spanish, Portuguese, Polish and Italian are each about 750 to 2,000 pages, all metric, all CC BY-SA 4.0. Together they are larger than the English one, but each needs its own parser and its own translation, and none separates breakfast.
- Dutch and Spanish are the best structured (a recipe infobox with servings).
- Guessed page prefixes for Slovak and Russian returned nothing; I did not find where, or whether, those cookbooks exist.
- Wikimedia's API returned HTTP 429 after short bursts from a generic client, so a real pull must go slowly and identify itself.

### Government and public-health collections

- **USA.** Works of the federal government are not copyrighted in the US, but MyPlate Kitchen does not claim that for its recipes. Its about page says some recipes "have been developed by MyPlate National Strategic Partners", and sample citations name sources such as a city health department. It closes with: "Direct use of recipes, formatting, artwork, or compilation thereof from the MyPlate Kitchen are required to include proper attribution". Treat it as attribution-required with mixed ownership, and in US cups. Not worth the effort while metric sources exist.
- **UK.** NHS, above. The only government set with a clear open licence.
- **Canada.** Non-commercial only. A public repo that others may reuse commercially cannot rely on it.
- **France.** All rights reserved.
- **Australia.** Not verified.
- **Czech Republic.** No openly licensed recipe collection found from SZÚ or the ministries. The school-catering reform of 2025 and 2026 is producing new recipe material, but the samples seen are for canteens (50 portions) and no licence is stated. A written request to the ministry or SZÚ for permission is possible and was not tried.
- **EU.** Nothing found.

### Wikidata

Useful as a backbone, useless as a recipe source.

- Dishes do list ingredients (properties P527 "has part" and P186 "made from material"): goulash lists onion, paprika, garlic, flour and 15 more, all with Czech labels. Only 8 dishes in the whole database carry an amount.
- Czech labels are thin for dishes (368 of 7,753) and better for ingredients that Open Food Facts also knows (695 of 1,203).
- Good use: a multilingual list of world dishes by country and cuisine from which to pick what the 600 seed recipes should cover, and stable IDs to attach to our dishes and ingredients.

### Open Food Facts

- It is a product database, and has no cooking-recipe project. Its "recipe" work (the recipe estimator) guesses the proportions of ingredients inside a packaged product. (Read about: search results and wiki page titles.)
- Its ingredient taxonomy is the best open ingredient list found, and 1,684 entries already have Czech names.
- ODbL has share-alike for databases: an ingredient catalogue derived from it must be offered under ODbL when published. That binds the catalogue file, not the app.
- Later it also links products, and so supermarket items, to ingredients, which matters for matching deals.

### Recipe managers and formats

- None of Mealie, Tandoor, Grocy, Nextcloud Cookbook, KitchenOwl or RecipeSage ships recipes. They import from websites per user, which is how they avoid the licence question.
- What they do share is ingredient and unit data: Open Tandoor Data (above) and Mealie's seed foods.
- Cooklang now has a federated index of 8,392 recipes with truly structured ingredients, but it is a search engine over personal cookbooks with no common licence. Each feed would need its own permission.

### Public-domain cookbooks

- Czech Wikisource has one large transcribed cookbook, *Nová pražská kuchařka* (1877), and a 1917 curiosity about famine food. A search there for Rettigová's *Domácí kuchařka* found no transcription; Kramerius and the Prague city library were not checked.
- Old recipes are prose without ingredient lists, use old measures, assume a coal stove and a cook, and feature carp heads and capons more than weekday dinners. Turning one into a modern recipe is a rewrite, at which point the old book adds little beyond the dish idea. open-recipe-corpus did exactly this for 2,066 Polish recipes, which shows it can be done and how much adaptation it takes.

### Attempts at an "OpenStreetMap for recipes"

| Attempt | State |
|---|---|
| Wikibooks cookbooks, Kochwiki | The real answer so far: open and community-written, but free text, split by language, and losing editors |
| Open Recipes (2013) | Dead, covered in the first search |
| Recipes Wiki on Fandom | Alive, provenance doubtful, covered in the first search |
| Recidemia | A re-publication of the two above with an added taxonomy |
| Cookipedia | A small UK wiki with a licence that contradicts itself; some recipes say they are "based on" a named cookbook author's recipe |
| Foodista | Not verified |
| Recipe Commons | A format without recipes |
| Cooklang Federation | An index without a licence |
| open-recipe-corpus | New, structured, properly licensed, tiny community |

Why there is no OSM for recipes, as far as this search shows: most people who collect recipes want their own cookbook, not a shared one, so the open tools are personal managers; a recipe has no single true version to converge on, unlike a road; and the large collections belong to publishers.

## What the law allows

Not legal advice.

- **Ingredient lists are facts.** The US Copyright Office says: "A mere listing of ingredients or contents, or a simple set of directions, is uncopyrightable", while "a recipe that creatively explains or depicts how or why to perform a particular activity may be copyrightable", along with photographs (Circular 33, fetched).
- **Czech law says the same in general terms.** Under § 2(6) of the Copyright Act (121/2000 Sb., fetched), a work is not "údaj sám o sobě, myšlenka, postup, princip, metoda". The amounts and the cooking method are free; the author's wording and photos are protected.
- **Databases are protected separately in the EU.** Under § 88a to § 93 of the same act, which implement the EU Database Directive 96/9/EC (the directive text itself could not be fetched, EUR-Lex returned an empty page), the maker of a database who invested substantially in it can forbid extraction of the whole or a substantial part for 15 years. This holds even if no single record is copyrighted.
- **What this means for seed data.** Writing a recipe in our own words from the plain facts of what goes into a dish is allowed. Taking 600 recipes from one Czech recipe site and rephrasing each is not safe: the facts are free one by one, but extracting a substantial part of that site's collection is exactly what the database right forbids, and site terms usually forbid it as well. Drawing on many sources, a few recipes from each, and cross-checking amounts avoids both problems.
- **Open licences cover this too.** CC BY-SA 4.0 and ODbL license the database right as well as copyright, so taking from Wikibooks or Open Food Facts within their terms is safe on both counts. The German CC BY-SA 3.0 text on Kochwiki's licence page (fetched) counts databases under the licensed subject matter and waives the licensor's database right in them.

## Recommendation: routes to about 600 Czech seed recipes

### 1. Kochwiki as the base, NHS as a top-up

- Pull the 9,210 recipes with their categories through the API, slowly.
- Select about 300 breakfasts from the 988 under `Frühstück` and about 300 mains from the 3,969 under `Hauptspeisen`, using the country-of-origin tree to spread across cuisines and preferring servings given in people.
- Translate the roughly 2,600 ingredient names once, mapping them to the Open Food Facts taxonomy where a match exists (which brings a Czech name for many), then parse amounts and units per line.
- Translate titles and steps into Czech and have a person review them.
- Add the 183 NHS recipes for their clean meal categories and wider cuisines.
- Licence of the result: CC BY-SA 4.0 for the Kochwiki part with a source link per recipe; OGL attribution for the NHS part. Keep the licence on each record.
- Compared with the first search's plan (English Wikibooks): no conversion from cups, servings already present, seven times more breakfast candidates. The cost is that German cooking is over-represented and must be balanced in the selection.

### 2. Our own recipes, written from facts

- Pick the dishes first, using Wikidata's dish list by country and cuisine and our own judgement of what a Czech household cooks.
- For each dish, take amounts from two or three sources, write the steps in our own words (a language model can draft, a person must check), and record the sources consulted.
- The result is ours and can carry any licence, including CC0, with no share-alike.
- Slower per recipe and it needs cooking sense to catch a wrong amount. Best used for the gap that route 1 leaves: Czech classics, which no open source covers (svíčková exists in Wikidata with no ingredients at all), and typical Czech breakfasts.

### 3. open-recipe-corpus as a ready-made slice, and as the place to give back

- Its 920 mains and 319 soups are already structured and metric, and Polish home cooking overlaps with Czech. Translating from its Polish text skips the parsing step entirely.
- It cannot carry the plan alone: too few breakfasts, three quarters Polish, a month old.
- If route 1 produces a Czech structured set, offering it there costs little and puts the work where others can find it.

**Suggested mix:** route 1 for most of the 600, route 2 for Czech dishes and whatever breakfasts are still missing, route 3 as an optional shortcut for mains if parsing Kochwiki lines proves slow.

**Ingredient catalogue, for all routes:** start from the Open Food Facts ingredient taxonomy (Czech names for 1,684 entries, Wikidata IDs), fill missing Czech names from Wikidata labels, and take volume-to-weight conversions from Open Tandoor Data.

## Verdict: must an open recipe database come first?

**No.**

- The app needs a fixed set of about 600 good recipes, once. That is a data-preparation task of weeks, not a community project of years.
- A community database has a cold-start problem the app does not need to solve: Kochwiki, with 324,371 edits behind it, is down to 3 active editors, and the newest attempt has 2 stars.
- What does have to come first is smaller: the app's own recipe format (ingredient, amount, unit, servings, meal type, source, licence) and its ingredient catalogue. The seed pipeline fills that format.
- The pipeline's output, a structured Czech recipe file under CC BY-SA in a public repo, will itself be the largest open Czech recipe set that exists. Keeping it as a separate, clearly licensed data file leaves the door open to grow it into a shared database later, or to contribute it to open-recipe-corpus, without the app waiting on either.

## Not verified

- Foodista (HTTP 429 on every attempt, as in the first search).
- Eat for Health, Australia (timed out).
- Project Gutenberg cookbook counts (HTTP 503).
- MyPlate Kitchen's live site and its recipe count (the domain did not resolve from this network; the attribution wording comes from a web archive copy).
- Cookipedia's recipe structure and counts beyond three archived pages; its live site refused connections after the first API call.
- The licence field of the Portuguese, Polish, Italian, German and Swedish Wikibooks (sizes only; rate limited).
- Slovak and Russian Wikibooks cookbooks (not located).
- The OGL v3.0 text and its stated compatibility with CC BY 4.0.
- FoodData Central's CC0 statement (seen only as a search snippet), FoodOn and FooDB licences.
- The text of the EU Database Directive (the Czech implementation was fetched instead).
- Rettigová's cookbook in Kramerius or the Prague city library.
- Accuracy of the amounts in open-recipe-corpus against its sources.
- Licences of individual images anywhere.
- Wikidata counts come from the QLever mirror at the University of Freiburg, not from the official query service.

## Sources

- Kochwiki API and licence page: https://www.kochwiki.org/w/api.php?action=query&meta=siteinfo&siprop=rightsinfo|statistics and https://www.kochwiki.org/wiki/Koch-Wiki:Lizenzbestimmungen
- open-recipe-corpus: https://github.com/Rippy1911/open-recipe-corpus (README.md, manifest.json, SOURCES.md, STATUS.md, data/recipes.jsonl)
- NHS terms and recipes: https://www.nhs.uk/our-policies/terms-and-conditions/ and https://www.nhs.uk/healthier-families/recipes/
- Wikibooks APIs: https://nl.wikibooks.org/w/api.php, https://fr.wikibooks.org/w/api.php, https://es.wikibooks.org/w/api.php, and the same for pt, pl, it, de, sv
- Cookipedia: https://www.cookipedia.co.uk/wiki/api.php?action=query&meta=siteinfo&siprop=rightsinfo|statistics and https://www.cookipedia.co.uk/recipes_wiki/Cookipedia:Copyrights (through web.archive.org)
- Cooklang Federation: https://recipes.cooklang.org/about and https://recipes.cooklang.org/api/stats
- Recidemia: https://recidemia.com/about
- Recipe Commons: https://recipecommons.org/ and https://github.com/recipecommons
- MyPlate Kitchen: https://www.myplate.gov/about-us (through web.archive.org)
- Canada: https://www.canada.ca/en/transparency/terms.html
- Manger Bouger: https://www.mangerbouger.fr/mentions-legales
- Czech Wikisource: https://cs.wikisource.org/wiki/Nová_pražská_kuchařka
- Open Food Facts: https://world.openfoodfacts.org/terms-of-use and https://static.openfoodfacts.org/data/taxonomies/ingredients.json
- Wikidata through QLever: https://qlever.cs.uni-freiburg.de/api/wikidata
- Open Tandoor Data: https://github.com/TandoorRecipes/open-tandoor-data
- Mealie seed foods: https://github.com/mealie-recipes/mealie/tree/mealie-next/mealie/repos/seed/resources/foods/locales
- US Copyright Office, Circular 33: https://www.copyright.gov/circs/circ33.pdf
- Czech Copyright Act 121/2000 Sb.: https://www.zakonyprolidi.cz/cs/2000-121
