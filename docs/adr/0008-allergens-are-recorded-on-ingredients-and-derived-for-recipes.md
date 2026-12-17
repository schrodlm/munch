# Allergens are recorded on ingredients and derived for recipes

A household with an allergy cannot use a meal plan that ignores it. So the ingredient catalogue says which allergens an ingredient contains, a household states once which ones it avoids, and the app works out for every recipe whether it has a conflict. A recipe with a conflict is marked where a household picks or reads recipes and is never proposed for a meal plan. It can still be put into a meal plan by hand.

The app is an aid here and nothing more. What an ingredient contains was written down from general knowledge, and what a product really contains differs between makers, which shows most with sausages, stocks and spice mixes. The screen where a household states its allergies says that the packaging decides.

## Considered Options

- **Allergens written in the header of each recipe.** Every recipe author would have to get them right, and a household recipe would have none. Derived from the ingredients, they follow from what the recipe already says.
- **Hiding a recipe with a conflict.** A household would not see why a recipe it knows is gone, and could not decide for itself, for instance to leave out an optional ingredient.

## Consequences

- An ingredient of a household recipe that the ingredient catalogue does not hold has unknown allergens. Such a recipe has a conflict as soon as the household avoids anything.
- What a household avoids is stored apart from the meal plan and survives a new one.
- Adding an ingredient to the catalogue now includes saying what it contains. Leaving the field out means "no allergens", so a forgotten field reads as safe.

## Choices made for me while it was built

Claude made these without asking. Each one waits for me to confirm or change it.

- **The list is the fourteen allergens of the European Union**, under their Czech names.
- **A recipe may contain everything any of its ingredient lines names**: every alternative, every optional ingredient and every recipe it links. What a cooking picked among alternatives does not change that. Rejected for now: following the picked alternative, which would give one recipe a conflict in one cooking and none in another.
- **A side is judged as a recipe of its own.** A recipe that needs a side is proposed with a side that has no conflict, or without one when all its sides have.
- **A cooking that has a conflict is not spread to later days as a leftover** by a proposal, also when I added it myself.
- **A stored allergen this version does not know is left out and the rest is kept**, so that a renamed allergen never clears the whole choice.
- **A conflict is shown as text beside the recipe**: in the list of recipes, on the recipe, in the select of a meal slot and on a cooking.
- **Oats count as gluten, and pasta as gluten and egg**, to stay on the careful side. Baking powder counts as gluten for the same reason.
- **Processed meat (ham, sausage, chorizo, bacon) and sambal carry no allergen**, because nothing is certain about them. This is the least safe part of the data.
