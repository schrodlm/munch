import type { Outline, OutlineItem } from '../export/outline';
import { isRecord } from '../record';

const SYNC_ADDRESS = 'https://api.todoist.com/api/v1/sync';
// Todoist refuses a request that carries more commands than this, and then runs none of them.
const MAX_COMMANDS = 100;
const NEW_PROJECT = 'new-project';

// token: Todoist does not accept the token. unreachable: no answer came. refused: Todoist answered and did not do what was asked.
export type TodoistProblem = 'token' | 'unreachable' | 'refused';
type TodoistFailure = { ok: false; problem: TodoistProblem };
type FoundProject = { ok: true; id: string | undefined } | TodoistFailure;
type Sent = { ok: true } | TodoistFailure;

type Command = {
	type: string;
	uuid: string;
	temp_id?: string;
	args: Record<string, unknown>;
};

type Answer = { ok: true; body: Record<string, unknown> } | TodoistFailure;

/** One person's Todoist, reached straight from the browser with their personal token. */
export class Todoist {
	private readonly token: string;
	private readonly request: typeof fetch;
	private readonly newId: () => string;

	// The browser's fetch is wrapped because it fails when called as a field of another object.
	constructor(
		token: string,
		request: typeof fetch = (input, init) => fetch(input, init),
		newId: () => string = () => crypto.randomUUID()
	) {
		this.token = token;
		this.request = request;
		this.newId = newId;
	}

	/** The id of the person's project with that name, or undefined when they have none. */
	async projectNamed(name: string): Promise<FoundProject> {
		const answer = await this.post({ sync_token: '*', resource_types: '["projects"]' });
		if (!answer.ok) {
			return answer;
		}
		const projects = answer.body.projects;
		if (!Array.isArray(projects)) {
			return { ok: false, problem: 'refused' };
		}
		for (const project of projects) {
			if (isRecord(project) && project.name === name && typeof project.id === 'string') {
				if (project.is_deleted !== true && project.is_archived !== true) {
					return { ok: true, id: project.id };
				}
			}
		}
		return { ok: true, id: undefined };
	}

	/** Makes a project named after the outline with one task for each item, in the outline's order. The project given as replaced is deleted with everything in it. */
	async sendOutline(outline: Outline, replaced: string | undefined): Promise<Sent> {
		const setup: Command[] = [];
		if (replaced !== undefined) {
			// Deleted first: a person at the limit of their plan has no room for the new project until the old one is gone.
			setup.push({ type: 'project_delete', uuid: this.newId(), args: { id: replaced } });
		}
		setup.push({
			type: 'project_add',
			uuid: this.newId(),
			temp_id: NEW_PROJECT,
			args: { name: outline.title }
		});
		const made = await this.run(setup);
		if (!made.ok) {
			return made;
		}
		const mapping = made.body.temp_id_mapping;
		const project = isRecord(mapping) ? mapping[NEW_PROJECT] : undefined;
		if (typeof project !== 'string') {
			return { ok: false, problem: 'refused' };
		}

		const items = outline.sections.flatMap((section) => section.items);
		for (let first = 0; first < items.length; first += MAX_COMMANDS) {
			const batch = items.slice(first, first + MAX_COMMANDS);
			const added = await this.run(batch.map((item) => this.taskCommand(item, project)));
			if (!added.ok) {
				return added;
			}
		}
		return { ok: true };
	}

	private taskCommand(item: OutlineItem, project: string): Command {
		const args: Record<string, unknown> = { content: item.text, project_id: project };
		if (item.date !== undefined) {
			args.due = { date: item.date };
		}
		if (item.note !== undefined) {
			args.description = item.note;
		}
		return { type: 'item_add', uuid: this.newId(), args };
	}

	/** Sends the commands and fails unless Todoist carried out every one of them. */
	private async run(commands: Command[]): Promise<Answer> {
		const answer = await this.post({ commands: JSON.stringify(commands) });
		if (!answer.ok) {
			return answer;
		}
		const status = answer.body.sync_status;
		// Todoist answers 200 even when it refused a command, and says so only here, command by command.
		if (!isRecord(status) || commands.some((command) => status[command.uuid] !== 'ok')) {
			return { ok: false, problem: 'refused' };
		}
		return answer;
	}

	private async post(fields: Record<string, string>): Promise<Answer> {
		let response: Response;
		try {
			response = await this.request(SYNC_ADDRESS, {
				method: 'POST',
				headers: { Authorization: `Bearer ${this.token}` },
				body: new URLSearchParams(fields)
			});
		} catch {
			return { ok: false, problem: 'unreachable' };
		}
		if (response.status === 401 || response.status === 403) {
			return { ok: false, problem: 'token' };
		}
		if (!response.ok) {
			return { ok: false, problem: 'refused' };
		}
		let body: unknown;
		try {
			body = await response.json();
		} catch {
			return { ok: false, problem: 'refused' };
		}
		return isRecord(body) ? { ok: true, body } : { ok: false, problem: 'refused' };
	}
}
