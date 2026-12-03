# How to read Lidl's current deals

Research for issue #2. Scope: Lidl in the Czech Republic (lidl.cz). All fetches were made on 2026-12-03 with plain `curl`, no login, no cookies, no location.

Each claim is marked **[fetched]** (I requested the URL and read the response) or **[read only]** (from documentation or prior knowledge, not checked against a live response).

## Recommendation

Read **Lidl's own weekly flyer through the flyer endpoint `endpoints.leaflets.schwarz/v4/flyer`**, and turn its page images into deal records with a vision model.

It is the only first-party source that carries the complete set of food deals. It needs no login and no location, it returns clean JSON with exact validity dates, and Lidl publishes nothing in its terms or robots.txt against reading it. Its cost is that the deals are printed on page images, so every record has to be extracted and will sometimes be wrong.

The structured data on lidl.cz is far easier to parse but covers only a small part of the food deals, so it cannot be the main source. Use it as a free cross-check for the products it does carry. Keep Kupi.cz as the fallback if extraction from the flyer turns out too unreliable.

## Sources compared

| Source | Coverage of food deals | Structured | Login / location | Fragility | Terms on automated reading |
| --- | --- | --- | --- | --- | --- |
| Flyer endpoint (`leaflets.schwarz`) | Complete (55 pages this week) | Metadata yes, deals no (page images) | None / none | Low for the endpoint, medium for extraction | Nothing found |
| lidl.cz search endpoint and campaign pages | Small part (about 60 food and pet products) | Yes, rich JSON | None / none | Medium (undocumented, 60-record cap) | robots.txt disallows the query forms needed |
| Lidl Plus app | Coupons and personal deals | Yes | Account needed | High (reverse-engineered) | Account terms apply |
| Kupi.cz | Large (180 to 340 Lidl deals) | Semi (HTML, JSON-LD on detail pages) | None / optional | Medium (HTML scraping) | No public terms found; robots.txt disallows its AJAX endpoints |
| AkcniCeny.cz | Large | HTML only | None | Medium | robots.txt asks for a 1 s crawl delay |
| Official public API | Does not exist | - | - | - | - |

## 1. Official API

Lidl publishes no public API for deals. I found no developer documentation on lidl.cz, and the only sitemap entries are a product sitemap, a content page sitemap and a shop finder sitemap **[fetched: `https://www.lidl.cz/static/sitemap.xml`]**.

## 2. The flyer (recommended)

### How it works

The page `https://www.lidl.cz/c/akcni-letak/s10008644` lists the current flyers as links of the form `https://www.lidl.cz/l/cs/letak/<slug>/ar/0` **[fetched]**. On 2026-12-03 it listed:

- `akcni-letak-od-pondeli-30-11-2-12-2026` (food, Monday to Wednesday)
- `akcni-letak-od-ctvrtka-3-12-6-12-2026` (food, Thursday to Sunday)
- `hity-tydne-se-slevou-az-50-30-11-6-12-2026`, an online magazine and two themed flyers (mostly non-food)

The flyer viewer page itself is an empty shell that loads its data from another host **[fetched]**. That data is one JSON document:

```
GET https://endpoints.leaflets.schwarz/v4/flyer?flyer_identifier=<slug>&region_id=0&region_code=0
```

It answered `200 application/json`, 105 kB, with no login, cookie or special header **[fetched]**. The response warned that `region_code` is an unused filter, and the flyer lists a single region with code `0`; the printed page says "REGION CZ". So one flyer covers the whole country and no location is needed **[fetched]**.

### What it contains

Flyer level **[fetched]**:

```json
{
  "id": "01a2175d-3e95-7cc5-a435-217d7f1c62db",
  "name": "Akční leták OD ČTVRTKA",
  "title": "3. 12. - 6. 12. 2026",
  "startDate": "2026-11-27",
  "endDate": "2026-12-06",
  "offerStartDate": "2026-12-03",
  "offerEndDate": "2026-12-06",
  "pdfUrl": "https://assets.leaflets.schwarz/leaflets/pdfs/01a2175d-.../Akcni-letak-OD-CTVRTKA-3-12-6-12-2026-00.pdf",
  "pages": [ "55 entries" ],
  "products": [],
  "relatedFlyers": [ "2 entries" ]
}
```

Page level, real sample (page 2) **[fetched]**:

```json
{
  "number": 2,
  "width": 1441,
  "height": 2400,
  "type": "STANDARD",
  "links": [],
  "keyWords": "Pilos Camembert Měkký Plísňový Sýr Francouzského Typu 1860 Kč Ušetřete 20% Dávka 260 Filet Z Lososa S Kůží Cena Chlazený Vakuově Baleno Balení Nákup Super Omo Prací Gel Dávek Univerzální Barevné Prádlo 5198 ...",
  "altText": "Slevy na potraviny a drogerii, například sýr Camembert, filet z lososa a prací gel Omo.",
  "image": "https://imgproxy.leaflets.schwarz/.../rs:fit:1200:1200:1/....jpg",
  "zoom": "https://imgproxy.leaflets.schwarz/.../rs:fit:2400:2400:1/....jpg"
}
```

