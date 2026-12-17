import { conflictsIn, type Conflict } from '../allergens/allergens';
import { ALLERGENS, type Allergen } from '../catalogue/catalogue';
import { buildLibrary, type Library, type SavedRecipe } from '../household/library';
import { nextId } from '../id';
import { emptyPlan, renameRecipe } from '../plan/edit';
import type { MealPlan } from '../plan/plan';
import { seed } from '../seed/seed';
import type { ShoppingLine, Tick } from '../shopping/list';
import { today } from '../text/dates';
import {
	readAvoidedAllergens,
	readSaved,
	readSavedRecipes,
	writeAvoidedAllergens,
	writeSaved,
	writeSavedRecipes,
	type ExtraItem
} from './storage';

const STORAGE_KEY = 'munch';
// Kept apart from the rest, so that a change of the saved shape of the plan does not lose a household its recipes.
const RECIPES_KEY = 'munch-recipes';
// Kept apart from the rest, so that a change of the saved shape does not make a visitor paste their token again.
const TODOIST_TOKEN_KEY = 'munch-todoist-token';
// Kept apart from the rest: what a household must not eat outlives every meal plan.
const ALLERGENS_KEY = 'munch-allergens';
// Shown by nobody: pages wait for `loaded` before they show anything that depends on the plan.
const NOT_LOADED_DATE = '1970-01-01';

/** What the household made on this device: its meal plan, the state of its shopping list and its own recipes. It lives in the browser's storage. */
class AppState {
	plan: MealPlan = $state(emptyPlan(NOT_LOADED_DATE));
	ticks: Tick[] = $state([]);
	extras: ExtraItem[] = $state([]);
	todoistToken = $state('');
	savedRecipes: SavedRecipe[] = $state([]);
	// Every recipe and ingredient the household can use: the seed data and what it added itself.
	readonly library: Library = $derived(buildLibrary(seed, this.savedRecipes));
	avoidedAllergens: Allergen[] = $state([]);
	// Every recipe the household should not cook as it stands, by title, with what speaks against it.
	readonly conflicts: Map<string, Conflict> = $derived(
		conflictsIn(this.library.recipes, seed.catalogue, this.avoidedAllergens)
	);
	// False while the page is built and until the browser's storage has been read.
	loaded = $state(false);

	load(): void {
		let stored: string | null = null;
		let storedRecipes: string | null = null;
		let storedAllergens: string | null = null;
		try {
			storedAllergens = localStorage.getItem(ALLERGENS_KEY);
			stored = localStorage.getItem(STORAGE_KEY);
			storedRecipes = localStorage.getItem(RECIPES_KEY);
			this.todoistToken = localStorage.getItem(TODOIST_TOKEN_KEY) ?? '';
		} catch {
			// A browser may refuse access to its storage; the site then works without remembering anything.
		}
		this.savedRecipes = readSavedRecipes(storedRecipes);
		this.avoidedAllergens = readAvoidedAllergens(storedAllergens);
		const saved = readSaved(stored);
		if (saved === undefined) {
			this.startNewPlan();
		} else {
			this.plan = saved.plan;
			this.ticks = saved.ticks;
			this.extras = saved.extras;
		}
		this.loaded = true;
	}

	save(): void {
		// Building the text reads every field, which is what makes an effect that calls save run again on any change.
		const text = writeSaved({ plan: this.plan, ticks: this.ticks, extras: this.extras });
		if (!this.loaded) {
			return;
		}
		try {
			localStorage.setItem(STORAGE_KEY, text);
		} catch {
			// Storage refused or full: what is on screen stays usable until the page is closed.
		}
	}

	startNewPlan(): void {
		this.plan = emptyPlan(today());
		this.ticks = [];
		this.extras = [];
	}

	setTicked(line: ShoppingLine, ticked: boolean): void {
		const others = this.ticks.filter((tick) => tick.name !== line.ingredient.name);
		this.ticks = ticked ? [...others, { name: line.ingredient.name, amount: line.amount }] : others;
	}

	addExtra(text: string): void {
		this.extras.push({ id: nextId(this.extras), text, ticked: false });
	}

	/** Remembers the token on this device, or forgets it when given an empty one. */
	setTodoistToken(token: string): void {
		this.todoistToken = token;
		try {
			if (token === '') {
				localStorage.removeItem(TODOIST_TOKEN_KEY);
			} else {
				localStorage.setItem(TODOIST_TOKEN_KEY, token);
			}
		} catch {
			// Storage refused: the token works until the page is closed.
		}
	}

	/** Keeps the text as a new household recipe, or as the new text of the one with that id. Gives the recipe's id. */
	saveRecipe(id: string | undefined, text: string): string {
		if (id === undefined) {
			const newId = nextId(this.savedRecipes);
			this.savedRecipes.push({ id: newId, text });
			this.storeRecipes();
			return newId;
		}
		const before = this.plannedTitleOf(id);
		this.savedRecipes = this.savedRecipes.map((each) => (each.id === id ? { id, text } : each));
		const after = this.plannedTitleOf(id);
		// The meal plan names its recipes by title, so a renamed recipe is renamed there too.
		if (before !== undefined && after !== undefined && before !== after) {
			renameRecipe(this.plan, before, after);
		}
		this.storeRecipes();
		return id;
	}

	setAllergenAvoided(allergen: Allergen, avoided: boolean): void {
		this.avoidedAllergens = ALLERGENS.filter((each) =>
			each === allergen ? avoided : this.avoidedAllergens.includes(each)
		);
		try {
			localStorage.setItem(ALLERGENS_KEY, writeAvoidedAllergens(this.avoidedAllergens));
		} catch {
			// Storage refused or full: the choice holds until the page is closed.
		}
	}

	removeRecipe(id: string): void {
		this.savedRecipes = this.savedRecipes.filter((each) => each.id !== id);
		this.storeRecipes();
	}

	// Written only when a recipe changes, and not with every change of the plan: a second tab that knows
	// an older set of recipes would otherwise write it back over a recipe saved since.
	private storeRecipes(): void {
		try {
			localStorage.setItem(RECIPES_KEY, writeSavedRecipes(this.savedRecipes));
		} catch {
			// Storage refused or full: the recipe stays usable until the page is closed.
		}
	}

	/** The title the household recipe can be planned under, or undefined while a problem stops that. */
	private plannedTitleOf(id: string): string | undefined {
		return this.library.household.find((each) => each.id === id)?.recipe?.title;
	}

	removeExtra(id: string): void {
		this.extras = this.extras.filter((extra) => extra.id !== id);
	}
}

export const app = new AppState();
