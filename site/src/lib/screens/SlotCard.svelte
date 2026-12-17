<script lang="ts">
	import {
		addCooking,
		setNotCooking,
		setNote,
		setPeopleIn,
		setTimeLimitIn
	} from '#lib/plan/edit.ts';
	import {
		cookingsIn,
		MAX_PEOPLE,
		notCookingNote,
		peopleIn,
		timeLimitOf,
		timeLimitOverrideIn,
		type MealSlot
	} from '#lib/plan/plan.ts';
	import { app } from '#lib/state/app.svelte.ts';
	import CookingCard from './CookingCard.svelte';
	import { conflictLabel } from './labels.ts';
	import { recipesForSlot, sortedByTitle } from './recipes.ts';
	import { pickedLimit, TIME_LIMIT_CHOICES, timeLimitLabel, UNLIMITED_LABEL } from './timeLimits.ts';

	let { slot }: { slot: MealSlot } = $props();

	const note = $derived(notCookingNote(app.plan, slot));
	const cookings = $derived(cookingsIn(app.plan, slot));
	const candidates = $derived(recipesForSlot(sortedByTitle(app.library.recipes.values()), slot.mealType));

	let toAdd = $state('');

	function add(): void {
		if (toAdd !== '') {
			addCooking(app.plan, toAdd, slot);
			toAdd = '';
		}
	}

	function markNotCooking(input: HTMLInputElement): void {
		const losesCookings = input.checked && cookings.length > 0;
		if (losesCookings && !confirm('V tomto jídle už jsou recepty. Odebrat je a nevařit?')) {
			input.checked = false;
			return;
		}
		setNotCooking(app.plan, slot, input.checked);
	}

	function changePeople(input: HTMLInputElement): void {
		setPeopleIn(app.plan, slot, Number(input.value));
		// A number out of range is brought back into it, which the field would not show by itself.
		input.value = String(peopleIn(app.plan, slot));
	}
</script>

<article>
	<h3>{slot.mealType}</h3>

	<p>
		<label>
			<input
				type="checkbox"
				checked={note !== undefined}
				onchange={(event) => markNotCooking(event.currentTarget)}
			/>
			nevaříme
		</label>
		{#if note !== undefined}
			<input
				type="text"
				placeholder="poznámka"
				value={note}
				onchange={(event) => setNote(app.plan, slot, event.currentTarget.value)}
			/>
		{:else}
			<label>
				osob
				<input
					type="number"
					min="1"
					max={MAX_PEOPLE}
					value={peopleIn(app.plan, slot)}
					onchange={(event) => changePeople(event.currentTarget)}
				/>
			</label>
			<label>
				čas na vaření
				<select
					value={String(timeLimitOverrideIn(app.plan, slot) ?? '')}
					onchange={(event) =>
						setTimeLimitIn(app.plan, slot, pickedLimit(event.currentTarget.value))}
				>
					<option value="">
						podle jídelníčku ({timeLimitLabel(timeLimitOf(app.plan, slot.mealType))})
					</option>
					<option value="unlimited">{UNLIMITED_LABEL}</option>
					{#each TIME_LIMIT_CHOICES as choice (choice.minutes)}
						<option value={String(choice.minutes)}>{choice.label}</option>
					{/each}
				</select>
			</label>
		{/if}
	</p>

	{#if note === undefined}
		{#each cookings as cooking (cooking.id)}
			<CookingCard {cooking} {slot} />
		{/each}

		<p>
			<select bind:value={toAdd} aria-label="Recept k přidání">
				<option value="">Vyberte recept…</option>
				{#each candidates as recipe (recipe.title)}
					{@const conflict = app.conflicts.get(recipe.title)}
					<option value={recipe.title}>
						{conflict === undefined ? recipe.title : `${recipe.title} (${conflictLabel(conflict)})`}
					</option>
				{/each}
			</select>
			<button onclick={add} disabled={toAdd === ''}>Přidat</button>
		</p>
	{/if}
</article>

<style>
	article {
		border-top: 1px dotted;
	}

	h3 {
		margin: 0.5rem 0 0;
	}

	select {
		max-width: 100%;
	}
</style>
