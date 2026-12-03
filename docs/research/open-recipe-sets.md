# Open recipe sets usable in Czech

Research for issue #5. Question: which openly licensed recipe sets could seed about 300 seed recipes for each meal type (breakfast, lunch, dinner), from cuisines all over the world, in a public repo, in Czech and metric units?

All facts below were checked on 2026-12-03. Each row says whether the fact was **fetched** (I opened the licence text, the API or a sample record) or only **read about** (the primary page could not be opened and the claim rests on a secondary page).

## Answer

**No set fits as it is.** Nothing openly licensed is in Czech at the needed size, nothing has 300 breakfasts, and nothing has ingredients split into ingredient, amount and unit.

**Best fallback, and the recommendation: the English Wikibooks Cookbook** (CC BY-SA 4.0, about 3,800 recipes), topped up with Public Domain Recipes (Unlicense, 442 recipes) and the 69 recipes of the Czech Wikikuchařka. It is the only large set whose recipe texts themselves, not just the compilation, carry an open licence. It needs a conversion pipeline: parse ingredient lines, convert units, translate, assign meal types. Breakfast will still fall short of 300 and the gap has to be written by hand or generated.

The price is share-alike: the seed recipes derived from Wikibooks must be published under CC BY-SA 4.0 with attribution to each source page. That binds the seed data file, not the app's code, as long as the data is kept as a separate, clearly licensed file.

## Comparison

| Set | Licence | Recipe texts open too? | Size | Language | Ingredients | Servings | Meal type | Steps | Photos | Verified |
|---|---|---|---|---|---|---|---|---|---|---|
| Czech Wikibooks, Wikikuchařka | CC BY-SA 4.0 | Yes | 247 pages, 69 with a recipe infobox | Czech | Free text, metric, linked to ingredient pages | No | No | Prose, not numbered | Some, on Commons | Fetched |
| English Wikibooks Cookbook | CC BY-SA 4.0 | Yes | 3,835 pages in Category:Recipes | English | Free text; 73% of lines start with an amount, 13% carry a metric unit, 48% a US unit; names linked to ingredient pages | 33% of recipes | Breakfast 137, main course 497, soup 216, side 230, salad 89, dinner 6; no lunch | Numbered | 839 recipes, on Commons, licence per file | Fetched |
| Kochwiki (Rezeptewiki) | CC BY-SA 3.0 | Yes | 11,434 content pages | German | Free text, metric, names linked to ingredient pages | Yes, in infobox | Categories: Frühstück 37 pages plus 9 subcategories, Abendessen 114 | Bulleted | 2,266 files | Fetched (site licence field and two records; licence page itself returned 404) |
| Public Domain Recipes | Unlicense (public domain) | Yes, contributors submit under it | 442 recipes | English | Free text; 30% of lines have no amount, 14% metric, 37% US | 64% of recipes | Tags: breakfast 38, supper 7 | Numbered | 157 recipes, same licence | Fetched |
| based.cooking | Unlicense | Yes | 441 files, the parent of the set above | English | Same format | Same | Same | Numbered | Same | Fetched |
| TheMealDB | No open licence; terms of use only | No, texts are copied from sites such as BBC Food | 790 via the free API | English | Two parallel fields, name and measure ("3/4 cup"); mostly US units | No | Category "Breakfast": 19 | One text blob | Yes, licence unclear | Fetched |
| Open Recipes | README says CC BY 3.0; LICENSE file is Apache 2.0 (code) | No, scraped from publishers | Dump no longer downloadable (HTTP 403) | English | Free text | Partly | No | **None**, by design | Links only | Fetched |
| RecipeNLG | Non-commercial research only | No, scraped | Over 2 million | English | Free-text lines plus extracted ingredient names | No | No | Yes | No | Fetched (dataset card; project site timed out) |
| Recipe1M / Recipe1M+ | Research institutions only, on request | No, scraped | About 1 million | English | Free text | No | No | Yes | Yes | Fetched (repo README; terms page returned 403) |
| Food.com on Kaggle, irkaal | Labelled CC0 by the uploader | No, Food.com user content | 522,517 | English | Parallel lists of names and quantities, US units | Yes | 312 categories incl. breakfast | Yes | Links | Fetched (Kaggle metadata only) |
| Food.com on Kaggle, shuyangli94 | "Data files © Original Authors" | No | 180,000+ | English | Names only, no amounts | No | Tags | Yes | No | Fetched (Kaggle metadata only) |
| Epicurious on Kaggle | "Unknown" | No | 20,000+ | English | Free text | No | Sparse categories | Yes | No | Fetched (Kaggle metadata only) |
| Web Data Commons, schema.org Recipe tables | None stated; "for research purposes" | No, crawl of 41,001 sites | About 4 million rows | Mixed, some Czech sites | As published by each site | Often | Sometimes | Yes | Links | Fetched |
| Recipes Wiki on Fandom | CC BY-SA | Doubtful, many pages were pasted from other sites | 46,465 articles | English | Free text | Rarely | Categories | Yes | Yes | Licence field fetched; quality claim read about |
| Cooklang community recipes | Per repository, many have none | Varies | Small personal collections | English | **Truly structured**: ingredient, amount, unit | Sometimes | No | Yes | Rarely | Fetched (repository list only) |
| Foodista | Reported CC BY 3.0 | Unknown | Unknown | English | Free text | Unknown | Unknown | Yes | Yes | **Not verified**, site returned HTTP 429 |
| Czech open data catalogue (NKOD) | n/a | n/a | No recipe dataset | n/a | n/a | n/a | n/a | n/a | n/a | Fetched |

