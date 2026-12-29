import { expect, test } from 'vitest';
import { mask } from './mask.ts';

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
