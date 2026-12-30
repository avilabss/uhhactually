import type { Line } from '../chat.ts';
import { CLAIM_MAX } from '../levels.ts';
import { clip } from './clip.ts';
import { PRIVATE } from './private.ts';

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
	'[\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Hangul}\\p{Script=Thai}]';
const LETTER = `(?!${NO_SPACES})[\\p{L}\\p{N}]`;

const PERSON = /\{(\d+)\}/g;
const HIDDEN = '███';

/** Finds these as whole words, the longest first: "Alex Li" before "Alex". Nothing in {2}. */
function wordsOf(names: Iterable<string>) {
	const found = [...names]
		.sort((a, b) => b.length - a.length)
		.map((name) => {
			const exactly = name.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
			return `(?<!${LETTER}|\\{)${exactly}(?!${LETTER})`;
		});
	return found.join('|') || '(?!)';
}

/**
 * Finds the names the AI read but left standing, and puts the person's number there. One search for
 * everything, so that what's found first can't cut the rest of it in two.
 */
function finder(people: Person[]) {
	/** By how it's written without capitals. Two people can be called the same. */
	const whole = new Map<string, Set<number>>();
	const parts = new Map<string, Set<number>>();
	// As they're spelled, because some letters are others without capitals, such as the İ in İpek.
	const wholeSpelled = new Set<string>();
	const partsSpelled = new Set<string>();
	const add = (to: typeof whole, spelled: Set<string>, name: string, person: number) => {
		spelled.add(name);
		const key = name.toLowerCase();
		to.set(key, (to.get(key) ?? new Set()).add(person));
	};
	for (const { person, names } of people)
		for (const name of names.map((name) => name.trim().normalize())) {
			// WhatsApp lists the one who took the screenshot as "You".
			if (!name || /^(you|me|i)$/i.test(name)) continue;
			add(whole, wholeSpelled, name, person);
			// For "Rohit" when it only listed "Rohit K". Not the K, which is also short for okay.
			for (const part of name.split(/[^\p{L}]+/u))
				if (part.length > 1) add(parts, partsSpelled, part, person);
		}
	const all = new RegExp(
		`(?<contact>${PRIVATE})|(?<whole>${wordsOf(wholeSpelled)})|(?<part>${wordsOf(partsSpelled)})`,
		'giu'
	);

	/** In a chat most people type without capitals, so there a full name counts in any case. */
	return (text: string, anyCase: boolean) =>
		text.normalize().replace(all, (found: string, ...rest) => {
			const { contact, part } = rest.at(-1) as Record<string, string | undefined>;
			const key = found.toLowerCase();
			const persons = whole.get(key) ?? (part ? parts.get(key) : undefined);
			// Rather nobody than the wrong one.
			const hidden = persons?.size === 1 ? `{${[...persons][0]}}` : HIDDEN;
			if (contact || !persons) return hidden;
			// Otherwise "big" would be Big Mike, and every "will" in a joke a Will.
			const spelled = part ? partsSpelled : wholeSpelled;
			const isName = spelled.has(found) || /^\p{Lu}/u.test(found) || (anyCase && !part);
			return isName ? hidden : found;
		});
}

/** Gives everyone in a chat a made-up name, and blacks out what else could tell who they are. */
export function disguise(people: Person[], numbered: Numbered[], correction: string) {
	const find = finder(people);
	const tidy = (text: string) =>
		text
			// A first and a last name are one person.
			.replace(/(\{\d+\})(?: \1)+/g, '$1')
			.replace(/█+(?: █+)+/g, HIDDEN);
	const chat = numbered
		.map((line) => ({ ...line, text: tidy(find(line.text.trim(), true)) }))
		.filter(({ text }) => text);
	// It's told to leave names out, but may forget.
	const joke = tidy(find(correction, false));

	const others = new Set(chat.filter(({ mine }) => !mine).map(({ person }) => person));
	const mentioned = [...chat.map(({ text }) => text), joke].flatMap((text) =>
		[...text.matchAll(PERSON)].map(([, person]) => Number(person))
	);
	const shuffled = NAMES.map((name) => ({ name, at: Math.random() })).sort((a, b) => a.at - b.at);
	// Whoever writes comes first, in case there are more people than names.
	const names = new Map(
		[...new Set([...others, ...mentioned])].map((person, at) => [person, shuffled[at]?.name])
	);
	const rename = (text: string) =>
		text.replace(PERSON, (_, person) => names.get(Number(person)) ?? HIDDEN);
	// Between two people the sides say enough, until one of them is called by their name.
	const named = others.size > 1 || mentioned.some((person) => others.has(person));

	return {
		chat: chat.map(({ mine, person, text }): Line => ({
			mine,
			text: clip(rename(text), CLAIM_MAX),
			...(named && !mine && { name: names.get(person) })
		})),
		correction: rename(joke)
	};
}
