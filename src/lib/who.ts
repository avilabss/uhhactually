/** Who said it, as it reads in “What did … say this time?”. The key is what the AI gets. */
export const people = {
	someone: 'they',
	friend: 'my friend',
	partner: 'my partner',
	parent: 'my parent',
	sibling: 'my sibling',
	boss: 'my boss',
	coworker: 'my coworker',
	ex: 'my ex',
	me: 'I'
} as const;

export type Who = keyof typeof people;
export const whoNames = Object.keys(people) as [Who, ...Who[]];
