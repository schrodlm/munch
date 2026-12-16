# munch

A public static web app for planning a household's meals for up to a week and doing one big shop, using current supermarket deals. There is no server: a visitor's meal plans, shopping lists and household recipes live in their own browser (see `docs/adr/0001-public-static-site-without-a-server.md`). See `GLOSSARY.md` for the vocabulary.

## Ownership

Every issue has exactly one owner, set as its assignee:

- `schrodlm`: functional requirements, backend and all code, frontend included.
- `achichouvey` (Kačka): UX/UI design. Her issues end in a design, never in code.

Every issue states what blocks it through GitHub's native issue dependencies. For each screen, the functional requirements block the design, and the design blocks the frontend build.

## What I own

In these areas I make the decisions and the full Architect loop runs:

- The recipe format and its parser: the Cooklang dialect, the shape of a parsed recipe, how a broken recipe is reported.
- The shopping list computation: summing ingredients, unit conversion, expanding recipe links and sides, rounding.
- The flow of data and the state in the browser: what is computed at build time and what in the browser, where the meal plan and the ticks live, how pages load their data.

Everything else, screens and styling included, is delegated unless I say otherwise.

## Checks

`npm run check` (types) and `npm test` (tests, which also read every seed recipe and the whole ingredient catalogue) run inside `site/`. CI runs both and the build on every pull request and every push to `main`. The same two run before each commit once the hook is installed, which is done once per clone with `npm --prefix site run hooks`.

## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues, driven via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
