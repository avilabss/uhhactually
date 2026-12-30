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
