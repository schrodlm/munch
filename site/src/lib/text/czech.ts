import type { Amount } from '../recipe/recipe';

type UnitForms = {
	one: string;
	few: string;
	many: string;
	// The form after a fraction ("1/2 svazku"), when it differs from the form for a few.
	fraction: string | undefined;
};

// Czech needs three forms of a unit word: for 1, for 2 to 4, and for 5 or more. A unit missing here never changes.
const UNIT_FORMS = new Map<string, UnitForms>([
	['lžíce', { one: 'lžíce', few: 'lžíce', many: 'lžic', fraction: undefined }],
	['lžičky', { one: 'lžička', few: 'lžičky', many: 'lžiček', fraction: undefined }],
	['stroužky', { one: 'stroužek', few: 'stroužky', many: 'stroužků', fraction: 'stroužku' }],
	['snítky', { one: 'snítka', few: 'snítky', many: 'snítek', fraction: undefined }],
	['kostky', { one: 'kostka', few: 'kostky', many: 'kostek', fraction: undefined }],
	['plátky', { one: 'plátek', few: 'plátky', many: 'plátků', fraction: 'plátku' }],
	['porce', { one: 'porce', few: 'porce', many: 'porcí', fraction: undefined }],
	['svazek', { one: 'svazek', few: 'svazky', many: 'svazků', fraction: 'svazku' }],
	['špetka', { one: 'špetka', few: 'špetky', many: 'špetek', fraction: undefined }],
	['minut', { one: 'minuta', few: 'minuty', many: 'minut', fraction: undefined }],
	['minuty', { one: 'minuta', few: 'minuty', many: 'minut', fraction: undefined }],
	['hodiny', { one: 'hodina', few: 'hodiny', many: 'hodin', fraction: undefined }],
	['dny', { one: 'den', few: 'dny', many: 'dní', fraction: undefined }]
]);

const FRACTIONS = [
	{ value: 1 / 4, text: '1/4' },
	{ value: 1 / 3, text: '1/3' },
	{ value: 1 / 2, text: '1/2' },
	{ value: 2 / 3, text: '2/3' },
	{ value: 3 / 4, text: '3/4' }
];
const FRACTION_TOLERANCE = 0.005;
const WHOLE_FROM = 10;

export function wordedUnit(unit: string, quantity: number): string {
	const forms = UNIT_FORMS.get(unit);
	if (forms === undefined) {
		return unit;
	}
	if (!Number.isInteger(quantity)) {
		return forms.fraction === undefined ? forms.few : forms.fraction;
	}
	if (quantity === 1) {
		return forms.one;
	}
	return quantity < 5 ? forms.few : forms.many;
}

/** The number as it gets written: whole from ten up, and whole when it is a hair away from a whole number. */
function writtenValue(value: number): number {
	if (value >= WHOLE_FROM) {
		return Math.round(value);
	}
	const nearest = Math.round(value);
	return Math.abs(value - nearest) < FRACTION_TOLERANCE ? nearest : value;
}

/** Writes 2.5 as "2 1/2", 0.35 as "0,35" and 187.5 as "188": a cook reads common fractions of small numbers and whole large ones. */
export function formatNumber(value: number): string {
	const written = writtenValue(value);
	if (Number.isInteger(written)) {
		return String(written);
	}
	const whole = Math.floor(written);
	const rest = written - whole;
	const fraction = FRACTIONS.find((each) => Math.abs(each.value - rest) < FRACTION_TOLERANCE);
	if (fraction === undefined) {
		return String(Math.round(written * 100) / 100).replace('.', ',');
	}
	return whole === 0 ? fraction.text : `${whole} ${fraction.text}`;
}

/** Writes an amount as a cook reads it: "2–3 ks", "1/2 lžičky", "5 lžic". */
export function formatAmount(amount: Amount): string {
	const number =
		amount.low === amount.high
			? formatNumber(amount.high)
			: `${formatNumber(amount.low)}–${formatNumber(amount.high)}`;
	// The unit follows the number as it is written, so that 10.5 written as "11" takes the form for many.
	const unit = wordedUnit(amount.unit, writtenValue(amount.high));
	return unit === '' ? number : `${number} ${unit}`;
}
