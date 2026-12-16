const ACCENTS = /[̀-ͯ]/g;

/** The part of a recipe's web address: "Kuře s kešu ořechy" becomes "kure-s-kesu-orechy". */
export function slugOf(title: string): string {
	return title
		.normalize('NFD')
		.replace(ACCENTS, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}
