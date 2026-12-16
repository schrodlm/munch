/** An id no item of the list has yet: one more than the highest. Ids are whole numbers written as text. */
export function nextId(items: { id: string }[]): string {
	let highest = 0;
	for (const item of items) {
		highest = Math.max(highest, Number(item.id));
	}
	return String(highest + 1);
}
