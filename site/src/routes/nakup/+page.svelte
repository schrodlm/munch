<script lang="ts">
	import { resolve } from '$app/paths';
	import { shoppingListText } from '#lib/screens/labels.ts';
	import ShoppingLineRow from '#lib/screens/ShoppingLineRow.svelte';
	import { seed } from '#lib/seed/seed.ts';
	import { EXTRAS_HEADING, USUALLY_AT_HOME_HEADING } from '#lib/shopping/labels.ts';
	import { computeShoppingList, openLines, tickedLines } from '#lib/shopping/list.ts';
	import { app } from '#lib/state/app.svelte.ts';

	// Nothing of the list is stored: it is computed from the meal plan every time the plan changes.
	const list = $derived(computeShoppingList(app.plan, seed));
	const openSections = $derived(
		list.sections
			.map((section) => ({ section: section.section, lines: openLines(section.lines, app.ticks) }))
			.filter((section) => section.lines.length > 0)
	);
	const openAtHome = $derived(openLines(list.usuallyAtHome, app.ticks));
	const done = $derived(tickedLines(list, app.ticks));
	const isEmpty = $derived(
		list.sections.length === 0 && list.usuallyAtHome.length === 0 && app.extras.length === 0
	);

	let newExtra = $state('');
	let copyResult = $state('');

	function addExtra(event: SubmitEvent): void {
		event.preventDefault();
		const text = newExtra.trim();
		if (text !== '') {
			app.addExtra(text);
			newExtra = '';
		}
	}

	async function copy(): Promise<void> {
		try {
			await navigator.clipboard.writeText(shoppingListText(list, app.ticks, app.extras));
			copyResult = 'Zkopírováno.';
		} catch {
			// A browser may refuse the clipboard, for example on a page not served over HTTPS.
			copyResult = 'Prohlížeč kopírování nedovolil.';
		}
	}
</script>

<svelte:head>
	<title>Nákup – munch</title>
</svelte:head>

<h1>Nákupní seznam</h1>

{#if !app.loaded}
	<p>Načítám…</p>
{:else}
	{#if list.missingRecipes.length > 0}
		<p>V jídelníčku jsou recepty, které už neexistují: {list.missingRecipes.join(', ')}.</p>
	{/if}

	{#if isEmpty}
		<p>
			Zatím tu nic není. Seznam se spočítá z <a href={resolve('/')}>jídelníčku</a>.
		</p>
	{/if}

	{#each openSections as section (section.section)}
		<h2>{section.section}</h2>
		<ul>
			{#each section.lines as line (line.ingredient.name)}
				<ShoppingLineRow {line} ticked={false} />
			{/each}
		</ul>
	{/each}

	{#if openAtHome.length > 0}
		<h2>{USUALLY_AT_HOME_HEADING}</h2>
		<p><small>Odškrtněte, co doma máte. Zbytek je potřeba koupit.</small></p>
		<ul>
			{#each openAtHome as line (line.ingredient.name)}
				<ShoppingLineRow {line} ticked={false} />
			{/each}
		</ul>
	{/if}

	<h2>{EXTRAS_HEADING}</h2>
	<ul>
		{#each app.extras as extra (extra.id)}
			<li>
				<label>
					<input type="checkbox" bind:checked={extra.ticked} />
					{#if extra.ticked}<s>{extra.text}</s>{:else}{extra.text}{/if}
				</label>
				<button class="screen" onclick={() => app.removeExtra(extra.id)}>Smazat</button>
			</li>
		{/each}
	</ul>
	<form class="screen" onsubmit={addExtra}>
		<input type="text" placeholder="cokoli dalšího" bind:value={newExtra} aria-label="Další položka" />
		<button>Přidat</button>
	</form>

	{#if done.length > 0}
		<h2>Hotovo</h2>
		<ul class="done">
			{#each done as line (line.ingredient.name)}
				<ShoppingLineRow {line} ticked={true} />
			{/each}
		</ul>
	{/if}

	<p class="screen">
		<button onclick={copy}>Zkopírovat jako text</button>
		<button onclick={() => window.print()}>Vytisknout</button>
		{copyResult}
	</p>
{/if}

<style>
	ul {
		padding: 0;
		list-style: none;
	}

	h2 {
		margin-bottom: 0.25rem;
		font-size: 1.1rem;
	}

	h2::first-letter {
		text-transform: uppercase;
	}

	.done {
		text-decoration: line-through;
	}

	@media print {
		.screen {
			display: none;
		}
	}
</style>
