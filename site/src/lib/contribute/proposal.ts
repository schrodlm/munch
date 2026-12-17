const NEW_FILE_ADDRESS = 'https://github.com/schrodlm/munch/new/recipes';
const RECIPE_FOLDER = 'data/recipes';
const RECIPE_FILE_ENDING = '.cook';
const HEADER_FENCE = '---';
const LICENCE_FIELD = /^licence\s*:/;
export const SHARED_LICENCE = 'CC BY-SA 4.0';
// Web servers refuse an overlong address. GitHub publishes no limit, so this stays well under the common 8000.
const LONGEST_ADDRESS = 6000;

type Proposal = {
	address: string;
	// False when the text was too long for the address and has to be pasted into the opened page by hand.
	carriesText: boolean;
};

/**
 * The address that opens GitHub's page for a new file with the recipe filled in. Saving that page there
 * offers the recipe to the shared set as a pull request; GitHub does not document the address.
 */
export function proposalOf(title: string, text: string): Proposal {
	const file = `${RECIPE_FOLDER}/${title.replaceAll('/', '-')}${RECIPE_FILE_ENDING}`;
	const named = `${NEW_FILE_ADDRESS}?filename=${encodeURIComponent(file)}`;
	const filled = `${named}&value=${encodeURIComponent(text)}`;
	if (filled.length > LONGEST_ADDRESS) {
		return { address: named, carriesText: false };
	}
	return { address: filled, carriesText: true };
}

/** The recipe's text with the licence of the shared set stated in its header, unless the header already states one. */
export function withSharedLicence(text: string): string {
	const lines = text.split('\n');
	const headerEnd = lines[0] === HEADER_FENCE ? lines.indexOf(HEADER_FENCE, 1) : -1;
	if (headerEnd === -1 || lines.slice(1, headerEnd).some((line) => LICENCE_FIELD.test(line))) {
		return text;
	}
	lines.splice(headerEnd, 0, `licence: ${SHARED_LICENCE}`);
	return lines.join('\n');
}
