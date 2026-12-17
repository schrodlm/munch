<script lang="ts">
	import { browser } from '$app/env';
	import { beforeNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { proposalOf, SHARED_LICENCE, withSharedLicence } from '#lib/contribute/proposal.ts';
	import { marksOf } from '#lib/editor/marks.ts';
	import RecipeEditor from '#lib/editor/RecipeEditor.svelte';
	import { startingText, withDraft } from '#lib/household/draft.ts';
	import { buildLibrary } from '#lib/household/library.ts';
	import { nextId } from '#lib/id.ts';
	import { ingredientLines } from '#lib/recipe/lines.ts';
	import { editorPath, householdRecipePath } from '#lib/screens/address.ts';
	import { optionLabel } from '#lib/screens/labels.ts';
	import { recipeTextWithSlug, seed } from '#lib/seed/seed.ts';
	import { app } from '#lib/state/app.svelte.ts';

	const UNSAVED = 'Recept má neuložené změny. Opustit stránku bez uložení?';

	// The address is read only in a browser: the page is built once and serves every recipe.
	const recipeId = $derived((browser ? page.url.searchParams.get('recept') : null) ?? undefined);
	const copiedSlug = $derived((browser ? page.url.searchParams.get('podle') : null) ?? undefined);

	// What the editor was last opened for. It is opened anew when the address asks for something else.
	let opened = $state<{ recipeId: string | undefined; copiedSlug: string | undefined } | undefined>(
		undefined
	);
	// Raised each time the editor has to start over with another text.
	let editorRound = $state(0);
	let text = $state('');
	// The text as it was opened or last saved, which is what leaving the page would lose changes against.
	let keptText = $state('');
	// The id a new recipe got at its first save, until the address names it.
	let savedAs = $state<string | undefined>(undefined);
	let justSaved = $state(false);

	$effect(() => {
		const asksForAnother =
			opened === undefined || opened.recipeId !== recipeId || opened.copiedSlug !== copiedSlug;
		if (app.loaded && asksForAnother) {
			const stored = app.savedRecipes.find((each) => each.id === recipeId);
			// The first save of a new recipe puts its id into the address, while the editor already holds its text.
			const alreadyHeld = opened !== undefined && stored !== undefined && stored.text === text;
			if (!alreadyHeld) {
				const copied = copiedSlug === undefined ? undefined : recipeTextWithSlug(copiedSlug);
				text = startingText(stored, copied);
				keptText = text;
				savedAs = undefined;
				justSaved = false;
				editorRound += 1;
			}
			opened = { recipeId, copiedSlug };
		}
	});

	const missing = $derived(
		recipeId !== undefined && !app.savedRecipes.some((each) => each.id === recipeId)
	);
	const storedId = $derived(recipeId ?? savedAs);
	const draftId = $derived(storedId ?? nextId(app.savedRecipes));
	// Everything is read again with the text as it stands, so a problem shows while it is being typed.
	const library = $derived(buildLibrary(seed, withDraft(app.savedRecipes, draftId, text)));
	const draft = $derived(library.household.find((each) => each.id === draftId));
	const problems = $derived(draft === undefined ? [] : draft.problems);
	const notes = $derived(draft === undefined ? [] : draft.notes);
	const recipe = $derived(draft?.recipe);
	const offeredText = $derived(withSharedLicence(text));
	const proposal = $derived(recipe === undefined ? undefined : proposalOf(recipe.title, offeredText));

	beforeNavigate((navigation) => {
		if (opened !== undefined && !missing && text !== keptText && !confirm(UNSAVED)) {
			navigation.cancel();
		}
	});

	async function save(): Promise<void> {
		const id = app.saveRecipe(storedId, text);
		keptText = text;
		justSaved = true;
		if (recipeId === undefined) {
			savedAs = id;
			await goto(editorPath(id), { replace: true, reset: false });
		}
	}

	async function remove(): Promise<void> {
		if (recipeId !== undefined && confirm('Smazat tento recept z prohlížeče?')) {
			app.removeRecipe(recipeId);
			keptText = text;
			await goto(resolve('/recepty'));
		}
	}

	async function copyForProposal(): Promise<void> {
		await navigator.clipboard.writeText(offeredText);
	}
</script>

<svelte:head>
	<title>Editor receptu – munch</title>
</svelte:head>

<h1>{recipeId === undefined ? 'Nový recept' : 'Úprava receptu'}</h1>

{#if app.loaded && missing}
	<p>Takový recept v tomto prohlížeči není.</p>
{:else if opened !== undefined}
	<p>
		Suroviny se píší jako <code>@název&#123;množství%jednotka&#125;</code>, čas jako
		<code>~&#123;10%minut&#125;</code>. Po napsání <code>@</code> se nabídnou suroviny z katalogu.
	</p>

	{#key editorRound}
		<RecipeEditor
			initialText={text}
			marks={marksOf(text, problems, notes)}
			ingredients={Array.from(seed.catalogue.values())}
			recipeTitles={Array.from(app.library.recipes.keys())}
			onchange={(changed) => {
				text = changed;
				justSaved = false;
			}}
		/>
	{/key}

	<p>
		<button onclick={save} disabled={storedId !== undefined && text === keptText}>
			Uložit do prohlížeče
		</button>
		{#if recipeId !== undefined}
			<button onclick={remove}>Smazat</button>
		{/if}
		{#if justSaved}
			Uloženo.
			{#if recipe !== undefined && storedId !== undefined}
				<a href={householdRecipePath(storedId)}>Zobrazit recept</a>
			{/if}
		{/if}
	</p>

	{#if problems.length > 0}
		<h2>Chyby</h2>
		<p>Dokud recept má chyby, jde uložit, ale nejde naplánovat.</p>
		<ul>
			{#each problems as problem, index (index)}
				<li>řádek {problem.line}: {problem.message}</li>
			{/each}
		</ul>
	{/if}

	{#if notes.length > 0}
		<h2>Upozornění</h2>
		<ul>
			{#each notes as note, index (index)}
				<li>řádek {note.line}: {note.message}</li>
			{/each}
		</ul>
	{/if}

	{#if recipe !== undefined}
		<h2>Jak recept čte aplikace</h2>
		<p>
			{recipe.title}: {recipe.role}, porcí {recipe.servings}{#if recipe.timeMinutes !== undefined},
				{recipe.timeMinutes} min{/if}
		</p>
		<ul>
			{#each ingredientLines(recipe) as line, index (index)}
				<li>
					{#each line.options as option, optionIndex (optionIndex)}
						{#if optionIndex > 0}<em> nebo </em>{/if}{optionLabel(option, 1)}
					{/each}
					{#if line.optional}<small>(volitelné)</small>{/if}
				</li>
			{/each}
		</ul>
	{/if}

	{#if proposal !== undefined}
		<h2>Nabídnout do společné sady</h2>
		<p>
			Recept jde nabídnout všem, kdo munch používají. Otevře se GitHub s vyplněným souborem; tam
			stačí potvrdit „Propose changes“ a vznikne žádost o přidání. Je k tomu potřeba účet na GitHubu.
		</p>
		<p>
			Odesláním souhlasíte, že recept bude zveřejněn pod licencí {SHARED_LICENCE}, a potvrzujete, že
			postup je napsaný vlastními slovy, ne opsaný z cizího webu nebo knihy.
		</p>
		{#if notes.length > 0}
			<p>Suroviny, které v katalogu chybí, do něj při přijetí doplní správce.</p>
		{/if}
		{#if proposal.carriesText}
			<p><a href={proposal.address} target="_blank" rel="noopener">Nabídnout recept na GitHubu</a></p>
		{:else}
			<p>
				Recept je na předvyplnění příliš dlouhý.
				<button onclick={copyForProposal}>Zkopírovat text receptu</button> a pak ho vložte do
				<a href={proposal.address} target="_blank" rel="noopener">otevřené stránky na GitHubu</a>.
			</p>
		{/if}
	{/if}
{/if}
