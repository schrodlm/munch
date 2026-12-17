<script lang="ts">
	import { resolve } from '$app/paths';
	import { mealPlanOutline } from '#lib/export/outline.ts';
	import { setDays, setMealType, setPeople, wouldLoseCookings } from '#lib/plan/edit.ts';
	import { coveredMealTypes, MAX_DAYS, MAX_PEOPLE } from '#lib/plan/plan.ts';
	import { MEAL_TYPES, type MealType } from '#lib/recipe/recipe.ts';
	import { slugOf } from '#lib/recipe/slug.ts';
	import ExportButtons from '#lib/screens/ExportButtons.svelte';
	import SlotCard from '#lib/screens/SlotCard.svelte';
	import { seed } from '#lib/seed/seed.ts';
	import { app } from '#lib/state/app.svelte.ts';
	import { dayLabel } from '#lib/text/dates.ts';

	const LOSES_COOKINGS = 'Tím z jídelníčku zmizí recepty, které už v něm jsou. Pokračovat?';

	const mealTypes = $derived(coveredMealTypes(app.plan));
	const outline = $derived(mealPlanOutline(app.plan, addressOf));

	// The full address, as it is read outside this site.
	function addressOf(title: string): string | undefined {
		if (!seed.recipes.has(title)) {
			return undefined;
		}
		const path = resolve('/recepty/[slug]', { slug: slugOf(title) });
		return new URL(path, location.origin).href;
	}

	function changeDays(input: HTMLInputElement): void {
		const days = Number(input.value);
		if (!wouldLoseCookings(app.plan, days, app.plan.mealTypes) || confirm(LOSES_COOKINGS)) {
			setDays(app.plan, days);
		}
		// A refused or out-of-range number is replaced by what the plan really has, which the field would not show by itself.
		input.value = String(app.plan.days);
	}

	function changePeople(input: HTMLInputElement): void {
		setPeople(app.plan, Number(input.value));
		input.value = String(app.plan.people);
	}

	function changeMealType(mealType: MealType, input: HTMLInputElement): void {
		const remaining = app.plan.mealTypes.filter((each) => each !== mealType);
		const losesCookings = !input.checked && wouldLoseCookings(app.plan, app.plan.days, remaining);
		if (losesCookings && !confirm(LOSES_COOKINGS)) {
			input.checked = true;
			return;
		}
		setMealType(app.plan, mealType, input.checked);
	}

	function startNewPlan(): void {
		if (confirm('Začít nový jídelníček? Ten současný i odškrtnutý nákup se smažou.')) {
			app.startNewPlan();
		}
	}
</script>

<h1>Jídelníček</h1>

{#if !app.loaded}
	<p>Načítám…</p>
{:else}
	<p>
		<label>Od <input type="date" bind:value={app.plan.startDate} /></label>
		<label>
			dní
			<input
				type="number"
				min="1"
				max={MAX_DAYS}
				value={app.plan.days}
				onchange={(event) => changeDays(event.currentTarget)}
			/>
		</label>
		<label>
			osob
			<input
				type="number"
				min="1"
				max={MAX_PEOPLE}
				value={app.plan.people}
				onchange={(event) => changePeople(event.currentTarget)}
			/>
		</label>
	</p>
	<p>
		{#each MEAL_TYPES as mealType (mealType)}
			<label>
				<input
					type="checkbox"
					checked={app.plan.mealTypes.includes(mealType)}
					onchange={(event) => changeMealType(mealType, event.currentTarget)}
				/>
				{mealType}
			</label>
		{/each}
	</p>

	<!-- Svelte counts from 0 to days - 1 when it is given an object with a length. -->
	{#each { length: app.plan.days }, day (day)}
		<section>
			<h2>{dayLabel(app.plan.startDate, day)}</h2>
			{#each mealTypes as mealType (mealType)}
				<SlotCard slot={{ day, mealType }} />
			{/each}
		</section>
	{/each}

	<p>
		<a href={resolve('/nakup')}>Nákupní seznam</a>
		<button onclick={startNewPlan}>Nový jídelníček</button>
	</p>
	<ExportButtons {outline} />
{/if}

<style>
	section {
		margin-top: 1.5rem;
		border-top: 2px solid;
	}

	h2 {
		margin: 0.5rem 0;
	}

	label {
		margin-right: 0.75rem;
		white-space: nowrap;
	}
</style>
