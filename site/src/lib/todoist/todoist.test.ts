import { describe, expect, it } from 'vitest';
import type { Outline } from '../export/outline';
import { Todoist } from './todoist';

type Call = { authorization: string; fields: Record<string, string> };

// Stands in for Todoist: records what it was sent and answers each request with the next answer given.
function fakeTodoist(answers: (Response | Error)[]) {
	const calls: Call[] = [];
	const request: typeof fetch = async (address, init) => {
		if (address !== 'https://api.todoist.com/api/v1/sync') {
			throw new Error(`a request to ${String(address)}`);
		}
		const headers = new Headers(init?.headers);
		const body = init?.body as URLSearchParams;
		calls.push({
			authorization: headers.get('Authorization') ?? '',
			fields: Object.fromEntries(body.entries())
		});
		const answer = answers.shift();
		if (answer === undefined) {
			throw new Error('more requests than answers');
		}
		if (answer instanceof Error) {
			throw answer;
		}
		return answer;
	};
	let lastId = 0;
	const newId = () => `id-${++lastId}`;
	return { calls, todoist: new Todoist('secret', request, newId) };
}

function json(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), { status });
}

function commandsOf(call: Call): { type: string; uuid: string; args: Record<string, unknown> }[] {
	return JSON.parse(call.fields.commands);
}

function outlineOf(count: number): Outline {
	const items = [];
	for (let index = 0; index < count; index++) {
		items.push({ text: `položka ${index}`, date: undefined, note: undefined });
	}
	return { title: 'munch nákup', sections: [{ heading: 'zelenina', items }] };
}

const PROJECT_MADE = { sync_status: { 'id-1': 'ok' }, temp_id_mapping: { 'new-project': 'P1' } };

describe('Todoist.projectNamed', () => {
	it('finds the project with that name and sends the token', async () => {
		const { calls, todoist } = fakeTodoist([
			json({ projects: [{ id: 'A', name: 'Inbox' }, { id: 'B', name: 'munch nákup' }] })
		]);

		expect(await todoist.projectNamed('munch nákup')).toEqual({ ok: true, id: 'B' });
		expect(calls[0].authorization).toBe('Bearer secret');
		expect(calls[0].fields).toEqual({ sync_token: '*', resource_types: '["projects"]' });
	});

	it('passes over a deleted or archived project of that name', async () => {
		const { todoist } = fakeTodoist([
			json({
				projects: [
					{ id: 'A', name: 'munch nákup', is_deleted: true },
					{ id: 'B', name: 'munch nákup', is_archived: true }
				]
			})
		]);

		expect(await todoist.projectNamed('munch nákup')).toEqual({ ok: true, id: undefined });
	});

	it('reports a token that Todoist does not accept', async () => {
		const { todoist } = fakeTodoist([json({ error: 'Unauthorized' }, 401)]);

		expect(await todoist.projectNamed('munch nákup')).toEqual({ ok: false, problem: 'token' });
	});

	it('reports that Todoist could not be reached', async () => {
		const { todoist } = fakeTodoist([new TypeError('Failed to fetch')]);

		expect(await todoist.projectNamed('munch nákup')).toEqual({ ok: false, problem: 'unreachable' });
	});
});

describe('Todoist.sendOutline', () => {
	it('makes the project and then a task for each item, with its day and note', async () => {
		const { calls, todoist } = fakeTodoist([
			json(PROJECT_MADE),
			json({ sync_status: { 'id-2': 'ok', 'id-3': 'ok' } })
		]);
		const outline: Outline = {
			title: 'munch jídelníček',
			sections: [
				{
					heading: 'po 21. 12.',
					items: [
						{ text: 'oběd: Kari (2 porce)', date: '2026-12-21', note: '[Kari](https://munch.example/kari)' },
						{ text: 'večeře: nevaříme', date: undefined, note: undefined }
					]
				}
			]
		};

		expect(await todoist.sendOutline(outline, undefined)).toEqual({ ok: true });
		expect(calls.map((call) => call.authorization)).toEqual(['Bearer secret', 'Bearer secret']);
		expect(commandsOf(calls[0])).toEqual([
			{ type: 'project_add', uuid: 'id-1', temp_id: 'new-project', args: { name: 'munch jídelníček' } }
		]);
		expect(commandsOf(calls[1])).toEqual([
			{
				type: 'item_add',
				uuid: 'id-2',
				args: {
					content: 'oběd: Kari (2 porce)',
					project_id: 'P1',
					due: { date: '2026-12-21' },
					description: '[Kari](https://munch.example/kari)'
				}
			},
			{ type: 'item_add', uuid: 'id-3', args: { content: 'večeře: nevaříme', project_id: 'P1' } }
		]);
	});

	it('deletes the replaced project before it makes the new one', async () => {
		const { calls, todoist } = fakeTodoist([
			json({ sync_status: { 'id-1': 'ok', 'id-2': 'ok' }, temp_id_mapping: { 'new-project': 'P1' } }),
			json({ sync_status: { 'id-3': 'ok' } })
		]);

		expect(await todoist.sendOutline(outlineOf(1), 'OLD')).toEqual({ ok: true });
		expect(commandsOf(calls[0]).map((command) => command.type)).toEqual(['project_delete', 'project_add']);
		expect(commandsOf(calls[0])[0].args).toEqual({ id: 'OLD' });
	});

	it('splits more tasks than one request may carry into several requests', async () => {
		const firstBatch: Record<string, string> = {};
		for (let id = 2; id <= 101; id++) {
			firstBatch[`id-${id}`] = 'ok';
		}
		const { calls, todoist } = fakeTodoist([
			json(PROJECT_MADE),
			json({ sync_status: firstBatch }),
			json({ sync_status: { 'id-102': 'ok', 'id-103': 'ok', 'id-104': 'ok', 'id-105': 'ok', 'id-106': 'ok' } })
		]);

		expect(await todoist.sendOutline(outlineOf(105), undefined)).toEqual({ ok: true });
		expect(commandsOf(calls[1])).toHaveLength(100);
		expect(commandsOf(calls[2])).toHaveLength(5);
		expect(commandsOf(calls[2])[4].args.content).toBe('položka 104');
	});

	it('fails when Todoist refuses a command, although the request itself went through', async () => {
		const { calls, todoist } = fakeTodoist([
			json({ sync_status: { 'id-1': { error: 'Maximum number of projects reached', http_code: 403 } } })
		]);

		expect(await todoist.sendOutline(outlineOf(1), undefined)).toEqual({ ok: false, problem: 'refused' });
		expect(calls).toHaveLength(1);
	});

	it('fails when the answer does not say which project was made', async () => {
		const { todoist } = fakeTodoist([json({ sync_status: { 'id-1': 'ok' } })]);

		expect(await todoist.sendOutline(outlineOf(1), undefined)).toEqual({ ok: false, problem: 'refused' });
	});

	it('fails when Todoist refuses one of the tasks', async () => {
		const { todoist } = fakeTodoist([
			json(PROJECT_MADE),
			json({ sync_status: { 'id-2': 'ok', 'id-3': { error: 'Maximum number of items reached' } } })
		]);

		expect(await todoist.sendOutline(outlineOf(2), undefined)).toEqual({ ok: false, problem: 'refused' });
	});
});
