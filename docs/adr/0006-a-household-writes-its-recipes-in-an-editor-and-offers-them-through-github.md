# A household writes its recipes in an editor and offers them through GitHub

The app ships with a small set of seed recipes, and a household cooks its own dishes. So a household can write its recipes in the app, in the same text format the seed recipes use, and plan and shop with them at once. A recipe it wrote stays in its browser, and it can offer the recipe to everybody: a button opens GitHub with a new recipe file already filled in, on the branch `recipes`, and confirming there makes a pull request. I merge that branch into the app from time to time.

I chose the filled-in GitHub page because the site is static and this is the simplest way that needs no server. Whether an offered recipe is sound is checked by the same tests that read every seed recipe, run on the pull request. I chose the CodeMirror editor because I want a recipe checked while it is being written, and I want the editor to look good and be pleasant to work with.

## Considered Options

- **The site calls GitHub itself.** It would need a token, and a token placed in a public site can be read and misused by anybody.
- **A small service that holds the token and opens the pull request.** A person without a GitHub account could contribute, but it is a server, which the app does not have (0001), and it would need protection against spam.
- **A plain text field with a list of problems under it.** No new dependency, but a problem is not shown where it is, and nothing suggests the names of ingredients, which is where most mistakes are made.
- **A form with fields for the title, the ingredients and the steps.** Nobody would see the format, but it is several times the work and a screen that waits for its design. It can come later on top of the same stored text.

## Consequences

- A person who offers a recipe needs a GitHub account. GitHub does not document the address that fills in a new file; if it stops working, the documented fallback is an issue filled in the same way.
- An offered recipe is published under CC BY-SA 4.0, the licence of the seed recipes. The editor says so and adds the licence to the header of the offered text.
- A household recipe lives in one browser. Another device does not have it until it is merged into the seed recipes.
- The editor loads only on its own page, which is about 130 kB heavier than the others when compressed.

## Choices made for me while it was built

Claude made these without asking. Each one waits for me to confirm or change it.

- **A household recipe is kept as its text**, under a key of its own in the browser's storage, and read with the same parser every time the app starts. Rejected: storing the parsed recipe, which would go stale when the parser changes.
- **A text with problems can still be saved**, so that unfinished work is not lost. It is listed as unfinished and cannot be planned until the problems are gone.
- **An ingredient the catalogue lacks is accepted with a warning.** It goes to the shopping list under "ostatní", its amount can only be written in g, ml or ks, and it is added up in the one its first recipe uses. A recipe that writes it in another unit has a problem. In a recipe offered to everybody the ingredient has to be added to the catalogue by whoever merges it.
- **A title must differ from every other recipe's**, seed recipes included, because recipes are linked and planned by title (0004). A copy of a seed recipe starts with "(naše)" after its title.
- **Renaming a household recipe renames it in the meal plan**, as long as the recipe has no problem before and after the change. Deleting one leaves the meal plan saying that the recipe no longer exists.
- **A recipe that links to a household recipe with a problem has a problem too**, so the shopping list never leaves out a part of a dish without saying so.
- **The recipes are written to the browser's storage only when one of them changes.** Two open tabs that both change recipes can still overwrite each other; the later save wins.
- **A household recipe is shown at one address for all of them**, `/recepty/nas/?recept=3`, because the pages of the site are built ahead and a household's recipes are not known then.
- **The editor suggests ingredients and recipes after `@`**, compared without accents, and marks ingredients and timers in the text. A problem is underlined from where it was found to the end of its line.
- **Problems are shown in English**, as the parser reports them to the build. Translating them is not done.
- **An offered recipe whose text is too long for an address** is copied to the clipboard and pasted into the opened GitHub page by hand.
