const LINK = /^\[\[([^[\]]+)\]\]$/;

/** The name inside "[[name]]", or undefined when the text is not a link to a recipe. */
export function linkedRecipeName(text: string): string | undefined {
	const name = text.trim().match(LINK)?.[1].trim();
	return name === '' ? undefined : name;
}
