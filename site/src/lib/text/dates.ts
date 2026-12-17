const MILLISECONDS_IN_DAY = 24 * 60 * 60 * 1000;

/** Today in the visitor's own time zone, as YYYY-MM-DD. */
export function today(): string {
	const now = new Date();
	const month = String(now.getMonth() + 1).padStart(2, '0');
	const day = String(now.getDate()).padStart(2, '0');
	return `${now.getFullYear()}-${month}-${day}`;
}

/** The day that many days after a date written as YYYY-MM-DD, as "po 21. 12.". */
export function dayLabel(startDate: string, daysLater: number): string {
	const date = dateOf(startDate, daysLater);
	if (date === undefined) {
		return `den ${daysLater + 1}`;
	}
	const weekday = date.toLocaleDateString('cs', { weekday: 'short', timeZone: 'UTC' });
	return `${weekday} ${date.getUTCDate()}. ${date.getUTCMonth() + 1}.`;
}

/** The day that many days after a date written as YYYY-MM-DD, written the same way, or undefined when the start date cannot be read. */
export function dayDate(startDate: string, daysLater: number): string | undefined {
	const date = dateOf(startDate, daysLater);
	return date === undefined ? undefined : date.toISOString().slice(0, 10);
}

function dateOf(startDate: string, daysLater: number): Date | undefined {
	// Counted in UTC so that a change of clocks cannot shift the day.
	const date = new Date(Date.parse(`${startDate}T00:00:00Z`) + daysLater * MILLISECONDS_IN_DAY);
	return Number.isNaN(date.getTime()) ? undefined : date;
}
