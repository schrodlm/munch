export const ROLES = ['kompletní jídlo', 'hlavní jídlo', 'příloha', 'polévka'] as const;
export type Role = (typeof ROLES)[number];

export const MEAL_TYPES = ['snídaně', 'oběd', 'večeře'] as const;
export type MealType = (typeof MEAL_TYPES)[number];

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

export type Step = {
	line: number;
	pieces: Piece[];
};

export type RecipeHeader = {
	title: string;
	role: Role;
	mealTypes: MealType[];
	servings: number;
	timeMinutes: number | undefined;
	activeTimeMinutes: number | undefined;
	sides: string[];
	needsSide: boolean;
	keepsForDays: number | undefined;
	storage: string | undefined;
	cuisine: string | undefined;
	note: string | undefined;
	source: string | undefined;
	sourceRevision: number | undefined;
	licence: string | undefined;
};

export type Recipe = RecipeHeader & {
	steps: Step[];
};

export type Problem = {
	line: number;
	column: number;
	message: string;
};
