import { expect, test } from 'vitest';
import { disguise } from './disguise.ts';

const says = (person: number, text: string) => ({ mine: person === 0, person, text });

test('everyone in a group has a name of their own, also where others mention them', () => {
	const { chat, correction } = disguise(
		[],
		[says(1, 'who took it'), says(2, 'ask {1} {1}'), says(0, 'or @{3}'), says(1, 'no, {3}')],
		'Uhh, actually, {1}.'
	);
	const [first, second, mine, last] = chat;
	expect(first.name).toMatch(/^\w+$/);
	expect(second.name).not.toBe(first.name);
	expect(last.name).toBe(first.name);
	expect(mine.name).toBeUndefined();
	expect(second.text).toBe(`ask ${first.name}`);
	expect(mine.text).toBe(`or @${last.text.slice(4)}`);
	expect([first.name, second.name]).not.toContain(last.text.slice(4));
	expect(correction).toBe(`Uhh, actually, ${first.name}.`);
});

test('between two people the sides are enough', () => {
	const { chat } = disguise([], [says(0, 'did {2} call'), says(1, 'no')], '');
	expect(chat.map(({ name }) => name)).toEqual([undefined, undefined]);
	expect(chat[0].text).not.toMatch(/[{}█]/);
});

test('unless one of them is called by their name', () => {
	const { chat } = disguise([], [says(0, '{1} you cried'), says(1, 'allergies')], '');
	expect(chat[0].text).toBe(`${chat[1].name} you cried`);
});

test('a real name the AI forgot is replaced too', () => {
	const people = [
		{ person: 0, names: ['You', 'Will'] },
		{ person: 1, names: ['Big Mike', 'Mike', 'mikey'] },
		{ person: 2, names: ['Kev 🦍', 'Kevin', 'k.v+'] },
		{ person: 3, names: ['田中'] }
	];
	const { chat, correction } = disguise(
		people,
		[says(2, 'MIKEY you owe kevin, k.v+ and big mike'), says(1, 'you mikeys! 田中は will')],
		'Uhh, actually, Mike will'
	);
	const [kevin, mike] = chat.map(({ name }) => name);
	expect(chat[0].text).toBe(`${mike} you owe ${kevin}, ${kevin} and ${mike}`);
	expect(chat[1].text).toMatch(/^you mikeys! \w+は \w+$/);
	expect(chat[1].text).not.toMatch(/will/);
	expect(correction).toBe(`Uhh, actually, ${mike} will`);
});

test('a part of a name counts, as it’s spelled', () => {
	const people = [
		{ person: 1, names: ['Rohit K'] },
		{ person: 2, names: ['Big Mike'] }
	];
	const { chat, correction } = disguise(
		people,
		[says(1, 'big if true, Mike'), says(2, 'k')],
		'Uhh, actually, Rohit’s big column'
	);
	expect(chat[0].text).toBe(`big if true, ${chat[1].name}`);
	expect(chat[1].text).toBe('k');
	expect(correction).toBe(`Uhh, actually, ${chat[0].name}’s big column`);
});

test('names with signs or digits in them', () => {
	const people = [
		{ person: 1, names: ['Anne-Marie (work)', 'a/b|c [x]', '2'] },
		{ person: 2, names: ['+44 20 7946 0958', '^_^', ''] }
	];
	const { chat } = disguise(people, [says(1, 'hi {2}'), says(2, 'anne-marie (work) ^_^ 2')], '');
	const [anne, other] = chat.map(({ name }) => name);
	expect(chat[0].text).toBe(`hi ${other}`);
	expect(chat[1].text).toBe(`${anne} ${other} ${anne}`);
});

const mask = (text: string) => disguise([], [says(1, text)], '').chat[0].text;

