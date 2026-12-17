import type { SlotTimeLimit } from '../plan/plan';

// The limits a household can pick from, in minutes. Zero is a meal eaten from what was cooked before.
export const TIME_LIMIT_CHOICES = [
	{ minutes: 30, label: 'do 30 min' },
	{ minutes: 60, label: 'do 60 min' },
	{ minutes: 0, label: 'nevaříme, jíme zbytky' }
];

export const UNLIMITED_LABEL = 'bez omezení';

export function timeLimitLabel(minutes: number | undefined): string {
	if (minutes === undefined) {
		return UNLIMITED_LABEL;
	}
	const choice = TIME_LIMIT_CHOICES.find((each) => each.minutes === minutes);
	return choice === undefined ? `do ${minutes} min` : choice.label;
}

/** Reads the value of a select of minutes, where empty stands for no choice. */
export function pickedMinutes(value: string): number | undefined {
	return value === '' ? undefined : Number(value);
}

/** Reads the value of a select that also offers 'unlimited'. */
export function pickedLimit(value: string): SlotTimeLimit | undefined {
	return value === 'unlimited' ? 'unlimited' : pickedMinutes(value);
}
