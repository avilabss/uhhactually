/** Each expert has a gallery of their own; `wall` is its colour, dark enough for white text. */
export const experts = {
	'The Physicist': { wall: '#2e4ba6' },
	'The Biologist': { wall: '#1f6b4c' },
	'The Historian': { wall: '#7d3c1f' },
	'The Lawyer': { wall: '#7a1f35' },
	'The Sysadmin': { wall: '#4b2f86' },
	'The Linguist': { wall: '#2e4ba6' },
	'The Statistician': { wall: '#0f6273' },
	'The Accountant': { wall: '#1f6b4c' },
	'The Philosopher': { wall: '#4b2f86' },
	'The Geographer': { wall: '#0f6273' },
	'The Chef': { wall: '#a32a1c' },
	'The Health and Safety Officer': { wall: '#8a4b00' }
} as const;

export type Expert = keyof typeof experts;
export const expertNames = Object.keys(experts) as [Expert, ...Expert[]];
