# How to read Rohlik's current deals

Research for issue #4. Scope: Rohlik.cz only. All fetches were made on 2026-12-03, anonymously (no login, no cookies sent, no address set), from a Czech IP.

Each claim is marked **[fetched]** (I requested the URL and read the response) or **[read]** (taken from a document or a third party's code without exercising it).

## Recommendation

Read deals from the **JSON endpoints behind Rohlik's own website** (`www.rohlik.cz/api/v1/...`). They need no login, return every current deal (about 4,100 products) in roughly 60 requests, and the same endpoints return the regular price of any product in the catalogue.

One condition comes with it: Rohlik's current terms forbid automated reading **without written consent** (see [Terms](#what-the-terms-say)). So the recommendation is to build against these endpoints, and to ask Rohlik for written consent before the app relies on them for anything beyond a private household tool. No sanctioned alternative delivers deals to an unattended job: the official MCP server needs a customer's interactive login, there is no flyer, and Kupi.cz does not carry Rohlik.

## Sources compared

| Source | Deals? | Regular prices? | Login | Verdict |
| --- | --- | --- | --- | --- |
| Website JSON endpoints (`/api/v1/...`) | Yes, all of them | Yes, whole catalogue | None | **Recommended** |
| Website search endpoint (`/services/frontend-service/search-metadata`) | Yes, per search term | Yes | None | Useful extra: the only place with a deal's start date |
| Official MCP server (`mcp.rohlik.cz/mcp`) | Not documented | Yes (product search) | Rohlik account, OAuth | Not usable unattended |
| Weekly flyer | Does not exist | n/a | n/a | n/a |
| Kupi.cz | No Rohlik flyer | No | n/a | Not a source |
| Community clients | Wrap the same website endpoints | Yes | Mostly logged in | Reference only |

## Source 1: the website's JSON endpoints (recommended)

These are the calls the shop's own web front end makes. They are undocumented and unversioned beyond the `v1` in the path.

### Reading deals: three calls

**1. List the product ids that have a deal** **[fetched]**

```
GET https://www.rohlik.cz/api/v1/categories/sales/products?page=0&size=500
```

Returns `productIds` (plus `productsWithType`, advertising blocks and a `pageable` object). `size=500` is accepted. There is no total count; page until a page comes back short. Result on 2026-12-03: 9 pages, 4,120 ids, 4,118 unique. A page past the end returns HTTP 200 with an empty `productIds`.

The list is the "Cenové trháky" section of the site (`GET /api/v1/categories/sales` returns that name). It can be narrowed by top-level category: `GET /api/v1/categories/sales/subcategories` returns 20 category ids, and `GET /api/v1/categories/sales/{categoryId}/products` pages the same way. **[fetched]**

**2. Read the prices and deals for those ids** **[fetched]**

```
GET https://www.rohlik.cz/api/v1/products/prices?products=1349777&products=1462148
```

A batch of 300 ids in one request worked. Real response for two products, unedited apart from whitespace:

```json
[
  {
    "productId": 1349777,
    "price": { "amount": 7.58, "currency": "CZK" },
    "pricePerUnit": { "amount": 39.9, "currency": "CZK" },
    "sales": [
      {
        "id": 15682605,
        "type": "sale",
        "triggerAmount": 1,
        "price": { "amount": 3.77, "currency": "CZK" },
        "pricePerUnit": { "amount": 19.9, "currency": "CZK" },
        "originalPrice": { "amount": 7.58, "currency": "CZK" },
        "originalPricePerUnit": null,
        "badges": [
          {
            "type": "discount",
            "title": "-50 %",
            "subtitle": "Do 7. 12.",
            "tooltip": null,
            "description": {
              "icon": "https://cdn.rohlik.cz/images/icons/sale_badge_discount.png",
              "text": "ušetříte 50 %",
              "url": null
            }
          }
        ],
        "validTill": "2026-12-07T23:59:00+01:00",
        "active": true,
        "welcomePrice": false,
        "silent": false,
        "bundleId": null
      }
    ],
    "lastMinuteTitle": null
  },
  {
    "productId": 1462148,
    "price": { "amount": 36.9, "currency": "CZK" },
    "pricePerUnit": { "amount": 147.6, "currency": "CZK" },
    "sales": [
      {
        "id": 15100834,
        "type": "longtermAction",
        "triggerAmount": 1,
        "price": { "amount": 36.9, "currency": "CZK" },
        "pricePerUnit": { "amount": 147.6, "currency": "CZK" },
        "originalPrice": { "amount": 44.9, "currency": "CZK" },
        "originalPricePerUnit": null,
        "badges": [],
        "validTill": "2026-12-13T23:59:00+01:00",
        "active": true,
        "welcomePrice": false,
        "silent": false,
        "bundleId": null
      },
      {
        "id": 15101959,
        "type": "premium",
        "triggerAmount": 1,
        "price": { "amount": 33.21, "currency": "CZK" },
        "pricePerUnit": { "amount": 132.84, "currency": "CZK" },
        "originalPrice": { "amount": 36.9, "currency": "CZK" },
        "originalPricePerUnit": null,
        "badges": [ { "type": "discount", "title": "-10 % pro vás", "subtitle": null, "tooltip": null,
                      "description": { "icon": "https://cdn.rohlik.cz/images/icons/sale_badge_discount.png",
                                       "text": "ušetříte 10 %", "url": null } } ],
        "validTill": "2026-12-13T23:59:00+01:00",
        "active": true,
        "welcomePrice": true,
        "silent": false,
        "bundleId": null
      }
    ],
    "lastMinuteTitle": null
  }
]
```

**3. Read the product details for those ids** **[fetched]**

```
GET https://www.rohlik.cz/api/v1/products?products=1349777&products=1462148
```

Per product: `id`, `name` ("Miil Máslo 82%"), `slug`, `brand` ("Miil"; `null` for unbranded produce), `textualAmount` ("250 g", or "cca 190 g" for weighed produce), `unit` ("kg"), `mainCategoryId`, `weightedItem`, `premiumOnly`, `archived`, `images`, `countries`, `badges`.

Category names come from `GET /api/v1/products/{id}/categories`, which returns the full path, for example "Mléčné a chlazené" > "Máslo, tuky a margaríny" > "Máslo". **[fetched]** The whole category tree (2,851 categories) is one file: `GET /services/frontend-service/renderer/navigation/flat.json`. **[fetched]**

### What a deal record contains

| Ticket field | Where it comes from | Notes |
| --- | --- | --- |
| Product name | `products[].name` | |
| Brand | `products[].brand` | `null` for produce and some own-label lines |
| Pack size | `products[].textualAmount` plus `unit` | Free text ("250 g", "cca 190 g", "6 x 1,5 l"); needs parsing. `/api/v1/products/stock` also gives a structured `packageInfo` (`{"amount":0.25,"unit":"kg"}`) |
| Price | `prices[].sales[].price` | Also `pricePerUnit` (per kg / l / piece) |
| Original price | `prices[].sales[].originalPrice` | |
| Validity end | `prices[].sales[].validTill` | ISO 8601 with offset. `null` on some `premium` entries |
| Validity start | Not in `/products/prices` | Only in the search endpoint, as `startedAt` (see Source 2) |
| Category | `/products/{id}/categories` or `mainCategoryId` + the navigation file | |

### Traps in the price data

These all showed up in the fetched sample and will produce wrong deals if ignored.

- **A product can carry several `sales` entries of different kinds.** In the first 600 deal products the `type` values were: `longtermAction` 368, `sale` 190, `multipack` 45, `premium` 12, `sameDayDeliveryDiscount` 4, `expiration` 3, `babyClub` 3. **[fetched]**
- **Only some types are a deal in the glossary's sense** (a time-limited reduced price open to any household). `sale` and `longtermAction` are. `premium` (with `welcomePrice: true`) is a member or new-customer price, `babyClub` is a club price, `multipack` only applies from `triggerAmount` pieces, `expiration` is a short-dated-stock markdown ("Zachraň a ušetři"), and `sameDayDeliveryDiscount` depends on the delivery slot. The app must decide which types count; I would start with `sale` and `longtermAction`, and treat `multipack` as a separate case.
- **The top-level `price` is not always the regular price.** For a `sale` entry, top-level `price` is the regular price (7.58) and the deal price is inside the entry (3.77). For a `longtermAction` entry, top-level `price` already equals the deal price (36.9) and the regular price is only in the entry's `originalPrice` (44.9). So: the regular price is `sales[].originalPrice` of the non-member entry when one exists, otherwise top-level `price`.
- **`premium` entries chain off the deal price.** Their `originalPrice` is the already-reduced price, not the regular one.
- **"Time-limited" is loose for `longtermAction`.** End dates in the sample cluster on 2026-12-31 (237 of 368) and run as far as 2027-03-31; the butter deal above started on 2026-09-08. These behave like standing price cuts that get extended.
- **Weighed produce is priced per estimated piece.** The banana's `price` 7.58 is for "cca 190 g"; `pricePerUnit` (39.9 per kg) is the stable figure.
- **1 of 600 listed products had an empty `sales` array**, so the listing and the prices can briefly disagree. Drop those.

### Regular price of any product

Yes. **[fetched]** `/api/v1/products/prices` answers for any product id, deal or not; `sales` is simply empty (or holds only a `premium` entry) when there is no deal.

To walk the whole catalogue: `GET /api/v1/categories/normal/{categoryId}/products?page=0&size=N` lists the ids in a category **[fetched]**, and the category ids come from the navigation file above. `https://www.rohlik.cz/sitemap_products.xml` lists 20,154 product URLs, each starting with the product id, and is rebuilt daily (`lastmod` 2026-12-03T07:00). **[fetched]** At 300 ids per request that is under 70 requests for all prices.

Related endpoints that worked anonymously: `/api/v1/products/stock?products=` (availability, `maxBasketAmount`, shelf life, `warehouseId`) and `/api/v1/products/{id}/composition` (nutrition, ingredients, allergens). **[fetched]**

### How often it changes

- `sale` deals run in weekly waves: 158 of 190 in the sample end on Monday 2026-12-07 at 23:59, with smaller groups ending on other days. **[fetched]**
- Individual deals start and end on any day, and `sameDayDeliveryDiscount` and `expiration` entries change within a day. **[fetched]**
- The price response is sent with `cache-control: max-age=300, private`. **[fetched]**
- A daily read is enough for a week plan; reading again on Tuesday morning catches the weekly changeover. Rohlik does not publish a schedule, so the Monday boundary is an observation from one day's data, not a rule.

### Login and location

- **Login: none.** Responses carried `x-rhl-auth: anon`. The server sets a `PHPSESSION` cookie but did not require it back. **[fetched]**
- **Location: defaults to Prague.** With no address, the site reports "Praha 7" and stock answers come from `warehouseId` 8791. **[fetched]**
- Whether deals or prices differ for other warehouses (Brno, Ostrava and so on), and how to select a warehouse anonymously, is **not verified**. Assortment and stock are warehouse-specific by design; treat prices as "Prague prices" until this is checked.

### Fragility

- Undocumented and unversioned; Rohlik can change or remove any of it without notice. The response shape is plain typed JSON, not scraped HTML, so breakage will be loud (missing fields), not silent.
- The site is behind Cloudflare (`server: cloudflare`, `__cf_bm` bot-management cookie). **[fetched]** About 30 plain `curl` requests over a few minutes with a generic browser-like User-Agent were all served; a server IP making regular bulk requests may be treated differently.
- The deals listing mixes in advertising blocks (`interactiveProductCardAds`); ignore everything except `productIds`.
- Keep it polite: one sequential pass a day, about 60 requests.

## Source 2: the website's search endpoint

```
GET https://www.rohlik.cz/services/frontend-service/search-metadata?search=maslo&offset=0&limit=2&companyId=1&canCorrect=true
```

**[fetched]** Anonymous. Returns whole product cards in one call: `productName`, `brand`, `textualAmount`, `unit`, `price`, `pricePerUnit`, `inStock`, category path, and a `sales` array that is richer than the one in `/products/prices`:

```json
{
  "id": 15100834,
  "type": "longtermAction",
  "price": { "full": 36.9, "currency": "Kč" },
  "priceForUnit": { "full": 147.6, "currency": "Kč" },
  "originalPrice": { "full": 44.9, "currency": "Kč" },
  "discountPercentage": 17,
  "startedAt": "2026-09-08 10:00:00",
  "endsAt": "2026-12-13 23:59:00",
  "active": true,
  "unlimitedAmount": true
}
```

(Trimmed to the useful fields; the real entry has about 25.) This is the only place a deal's **start** date appeared, and timestamps here carry no UTC offset.

It fits the app's other need well: given an ingredient name, find the products that satisfy it and whether any is on a deal. It sits under a path named `frontend-service` and looks more internal than `/api/v1`, so expect it to change more readily. The response also embeds debugging fields from the search backend (`vaisRequestJson`, `vaisResponseJson`).

## Source 3: the official MCP server

Rohlik publishes an MCP server for AI assistants at `https://mcp.rohlik.cz/mcp`, documented at <https://www.rohlik.cz/mcp-docs> and advertised in <https://www.rohlik.cz/llms.txt>.

- The documentation lists product search (name, category, brand, price range), product details with price and availability, category browsing, cart, delivery slots, recipes, orders and shopping lists. **[fetched: docs pages]** It names no tool for listing deals.
- It requires a login. An unauthenticated request returns `401 {"error":"invalid_token","error_description":"Authentication required"}`, and the resource metadata names `https://identity.rohlik.cz` as the OAuth authorization server. **[fetched]** The docs say "You need an active Rohlík account".
- `llms-full.txt` says public product search needs no authentication. The server contradicts that: it rejected the anonymous request. **[fetched]**
- I did not log in, so the tool list and what a product record looks like through MCP are **not verified**.

It is the one channel Rohlik explicitly offers to automated clients, but it is built for an assistant acting for one logged-in customer in a conversation. An unattended job would have to hold a household member's Rohlik session. It could become interesting later for a different feature (putting the shopping list into the household's Rohlik cart), which is outside this ticket.