## Notes per candidate

### Czech sources

- **Wikikuchařka on Czech Wikibooks** is the only openly licensed Czech recipe collection found. The site reports CC BY-SA 4.0. Of its 247 subpages only 69 use the recipe infobox; three more have an ingredients heading; the rest describe ingredients, spices and national cuisines. Ingredient lines are metric and link to ingredient pages (`1 dl [[../Ingredience/Smetana na šlehání|smetany na šlehání]]`), but many lines have no amount at all, there are no servings, and it is strongest in Czech and Central Asian dishes. Useful as a Czech-language top-up and as a style reference, far too small as the base.
- **National open data catalogue.** A SPARQL query on data.gov.cz for dataset titles containing "recept", "kuchař" or "jídeln" returned only eRecept prescription data and one list of school canteens. No recipe dataset.
- **Ministry cookbooks** (for example the agriculture ministry's breakfast cookbook for children and the labour ministry's "Úsporná kuchařka") turned up in a search as PDFs. I did not find an open licence on them and did not check further; treat them as copyrighted.
- **Czech recipe sites** appear in the schema.org crawl, but their texts belong to the sites.

### English Wikibooks Cookbook (recommended base)

- Licence fetched from the site API: Creative Commons Attribution-Share Alike 4.0. Contributors license their text to the site under it, so the recipe texts are open, not just the collection.
- Size fetched from the API: Category:Recipes holds 3,835 pages; 895 are in "Recipes with metric units", 839 in "Recipes with images", 40 are featured.
- A ready-made dump exists on Hugging Face (`gossminn/wikibooks-cookbook`, CC BY-SA 4.0, scraped 2024-07-31, 3,895 records). I downloaded it: 3,815 records have both an ingredients and a procedure section, 1,296 give servings. It drops the wiki links and the categories, so a fresh pull through the MediaWiki API is better: it keeps the meal categories, the cuisine categories and the links from each ingredient line to an ingredient page.
- Sample line from the live wikitext: `*2 [[Cookbook:Pound|pounds]] (910 [[Cookbook:Gram|g]]) [[Cookbook:Pork|pork]] spare ribs`. The links give the unit and the ingredient name almost for free, which is the main reason this set beats the others on structure.
- Cuisines: subcategories for African, American, Asian, European, Jewish, Mediterranean, Middle Eastern, Pacific and West Asian recipes.
- Weak spots: quality varies from featured recipes to stubs; two thirds lack servings; about half the ingredient lines use US units; photos live on Wikimedia Commons with their own licence per file.

### Kochwiki

A German wiki with 11,434 content pages, metric throughout, servings in the infobox, and ingredient names linked to ingredient pages (`* 500 g große weiße [[Zutat:Bohne|Bohnen]]`). The site API reports CC BY-SA 3.0. It is the strongest candidate on units and on Central European dishes, and CC BY-SA 3.0 material may be adapted under 4.0, so it can be mixed with Wikibooks. It is not the recommendation because it leans heavily German, and I could not open its licence page to check for exceptions (404). Worth a second look if the Wikibooks unit conversion proves too lossy.

### Public Domain Recipes and based.cooking

Both repositories carry the Unlicense text, fetched in full. Recipes are Markdown with tags, an ingredients list and numbered directions. They are the only sizeable set with no attribution or share-alike duty. Limits: 442 recipes, 30% of ingredient lines have no amount ("Ground Beef"), and the selection excludes meat substitutes by house rule. One is a continuation of the other, so they overlap almost entirely; use one.

### Sets ruled out on licence

- **TheMealDB.** Its terms allow you to "scrape, copy and modify any content returned from the API" for development, forbid publishing to an app store without a paid subscription, forbid reselling, and say you "cannot use third-party content in the API unless you have the owner's permission". There is no open licence, and sample records point at their origin (`strSource` is a BBC Food URL for one, a recipe blog for another). Not safe to redistribute in a public repo. It is also small: 790 recipes, 19 breakfasts.
- **Open Recipes.** The README claims CC BY 3.0 for the database, but the contents were scraped from publishers, the set deliberately has no preparation steps, the project was archived in 2018 and the dump URLs now return 403.
- **RecipeNLG.** The dataset card says: "Researcher shall use the Dataset only for non-commercial research and educational purposes." Scraped content.
- **Recipe1M.** The code repository says: "Access to the dataset is granted only for research purposes to universities and research institutions."
- **Food.com sets on Kaggle.** One is labelled CC0 and one "© Original Authors" for the same source. The CC0 label is the uploader's claim over text written by Food.com users; the uploader cannot grant it. Treat both as not redistributable.
- **Web Data Commons.** States no licence and publishes "for research purposes". The rows are other sites' content.
- **Recipes Wiki on Fandom.** Open licence on paper, but provenance of individual pages is unreliable. Not checked page by page.

