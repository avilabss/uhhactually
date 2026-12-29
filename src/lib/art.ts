import type { Expert } from './experts.ts';

export type Piece = {
	credit: string;
	source: string;
	alt: string;
	/** Moves: a loop from a silent film, with a still for people who asked for less motion. */
	clip?: true;
	/** Where glasses go: middle and width in % of the picture, and the tilt of the head in degrees. */
	eyes?: { x: number; y: number; width: number; tilt: number };
	/** Hangs only in this expert's gallery. */
	expert?: Expert;
};

const commons = 'https://commons.wikimedia.org/wiki/File:';
const met = 'https://www.metmuseum.org/art/collection/search/';

/** All in the public domain. IDs are stored with corrections: add pieces, but never rename one. */
export const art = {
	mocking: {
		credit: 'Joseph Ducreux, self-portrait as a mocker, about 1793',
		source: `${commons}Ducreux1.jpg`,
		alt: 'A smug man in a tall hat points straight at you',
		eyes: { x: 43, y: 27.5, width: 19, tilt: -10 }
	},
	silence: {
		credit: 'Joseph Ducreux, self-portrait called The Silence, 1790s',
		source: `${commons}Joseph_Ducreux_-_Selfportrait,_called_Le_Silence_(The_Silence)_-_NM_7495_-_Nationalmuseum.jpg`,
		alt: 'A man in a tall hat holds a finger to his lips',
		eyes: { x: 58, y: 33, width: 21.5, tilt: 0 }
	},
	yawning: {
		credit: 'Joseph Ducreux, self-portrait, yawning, by 1783',
		source: `${commons}Joseph_Ducreux_-_Self-Portrait,_Yawning_-_71.PA.56_-_J._Paul_Getty_Museum.jpg`,
		alt: 'A man in a red coat stretches and yawns enormously',
		eyes: { x: 48.8, y: 29.2, width: 16.5, tilt: -11 }
	},
	scriverius: {
		credit: 'Frans Hals, Petrus Scriverius, 1626',
		source: `${met}436619`,
		alt: 'A bearded man in a huge ruff looks at you with suspicion',
		eyes: { x: 50.6, y: 34.1, width: 20, tilt: -5 }
	},
	ruff: {
		credit: 'Frans Hals, Portrait of a Bearded Man with a Ruff, 1625',
		source: `${met}436617`,
		alt: 'A bearded man in a ruff lays a hand on his chest',
		eyes: { x: 48.9, y: 23.3, width: 17, tilt: -7 }
	},
	cavalier: {
		credit: 'Frans Hals, The Laughing Cavalier, 1624',
		source: `${commons}Frans_Hals_–_The_Laughing_Cavalier.jpg`,
		alt: 'A man with an upturned moustache smirks under a wide hat',
		eyes: { x: 39.6, y: 27, width: 15.5, tilt: -10 }
	},
	jurist: {
		credit: 'Giuseppe Arcimboldo, The Lawyer, 1566',
		source: `${commons}The_Lawyer,_possibly_Ulrich_Zasius,_1461-1536,_humanist,_jurist_(Giuseppe_Arcimboldo)_-_Nationalmuseum_-_15897.jpg`,
		alt: 'A lawyer whose face is made of plucked poultry and a fish',
		eyes: { x: 40, y: 22.5, width: 22, tilt: 3 },
		expert: 'The Lawyer'
	},
	geographer: {
		credit: 'Johannes Vermeer, The Geographer, 1669',
		source: `${commons}Johannes_Vermeer_-_The_Geographer_-_Google_Art_Project.jpg`,
		alt: 'A geographer looks up from his maps, compass in hand',
		eyes: { x: 26, y: 30.5, width: 11, tilt: 3 },
		expert: 'The Geographer'
	},
	cats: {
		credit: 'The Boxing Cats, Edison film, 1894',
		source: `${commons}The_Boxing_Cats_(Prof._Welton's)_(1894)_Best_Picture_Quality_Available.webm`,
		alt: 'Two cats in boxing gloves fight in a small ring',
		clip: true
	},
	swallow: {
		credit: 'The Big Swallow, James Williamson, 1901',
		source: `${commons}The_Big_Swallow_(1901).ogv`,
		alt: 'A man argues with the camera, closer and closer',
		clip: true
	},
	laugh: {
		credit: 'The Big Swallow, James Williamson, 1901',
		source: `${commons}The_Big_Swallow_(1901).ogv`,
		alt: 'A man chews, very pleased with himself',
		clip: true
	},
	sneeze: {
		credit: 'Fred Ott’s Sneeze, Edison film, 1894',
		source: `${commons}Fred_Ott_Sneeze_L.gif`,
		alt: 'A man with a moustache builds up to a sneeze',
		clip: true
	}
} as const satisfies Record<string, Piece>;

export type ArtId = keyof typeof art;
export const artIds = Object.keys(art) as [ArtId, ...ArtId[]];

const files = import.meta.glob<string>('./art/*.webp', {
	eager: true,
	query: '?url',
	import: 'default'
});

export const artUrl = (id: ArtId, variant: '' | '-still' | '-thumb' = '') =>
	files[`./art/${id}${variant}.webp`];

export function pickArt(expert: Expert): ArtId {
	const hangs = artIds.filter((id) => {
		const piece: Piece = art[id];
		return !piece.expert || piece.expert === expert;
	});
	return hangs[Math.floor(Math.random() * hangs.length)];
}
