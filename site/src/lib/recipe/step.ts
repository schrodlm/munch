import { Cursor, type Position } from './cursor';
import type { Problem } from '../problem';
import { linkedRecipeName } from './link';
import type {
	Amount,
	IngredientOption,
	IngredientPiece,
	Piece,
	TimerPiece
} from './recipe';

const RECIPE_UNIT = 'porce';
// A name or an amount never holds these, so meeting one means that its closing bracket is missing.
const NEVER_INSIDE = '@#~{\n';

type MarkedOption = {
	option: IngredientOption;
	optional: boolean;
	reused: boolean;
	amountPosition: Position;
};

type Braces = {
	text: string;
	position: Position;
};

/** Reads one step of a recipe. A construct that cannot be read is reported and kept as text. */
export function parseStep(text: string, firstLine: number, problems: Problem[]): Piece[] {
	const cursor = new Cursor(text, firstLine);
	const pieces: Piece[] = [];

	while (!cursor.atEnd()) {
		const start = cursor.mark();
		// Inside a word or a web address '@', '#' and '--' are ordinary text.
		const insideWord = cursor.followsWord();
		if (!insideWord && cursor.skip('--')) {
			cursor.readUntil('\n');
		} else if (!insideWord && cursor.startsWith('@')) {
			const ingredient = readIngredient(cursor, problems);
			if (ingredient === undefined) {
				appendText(pieces, cursor.textSince(start));
			} else {
				pieces.push(ingredient);
			}
		} else if (cursor.startsWith('~')) {
			const timer = readTimer(cursor, problems);
			if (timer === undefined) {
				appendText(pieces, cursor.textSince(start));
			} else {
				pieces.push(timer);
			}
		} else if (!insideWord && cursor.startsWith('#')) {
			const cookware = readCookware(cursor, problems);
			appendText(pieces, cookware === undefined ? cursor.textSince(start) : cookware);
		} else {
			appendText(pieces, cursor.readCharacter());
		}
	}
	return pieces;
}

function appendText(pieces: Piece[], text: string): void {
	const value = text.replaceAll('\n', ' ');
	const last = pieces.at(-1);
	if (last !== undefined && last.kind === 'text') {
		last.value += value;
	} else if (value !== '') {
		pieces.push({ kind: 'text', value });
	}
}

function bracesFollow(cursor: Cursor): boolean {
	return cursor.firstAhead(NEVER_INSIDE) === '{';
}

/** Reads '{...}' and returns what stands inside. `closes` names the thing in the problem's message. */
function readBraces(cursor: Cursor, closes: string, problems: Problem[]): Braces | undefined {
	cursor.skip('{');
	const position = cursor.position();
	const text = cursor.readUntil('}' + NEVER_INSIDE);
	if (!cursor.skip('}')) {
		problems.push({ ...cursor.position(), message: `expected '}' to close ${closes}` });
		return undefined;
	}
	return { text, position };
}

function readIngredient(cursor: Cursor, problems: Problem[]): IngredientPiece | undefined {
	const first = readOption(cursor, problems);
	if (first === undefined) {
		return undefined;
	}
	const options = [first.option];
	const amountPositions = [first.amountPosition];

	while (cursor.startsWith('/@')) {
		cursor.skip('/');
		const position = cursor.position();
		const alternative = readOption(cursor, problems);
		if (alternative === undefined) {
			return undefined;
		}
		if (alternative.optional || alternative.reused) {
			problems.push({
				...position,
				message: `'?' and '&' belong before the first ingredient, not before the alternative '${alternative.option.name}'`
			});
		}
		// An alternative written with empty braces takes the amount of the first ingredient.
		options.push({
			...alternative.option,
			amount: alternative.option.amount ?? first.option.amount
		});
		amountPositions.push(alternative.amountPosition);
	}

	options.forEach((option, index) => {
		if (option.target === 'recipe' && option.amount?.unit !== RECIPE_UNIT) {
			problems.push({
				...amountPositions[index],
				message: `the linked recipe '${option.name}' needs an amount in '${RECIPE_UNIT}'`
			});
		}
	});
	return { kind: 'ingredient', options, optional: first.optional, reused: first.reused };
}

