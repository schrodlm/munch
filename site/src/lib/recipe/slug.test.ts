import { expect, it } from 'vitest';
import { slugOf } from './slug';

it.each([
	['Kuře s kešu ořechy', 'kure-s-kesu-orechy'],
	['Šakšuka', 'saksuka'],
	['Bubble and squeak', 'bubble-and-squeak'],
	['  Rýže (basmati)  ', 'ryze-basmati']
])('turns the title %s into the address part %s', (title, slug) => {
	expect(slugOf(title)).toBe(slug);
});
