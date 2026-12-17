import {
	cookedFor,
	cookingsIn,
	coveredMealTypes,
	notCookingNote,
	sameSlot,
	servingsOf,
	type Cooking,
	type MealPlan,
	type MealSlot
} from '../plan/plan';
import { EXTRAS_HEADING, lineLabel, USUALLY_AT_HOME_HEADING } from '../shopping/labels';
import { openLines, type ShoppingList, type Tick } from '../shopping/list';
import type { ExtraItem } from '../state/storage';
import { wordedUnit } from '../text/czech';
import { dayDate, dayLabel } from '../text/dates';

const SHOPPING_TITLE = 'munch nákup';
const MEAL_PLAN_TITLE = 'munch jídelníček';

export type OutlineItem = {
	text: string;
	// The day the item belongs to, as YYYY-MM-DD.
	date: string | undefined;
	// More about the item in Markdown, for a place that can show it beside the item.
	note: string | undefined;
};

type OutlineSection = {
	heading: string;
	items: OutlineItem[];
};

/** What leaves the app: a titled list of items under headings, which is then written as text or sent somewhere as tasks. No section is empty. */
export type Outline = {
	title: string;
	sections: OutlineSection[];
};

/** What is still to buy, section by section, without what is ticked off. */
export function shoppingOutline(list: ShoppingList, ticks: Tick[], extras: ExtraItem[]): Outline {
	const sections: OutlineSection[] = [];
	for (const section of list.sections) {
		sections.push(plainSection(section.section, openLines(section.lines, ticks).map(lineLabel)));
	}
	sections.push(
		plainSection(USUALLY_AT_HOME_HEADING, openLines(list.usuallyAtHome, ticks).map(lineLabel))
	);
	const openExtras = extras.filter((extra) => !extra.ticked).map((extra) => extra.text);
	sections.push(plainSection(EXTRAS_HEADING, openExtras));
	return { title: SHOPPING_TITLE, sections: withoutEmpty(sections) };
}

// The full web address of the recipe with that title, or undefined when no such recipe exists.
export type RecipeAddress = (title: string) => string | undefined;

/** Each day's meals: what is cooked for how many servings, what is eaten as leftovers and where nobody cooks. A slot with nothing in it is left out. */
export function mealPlanOutline(plan: MealPlan, addressOf: RecipeAddress): Outline {
	const sections: OutlineSection[] = [];
	for (let day = 0; day < plan.days; day++) {
		const items: OutlineItem[] = [];
		for (const mealType of coveredMealTypes(plan)) {
			const item = slotItem(plan, { day, mealType }, addressOf);
			if (item !== undefined) {
				items.push(item);
			}
		}
		sections.push({ heading: dayLabel(plan.startDate, day), items });
	}
	return { title: MEAL_PLAN_TITLE, sections: withoutEmpty(sections) };
}

/** The outline as plain text to copy: each heading in capitals above its items, with an empty row between sections. */
export function outlineText(outline: Outline): string {
	const blocks = outline.sections.map((section) =>
		[section.heading.toUpperCase(), ...section.items.map((item) => `- ${item.text}`)].join('\n')
	);
	return blocks.join('\n\n');
}

function slotItem(plan: MealPlan, slot: MealSlot, addressOf: RecipeAddress): OutlineItem | undefined {
	const date = dayDate(plan.startDate, slot.day);
	const note = notCookingNote(plan, slot);
	if (note !== undefined) {
		const text = note === '' ? 'nevaříme' : `nevaříme – ${note}`;
		return { text: `${slot.mealType}: ${text}`, date, note: undefined };
	}
	const cookings = cookingsIn(plan, slot);
	if (cookings.length === 0) {
		return undefined;
	}
	const dishes = cookings.map((cooking) => dishLabel(plan, cooking, slot));
	const links: string[] = [];
	for (const cooking of cookings) {
		const address = addressOf(cooking.recipe);
		if (address !== undefined) {
			links.push(`[${cooking.recipe}](${address})`);
		}
	}
	return {
		text: `${slot.mealType}: ${dishes.join(', ')}`,
		date,
		note: links.length === 0 ? undefined : links.join('\n')
	};
}

/** "Kari (4 porce)" in the slot it is cooked for, "Kari (zbytek)" in a slot that eats what was cooked earlier. */
function dishLabel(plan: MealPlan, cooking: Cooking, slot: MealSlot): string {
	if (!sameSlot(cookedFor(cooking), slot)) {
		return `${cooking.recipe} (zbytek)`;
	}
	const servings = servingsOf(plan, cooking);
	return `${cooking.recipe} (${servings} ${wordedUnit('porce', servings)})`;
}

function plainSection(heading: string, texts: string[]): OutlineSection {
	return {
		heading,
		items: texts.map((text) => ({ text, date: undefined, note: undefined }))
	};
}

function withoutEmpty(sections: OutlineSection[]): OutlineSection[] {
	return sections.filter((section) => section.items.length > 0);
}
