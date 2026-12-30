import type { Line } from '../chat.ts';
import { CLAIM_MAX } from '../levels.ts';
import { clip } from './clip.ts';
import { mask } from './mask.ts';

/**
 * Nobody takes these for the real name, wherever they're from, and none says anything about the
 * person. More than ever talk in the few messages that are shown.
 */
const NAMES = [
	'Pickle',
	'Noodle',
	'Waffle',
	'Biscuit',
	'Turnip',
	'Gravy',
	'Mango',
	'Nugget',
	'Radish',
	'Pretzel',
	'Tofu',
	'Ravioli',
	'Pancake',
	'Beetroot',
	'Ketchup',
	'Crouton',
	'Lasagne',
	'Popcorn',
	'Broccoli',
	'Mustard'
];

/** A message as the AI hands it over: `person` is who wrote it, and {2} in the text is person 2. */
export type Numbered = { mine: boolean; person: number; text: string };

/** Everyone in the chat, with every way they're called in it. */
export type Person = { person: number; names: string[] };

/** Written without spaces between the words, so a name can touch the next one. */
const NO_SPACES =
	/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/u;

/** What finds any of these, or nothing at all. Not in {2}, for someone called 2. The longest first: "Big Mike" before "Mike". */
function anyOf(names: string[], flags: string) {
	const found = names
		.sort((a, b) => b.length - a.length)
		.map((name) => {
			const exactly = name.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
			return NO_SPACES.test(name) ? exactly : `(?<![\\p{L}\\p{N}{])${exactly}(?![\\p{L}\\p{N}])`;
		});
	return new RegExp(found.join('|') || '(?!)', flags);
}

/**
 * Replaces the names the AI read but left standing. In a chat in any case, since most people type
 * without capitals. A Will also gets an "i will" replaced then, which is better than his name staying.
 */
function hide(people: Person[], text: string, anyCase: boolean) {
	for (const { person, names } of people) {
		// WhatsApp lists the one who took the screenshot as "You".
		const whole = names
			.map((name) => name.trim())
			.filter((name) => name && !/^(you|me|i)$/i.test(name));
		// For "Rohit" when it only listed "Rohit K". As they're spelled, or "big" would be Big Mike.
		const parts = whole
			.flatMap((name) => name.split(/[^\p{L}]+/u))
			.filter((part) => part.length > 2);
		text = text
			.replace(anyOf(whole, anyCase ? 'giu' : 'gu'), `{${person}}`)
			.replace(anyOf(parts, 'gu'), `{${person}}`);
	}
	return text;
}

const PERSON = /\{(\d+)\}/g;

/** Gives everyone in a chat a made-up name, and blacks out what else could tell who they are. */
export function disguise(people: Person[], numbered: Numbered[], correction: string) {
	const chat = numbered.map((line) => ({ ...line, text: hide(people, line.text, true) }));
	const names = NAMES.map((name) => ({ name, at: Math.random() })).sort((a, b) => a.at - b.at);
	const nameOf = (person: number) => names[person % names.length].name;
	const rename = (text: string) =>
		text
			// A first and a last name are one person.
			.replace(/(\{\d+\})(?: \1)+/g, '$1')
			.replace(PERSON, (_, person) => nameOf(Number(person)));

	const others = new Set(chat.filter(({ mine }) => !mine).map(({ person }) => person));
	const mentioned = chat.flatMap(({ text }) =>
		[...text.matchAll(PERSON)].map(([, n]) => Number(n))
	);
	// Between two people the sides say enough, until one of them is called by their name.
	const named = others.size > 1 || mentioned.some((person) => others.has(person));

	return {
		chat: chat
			.map(({ mine, person, text }): Line => ({
				mine,
				text: clip(rename(mask(text.trim())), CLAIM_MAX),
				...(named && !mine && { name: nameOf(person) })
			}))
			.filter(({ text }) => text),
		// It's told to leave them out. As they're spelled, because here a "will" is no name.
		correction: rename(hide(people, correction, false))
	};
}
