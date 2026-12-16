import { expect, it } from 'vitest';
import { nextId } from './id';

it('gives 1 for an empty list', () => {
	expect(nextId([])).toBe('1');
});

it('gives one more than the highest id, also after items in between were removed', () => {
	expect(nextId([{ id: '2' }, { id: '7' }, { id: '4' }])).toBe('8');
});
