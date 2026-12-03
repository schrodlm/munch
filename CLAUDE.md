# Foodplanner

A web app for one household to plan a week of meals and do one big shop, using current supermarket deals. See `GLOSSARY.md` for the vocabulary.

## Ownership

Every issue has exactly one owner, set as its assignee:

- `schrodlm`: functional requirements, backend and all code, frontend included.
- `achichouvey` (Kačka): UX/UI design. Her issues end in a design, never in code.

Every issue states what blocks it through GitHub's native issue dependencies. For each screen, the functional requirements block the design, and the design blocks the frontend build.

## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues, driven via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