The `products` array was empty and every page had an empty `links` array, so the endpoint carries **no structured deal records** for this flyer **[fetched]**. `keyWords` is an unordered bag of the words on the page with the prices mangled ("1860" for 18,60), so it is useful for search but not for building records.

I downloaded the `zoom` image of page 2 (1441 x 2400, 360 kB) and read it **[fetched]**. It shows three deals, and everything a deal record needs is printed legibly:

| Field | Printed on the page |
| --- | --- |
| Product name | "PILOS Camembert" |
| Brand | "PILOS" (part of the name, in capitals) |
| Pack size | "150 g" |
| Price | "27.90" |
| Unit price | "100 g = 18,60 Kč" |
| Original price | Not printed. Only "Ušetřete 20%"; other deals say just "Super cena" |
| Validity | Footer: "Nabídka zboží platí od 3. 12. do 6. 12. 2026" (also in `offerStartDate` / `offerEndDate`) |
| Category | Not printed |
| Limits | "max. 5 balení na nákup" on the salmon |

So a deal record from the flyer has name, brand, pack size, price, usually a unit price, sometimes a percentage, and validity dates from the flyer. It has **no original price and no category**, and prices sold by weight are stated per 100 g or per 1 kg rather than per pack.

I verified legibility on one page by reading it myself. I did **not** run a vision model over a whole flyer, so extraction accuracy across 55 pages is untested.

### How often it changes

