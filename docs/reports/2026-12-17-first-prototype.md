# The first prototype, built overnight

A report on the night of 16 to 17 December 2026. Matěj set the goal (a working prototype of stage 1 on the public site by morning), allowed the agent to decide what he would otherwise decide, and allowed it to merge its own pull requests once the checks passed. This report lists what changed, every choice made in his name, where each result was shown and what was left open. Each choice below is waiting to be confirmed or changed.

## What changed

- **The shopping list is computed from a meal plan** ([#29](https://github.com/schrodlm/munch/issues/29), pull request 35). A meal plan model and a computation with no screen.
- **Bare screens exist** ([#30](https://github.com/schrodlm/munch/issues/30), pull request 36): the meal plan at `/`, the recipes at `/recepty`, one recipe at `/recepty/<address>`, the shopping list at `/nakup`.
- **The prototype is public** at https://schrodlm.github.io/munch/. A visitor can plan up to seven days from the 24 trial recipes and get a shopping list. The plan and the state of the list survive a reload.
- The parser now refuses an amount of zero, and the build refuses two recipe titles that give the same web address.

## Choices made without Matěj

Each line gives the choice, the reason, and what was rejected.

### The shopping list

1. **A side is a separate cooking in the meal plan.** The sides a recipe names in its header are offered, never added by themselves. Reason: the rules say a meal slot holds one or more recipes, and the household picks which side. Rejected: adding the first named side automatically, as the prototype script did.
2. **What the household picks on a recipe does not reach into the recipes it links.** A linked recipe always uses its default ingredients and no optional ones. Reason: a choice keyed by an ingredient's name would otherwise switch an ingredient of the same name in another recipe by accident. Rejected: applying the choice wherever the name appears.
3. **A picked alternative is remembered by the name of the default ingredient, once per cooking.** It applies to every use of that ingredient in the recipe that offers the alternative. A later use written without alternatives, such as a reused `@&rýže{}`, stays on the default. Reason: simplest thing that covers the 24 recipes. Rejected: a choice per use, which needs an address for each use. This one is weak and worth a second look.
4. **Amounts are ordinary numbers, and rounding up ignores a difference below a billionth of a step.** Reason: 27 × (7 / 3) comes out as 63.00000000000001 and would otherwise buy a 64th piece. Rejected: exact fractions through the whole computation.
5. **"Bought by the piece" means the catalogue reads the ingredient in pieces and knows the weight of one.** The line then shows whole pieces and what they weigh. Rejected: a separate flag in the catalogue.
6. **A spice is an ingredient of the catalogue section `koření`.** It shows no amount. Rejected: a flag per ingredient.
7. **"Typicky doma" holds staples and ingredients no recipe in the plan gives an amount for.** An ingredient with an amount in one recipe and "to taste" in another stays in its section.
8. **Sections come in one fixed order**, written in the code, from fruit to "doma".
9. **A line names the recipes of the meal plan it comes from**, not the linked recipes in between.
10. **A recipe the plan names that does not exist is listed on the shopping list** instead of stopping the computation.
11. **The parser refuses an amount of zero.** Reason: it came out as "-0" on the list, and "to taste" is written with empty braces.

### The meal plan

12. **The plan is a list of cookings.** A cooking names its recipe, the slot it is cooked for, the later slots that eat the rest, the picked alternatives and the optional ingredients switched on. Rejected: a grid of slots that each hold recipes, where leftovers would need a pointer back.
13. **Only a single slot can be marked as not cooking.** The rules also allow a whole day; a day is marked slot by slot for now. This falls short of the rule.
14. **Marking a slot as not cooking removes what was cooked for it, after a question.** Rejected: hiding the cooking while its leftovers still counted, which is what the first version did.
15. **Leftovers are offered for the days the recipe says it keeps, or three days.** The rules call for a personal setting with a default of three; there is no setting yet.
16. **Fewer days or meal types remove the cookings that fall out, after a question.**
17. **A slot's own number of people stays even when the plan's number passes through it.**

### What the browser keeps

18. **Everything is one entry in the browser's storage**, named `munch`, written as JSON with a version number. What does not pass a full check of its shape is dropped and a new plan starts. Rejected: several entries, and repairing damaged data.
19. **A tick remembers the amount the line had.** The line reopens when the plan needs more. Rejected: a tick by name alone, which left "cibule 1 ks" ticked when the plan grew to 4.
20. **A new plan starts today, for three days of lunches and dinners for two, and clears the ticks and the hand-added items.**
21. **The storage is read only after the page runs in the browser.** Until then the plan and the list show "Načítám…". Reason: the pages are built ahead, when no browser storage exists.
22. **Two open tabs do not know about each other.** The one that saves last wins.

### The screens

23. **A recipe's web address is made from its title**: lower case, no accents, hyphens. Two titles that come out the same stop the build.
24. **Every page is a folder with an `index.html`**, so an address without the final slash is redirected by the host.
25. **The servings picked while reading a recipe are not stored** and do not change the meal plan.
26. **The ingredient list of a recipe uses the catalogue name**, so it reads "600 ml voda". Steps use the inflected form the recipe gives.
27. **Library files are imported with their `.ts` ending** (`#lib/plan/plan.ts`). Reason: this SvelteKit version resolves them through the `imports` field of `package.json`, which matches paths exactly.

### The process

28. **The agent wrote the pull request texts and merged pull requests 35 and 36 itself**, as allowed for this night. The Architect style changed during the night to say Matěj writes the text of a pull request for a piece he owns; the evening's instruction was followed.
29. **The Architect loop was not run.** No prediction was asked for and no "what happens if" cases were put, as there was nobody to answer.

## Where each result was shown

- **Tests:** 255 pass, with the type check, at every commit of the two pull requests (the commit hook ran them).
- **Compared with the prototype:** the shopping list for all 20 trial dishes for two people has the same 76 lines as the prototype script's list, apart from the rounding. Run once by hand, not kept as a test.
- **Run in a browser, local build:** a script drove Chromium through a three-day plan with a side, leftovers, a slot not cooked for, a recipe added from its page, ticking, a hand-added item and a reload, at 1280 and 390 pixels wide. No console errors, no sideways scrolling.
- **Run in a browser, public site:** the same script passed against https://schrodlm.github.io/munch/ after the deploy.
- **Reviewed:** two independent reviews per pull request, one for correctness and one for simplification. Their findings were fixed or are listed below.
- **Argued only:** behaviour on a real phone, and speed with hundreds of recipes.

## Left open

From the rules of stage 1, not built:

- marking a whole day as not cooking (choice 13);
- the personal setting for how long one cooking is spread (choice 15);
- export and import of a meal plan, a share link, and a readable printout of the plan; only the shopping list prints;
- a household's own recipes: adding, copying and editing, hiding a seed recipe.

Known weaknesses the reviews found and that were left:

- a picked alternative cannot differ between two uses of one ingredient (choice 3);
- a hand-added item that is ticked stays in place instead of moving to the bottom;
- a visitor who opens the site and plans nothing gets that day as the start date on the next visit;
- the servings field on a recipe accepts any number, also above its stated maximum;
- a problem found by the check of a recipe against the catalogue carries the line of the step, not of the ingredient;
- the comparison with the prototype's list is not a kept test.

Not touched this night: the review of the 20 recipes by a cook ([#23](https://github.com/schrodlm/munch/issues/23)), the check of how long they keep ([#24](https://github.com/schrodlm/munch/issues/24)), preparation that starts the day before ([#25](https://github.com/schrodlm/munch/issues/25)), a README and a licence file.
