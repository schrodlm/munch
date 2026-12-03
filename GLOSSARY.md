# Foodplanner

Planning a household's meals a week at a time so that one big shop covers the week, steered by what the household's shops have on sale.

## Language

**Household**:
The people who eat from one shared week plan and shop from one shared shopping list.
_Avoid_: User, account, family

**Week plan**:
The meals a household has chosen for one calendar week, for a chosen number of people.
_Avoid_: Meal plan, menu, schedule

**Filter**:
A measure the household weights when the app proposes week plans, such as deals, price or protein.
_Avoid_: Criterion, preference, goal

**Meal type**:
Breakfast, lunch or dinner. A week plan covers only the meal types the household switched on for that week.
_Avoid_: Course, category

**Meal slot**:
One meal type on one day of a week plan, holding at most one recipe.
_Avoid_: Cell, entry

**Recipe**:
A dish with its ingredients, amounts, servings and steps. A recipe is either seeded or added by the household.
_Avoid_: Meal, dish, food

**Seed recipe**:
A recipe that ships with the app as part of its starting database.
_Avoid_: Default recipe, built-in recipe

**Household recipe**:
A recipe the household added or made by copying a seed recipe. It belongs to that household only and is not part of the public recipe set.
_Avoid_: Custom recipe, user recipe, own recipe

**Ingredient**:
A kind of food a recipe calls for, independent of brand, pack size or shop, as specific as a line on a paper shopping list.
_Avoid_: Item, product, grocery

**Ingredient catalogue**:
The single flat list of all ingredients that every recipe points at.
_Avoid_: Ingredient database, food list

**Ingredient line**:
One ingredient in one recipe, with its amount, unit and note.
_Avoid_: Recipe item, ingredient entry

**Alternative**:
Another ingredient an ingredient line accepts in place of its default one.
_Avoid_: Substitute, swap, replacement

**Shopping measure**:
The one measure an ingredient is bought and added up in: grams, millilitres or pieces.
_Avoid_: Base unit, canonical unit

**Staple**:
An ingredient the household usually has at home, such as salt or oil.
_Avoid_: Pantry item, basic

**Shop**:
A supermarket chain the household is willing to buy from, such as Lidl, Penny or Rohlik.
_Avoid_: Store, market, retailer

**Product**:
A concrete thing a shop sells, with a brand and pack size. Many products can satisfy one ingredient.
_Avoid_: Item, article

**Deal**:
A shop's time-limited reduced price on a product.
_Avoid_: Action, akce, discount, offer, sale

**Shopping list**:
The merged ingredients, with total amounts, that a week plan needs bought.
_Avoid_: Basket, cart, grocery list
