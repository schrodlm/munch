// A single value has low equal to high; a range such as "2-3" has them apart.
export type Amount = {
	low: number;
	high: number;
	unit: string;
};

export type IngredientOption = {
	target: 'ingredient' | 'recipe';
	name: string;
	shown: string | undefined;
	// No amount means "to taste".
	amount: Amount | undefined;
	note: string | undefined;
};

export type TextPiece = {
	kind: 'text';
	value: string;
};

// The first option is the default one; the others are its alternatives.
export type IngredientPiece = {
	kind: 'ingredient';
	options: IngredientOption[];
	optional: boolean;
	reused: boolean;
};

export type TimerPiece = {
	kind: 'timer';
	amount: Amount;
};

export type Piece = TextPiece | IngredientPiece | TimerPiece;

export type Problem = {
	line: number;
	column: number;
	message: string;
};
