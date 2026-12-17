<script lang="ts">
	import { ALLERGENS } from '#lib/catalogue/catalogue.ts';
	import { app } from '#lib/state/app.svelte.ts';
</script>

<details>
	<summary>
		Alergie v domácnosti{#if app.avoidedAllergens.length > 0}: {app.avoidedAllergens.join(', ')}{/if}
	</summary>
	<p>
		{#each ALLERGENS as allergen (allergen)}
			<label>
				<input
					type="checkbox"
					checked={app.avoidedAllergens.includes(allergen)}
					onchange={(event) => app.setAllergenAvoided(allergen, event.currentTarget.checked)}
				/>
				{allergen}
			</label>
		{/each}
	</p>
	<p>
		Recepty s vybraným alergenem jsou označené a do jídelníčku se nenavrhují. Alergeny jsou odvozené
		ze surovin v receptu a jsou jen pomůcka: složení výrobku vždy ověřte na obalu.
	</p>
</details>

<style>
	label {
		margin-right: 0.75rem;
		white-space: nowrap;
	}
</style>
