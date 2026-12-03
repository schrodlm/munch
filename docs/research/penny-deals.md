# How to read Penny's current deals

Research for issue #3. Scope: Penny Market in the Czech Republic (penny.cz).
All fetches were made on 2026-12-03 without a login, cookies or a location, using plain `curl`.

Every claim is marked:

- **[fetched]**: I requested the URL myself and read the response.
- **[read]**: taken from a page or script I fetched, but the behaviour itself was not exercised.
- **[not verified]**: from general knowledge or inference; treat as a lead.

## Recommendation

Use **two sources together**, because neither alone is enough:

1. **Primary: the JSON API behind penny.cz** (`/api/product-discovery/...`). It gives clean, structured deal records with exact validity dates, pack size, both prices and a category, with no login. Its weakness is coverage: it lists only a small curated selection of the week's deals (31 products in the week fetched).
2. **Completeness: the weekly flyer PDF** on `files.rewe.co.at`. It holds every deal of the week (45 pages) and has a real text layer, but the text is unstructured and needs parsing (rules or an LLM) to become deal records.

If only one source may be built first, build the JSON API: it costs an afternoon, and it yields correct records. Then decide whether its coverage is enough for matching ingredients; in the week fetched it had no meat, no vegetables and almost no staples, so I expect the flyer PDF will be needed for the app to be useful.

Kupi.cz is the fallback if parsing the flyer turns out too unreliable. It already has Penny's full flyer as structured deals, but it is a third party whose robots.txt blocks its own data endpoints and whose terms I could not find.

## Source 1: JSON API behind penny.cz (recommended primary)

penny.cz is a Nuxt app that reads its product data from same-origin JSON endpoints. The backend is commercetools (project `penny_cz_prod`, visible in error messages) **[fetched]**.

### Endpoints

| Endpoint | Result |
| --- | --- |
| `GET https://www.penny.cz/api/product-discovery/categories/tree` | Category tree, including the deal categories **[fetched, 200]** |
| `GET https://www.penny.cz/api/product-discovery/products?page=0&pageSize=100` | All published products, paged **[fetched, 200]** |
| `GET https://www.penny.cz/api/product-discovery/categories/{slug}/products?page=0&pageSize=100` | Products of one category **[fetched, 200]** |
| `GET https://www.penny.cz/api/product-discovery/categories/{slug}` | One category's metadata **[fetched, 200]** |
| `GET https://www.penny.cz/api/product-discovery/products/{sku}` | One product **[fetched, 200]** |
| `GET https://www.penny.cz/api/product-discovery/products/search/{term}` | Text search **[fetched, 200]** |
| `GET https://www.penny.cz/api/stores` | All 451 shops with address, GPS, opening hours **[fetched, 200]** |
| `GET .../products/{sku}/listings?storeIds=...` | Returned 500 (backend 403) **[fetched]** |
| `GET /api/product-discovery/categories/products?slugs=a,b` | Products of several categories **[read]** in the site script |

The response envelope is `{"facets": [...], "count": n, "offset": n, "total": n, "results": [...]}`. Paging works: `page=1&pageSize=10` returned `offset: 10` **[fetched]**.

No login, cookie, API key, CSRF token or special header was needed. The default `curl` user agent also got a 200 **[fetched]**. The response carries `access-control-allow-origin: *` and `cache-control: no-store`, and no rate-limit headers **[fetched]**.

### What "all products" means here

Penny has no e-shop in the Czech Republic, so the product catalogue on the site is not the full range. In the week fetched:

- `products` returned `total: 31`.
- The category `vsechny-akce-99000000` ("all deals") returned the same 31.
- The sitemap listed 31 product URLs.

So **every product on the site is a deal product, and there are only about 31 of them**, against a 45-page flyer for the same week **[fetched]**. Deals seen in the flyer or on Kupi.cz for the same week that the API did not have: bananas, Gala apples, lemons, cucumber, cherry tomatoes, leek, mushrooms.

### Category tree in the week fetched **[fetched]**