## Source 4: weekly flyer

Rohlik has no flyer. The shop is online-only and its deals live in the "Cenové trháky" section, which is Source 1. Kupi.cz confirms this from the other side (below).

## Source 5: Kupi.cz

Not a source. `https://www.kupi.cz/letaky/rohlik-cz` exists but says: "Leták tohoto obchodu nemáme k dispozici. Stále pracujeme na navázání spolupráce s řetězcem." (We do not have this shop's flyer. We are still working on a partnership with the chain.) **[fetched]** I did not check whether Kupi lists individual Rohlik deals on its per-product pages.

## Source 6: community clients

Secondary sources; I read their descriptions, not their full code, and ran none of them.

- [tomaspavlin/rohlik-mcp](https://github.com/tomaspavlin/rohlik-mcp) (MIT, 122 stars, last push 2026-03): an unofficial MCP server, by its own description built by reverse engineering the website's API. A code search finds `products/prices` in `src/rohlik-api.ts`, the same endpoint as Source 1. **[read]**
- [dvejsada/HA-RohlikCZ](https://github.com/dvejsada/HA-RohlikCZ) (MIT, 37 stars, last push 2026-12-02): a Home Assistant integration for the same API, actively maintained. **[read]**

Both log in with a customer's e-mail and password because they manage carts and orders. Their value here is as an early warning (their issue trackers show when Rohlik changes an endpoint) and as evidence that these endpoints have been stable enough to build on for years. They also suggest the same code would work for Rohlik Group's sister shops (Knuspr.de, Gurkerl.at, Kifli.hu, Sezamo.ro), which is not needed here.

## What the terms say

**robots.txt** (<https://www.rohlik.cz/robots.txt>) **[fetched]**: for `User-Agent: *` the only rule is `Disallow: /regal/*`. Neither `/api/` nor `/services/` is disallowed. A few crawlers are blocked by name (MJ12bot, PetalBot, CCBot, Bytespider) and AI crawlers are explicitly allowed (GPTBot, ClaudeBot, PerplexityBot and others).

**General terms** (Všeobecné obchodní podmínky, version in force from 2026-05-13, <https://cdn.rohlik.cz/files/vop/20260513_VOP_VP_Pay-on-Delivery_CZ_fin.pdf>, linked from <https://www.rohlik.cz/stranka/vseobecne-obchodni-podminky>) **[fetched]**, article 2.1. The customer undertakes not to:

> (d) bez písemného souhlasu Rohlik.cz získávat, sledovat nebo kopírovat jakýkoli obsah nebo informace poskytované prostřednictvím e-shopu Rohlik.cz (a to včetně jakýchkoliv automatizovaných prostředků nebo jakéhokoli manuálního procesu) pro jakýkoli účel;
>
> (e) porušovat nebo obcházet opatření užitá k zabránění nebo omezení nepovoleného přístupu k e-shopu Rohlik.cz či podnikat jakékoli kroky, které by způsobovaly nebo mohly vést k nepřiměřené zátěži infrastruktury.

In English: (d) not to obtain, monitor or copy any content or information provided through the shop, by automated means or by any manual process, for any purpose, without Rohlik's written consent; (e) not to circumvent measures that restrict access, and not to do anything that causes or could cause disproportionate load.

What follows from that:

- Clause (d) covers exactly what this app would do. It is written as an undertaking by a customer who accepts the terms; an anonymous reader that never registers or orders has not accepted them in the usual way. That is a legal argument, not a permission, and I am not a lawyer.
- robots.txt allowing the paths and the terms forbidding automated reading point in opposite directions. The terms are the stronger statement of what Rohlik wants.
- Never work around the Cloudflare protection: that would breach (e) regardless of how (d) is read.
- Prices are facts and the read volume is tiny, so the practical exposure for a single household's private tool is low. It rises if the app is opened to other households or republishes Rohlik's prices.
- The clean way out is to ask for written consent. The contact on the MCP documentation page is zakaznici@rohlik.cz.

## Risks

1. **Terms.** Automated reading without written consent is forbidden by article 2.1(d). Mitigation: ask for consent; keep volume minimal; do not republish.
2. **Undocumented API.** Any endpoint can change without notice. Mitigation: validate response shape on every read and fail loudly; watch the community clients' issue trackers.
3. **Bot protection.** Cloudflare may start challenging a server IP. Mitigation: low, steady volume; do not evade a challenge, treat it as "no data today".
4. **Deal semantics.** Seven `sales` types, of which only some are deals; the regular price sits in a different field depending on type. Getting this wrong shows households deals they cannot get.
5. **Location.** Only the Prague default was observed. Prices or deals for other regions are unverified.

## Open questions

- Do deals or regular prices differ by warehouse, and how is a warehouse selected without logging in?
- What exactly do `longtermAction`, `silent` and `bundleId` mean? The names are Rohlik's; the reading above is inferred from one day's data.
- Will Rohlik give written consent, and on what conditions?
- What does the official MCP server return for a product once logged in, and does it expose deals?
