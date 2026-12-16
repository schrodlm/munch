export type Position = {
	line: number;
	column: number;
};

const WORD_CHARACTER = /[\p{L}\p{N}_-]/u;

/** A read position in the text of one step that knows which line of the file it is on. */
export class Cursor {
	private readonly text: string;
	private readonly firstLine: number;
	private index = 0;

	constructor(text: string, firstLine: number) {
		this.text = text;
		this.firstLine = firstLine;
	}

	atEnd(): boolean {
		return this.index >= this.text.length;
	}

	startsWith(expected: string): boolean {
		return this.text.startsWith(expected, this.index);
	}

	/** Steps over `expected` when the text continues with it, and says whether it did. */
	skip(expected: string): boolean {
		if (!this.startsWith(expected)) {
			return false;
		}
		this.index += expected.length;
		return true;
	}

	readCharacter(): string {
		const character = this.text[this.index];
		this.index += 1;
		return character;
	}

	readUntil(stopCharacters: string): string {
		const start = this.index;
		while (!this.atEnd() && !stopCharacters.includes(this.text[this.index])) {
			this.index += 1;
		}
		return this.text.slice(start, this.index);
	}

	readWord(): string {
		const start = this.index;
		while (!this.atEnd() && WORD_CHARACTER.test(this.text[this.index])) {
			this.index += 1;
		}
		return this.text.slice(start, this.index);
	}

	/** Says whether the cursor stands inside a word or a web address, as in "a@b.cz" or "x.cz/@y". */
	followsWord(): boolean {
		if (this.index === 0) {
			return false;
		}
		const previous = this.text[this.index - 1];
		return previous === '/' || WORD_CHARACTER.test(previous);
	}

	/** Says which of the characters comes first in the rest of the text, without moving. */
	firstAhead(candidateCharacters: string): string | undefined {
		for (let ahead = this.index; ahead < this.text.length; ahead += 1) {
			if (candidateCharacters.includes(this.text[ahead])) {
				return this.text[ahead];
			}
		}
		return undefined;
	}

	mark(): number {
		return this.index;
	}

	textSince(mark: number): string {
		return this.text.slice(mark, this.index);
	}

	position(): Position {
		const before = this.text.slice(0, this.index);
		// On the first line lastIndexOf gives -1, which makes the first column 1.
		const lastBreak = before.lastIndexOf('\n');
		return {
			line: this.firstLine + before.split('\n').length - 1,
			column: this.index - lastBreak
		};
	}
}
