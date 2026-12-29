import { expect, test } from 'vitest';
import { countWords, unbreakable } from './breaks.ts';

test('punctuation never starts a line, and an opening quote never ends one', () => {
	expect(unbreakable('Uhh, actually, “last” means final, (or 80%) isn’t it?')).toEqual([
		'Uhh, ',
		'actually, ',
		'“last” ',
		'means ',
		'final, ',
		'(or ',
		'80%) ',
		'isn’t ',
		'it?'
	]);
	expect(unbreakable('"Sorry" 😀')).toEqual(['"Sorry" ', '😀']);
});

test('Japanese can break between words, and has words to count', () => {
	const text = 'えーと、「五分」は距離ではない。';
	expect(unbreakable(text).join('')).toBe(text);
	expect(unbreakable(text).length).toBeGreaterThan(4);
	for (const part of unbreakable(text)) expect(part).not.toMatch(/^[、。」]|「$/);
	expect(countWords(text)).toBeGreaterThan(4);
});