test.each([
	['call me on +91 98765 43210 ok?', 'call me on ███ ok?'],
	['(020) 7946-0958', '(███'],
	['write to jo.b+x@example.co.uk', 'write to ███'],
	['look https://example.com/a?b=1 lol', 'look ███ lol'],
	['add me t.me/exampleuser ok', 'add me ███ ok'],
	['instagram.com/exampleuser', '███'],
	['@chlo.bennett said so', '███ said so'],
	['ok but ███ ███ never', 'ok but ███ never']
])('%s', (text, masked) => expect(mask(text)).toBe(masked));

test.each([
	'be there at 19:30',
	'I have 1,000,000 problems',
	'since 2019 @ work',
	'5 min 😭',
	'ok.so he/she left',
	'and/or 24/7'
])('%s stays', (text) => expect(mask(text)).toBe(text));

const people = (...names: string[][]) => names.map((names, at) => ({ person: at + 1, names }));

test('a name inside contact details doesn’t keep the rest of them', () => {
	const { chat, correction } = disguise(
		people(['Mike', '@big.mike']),
		[says(1, '@mike_newton mike@newton.com @big.mike t.me/mike')],
		'Uhh, actually, @mike_newton'
	);
	expect(chat[0].text).toBe(`███ ${chat[0].name} ███`);
	expect(correction).toBe('Uhh, actually, ███');
});

test('the longer name wins, whoever it is, and nobody is guessed', () => {
	const { chat } = disguise(
		people(['Alex'], ['Alex Li'], ['Sam P'], ['Sam Q']),
		[says(1, 'ask Alex Li or Li'), says(2, 'alex? or Sam')],
		''
	);
	const [alex, li] = chat.map(({ name }) => name);
	expect(chat[0].text).toBe(`ask ${li} or ${li}`);
	expect(chat[1].text).toBe(`${alex}? or ███`);
});

test('names count with a capital in the joke, and next to scripts without spaces', () => {
	const { chat, correction } = disguise(
		people(['mikey'], ['Rohit']),
		[says(1, 'Rohitは何時？'), says(2, 'mikey何')],
		'Uhh, actually, Mikey’s late'
	);
	const [mike, rohit] = chat.map(({ name }) => name);
	expect(chat.map(({ text }) => text)).toEqual([`${rohit}は何時？`, `${mike}何`]);
	expect(correction).toBe(`Uhh, actually, ${mike}’s late`);
});

test('no two people share a name', () => {
	const { chat } = disguise(
		[],
		[1, 21, 41, 61].map((person) => says(person, 'hi')),
		''
	);
	expect(new Set(chat.map(({ name }) => name)).size).toBe(4);
	// 30 people for 20 names.
	const crowd = [0, 1, 2, 3, 4].map((line) =>
		says(1, [1, 2, 3, 4, 5, 6].map((at) => `{${line * 6 + at}}`).join(' , '))
	);
	const called = disguise([], crowd, '').chat.flatMap(({ text }) => text.split(' , '));
	const names = called.filter((name) => name !== '███');
	expect(names).toHaveLength(20);
	expect(new Set(names).size).toBe(20);
});

test('a username or address in the joke goes in any case', () => {
	const { correction } = disguise(
		people(['@Mike_Newton', 'Mike@Example.com']),
		[],
		'Uhh, actually, @mike_newton and mike@example.com'
	);
	expect(correction).not.toMatch(/mike|newton|example/i);
});

test.each(['İpek', 'İbrahim', 'Νίκος', 'ΝΊΚΟΣ', 'Zoë', 'Zoe\u0308', 'Straße', 'Iğdır'])(
	'%s doesn’t stay',
	(name) => {
		const { chat, correction } = disguise(
			people([name]),
			[says(1, `ask ${name} ok`)],
			`Uhh, ${name}.`
		);
		expect(chat[0].text).toBe(`ask ${chat[0].name} ok`);
		expect(correction).toBe(`Uhh, ${chat[0].name}.`);
	}
);

test('a spelling that fits nobody for sure is blacked out', () => {
	const { chat } = disguise(people(['Νίκος']), [says(1, 'ask νίκοσ ok')], '');
	expect(chat[0].text).toBe('ask ███ ok');
});