### Cooklang

Cooklang is the only format seen with real structure (`@flour{200%g}`). The community collections are small personal cookbooks with mixed or missing licences, so there is no set to take. The format is a reasonable target for the conversion output.

## Work remaining with the recommended base

1. **Pull.** Fetch the recipe pages through the MediaWiki API with their categories, keeping the page title and URL of each for attribution.
2. **Select.** Prefer featured recipes, recipes with servings, a photo and metric units. Expect roughly 137 breakfast candidates and several hundred main courses before quality filtering.
3. **Parse ingredients.** Split every line into ingredient, amount and unit. The wiki links identify most units and ingredient names; the rest needs a parser or a language model, plus review. Lines such as "salt to taste" need an explicit no-amount form.
4. **Convert to metric.** Weights and liquid volumes convert directly. Cups of dry goods need a density per ingredient (a cup of flour is not a cup of sugar), and US pack sizes ("1 can, 15 oz") need rounding to what Czech shops sell.
5. **Translate.** Titles, ingredient names and steps into Czech. Ingredient names should be translated once into a shared ingredient list, not per recipe, so that the shopping list can merge them and products can be matched. Some ingredients have no common Czech equivalent and need a substitute.
6. **Fill servings.** Two thirds of recipes lack them; estimate from amounts and review.
7. **Assign meal types.** Breakfast comes from the category. No set separates lunch from dinner, so that split is ours to define: either tag main courses as fitting both, or decide by rule (for example soups and lighter dishes to lunch).
8. **Close the breakfast gap.** Wikibooks (137) plus Public Domain Recipes (38 tagged) plus Wikikuchařka gives well under 300 usable breakfasts. The rest must be written or generated, which then carry our own licence.
9. **Licence the seed file.** Publish it under CC BY-SA 4.0 with a per-recipe source URL and a note that it was translated and converted. Keep public-domain and self-written recipes marked separately so they stay free of share-alike.
10. **Photos.** Check each Commons file's licence and author, or ship without photos at first.

## Open points

- Whether share-alike on the seed data is acceptable for the project is a decision, not a research finding. If it is not, the only clean base is Public Domain Recipes plus self-written recipes, at about 440 recipes.
- This is not legal advice; the reading of how CC BY-SA applies to a data file shipped beside code follows the licence's usual interpretation and was not checked with a lawyer.
- Foodista was not verified.

## Sources

- Czech Wikibooks API, site licence and page list: https://cs.wikibooks.org/w/api.php?action=query&meta=siteinfo&siprop=rightsinfo and https://cs.wikibooks.org/wiki/Wikikuchařka
- English Wikibooks API, site licence and category sizes: https://en.wikibooks.org/w/api.php?action=query&meta=siteinfo&siprop=rightsinfo and https://en.wikibooks.org/wiki/Category:Recipes
- Wikibooks dump: https://huggingface.co/datasets/gossminn/wikibooks-cookbook
- Kochwiki API: https://www.kochwiki.org/w/api.php?action=query&meta=siteinfo&siprop=rightsinfo|statistics
- Public Domain Recipes: https://github.com/ronaldl29/public-domain-recipes (LICENSE.md)
- based.cooking: https://github.com/LukeSmithxyz/based.cooking (LICENSE.md)
- TheMealDB terms: https://www.themealdb.com/terms_of_use.php and API https://www.themealdb.com/api.php
- Open Recipes: https://github.com/fictivekin/openrecipes
- RecipeNLG card: https://huggingface.co/datasets/mbien/recipe_nlg
- Recipe1M access terms: https://github.com/torralba-lab/im2recipe-Pytorch
- Kaggle metadata: https://www.kaggle.com/datasets/irkaal/foodcom-recipes-and-reviews, https://www.kaggle.com/datasets/shuyangli94/food-com-recipes-and-user-interactions, https://www.kaggle.com/datasets/hugodarwood/epirecipes
- Web Data Commons schema.org tables: https://webdatacommons.org/structureddata/schemaorgtables/2023/index.html
- Recipes Wiki API: https://recipes.fandom.com/api.php?action=query&meta=siteinfo&siprop=rightsinfo|statistics
- Cooklang: https://github.com/cooklang/awesome-cooklang-recipes
- Czech open data catalogue SPARQL endpoint: https://data.gov.cz/sparql
