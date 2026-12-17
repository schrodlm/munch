# The meal plan and the shopping list leave as text and as Todoist tasks

A meal plan lives in the one browser it was made in, so it has to get out of there to be of use in a shop or in the kitchen. I chose two ways out. The meal plan and the shopping list can each be copied as plain text, one line per item, and each can be sent to Todoist as tasks. I chose Todoist because it is where I already write my tasks and notes, so the list lands where I look anyway. I chose text as well because of everyone else: it goes into any notes app or message, and a visitor needs no account anywhere.

## Considered Options

- **A share link that carries the whole meal plan in its address.** The other device would get a live meal plan it can change and tick off. I left it for later: once opened, the two copies change apart and nothing merges them, and I do not yet know whether I want to change a meal plan on the phone at all.
- **Todoist's sign-in for apps**, where a visitor clicks "allow" and pastes nothing. It needs a secret that belongs to the app, and an app without a server has nowhere to keep one.

## Consequences

- Both ways out are one-way: nothing comes back from Todoist, and a change of the meal plan is exported again. Text that was pasted somewhere is replaced by hand. A send to Todoist finds the project of the same name it made before and, after asking, deletes it and makes a new one.
- A visitor pastes their personal Todoist token, and the browser sends the tasks straight to Todoist. The token stays in that browser's storage as it was pasted, under a key of its own, until the visitor has it forgotten. Every page served from the same host can read that storage.

## Choices made for me while it was built

Claude made these without asking. Each one waits for me to confirm or change it.

- **An export is one Todoist project, "munch nákup" or "munch jídelníček", holding plain tasks.** The shopping list's sections become the order of the tasks and not Todoist sections, because the free plan allows 20 sections in a whole account and the catalogue alone has 11. Rejected: adding the tasks to a project I pick, which needs a screen for picking.
- **A meal plan task is one meal slot with its day as the due date**, such as "oběd: Kari (4 porce), Rýže (4 porce)", and links to its recipes in the task's description. Rejected: one task per recipe.
- **The copied text of a meal plan carries no links.** A line with two recipes would need two addresses.
- **A recipe link does not carry the servings.** The task names them, and the recipe page opens at the recipe's own number.
- **The token is remembered in the browser** and not asked for at every send. Rejected: never storing it.
- **The old project is deleted in the same request that makes the new one.** If Todoist then refuses the new one, the old export is gone; it can be sent again.
- **Text goes to Todoist as it is.** Todoist shows a task's text as Markdown, so a hand-added item with `*` or `_` in it comes out formatted.
