# Recipes reach the browser as text and are parsed there

The site ships the seed recipes as the Cooklang text they are written in, and the browser parses them with the same parser that reads a household's own recipes. I chose this over parsing at build time and shipping the result because it is cleaner in the code and in how I work with it: every recipe, seeded or added by a household, becomes a recipe the same single way. Parsing 600 recipes took about 110 ms when I measured it, which is in practice not visible.

The texts get into the browser inside the application's own code: Vite, which builds the site, takes every recipe file and puts its text into the built JavaScript. I chose this because it is the most straightforward way and a native function of the build system, so there is no reason to reinvent the wheel.

## Considered Options

For how the texts get into the browser:

- **Each recipe as its own file on the site.** The browser cannot list a folder on a static host, so it would need a list of file names made at build time anyway, and the recipe list would cost one request per recipe.
- **My own build script that joins the texts into one data file.** One request, loaded apart from the application, but an extra build step to keep running during development, written by hand where Vite already does the job.

For where recipes are parsed:


- **Parse at build time and ship one JSON file.** The browser does less work and gets data already checked against the catalogue. But a seed recipe would then come from JSON and a household recipe from text, two paths that must give the same shape, and editing a copied recipe needs its text, so the text would be shipped beside the JSON or rebuilt from the data.
- **Parse at build time and ship an index plus one file per recipe.** Loads only what a visitor opens, at the cost of more files and more loading code. Not needed at this size.

## Consequences

- The recipes are still checked against the catalogue on every push, so a broken recipe fails the checks and is not published. The browser trusts that check and does not repeat it.
- The recipe list needs every recipe parsed before it can show titles and times. The 110 ms were measured under Node on a desktop for 24 recipes repeated 25 times; a phone will be slower, and I have not measured one.
- The site reads recipes through one function, so that moving the parsing to build time later changes that function and nothing that calls it.
- The texts are downloaded with the application whether or not a visitor opens a recipe. Measured for 24 recipes: 24 KB of text, 7.5 KB compressed.
- The ingredient catalogue takes the same path as the recipes.