```
99000000  VŠECHNY AKCE                 vsechny-akce-99000000
  99004225  Web od 02.12.2026          web-od-02122026
    990042259999  produkty s PENNY kartou   web-od-02122026-produkty-s-penny-kartou   (10 products)
    99004225011   ST WEB                    web-od-02122026-st-web
16  OVOCE A ZELENINA  > 17 OVOCE
19  MASO A UZENINY    > 33 UZENINY
20  CHLAZENÉ VÝROBKY  > 34 MLÉČNÉ VÝROBKY, 35 SÝRY
21  CHLÉB A PEČIVO    > 40 PEČIVO
23  NÁPOJE            > 50 NEALKOHOLICKÉ NÁPOJE
24  ALKOHOL           > 51 PIVO, 52 LIHOVINY, 53 VÍNO A SEKT
25  POTRAVINY         > 54 ZÁKLADNÍ POTRAVINY, 56 SLADIDLA, 62 ZELENINOVÉ / OVOCNÉ KONZERVY, 66 ETHNIC FOOD
26  KÁVA, ČAJ, KAKAO  > 68 KÁVA
27  CUKROVINKY        > 71, 73, 74, 75
30  DROGERIE          > 87
```

The weekly category's key and slug contain the start date (`web-od-02122026`), so they change every week. The stable entry point is `vsechny-akce-99000000`, or simply the unfiltered `products` list. Only categories that currently hold a product appear in the tree.

### A real deal record **[fetched]**

`GET https://www.penny.cz/api/product-discovery/products/88-102599`, with the roughly 25 always-empty string fields (`brandMarketing`, `alcoholByVolume`, `wineType`, ...) left out:

```json
{
  "sku": "88-102599",
  "productId": "b35000bc-e092-4354-8faf-b62b0534fc71",
  "slug": "krusovice-10-plech-88102599",
  "name": "Krušovice 10 plech",
  "category": "PIVO",
  "amount": "0.5",
  "volumeLabelKey": "lt",
  "volumeLabelShort": "l",
  "packageLabel": "Kus",
  "packageLabelKey": "st",
  "weight": 0.53,
  "weightArticle": false,
  "ageRequiredInMonths": 216,
  "countryOfOrigin": "Česko",
  "inPromotion": false,
  "published": true,
  "images": ["https://images.cdn.europe-west1.gcp.commercetools.com/32972516-a6f1-4f49-9e95-d4bdd5b0d77d/88-102599-1915013302-dbdvLjub.jpg"],
  "parentCategories": [
    [{"key": "24", "name": "ALKOHOL", "slug": "alkohol-24"}, {"key": "51", "name": "PIVO", "slug": "pivo-51"}],
    [{"key": "99000000", "name": "VŠECHNY AKCE", "slug": "vsechny-akce-99000000"},
     {"key": "99004225", "name": "Web od 02.12.2026", "slug": "web-od-02122026"},
     {"key": "99004225011", "name": "ST WEB", "slug": "web-od-02122026-st-web"}]
  ],
  "price": {
    "regular": {"value": 990, "perStandardizedQuantity": 1980, "promotionType": "FROM", "promotionQuantity": 1.0, "tags": ["pt-aktion"]},
    "standard": {"value": 2190, "perStandardizedQuantity": 4380},
    "crossed": 2190,
    "discountPercentage": -54,
    "lowestPrice": 1490,
    "baseUnitLong": "Litr",
    "baseUnitShort": "l",
    "basePriceFactor": "1",
    "validityStart": "2026-12-02",
    "validityEnd": "2026-12-08"
  }
}
```

A deal that needs the Penny loyalty card looks different in `price` **[fetched]** (`88-302333`, "Kokosové mléko/krém Mei Tai", 400 ml):

```json
{
  "regular": {"value": 3990, "perStandardizedQuantity": 9975, "promotionType": "FROM", "tags": []},
  "loyalty": {"value": 2490, "perStandardizedQuantity": 6225, "tags": ["SO"]},
  "lowestPrice": 1190,
  "baseUnitLong": "Litr", "baseUnitShort": "l", "basePriceFactor": "1",
  "validityStart": "2026-12-02", "validityEnd": "2026-12-08"
}
```