function readOption(cursor: Cursor, problems: Problem[]): MarkedOption | undefined {
	const start = cursor.position();
	cursor.skip('@');
	let optional = false;
	let reused = false;
	while (cursor.startsWith('?') || cursor.startsWith('&')) {
		if (cursor.skip('?')) {
			optional = true;
		} else {
			cursor.skip('&');
			reused = true;
		}
	}

	if (!bracesFollow(cursor)) {
		if (cursor.startsWith('[[')) {
			problems.push({
				...start,
				message: `a link to a recipe needs braces with an amount, such as '@[[Rýže]]{2%${RECIPE_UNIT}}'`
			});
			return undefined;
		}
		// Standard Cooklang: a name of one word needs no braces.
		const word = cursor.readWord();
		if (word === '') {
			return undefined;
		}
		const option: IngredientOption = {
			target: 'ingredient',
			name: word,
			shown: undefined,
			amount: undefined,
			note: undefined
		};
		return { option, optional, reused, amountPosition: cursor.position() };
	}

	const written = cursor.readUntil('{');
	const bar = written.indexOf('|');
	const writtenName = (bar === -1 ? written : written.slice(0, bar)).trim();
	const shown = bar === -1 ? '' : written.slice(bar + 1).trim();
	if (writtenName === '') {
		problems.push({ ...start, message: `an ingredient needs a name before '{'` });
		return undefined;
	}

	const braces = readBraces(cursor, `the amount of '${writtenName}'`, problems);
	if (braces === undefined) {
		return undefined;
	}
	const amount = parseAmount(braces.text, braces.position, problems);

	let note = '';
	if (cursor.skip('(')) {
		note = cursor.readUntil(')\n').trim();
		if (!cursor.skip(')')) {
			problems.push({
				...cursor.position(),
				message: `expected ')' to close the note of '${writtenName}'`
			});
			return undefined;
		}
	}

	const linkedName = linkedRecipeName(writtenName);
	const option: IngredientOption = {
		target: linkedName === undefined ? 'ingredient' : 'recipe',
		name: linkedName === undefined ? writtenName : linkedName,
		shown: shown === '' ? undefined : shown,
		amount,
		note: note === '' ? undefined : note
	};
	return { option, optional, reused, amountPosition: braces.position };
}

function readTimer(cursor: Cursor, problems: Problem[]): TimerPiece | undefined {
	cursor.skip('~');
	if (!bracesFollow(cursor)) {
		return undefined;
	}
	// Standard Cooklang lets a timer carry a name before its braces; nothing here uses it.
	cursor.readUntil('{');
	const braces = readBraces(cursor, 'the timer', problems);
	if (braces === undefined) {
		return undefined;
	}
	if (!braces.text.includes('%')) {
		problems.push({
			...braces.position,
			message: `a timer needs a time and a unit, such as '~{10%minut}'`
		});
		return undefined;
	}
	const amount = parseAmount(braces.text, braces.position, problems);
	return amount === undefined ? undefined : { kind: 'timer', amount };
}

/** Standard Cooklang marks cookware with '#'. Recipes here do not track cookware, so only its name stays, as text. */
function readCookware(cursor: Cursor, problems: Problem[]): string | undefined {
	cursor.skip('#');
	if (!bracesFollow(cursor)) {
		const word = cursor.readWord();
		return word === '' ? undefined : word;
	}
	const name = cursor.readUntil('{').trim();
	const braces = readBraces(cursor, `the cookware '${name}'`, problems);
	return braces === undefined ? undefined : name;
}

/** Reads what stands between the braces: '2%ks', '1/2%lžičky', '10-15%minut', or nothing. */
function parseAmount(text: string, position: Position, problems: Problem[]): Amount | undefined {
	if (text.trim() === '') {
		return undefined;
	}
	const separator = text.indexOf('%');
	const value = (separator === -1 ? text : text.slice(0, separator)).trim();
	const unit = separator === -1 ? '' : text.slice(separator + 1).trim();

	const ends = value.split(/[-–]/);
	const low = parseNumber(ends[0]);
	const high = ends.length === 1 ? low : parseNumber(ends[1]);
	if (ends.length > 2 || low === undefined || high === undefined) {
		problems.push({
			...position,
			message: `'${value}' is not an amount; write a number, a fraction such as 1/2, or a range such as 2-3`
		});
		return undefined;
	}
	if (low > high) {
		problems.push({ ...position, message: `the range '${value}' runs from more to less` });
		return undefined;
	}
	if (high === 0) {
		problems.push({ ...position, message: `an amount must be above zero; leave the braces empty for "to taste"` });
		return undefined;
	}
	return { low, high, unit };
}

function parseNumber(text: string): number | undefined {
	const written = text.trim();
	if (/^\d+([.,]\d+)?$/.test(written)) {
		return Number(written.replace(',', '.'));
	}
	const fraction = written.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
	if (fraction === null || Number(fraction[3]) === 0) {
		return undefined;
	}
	const whole = fraction[1] === undefined ? 0 : Number(fraction[1]);
	return whole + Number(fraction[2]) / Number(fraction[3]);
}
