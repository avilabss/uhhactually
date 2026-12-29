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
	'The Health and Safety Officer': { wall: '#8a4b00', busy: 'is fetching cones' },
	'The Reddit Mod': { wall: '#a8320a', busy: 'is locking this thread' },
	'The Gym Bro': { wall: '#1d5c8f', busy: 'is between sets' },
	'The Group Chat Admin': { wall: '#0d6b5e', busy: 'has seen this' },
	'The Astrologer': { wall: '#5a2a8c', busy: 'is blaming Mercury' },
	'The Older Sibling': { wall: '#8c2f4b', busy: 'is telling Mum' }
} as const;

/** The AI never picks these: they turn up by themselves, for one correction in RARE_ODDS. */
export const rareExperts = {
	'The Pigeon': { wall: '#3d4a5c', busy: 'is looking at you sideways' },
	'The Medieval Peasant': { wall: '#5b4413', busy: 'is frightened of your phone' },
	'You, Ten Years From Now': { wall: '#1a1a2e', busy: 'is shaking your head' }
} as const;

/** Rare enough to screenshot, common enough that with a few friends someone has seen one. */
export const RARE_ODDS = 100;

type Common = keyof typeof experts;
export type Rare = keyof typeof rareExperts;
export type Expert = Common | Rare;
export const expertNames = Object.keys(experts) as [Common, ...Common[]];
export const rareNames = Object.keys(rareExperts) as [Rare, ...Rare[]];

export const isRare = (expert: Expert): expert is Rare => expert in rareExperts;

const walls: Partial<Record<string, { wall: string }>> = { ...experts, ...rareExperts };
/** After going back a version, a correction can be by an expert this one doesn't know. */
export const wallOf = (expert: Expert) => (walls[expert] ?? experts['The Physicist']).wall;