### Field mapping

| Wanted | Field | Notes |
| --- | --- | --- |
| Product name | `name` | Free text, brand mixed in ("Máslo 82% Boni", "Sýr Eidam 30% Karlova Koruna") |
| Brand | none usable | `brandMarketing` was empty on all 31 records; brand must be parsed out of `name` |
| Pack size | `amount` + `volumeLabelKey` | Units seen: `gr`, `ml`, `lt`, `kg`, `mt`. `weight` is gross kg |
| Deal price | `price.regular.value` | Integer haléře: `990` = 9,90 Kč |
| Original price | `price.crossed` / `price.standard.value` | Present on 15 of 31 records; missing on all 10 card deals and on 6 others (seasonal or new products) |
| Card price | `price.loyalty.value` | Present on 10 of 31; then `regular.value` is the price without the card |
| Unit price | `perStandardizedQuantity` + `baseUnitShort` + `basePriceFactor` | 1980 per 1 l; for cheese `basePriceFactor` is `100` (per 100 g) |
| Validity | `price.validityStart`, `price.validityEnd` | ISO dates, inclusive |
| Category | `category`, `parentCategories` | Penny's own tree, Czech names |
| Stable id | `sku` | Looks stable across weeks **[not verified]** |

Things that would trip a naive reader:

- `inPromotion` was `false` on **all** 31 records, deals included. Ignore it. A record is a deal if it has `price.crossed`, a `price.loyalty`, or the tag `pt-aktion`.
- `price.regular.tags` values seen: `pt-aktion` (19), `IO` (2), empty (10, exactly the card deals). The meaning of `IO` and of the loyalty tag `SO` is **[not verified]**.
- `lowestPrice` is most likely the lowest price of the last 30 days required by consumer law **[not verified]**. It can be lower than the current deal price.
- `descriptionLong`/`descriptionShort` were filled on only 10 of 31 records.
- Some products are not food (toilet paper). `promotionType` was `"FROM"` on all 31 records, so it tells nothing.

### How often it changes

Penny's flyer week runs Wednesday to Tuesday: this one is 2.12. to 8.12.2026, and the weekly category is named "Web od 02.12.2026" **[fetched]**. The flyer also has shorter deals inside the week (Wednesday to Sunday, Friday to Sunday) **[fetched]**; all 31 API records carried the full-week dates. Reading once a day is more than enough; the important read is Wednesday morning. When the new week's records appear relative to Wednesday midnight is **[not verified]**.

### Login and location

None needed **[fetched]**. Prices are national: passing `storeIds` changed nothing in the list, and the per-shop `listings` endpoint is broken or closed (500). Penny's flyer is a single national edition **[not verified]**; individual shops can lack a product.

### Fragility

Medium.

- It is an undocumented internal API. Paths, field names or the envelope can change without notice. The same REWE platform serves Penny in other countries, which makes a quiet rewrite less likely **[not verified]**.
- Weekly category slugs change, so never hard-code them.
- No bot protection was met; the server is `istio-envoy` behind Google's front end, no challenge page, no rate-limit headers **[fetched]**. That can change.
- The biggest practical weakness is coverage, not stability.

## Source 2: weekly flyer PDF (recommended for completeness)

The flyer is published as a FlippingBook on a REWE file host **[fetched]**:

- Viewer: `https://files.rewe.co.at/PennyIntLeaflet/CZ/02_12_2026_cp/`
- PDF: `https://files.rewe.co.at/PennyIntLeaflet/CZ/02_12_2026_cp/files/assets/common/downloads/02_12_2026.pdf` (200, 20 MB, 45 pages, made in InDesign, not encrypted)
- Page layout data: `.../files/assets/pager.js` (200)
- Page images: `.../files/assets/common/page-html5-substrates/page0002_4.jpg` (200)

