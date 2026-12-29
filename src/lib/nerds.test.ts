import { expect, test } from 'vitest';
import { formatNerds } from './nerds.ts';

test.each([
	[0, '0 nerds'],
	[1, '1 millinerd'],
	[2, '2 nerds'],
	[999, '999 nerds'],
	[1_000, '1 kilonerd'],
	[1_290, '1.29 kilonerds'],
	[999_999, '999.99 kilonerds'],
	[2_500_000, '2.5 meganerds']
])('%i likes are %s', (likes, text) => {
	expect(formatNerds(likes)).toBe(text);
});
