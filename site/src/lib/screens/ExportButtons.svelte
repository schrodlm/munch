<script lang="ts">
	import { outlineText, type Outline } from '#lib/export/outline.ts';
	import { app } from '#lib/state/app.svelte.ts';
	import { Todoist, type TodoistProblem } from '#lib/todoist/todoist.ts';

	const TOKEN_PAGE = 'https://app.todoist.com/app/settings/integrations/developer';
	// A token is plain visible characters; anything else cannot be sent in a request header.
	const TOKEN_SHAPE = /^[\x21-\x7e]+$/;
	const PROBLEMS: Record<TodoistProblem, string> = {
		token: 'Todoist token nepřijal. Zkontrolujte ho, nebo vložte nový.',
		unreachable: 'Todoist neodpověděl. Zkontrolujte připojení a zkuste to znovu.',
		refused: 'Todoist úkoly nepřijal. V Todoistu zkontrolujte, co se vytvořilo.'
	};

	let { outline }: { outline: Outline } = $props();

	const isEmpty = $derived(outline.sections.length === 0);
	let result = $state('');
	let sending = $state(false);
	let pastedToken = $state('');

	async function copy(): Promise<void> {
		try {
			await navigator.clipboard.writeText(outlineText(outline));
			result = 'Zkopírováno.';
		} catch {
			// A browser may refuse the clipboard, for example on a page not served over HTTPS.
			result = 'Prohlížeč kopírování nedovolil.';
		}
	}

	async function send(): Promise<void> {
		sending = true;
		result = 'Posílám do Todoistu…';
		try {
			result = await sendOutline();
		} catch {
			result = 'Odeslání se nepovedlo.';
		} finally {
			sending = false;
		}
	}

	async function sendOutline(): Promise<string> {
		const todoist = new Todoist(app.todoistToken);
		const found = await todoist.projectNamed(outline.title);
		if (!found.ok) {
			return PROBLEMS[found.problem];
		}
		const question = `V Todoistu už je projekt „${outline.title}“. Smazat ho a nahradit novým?`;
		if (found.id !== undefined && !confirm(question)) {
			return '';
		}
		const sent = await todoist.sendOutline(outline, found.id);
		return sent.ok ? `Posláno do projektu „${outline.title}“.` : PROBLEMS[sent.problem];
	}

	function rememberToken(event: SubmitEvent): void {
		event.preventDefault();
		const token = pastedToken.trim();
		if (!TOKEN_SHAPE.test(token)) {
			result = 'Tohle není token Todoistu. Zkopírujte ho znovu celý.';
			return;
		}
		app.setTodoistToken(token);
		pastedToken = '';
		result = '';
	}
</script>

<div class="screen">
	<p>
		<button onclick={copy} disabled={isEmpty}>Zkopírovat jako text</button>
		{#if app.todoistToken !== ''}
			<button onclick={send} disabled={isEmpty || sending}>Poslat do Todoistu</button>
			<button onclick={() => app.setTodoistToken('')}>Zapomenout token</button>
		{/if}
		{result}
	</p>
	{#if app.todoistToken === ''}
		<details>
			<summary>Posílat do Todoistu</summary>
			<p>
				<small>
					Vložte svůj osobní token z <a href={TOKEN_PAGE} target="_blank" rel="noreferrer"
						>nastavení Todoistu</a
					>. Zůstane uložený jen v tomto prohlížeči a posílá se pouze Todoistu.
				</small>
			</p>
			<form onsubmit={rememberToken}>
				<input
					type="password"
					autocomplete="off"
					placeholder="token"
					aria-label="Token Todoistu"
					bind:value={pastedToken}
				/>
				<button disabled={pastedToken.trim() === ''}>Uložit</button>
			</form>
		</details>
	{/if}
</div>

<style>
	@media print {
		.screen {
			display: none;
		}
	}
</style>
