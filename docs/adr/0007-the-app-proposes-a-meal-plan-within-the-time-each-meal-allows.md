# The app proposes a meal plan within the time each meal allows

Putting a week together by hand, one recipe at a time, is the slow part of planning. So the app can fill the meal slots of a meal plan itself. What matters to me is that I can say how much time I want to spend cooking, and that a day I do not want to cook on is fed by cooking more the day before.

A meal plan carries a time limit in minutes for each meal type: one for every breakfast, one for every lunch, one for every dinner. A single meal slot can have a limit of its own in place of it. I chose a limit for each meal over one for the whole day because a day's minutes do not say which meal gets them: a quick lunch and a long dinner are a different day than the other way round.

A proposal gives a slot only a recipe that is written for that meal type, is not in the meal plan yet and takes no longer than the slot's limit. A slot limited to no minutes is not cooked for: the latest cooking of the same meal before it is made bigger and feeds it, as far as its recipe keeps. The proposal fills only slots without a main recipe, and what I put in myself stays.

This settles a part of what I meant the proposal to be. The weights, the scores and the choice among several candidate plans wait until the app knows deals and prices.

## Considered Options

- **A random recipe for every slot.** It ignores the time there is, repeats recipes and never makes leftovers.
- **One limit for the whole day**, spent in the order of the meals. Built first and dropped: a lunch that used the day's 30 minutes left the dinner empty.
- **Several scored candidate plans to pick from**, with filters and weights. There is nothing to score by yet: the app knows no deals, prices or nutrition.

## Consequences

- A slot that is not cooked for is a different thing from a slot marked as not cooking. The second is not eaten at home at all and counts no servings; the first is eaten at home, from what was cooked before.
- A proposal is different every time, because it picks at random among the recipes that suit.
- The limit binds only the proposal. I can still put any recipe into any slot by hand.
- A meal plan saved by an earlier version of the app is dropped when this version first reads it. Household recipes are kept, as they are stored apart.

## Choices made for me while it was built

Claude made these without asking. I confirmed them on 17 December 2026.

- **The screen offers three limits**: up to 30 minutes, up to 60 minutes, and none at all with leftovers. The stored limit is a number of minutes, so other values need no change of the data.
- **A recipe that does not say how long it takes** is proposed only for a slot without a limit.
- **A side is not measured against the limit**, because it cooks beside its main recipe. A recipe that needs a side gets one of the sides it names, picked at random. As a leftover the side is eaten with its main recipe as long as the side itself keeps, and never without it.
- **A leftover feeds the same meal on the following days**: Tuesday's lunch feeds Wednesday's lunch, not Wednesday's dinner.
- **When the same meal is not cooked for on the days that follow, a recipe that keeps through all of them is preferred.** If there is none, the slots it cannot reach stay empty and are reported.
- **A slot that is not cooked for also eats what I cooked myself before it**, not only what was proposed. "Propose again" does not take that back.
- **A slot that holds only a side still gets a main recipe.**
- **A recipe is proposed once in a meal plan.** A side may repeat.
- **Soups are proposed like any other recipe** for the meal types they are written for.
- **A proposed cooking is marked as proposed**, and "propose again" replaces exactly those. A cooking I added myself is never replaced.
- **A slot that is not cooked for stays empty when nothing was cooked before it**, as on the first day of the meal plan.

Made after that, when the limit moved from the day to the meal. Each one waits for me to confirm or change it.

- **A slot's own limit can also say "no limit"**, so that one long Saturday dinner is possible in a week of quick ones.
- **The limit of a meal type is kept while the meal type is switched off**, and applies again when it comes back. The limits of single slots go with their slots.
