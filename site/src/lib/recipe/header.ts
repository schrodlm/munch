import { isMap, isScalar, LineCounter, parseDocument } from 'yaml';
import type { Problem } from '../problem';
import { linkedRecipeName } from './link';
import { MEAL_TYPES, ROLES, type RecipeHeader } from './recipe';

type Field = {
	value: unknown;
	line: number;
};

/** The fields of a recipe's header, each read with the check its type needs. */
class HeaderFields {
	private readonly fields: Map<string, Field>;
	private readonly headerLine: number;
	private readonly problems: Problem[];

	constructor(fields: Map<string, Field>, headerLine: number, problems: Problem[]) {
		this.fields = fields;
		this.headerLine = headerLine;
		this.problems = problems;
	}

	/** Reports a problem on the line of the field, or on the first line of the header when the field is missing. */
	report(key: string, message: string): void {
		const field = this.fields.get(key);
		const line = field === undefined ? this.headerLine : field.line;
		this.problems.push({ line, column: 1, message });
	}

	requiredText(key: string): string | undefined {
		if (!this.fields.has(key)) {
			this.report(key, `the header needs '${key}'`);
			return undefined;
		}
		return this.text(key);
	}

	text(key: string): string | undefined {
		const field = this.fields.get(key);
		if (field === undefined) {
			return undefined;
		}
		if (typeof field.value !== 'string' || field.value.trim() === '') {
			this.report(key, `'${key}' must be text`);
			return undefined;
		}
		return field.value.trim();
	}

	requiredOneOf<Choice extends string>(key: string, choices: readonly Choice[]): Choice | undefined {
		const written = this.requiredText(key);
		if (written === undefined) {
			return undefined;
		}
		// find gives back the matching element with the type Choice, which the written text does not have.
		const choice = choices.find((candidate) => candidate === written);
		if (choice === undefined) {
			this.report(key, `'${key}' must be one of: ${choices.join(', ')}`);
		}
		return choice;
	}

	listOf<Choice extends string>(key: string, choices: readonly Choice[]): Choice[] {
		const chosen: Choice[] = [];
		for (const item of this.list(key)) {
			const choice = choices.find((candidate) => candidate === item);
			if (choice === undefined) {
				this.report(key, `'${key}' may hold only: ${choices.join(', ')}`);
			} else {
				chosen.push(choice);
			}
		}
		return chosen;
	}

	recipeLinks(key: string): string[] {
		const names: string[] = [];
		for (const item of this.list(key)) {
			const name = typeof item === 'string' ? linkedRecipeName(item) : undefined;
			if (name === undefined) {
				this.report(key, `every entry of '${key}' must be written as "[[recipe name]]"`);
			} else {
				names.push(name);
			}
		}
		return names;
	}

	requiredPositiveNumber(key: string): number | undefined {
		if (!this.fields.has(key)) {
			this.report(key, `the header needs '${key}'`);
			return undefined;
		}
		return this.positiveNumber(key);
	}

	positiveNumber(key: string): number | undefined {
		const field = this.fields.get(key);
		if (field === undefined) {
			return undefined;
		}
		if (typeof field.value !== 'number' || !Number.isFinite(field.value) || field.value <= 0) {
			this.report(key, `'${key}' must be a number above zero`);
			return undefined;
		}
		return field.value;
	}

	flag(key: string): boolean {
		const field = this.fields.get(key);
		if (field === undefined) {
			return false;
		}
		if (typeof field.value !== 'boolean') {
			this.report(key, `'${key}' must be true or false`);
			return false;
		}
		return field.value;
	}

	/** Reads '45 min', '2 h' or '2 h 40 min' as minutes. */
	minutes(key: string): number | undefined {
		const written = this.text(key);
		if (written === undefined) {
			return undefined;
		}
		const parts = written.match(/^(?:(\d+)\s*h)?\s*(?:(\d+)\s*min)?$/);
		if (parts === null) {
			this.report(key, `'${key}' must look like '45 min' or '2 h 40 min'`);
			return undefined;
		}
		const hours = parts[1] === undefined ? 0 : Number(parts[1]);
		const minutes = parts[2] === undefined ? 0 : Number(parts[2]);
		return hours * 60 + minutes;
	}

	/** Reads '1 den', '3 dny' or '5 dní' as a number of days. */
	days(key: string): number | undefined {
		const written = this.text(key);
		if (written === undefined) {
			return undefined;
		}
		const parts = written.match(/^(\d+)\s*(den|dny|dní)$/);
		if (parts === null) {
			this.report(key, `'${key}' must look like '1 den' or '3 dny'`);
			return undefined;
		}
		return Number(parts[1]);
	}

	private list(key: string): unknown[] {
		const field = this.fields.get(key);
		if (field === undefined) {
			return [];
		}
		if (!Array.isArray(field.value)) {
			this.report(key, `'${key}' must be a list, such as [a, b]`);
			return [];
		}
		return field.value;
	}
}

/** Reads the YAML header of a recipe. Fields it does not know are left alone, as standard Cooklang files carry their own. */
export function parseHeader(
	text: string,
	firstLine: number,
	problems: Problem[]
): RecipeHeader | undefined {
	const lineCounter = new LineCounter();
	const document = parseDocument(text, { lineCounter });
	if (document.errors.length > 0) {
		for (const error of document.errors) {
			const start = lineCounter.linePos(error.pos[0]);
			// The library ends its message with a position counted inside the header, not inside the file.
			const message = error.message.split(' at line ')[0];
			problems.push({ line: firstLine + start.line - 1, column: start.col, message });
		}
		return undefined;
	}

	const fields = new Map<string, Field>();
	if (isMap(document.contents)) {
		let values: Record<string, unknown>;
		try {
			values = document.toJS();
		} catch (error) {
			// The library reports a reference to a missing anchor only when the values are asked for.
			problems.push({ line: firstLine, column: 1, message: String(error) });
			return undefined;
		}
		for (const pair of document.contents.items) {
			if (isScalar(pair.key) && typeof pair.key.value === 'string' && pair.key.range) {
				fields.set(pair.key.value, {
					value: values[pair.key.value],
					line: firstLine + lineCounter.linePos(pair.key.range[0]).line - 1
				});
			}
		}
	}

	// Every field is read before the required ones are checked, so that one run reports all problems.
	const header = new HeaderFields(fields, firstLine, problems);
	const title = header.requiredText('title');
	const role = header.requiredOneOf('role', ROLES);
	const mealTypes = header.listOf('meal types', MEAL_TYPES);
	const servings = header.requiredPositiveNumber('servings');
	const timeMinutes = header.minutes('time');
	const activeTimeMinutes = header.minutes('active time');
	const sides = header.recipeLinks('sides');
	const needsSide = header.flag('needs side');
	const keepsForDays = header.days('keeps for');
	const storage = header.text('storage');
	const cuisine = header.text('cuisine');
	const note = header.text('note');
	const source = header.text('source');
	const sourceRevision = header.positiveNumber('source revision');
	const licence = header.text('licence');
	if (needsSide && sides.length === 0) {
		header.report('needs side', `the recipe needs a side but lists none in 'sides'`);
	}

	if (title === undefined || role === undefined || servings === undefined) {
		return undefined;
	}
	return {
		title,
		role,
		mealTypes,
		servings,
		timeMinutes,
		activeTimeMinutes,
		sides,
		needsSide,
		keepsForDays,
		storage,
		cuisine,
		note,
		source,
		sourceRevision,
		licence
	};
}
