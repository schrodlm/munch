# A hand-written recipe parser that returns each step as tagged pieces

Recipes are written in my own dialect of Cooklang, and one TypeScript parser reads them both when the site is built and in the browser. The parser returns each step as a list of pieces, where every piece says what it is: text, an ingredient with its alternatives, or a timer. It is written by hand as a cursor over the text with one function per construct.

I chose tagged pieces because the reader is told unambiguously what each part of a step is and decides for itself how to work with it, and the parser does not depend on how any reader is built. It is by far the wordiest shape, and I accept that as the price of a thorough design.

I chose the hand-written cursor because a grammar is overkill for a format this small. I would have liked a grammar and would have learned a lot from one, but it is enough that I can review a parser written this plainly.

## Considered Options

For the shape of a step:

- **The finished sentence plus a flat list of ingredients.** Enough for the shopping list, but the recipe screen cannot tell where an amount stands in the sentence, so it would parse the text again to scale it, and alternatives are lost.
- **The sentence plus a table of positions.** Compact, but every reader slices the string by offsets, and the offsets stop holding as soon as an inserted amount changes length.

For reading the text:

- **One regular expression per construct.** A malformed ingredient does not match and silently stays text, with no line or column to report.
- **A parser generated from a grammar (Peggy, Ohm).** Short and declarative with positions for free, but it adds a dependency that also runs in the browser, a second language to read, and error messages worded by the library.

## Consequences

- Every reader of a step walks the list and branches on the kind of piece.
- The parser, its error messages and their tests are mine to maintain, a few hundred lines.
- The parser checks syntax only. Whether an ingredient exists in the catalogue and uses an allowed unit is checked by a separate step.
