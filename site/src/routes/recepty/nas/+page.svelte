<script lang="ts">
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { editorPath } from '#lib/screens/address.ts';
	import RecipeView from '#lib/screens/RecipeView.svelte';
	import { app } from '#lib/state/app.svelte.ts';

	// The address is read only in a browser: the page is built once, for every household recipe there will ever be.
	const id = $derived(browser ? page.url.searchParams.get('recept') : null);
	const own = $derived(app.library.household.find((each) => each.id === id));
</script>

{#if app.loaded}
	{#if own === undefined}
		<p>Takový recept v tomto prohlížeči není.</p>
	{:else if own.recipe === undefined}
		<p>Recept má chyby, a proto ho zatím nejde zobrazit ani naplánovat.</p>
		<p><a href={editorPath(own.id)}>Opravit recept</a></p>
	{:else}
		<p><small>Náš recept, uložený jen v tomto prohlížeči.</small> <a href={editorPath(own.id)}>Upravit</a></p>
		<RecipeView recipe={own.recipe} />
	{/if}
{/if}
