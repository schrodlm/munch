# Recipes link to each other by title

A link such as `[[Rýže]]`, in a step or among the sides, points at the recipe whose title is "Rýže", not at a file named `Rýže.cook`. I chose the title because a recipe a household adds itself lives only in the browser and has no file, while every recipe has a title.

## Considered Options

- **Link by file name, as Obsidian does.** Renaming a recipe's title would then break nothing, but a household's own recipe would need some other identifier to be linked by.

## Consequences

- Renaming a recipe breaks every link and side that names it. The check over the seed data reports each of them, so the rename is finished by fixing what it lists.
- Two recipes may not share a title.
