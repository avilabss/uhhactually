/**
 * An email address, a link, a username, or at least eight digits, as a phone number has with its
 * area. A date can look like that too, and is no loss.
 */
const PRIVATE =
	/[\p{L}\p{N}._+-]+@[\p{L}\p{N}-]+\.[\p{L}\p{N}.-]+|(?:https?:\/\/|www\.)\S+|@[\p{L}\p{N}_.]{2,}|\+?\p{Nd}(?:[ ().-]{0,2}\p{Nd}){7,}/giu;

/** Blacks out what the AI should have, but may have missed. Names it can't know. */
export const mask = (text: string) =>
	// Two bars in a row were one name.
	text.replace(PRIVATE, '███').replace(/█+( █+)+/g, '███');
