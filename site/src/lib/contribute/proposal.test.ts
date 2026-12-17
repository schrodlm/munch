import { describe, expect, it } from 'vitest';
import { proposalOf, withSharedLicence } from './proposal';

describe('proposalOf', () => {
	it('names the file after the recipe on the branch of offered recipes and carries the text', () => {
		const proposal = proposalOf('Dýňová polévka', '---\ntitle: Dýňová polévka\n---\n');
		const address = new URL(proposal.address);

		expect(proposal.carriesText).toBe(true);
		expect(address.origin + address.pathname).toBe('https://github.com/schrodlm/munch/new/recipes');
		expect(address.searchParams.get('filename')).toBe('data/recipes/Dýňová polévka.cook');
		expect(address.searchParams.get('value')).toBe('---\ntitle: Dýňová polévka\n---\n');
	});

	it('keeps a slash of the title out of the file name', () => {
		const address = new URL(proposalOf('Rýže/kuskus', 'text').address);

		expect(address.searchParams.get('filename')).toBe('data/recipes/Rýže-kuskus.cook');
	});

	it('leaves the text out of an address that would get too long', () => {
		const proposal = proposalOf('Dlouhý', 'ř'.repeat(1200));
		const address = new URL(proposal.address);

		expect(proposal.carriesText).toBe(false);
		expect(address.searchParams.get('filename')).toBe('data/recipes/Dlouhý.cook');
		expect(address.searchParams.has('value')).toBe(false);
	});
});

describe('withSharedLicence', () => {
	it('states the licence of the shared set at the end of the header', () => {
		expect(withSharedLicence('---\ntitle: Polévka\n---\n\nVařte.\n')).toBe(
			'---\ntitle: Polévka\nlicence: CC BY-SA 4.0\n---\n\nVařte.\n'
		);
	});

	it('leaves a header that already states a licence as it is', () => {
		const text = '---\ntitle: Polévka\nlicence: CC0\n---\n\nVařte.\n';

		expect(withSharedLicence(text)).toBe(text);
	});

	it('leaves a text without a header as it is', () => {
		expect(withSharedLicence('Vařte.')).toBe('Vařte.');
	});
});
