# munch

Planning a household's meals for up to a week at a time so that one big shop covers the plan, steered by what the household's shops have on sale.

## Language

**Household**:
The people who eat from one shared meal plan and shop from one shared shopping list.
_Avoid_: User, account, family

**Meal plan**:
The meals a household has chosen for one to seven days in a row from a chosen start date, for a chosen number of people.
_Avoid_: Week plan, menu, schedule

**Filter**:
A measure the household weights when the app proposes meal plans, such as deals, price or protein.
_Avoid_: Criterion, preference, goal

**Meal type**:
Breakfast, lunch or dinner. A meal plan covers only the meal types the household switched on for that plan.
_Avoid_: Course, category

**Meal slot**:
One meal type on one day of a meal plan. It holds one or more recipes, or is marked as not cooking.
_Avoid_: Cell, entry

**Cooking**:
One preparation of a recipe that feeds one or more meal slots, as with leftovers or meal prep.
_Avoid_: Batch, portioning

**Time limit**:
The most minutes a household wants to cook for one meal slot. A meal plan has one for each meal type, and a single meal slot can have its own in place of it. A slot limited to no minutes is not cooked for: it is still eaten at home, from what was cooked before. This differs from a meal slot marked as not cooking, which is not eaten at home at all.
_Avoid_: Budget

**Allergen**:
One of the fourteen substances that food sold in the European Union has to declare, such as gluten or milk. The ingredient catalogue says which ones an ingredient contains, and a recipe may contain those of all its ingredients, alternatives and optional ones included.
_Avoid_: Allergy (that is what a household has)

**Conflict**:
What speaks against a household cooking a recipe: an allergen the household avoids, or an ingredient the catalogue does not hold while the household avoids anything. A recipe with a conflict is marked and never proposed.
_Avoid_: Unsuitable recipe, warning

**Proposal**:
The recipes the app puts into the meal slots of a meal plan that have no main recipe. A cooking it adds is a proposed cooking, which a new proposal may replace; a cooking the household added is never replaced.
_Avoid_: Generated plan, suggestion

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
The merged ingredients, with total amounts, that a meal plan needs bought.
_Avoid_: Basket, cart, grocery list