The flyer URL is not guessable with certainty (`02_12_2026_cp`; a Christmas catalogue sits beside it as `25_11_2026_katalog_vanoce`). It is found in the HTML of `https://www.penny.cz/` and `https://www.penny.cz/akce`, inside the embedded Nuxt page data, next to the label "otevřít leták od 2. 12." **[fetched]**.

The PDF has a real text layer. `pdftotext -layout` on page 2 gives **[fetched]**:

```
Nabídka platná od středy 2. 12. do neděle 6. 12. 2026
JABLKA GALA
skládaná | cena za 1 kg                 19,90
                                            39,90/
ŽAMPIONY
KARLOVA KORUNA
balené | 400 g | 1 kg 87,25 Kč          34,90   44,90/   22%
RAJČATA CHERRY   cena za 1 kg 129 Kč    CENA ZA 100 G   12,90   15,90/   18%
Platnost: 2. 12. – 8. 12.
```

(shortened and re-flowed; the raw output scatters names, prices and percentages across columns.)

What a deal record contains: product name in capitals, sometimes brand, pack size or "cena za 1 kg/1 ks", deal price, crossed original price, percentage, a unit price for packed goods, and a validity that applies to a page or a block rather than to one product. There is no category (only the page's theme), no product id, and no machine-readable link between a price and its product. The SVG text layers hold outlines, not text, so the PDF is the only text source **[fetched]**.

- Changes: one flyer per week, plus occasional catalogues.
- Login or location: none **[fetched]**.
- Fragility: high for parsing. The layout is designed for the eye; turning it into records needs position-aware parsing or an LLM reading each page, and a wrong price pairing is a silent error. The host and FlippingBook paths have no bot protection and no `robots.txt` (404) **[fetched]**.
- Card-only deals and multi-buy deals are marked graphically; how reliably they survive text extraction is **[not verified]**.

## Source 3: Kupi.cz (fallback)

`https://www.kupi.cz/slevy/penny-market` lists Penny deals as server-rendered HTML, 22 per page with `?page=2` and per-category pages such as `/slevy/ovoce-a-zelenina/penny-market` **[fetched]**. It covers the whole flyer: bananas at 21,90 Kč, valid Friday 4.12. to Sunday 6.12., were on Kupi.cz and absent from Penny's API.

A deal row, as found in the HTML **[fetched]**:

```
data-discount="11576795" data-product="2" data-shop="7" data-key="1-kg"
product:   Banány  (link /sleva/banany)
shop:      Penny Market, "79 nejbližších poboček"
price:     21,90 Kč / 1 kg     –45 %
unit:      21,90 Kč / 1 kg
validity:  pá 4. 12. – ne 6. 12.
```

- Contains: a **normalised product name shared across shops** ("Banány", "Kuře", "Čokoláda Milka"), pack size, deal price, percentage, unit price, validity dates as Czech text without a year, Kupi's own category. The original price is only implied by the percentage. Brand is part of the product name.
- The shared product name is a real advantage for matching ingredients, and the same reader would work for every other shop.
- Location: the page defaulted to Prague; a location only affects the "nearest shops" text for a national chain like Penny **[not verified]**.
- Login: none **[fetched]**.
- Terms: `robots.txt` allows `/slevy/...` and `/letaky/...` for all agents, but disallows the JSON-like endpoints `/get-slevy`, `/get-letaky`, `/get-akce` and the flyer viewers **[fetched]**. I found no terms-of-use page: the footer links only to contact, about and partner pages, and four guessed URLs returned 404 **[fetched]**. The partner page (`/partner`) was not read.
- Fragility: medium. HTML scraping breaks on redesign; the data is Kupi's own editorial work (their staff or tooling transcribes flyers), which makes it a database they have a clear interest in protecting.

Akcniceny.cz is a similar aggregator. Its `robots.txt` asks for `Crawl-delay: 1` and blocks little **[fetched]**; I did not examine its deal pages.

## Source 4: official API

None found. penny.cz offers no developer page, API documentation or data feed; the sitemap holds only categories, products, recipes and content pages **[fetched]**. REWE Group has no public deal API for Penny CZ **[not verified]**.

## Source 5: the Penny mobile app

The app exists (`cz.penny.app` on Google Play, App Store id 1548691177, both linked from penny.cz **[fetched]**). I did not inspect its network traffic. The site script contains loyalty endpoints (`/api/customers/loyalty/vouchers`, `/api/customers/loyalty/benefits`, `/api/content/vouchers/personalvouchers`) that need a login **[read]**. Personal coupons are per account and out of scope; the app may show the full flyer as structured data, which would be worth one look with a proxy if sources 1 and 2 disappoint **[not verified]**.

## What the terms say about automated reading

- `https://www.penny.cz/robots.txt` contains exactly one line, `Sitemap: https://www.penny.cz/sitemap.xml`. Nothing is disallowed, for any agent, including `/api/` **[fetched]**.
- penny.cz has no terms of use for the website. The legal pages are the Impressum (company details only), the shop rules ("Provozní řád", about behaviour in physical shops), the complaints rules ("Informační a reklamační řád") and the privacy policy. I searched the three fetched pages for wording on copying, automated access, databases and copyright and found nothing relevant **[fetched]**.
- `files.rewe.co.at` has no `robots.txt` (404) **[fetched]**.
- So nothing published by Penny forbids automated reading, and nothing permits it either. The general law still applies: Czech copyright law protects databases and the flyer's photos and layout **[not verified, not legal advice]**. Reading prices, names and dates for one household's planning is low risk; republishing product photos or the flyer itself is the part to avoid. Product images sit on a commercetools CDN; link to them or leave them out rather than copying them.

Good manners that cost nothing: one read per day, a fixed pause between requests, an honest user agent, cache the result.

## Comparison

| | penny.cz JSON API | Flyer PDF | Kupi.cz |
| --- | --- | --- | --- |
| Coverage of the week's deals | About 31 products | All (45 pages) | All |
| Structure | Clean JSON | Loose text | HTML rows |
| Product name | Yes, brand mixed in | Yes, capitals | Yes, normalised across shops |
| Brand as own field | No | No | No |
| Pack size | Yes (`amount` + unit) | Mostly | Yes |
| Deal price | Yes | Yes | Yes |
| Original price | 15 of 31 | Mostly | Only as percentage |
| Card-only price | Yes, separate field | Graphic mark | Not checked |
| Validity dates | ISO, per product | Per page or block | Czech text, per deal |
| Category | Yes | No | Yes (Kupi's) |
| Login / location | No / no | No / no | No / no |
| Fragility | Medium | High (parsing) | Medium |
| Terms | Nothing forbids | Nothing forbids | Data endpoints disallowed, terms not found |
| First party | Yes | Yes | No |

## Open questions

- Is 31 products a typical week for the API, or was this week thin? Read it for three or four weeks before deciding how much the flyer is needed.
- Exactly when do the new week's records and the new flyer appear?
- Does the app expose the full flyer as structured data?
- How well can an LLM turn flyer pages into deal records, and at what cost per week? This deserves its own prototype.

## Sources

- https://www.penny.cz/robots.txt
- https://www.penny.cz/sitemap.xml
- https://www.penny.cz/ and https://www.penny.cz/akce (HTML and the `/_nuxt/*.js` scripts they load)
- https://www.penny.cz/api/product-discovery/categories/tree
- https://www.penny.cz/api/product-discovery/products?page=0&pageSize=100
- https://www.penny.cz/api/product-discovery/categories/vsechny-akce-99000000/products?page=0&pageSize=100
- https://www.penny.cz/api/product-discovery/products/88-102599
- https://www.penny.cz/api/stores
- https://www.penny.cz/Impressum, https://www.penny.cz/provozni-rad, https://www.penny.cz/informacni-rad
- https://files.rewe.co.at/PennyIntLeaflet/CZ/02_12_2026_cp/ and its `files/assets/pager.js` and `files/assets/common/downloads/02_12_2026.pdf`
- https://www.kupi.cz/robots.txt
- https://www.kupi.cz/slevy/penny-market
- https://www.akcniceny.cz/robots.txt
