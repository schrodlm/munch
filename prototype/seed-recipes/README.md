# PROTOTYPE: seed recipes trial

Throwaway code for the ticket "Decide how the seed recipes are produced".
It never merges into `main`.

- `fetch.py` downloads the trial recipes from Kochwiki (CC BY-SA 3.0) into `sources/`.
- `survey.py` prints what is awkward in them.

Run: `python3 prototype/seed-recipes/fetch.py && python3 prototype/seed-recipes/survey.py`
