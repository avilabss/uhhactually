/**
 * What tells who someone is besides a name: the AI should black it out, but may miss one. To put into
 * a larger expression, with the flags `iu`.
 */
export const PRIVATE = [
	/[\p{L}\p{N}._+-]+@[\p{L}\p{N}-]+\.[\p{L}\p{N}.-]+/u,
	/(?:https?:\/\/|www\.)\S+/,
	// Without either only when something follows: t.me/someone is a person, and "ok.so" a typo.
	/(?:[\p{L}\p{N}-]+\.)+\p{L}{2,}\/\S+/u,
	// A username. One character is more likely "@ 5" or a slip.
	/@[\p{L}\p{N}_.]{2,}/u,
	// At least eight digits, as a phone number has with its area, and up to two characters between
	// them, as in "(020) 7946". A date can look like that too, and is no loss.
	/\+?\p{Nd}(?:[ ().-]{0,2}\p{Nd}){7,}/u
]
	.map(({ source }) => source)
	.join('|');
