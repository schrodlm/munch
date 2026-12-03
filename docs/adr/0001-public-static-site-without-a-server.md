# A public static site without a server

Foodplanner is a public static site: recipes, the ingredient catalogue and the current deals ship as data files, and a visitor's meal plans, shopping lists and household recipes live only in their own browser. We chose this over a private app with a backend and database on a home server because it costs nothing to host for any number of visitors, needs no accounts, and makes the app usable by anyone from the first release.

## Considered Options

- **A FastAPI backend with SQLite on a home server, reached over WireGuard.** Gives one shared meal plan and shopping list across a household's devices, but serves only that household and needs a server and private networking kept running.

## Consequences

- No shared state between devices. A meal plan is passed to another device as a share link, and two people cannot tick off one shopping list live.
- Household recipes are lost if the browser's data is cleared, so they can be exported and imported as Cooklang files.
- Everything that changes over time, such as deals, is produced by a scheduled job that publishes a data file, never by a request to a server.
- Publishing deals to the public depends on what each shop's terms allow.
