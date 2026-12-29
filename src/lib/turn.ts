let last = Promise.resolve();

/**
 * Waits for the answer to whatever was sent before; call the result when this one has its answer.
 * The first thing a new visitor does brings the cookie that makes the second theirs too, and two
 * quick taps on the glasses have to arrive in that order. On a bad connection the second one waits
 * until the browser gives up on the first; it would hardly have fared better by itself.
 */
export async function turn() {
	const before = last;
	let done = () => {};
	last = new Promise((resolve) => (done = resolve));
	await before;
	return done;
}
