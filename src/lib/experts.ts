/**
 * Each expert has a gallery of their own; `wall` is its colour, dark enough for white text.
 * `busy` is what they're up to while the visitor waits, short enough to read in a second.
 */
export const experts = {
	'The Physicist': { wall: '#2e4ba6', busy: 'is timing you' },
	'The Biologist': { wall: '#1f6b4c', busy: 'is taking a sample' },
	'The Historian': { wall: '#7d3c1f', busy: 'remembers it differently' },
	'The Lawyer': { wall: '#7a1f35', busy: 'objects' },
	'The Sysadmin': { wall: '#4b2f86', busy: 'is sighing' },
	'The Linguist': { wall: '#9c1f63', busy: 'is wincing' },
	'The Statistician': { wall: '#0f6273', busy: 'wants a bigger sample' },
	'The Accountant': { wall: '#46600f', busy: 'is checking your receipts' },
	'The Philosopher': { wall: '#4b2f86', busy: 'is defining “is”' },
	'The Geographer': { wall: '#0f6273', busy: 'is looking you up' },
	'The Chef': { wall: '#a32a1c', busy: 'sent it back' },
	'The Health and Safety Officer': { wall: '#8a4b00', busy: 'is fetching cones' }
} as const;

export type Expert = keyof typeof experts;
export const expertNames = Object.keys(experts) as [Expert, ...Expert[]];