Two food flyers a week, one valid Monday to Wednesday and one Thursday to Sunday, plus a weekly non-food flyer **[fetched: this week's flyer titles]**. The Thursday flyer had `startDate` 2026-11-27 and `offerStartDate` 2026-12-03, so a flyer is published about six days before its deals start **[fetched, one flyer]**. Slugs contain the dates, so they change every week and must be discovered from the overview page each time.

### Fragility

The endpoint is versioned (`v4`), is shared by the Schwarz group's flyer viewer and returned a tidy, self-describing document, which suggests it is fairly stable; it is still undocumented and can change without notice. The weak part is extraction: about 110 page images a week, each needing a vision model, with no ground truth to check against except the small lidl.cz overlap below.

### Terms

`https://endpoints.leaflets.schwarz/robots.txt` returned 404, so the host states no crawl rules **[fetched]**. The flyer viewer page sets `robots: noindex, follow` **[fetched]**. See "Terms and legal position" below.

## 3. The data behind lidl.cz

### Search endpoint

The site's product lists are served by an undocumented JSON endpoint **[fetched]**:

```
GET https://www.lidl.cz/q/api/search?assortment=CZ&locale=cs_CZ&version=v2.0.0&category.id=10068374&fetchsize=100
```

`category.id=10068374` is "Potraviny a nápoje" (food and drinks). It answered `200` with content type `application/mindshift.search+json;version=2`, no login or cookie needed.

Findings **[fetched]**:

- `numFound` was 88 for food and drinks, 253 for everything sold in shops (`store=1`), 9779 for the whole catalogue (mostly the online non-food shop).
- The response says `maxfetchsize: 1000`, but every request returned at most **60 records** whatever `fetchsize` I asked for. Reading the rest needs `offset=`, which robots.txt disallows.
- Of the 60 food records returned, 22 were pet food, 11 fruit and vegetables, 7 bakery, 6 meat, 4 plants. Only **19 had an original price**. Three had no price at all.
- The records carry dates well beyond this week (ranges ending 31 January appeared), so it is a list of products currently featured on the web, not a list of this week's deals.

The same records are embedded in the server-rendered campaign pages as `data-grid-data` attributes, for example `/c/ctvrtecni-nabidka/a10108234` (Thursday deals, 7 products), `/c/cerstve-maso/a10012181` (fresh meat, 5 products) and `/c/potraviny-a-napoje/s10068374` (12 products) **[fetched]**. Other campaign pages linked from the home page include `/c/vikendova-nabidka/a10108235`, `/c/cerstve-pecivo/a10008735` and `/c/ovoce-a-zelenina/a10008734` **[links fetched, pages not opened]**. `/c/hity-tydne/a10004407` (80 products) and `/c/slevy/s10076329` (48 products) held only non-food **[fetched]**.

Compare that with the flyer: the Thursday flyer alone has 55 pages. **lidl.cz shows a small, hand-picked part of the food deals.**

### A real deal record

From `/c/ctvrtecni-nabidka/a10108234`, trimmed to the useful fields **[fetched]**:

```json
{
  "productId": 11564491,
  "erpNumber": "11564491",
  "ians": ["6703070"],
  "fullTitle": "EXCELENT 11 světlý ležák",
  "title": "11 světlý ležák",
  "brand": { "name": "EXCELENT", "showBrand": true },
  "category": "Food",
  "keyfacts": {
    "description": "<ul><li>světlý ležák, záloha na lahev 3 Kč</li></ul>",
    "analyticsCategory": "Food",
    "wonCategoryPrimary": "Světy potřeb/Kojenci, děti a hračky/Hračky"
  },
  "price": {
    "price": 10.9,
    "oldPrice": 20.9,
    "currencyCode": "CZK",
    "packaging": { "text": "0,5 l" },
    "basePrice": { "text": "1 l = 21,80 Kč" },
    "discount": { "percentageDiscount": 47, "absoluteDiscount": 10, "deletedPrice": 20.9 }
  },
  "storeStartDate": 1796252400,
  "storeEndDate": 1796597999,
  "stockAvailability": {
    "badgeInfo": { "badges": [ { "text": "V prodejnách pouze 03.12. - 06.12.", "type": "IN_STORE_TODAY_DATE_RANGE" } ] }
  },
  "store": true,
  "online": false,
  "canonicalUrl": "/p/excelent-11-svetly-lezak/p11564491",
  "image": "https://www.lidl.cz/assets/gcp8c61a17de8c94dadb5f09d4bfeaaaf1c.png",
  "regionsV2": { "9": { "regionName": "Buštěhrad", "isDefault": true, "regionPriceId": "1" } },
  "disclaimers": [ { "type": "CODE", "value": "StrikePrice_LowestPrice30days" } ]
}
```

| Field | Where | Notes |
| --- | --- | --- |
| Product name | `fullTitle`, `title` | |
| Brand | `brand.name` | `"-"` or missing for unbranded fresh food (34 of 60 had a real brand) |
| Pack size | `price.packaging.text` | Free text: "0,5 l", "cena za 1 kg", "500 g - balení", "30 kusů". Missing on 22 of 60 |
| Price | `price.price` | CZK, number |
| Original price | `price.oldPrice` | Present on 19 of 60. The disclaimer says it is the lowest price of the last 30 days |
| Validity | `storeStartDate`, `storeEndDate` | Unix seconds, Europe/Prague. Missing on a few records |
| Category | `keyfacts.wonCategoryPrimary` | A path such as "…/Ovoce a zelenina/Ovoce". **Sometimes wrong**: the beer above is filed under toys |
| Stable ID | `productId`, `ians` | Useful for recognising the same product across weeks |

The records list six regions (Lidl's distribution centres) all pointing at the same `regionPriceId`, so prices were national in every record I looked at **[fetched]**.

### Fragility and terms

The endpoint is undocumented and its 60-record cap already limits it. `https://www.lidl.cz/robots.txt` **[fetched]** contains, for all user agents:

```
Disallow: /user-api/*
Disallow: /cqe/*
Disallow: *search?q=*
Disallow: *?offset=*
Disallow: *idsOnly=*
Disallow: *productsOnly=*
Disallow: *id=*
Disallow: *pageId=*
Disallow: *advisor=*
Disallow: *sort=*
```

`*id=*` matches `category.id=`, and `*?offset=*` and `*sort=*` cover paging and sorting. So the filtered, paged calls a reader would need are disallowed. The campaign pages under `/c/` are allowed.

## 4. The Lidl Plus app

**[read only]**, apart from the README of the library below.

The app shows the flyer, coupons and deals personal to the account. It talks to private endpoints that need a logged-in Lidl Plus account. The community Python library `Andre0512/lidl-plus` wraps them; its README opens with: "This python package is unofficial and is not related in any way to Lidl. It was developed by reversed engineered requests and can stop working at anytime!" and logging in requires driving a real browser once to obtain a token **[fetched: README]**. Its documented features centre on receipts and coupons.

Not suitable: it needs a personal account, it breaks the "no human in the loop" goal when the token expires, coupons are per account rather than per shop, and using a personal account from a script runs against the spirit of the account terms. I did not call any app endpoint.

## 5. Kupi.cz (fallback)

Kupi.cz is a Czech flyer aggregator (its pages say it belongs to the Seznam.cz login system) that transcribes flyers of all major shops into a product database.

Findings **[fetched]**:

- `https://www.kupi.cz/slevy/lidl` lists Lidl deals as server-rendered HTML, 18 per page, with `?page=N` paging. Page 10 was full and page 20 was empty, so there were between 180 and 340 Lidl deals. That is several times what lidl.cz exposes.
- A list entry reads: "Banány · 1 kg · Lidl · cena 17,90 Kč / 1 kg · –55 % · do neděle 6. 12. · V letáku · max 3 kg/osoba/den".
- A detail page such as `https://www.kupi.cz/sleva/pivo-svetly-lezak-11-excelent` embeds schema.org JSON-LD:

```json
{
  "@type": "Product",
  "name": "Pivo světlý ležák 11° Excelent",
  "brand": "Excelent",
  "offers": {
    "@type": "AggregateOffer",
    "lowPrice": 10.9,
    "highPrice": 19.9,
    "offers": [
      { "@type": "Offer", "offeredBy": "Lidl", "price": 10.9, "priceCurrency": "CZK", "priceValidUntil": "2026-12-06" },
      { "@type": "Offer", "offeredBy": "Albert", "price": 11.9, "priceCurrency": "CZK", "priceValidUntil": "2026-12-08" }
    ]
  }
}
```

A deal record from Kupi.cz has product name (normalised by Kupi, the same across shops), brand, pack size, price, unit price, percentage, an end date and a category (through its category pages such as `/slevy/maso-drubez-a-ryby`). It has no original price as a number and no start date in the list.

Its big advantage is that one parser would cover every shop, with product names already normalised. Its drawbacks:

- It is a third party's curated database. Copying a substantial part of it is exactly what the database right protects against (see below).
- `https://www.kupi.cz/robots.txt` disallows its own data endpoints (`/get-akce`, `/get-slevy`, `/get-letaky`, `/letak2/*`) and blocks several named bots outright. The plain `/slevy/lidl` pages are allowed.
- I found no public terms of use: `/podminky-uziti` returned 404 and the footer links only to a contact and an advertiser page. Absence of terms is not permission.
- HTML scraping breaks whenever the markup changes, and the images are marked "ilustrační obrázek" (not the real pack).

## 6. AkcniCeny.cz

`https://www.akcniceny.cz/zbozi/lidl/` lists Lidl deals as HTML product cards (20 per page) with a deep category tree under `/zbozi/lidl/<category>/` **[fetched]**. No JSON-LD on the list page. Its robots.txt asks all agents for `Crawl-delay: 1` and disallows only admin, print and redirect paths **[fetched]**. I did not parse a full record or look for its terms. It is a second fallback of the same kind as Kupi.cz, with less structure.

## Terms and legal position

What Lidl says **[fetched]**:

- robots.txt: quoted above. It restricts the search and filter query forms and nothing else relevant.
- "Právní informace" (`/c/pravni-informace/s10009304`), "Impresum" (`/c/impresum/s10007921`) and "Všeobecné obchodní podmínky" (`/c/vseobecne-obchodni-podminky/s10004444`): I searched their text for clauses on copyright, automated access, robots, databases and reproduction. The first two contain none. The terms of sale mention copyright only for customer reviews. **I found no clause that forbids or permits automated reading of the site.**

What applies anyway **[read only, not legal advice]**:

- Flyer pages and product photos are copyrighted works. Reading them to extract facts (name, price, dates) is a different matter from republishing the images. The app should store the facts and link to or omit Lidl's images.
- The Czech Copyright Act (121/2000 Sb., § 88 and following) gives the maker of a database a right against extraction of a substantial part of it. This bears much more on copying Kupi.cz's transcribed database than on reading one shop's own advertisement.
- Prices are facts and are not protected in themselves.
- For a private app serving one household, at one or two requests per flyer per week, the practical risk is low. It grows if the app becomes public.

## Risks of the recommended source

1. **Extraction errors.** A misread price or pack size produces a wrong deal with nobody checking. Mitigate by validating every extracted record (price is a positive number, pack size parses, unit price matches price divided by pack size where both are printed) and by comparing against the lidl.cz records for the products that appear in both.
2. **No original price and no category.** The flyer prints a percentage at most. The app must either derive the original price from the percentage, or treat "is on a deal" as enough. Categories must come from the app's own matching of products to ingredients.
3. **Undocumented endpoint.** `v4/flyer` and the slug format can change. Mitigate by discovering slugs from the overview page each run and alerting when a run yields no flyer or no pages.
4. **Flyer is not the whole truth.** It excludes Lidl Plus coupon prices and anything decided after printing; the footer says deals hold "do vyprodání zásob" (while stocks last).
5. **Cost.** About 110 page images a week through a vision model. Small, but not zero, and it adds a dependency.
6. **Legal.** No stated prohibition found, but no permission either. Keep request volume minimal and do not republish flyer images.

## Open questions

- How accurate is vision extraction across a full flyer? Needs a prototype on one flyer with a hand-checked sample.
- Does the endpoint ever fill `products` or page `links` for other flyers? It was empty for this one; I checked a single flyer.
- Is there a first-party list of flyers in JSON (an overview endpoint), so the overview HTML need not be parsed? Not investigated.
- Whether Kupi.cz would license or permit access if asked. Its `/partner` page addresses advertisers only.
