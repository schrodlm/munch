import { isMap, isNode, isScalar, LineCounter, parseDocument } from 'yaml';
import type { Problem } from '../problem';
import { isRecord } from '../record';
import { reportYamlErrors } from '../yaml-problems';

const MEASURES = ['g', 'ml', 'ks'] as const;
export type Measure = (typeof MEASURES)[number];

// The fourteen allergens that food sold in the European Union has to declare.
export const ALLERGENS = [
	'lepek',
	'korýši',
	'vejce',
	'ryby',
	'arašídy',
	'sója',
	'mléko',
	'skořápkové plody',
	'celer',
	'hořčice',
	'sezam',
	'oxid siřičitý',
	'vlčí bob',
	'měkkýši'
] as const;
export type Allergen = (typeof ALLERGENS)[number];

export type Ingredient = {
	name: string;
	section: string;
	// What the ingredient is bought and added up in.
	measure: Measure;
	// The unit a cook reads the ingredient in.
	unit: string;
	// How much of the measure one of each unit is: { ks: 150 } says one piece weighs 150 g.
	per: Map<string, number>;
	staple: boolean;
	allergens: Allergen[];
};

type IngredientResult = { ok: true; ingredient: Ingredient } | { ok: false; message: string };

const KNOWN_FIELDS = ['measure', 'unit', 'per', 'staple', 'allergens'];

export function measureNamed(unit: unknown): Measure | undefined {
	// find gives back the matching element with the type Measure, which the given value does not have.
	return MEASURES.find((candidate) => candidate === unit);
}

export function allergenNamed(name: unknown): Allergen | undefined {
	return ALLERGENS.find((candidate) => candidate === name);
}

export function convertsToMeasure(ingredient: Ingredient, unit: string): boolean {
	return unit === ingredient.measure || ingredient.per.has(unit);
}

/** Turns an amount written in `unit` into the ingredient's measure, or gives undefined when the catalogue has no conversion. */
export function toMeasure(ingredient: Ingredient, quantity: number, unit: string): number | undefined {
	if (unit === ingredient.measure) {
		return quantity;
	}
	const perUnit = ingredient.per.get(unit);
	return perUnit === undefined ? undefined : quantity * perUnit;
}

/** Reads one file of the catalogue, which holds the ingredients of one shop section. */
export function parseCatalogueSection(
	text: string,
	section: string,
	problems: Problem[]
): Ingredient[] {
	const lineCounter = new LineCounter();
	// Recipes are read in the same form, so that a name saved as "u" plus a separate ring still matches "ů".
	const document = parseDocument(text.normalize('NFC'), { lineCounter });
	if (document.errors.length > 0) {
		reportYamlErrors(document.errors, lineCounter, 1, problems);
		return [];
	}
	if (document.contents === null) {
		return [];
	}
	if (!isMap(document.contents)) {
		problems.push({ line: 1, column: 1, message: 'a catalogue file is a list of "name: {fields}"' });
		return [];
	}

	const ingredients: Ingredient[] = [];
	for (const pair of document.contents.items) {
		const line =
			isNode(pair.key) && pair.key.range ? lineCounter.linePos(pair.key.range[0]).line : 1;
		const name =
			isScalar(pair.key) && typeof pair.key.value === 'string' ? pair.key.value.trim() : '';
		if (name === '') {
			problems.push({ line, column: 1, message: 'an ingredient needs a name written as text' });
			continue;
		}

		let fields: unknown;
		try {
			fields = isNode(pair.value) ? pair.value.toJS(document) : undefined;
		} catch (error) {
			// The library reports a reference to a missing anchor only when the values are asked for.
			problems.push({ line, column: 1, message: `'${name}': ${String(error)}` });
			continue;
		}

		const result = readIngredient(name, section, fields);
		if (result.ok) {
			ingredients.push(result.ingredient);
		} else {
			problems.push({ line, column: 1, message: `'${name}': ${result.message}` });
		}
	}
	return ingredients;
}

function invalid(message: string): IngredientResult {
	return { ok: false, message };
}

function readIngredient(name: string, section: string, fields: unknown): IngredientResult {
	if (!isRecord(fields)) {
		return invalid('must be written as {measure: ..., unit: ...}');
	}
	for (const field of Object.keys(fields)) {
		if (!KNOWN_FIELDS.includes(field)) {
			return invalid(`has the unknown field '${field}'; known fields are ${KNOWN_FIELDS.join(', ')}`);
		}
	}

	const measure = measureNamed(fields.measure);
	if (measure === undefined) {
		return invalid(`'measure' must be one of: ${MEASURES.join(', ')}`);
	}
	if (typeof fields.unit !== 'string' || fields.unit.trim() === '') {
		return invalid(`'unit' must be text`);
	}
	const unit = fields.unit.trim();
	const staple = fields.staple === undefined ? false : fields.staple;
	if (typeof staple !== 'boolean') {
		return invalid(`'staple' must be true or false`);
	}

	const allergens: Allergen[] = [];
	const writtenAllergens = fields.allergens === undefined ? [] : fields.allergens;
	if (!Array.isArray(writtenAllergens)) {
		return invalid(`'allergens' must be a list`);
	}
	for (const written of writtenAllergens) {
		const allergen = allergenNamed(written);
		if (allergen === undefined) {
			return invalid(`'allergens' names '${String(written)}'; known are ${ALLERGENS.join(', ')}`);
		}
		allergens.push(allergen);
	}

	const per = new Map<string, number>();
	const writtenPer = fields.per === undefined ? {} : fields.per;
	if (!isRecord(writtenPer)) {
		return invalid(`'per' must be written as {unit: amount}`);
	}
	for (const [perUnit, amount] of Object.entries(writtenPer)) {
		if (perUnit === measure) {
			return invalid(`'per' may not say how much one ${measure} is, as it is the measure itself`);
		}
		if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
			return invalid(`'per' gives '${perUnit}' an amount that is not a number above zero`);
		}
		per.set(perUnit, amount);
	}

	const ingredient: Ingredient = { name, section, measure, unit, per, staple, allergens };
	if (!convertsToMeasure(ingredient, unit)) {
		return invalid(`'per' must say how much one '${unit}' is in ${measure}`);
	}
	return { ok: true, ingredient };
}
