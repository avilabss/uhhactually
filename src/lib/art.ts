import type { Expert } from './experts.ts';

/** What the AI chooses from for the look on the expert's face. Each needs a few pieces, or people see the same one again. */
export const moods = [
	'suspicious',
	'bored',
	'disgusted',
	'outraged',
	'horrified',
	'heartbroken',
	'laughing',
	'scheming',
	'unhinged'
] as const;
export type Mood = (typeof moods)[number];

export type Piece = {
	credit: string;
	source: string;
	alt: string;
	/** Moves: a loop from an old film, made by scripts/add-clip.sh. */
	clip?: true;
	/** The clip starts over at its end, where those from the script go backwards. */
	oneWay?: true;
	moods: readonly Mood[];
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
		moods: ['laughing', 'scheming'],
		eyes: { x: 43, y: 27.5, width: 19, tilt: -10 }
	},
	silence: {
		credit: 'Joseph Ducreux, self-portrait called The Silence, 1790s',
		source: `${commons}Joseph_Ducreux_-_Selfportrait,_called_Le_Silence_(The_Silence)_-_NM_7495_-_Nationalmuseum.jpg`,
		alt: 'A man in a tall hat holds a finger to his lips',
		moods: ['scheming', 'suspicious'],
		eyes: { x: 58, y: 33, width: 21.5, tilt: 0 }
	},
	yawning: {
		credit: 'Joseph Ducreux, self-portrait, yawning, by 1783',
		source: `${commons}Joseph_Ducreux_-_Self-Portrait,_Yawning_-_71.PA.56_-_J._Paul_Getty_Museum.jpg`,
		alt: 'A man in a red coat stretches and yawns enormously',
		moods: ['bored'],
		eyes: { x: 48.8, y: 29.2, width: 16.5, tilt: -11 }
	},
	scriverius: {
		credit: 'Frans Hals, Petrus Scriverius, 1626',
		source: `${met}436619`,
		alt: 'A bearded man in a huge ruff looks at you with suspicion',
		moods: ['suspicious', 'disgusted'],
		eyes: { x: 50.6, y: 34.1, width: 20, tilt: -5 }
	},
	ruff: {
		credit: 'Frans Hals, Portrait of a Bearded Man with a Ruff, 1625',
		source: `${met}436617`,
		alt: 'A bearded man in a ruff lays a hand on his chest',
		moods: ['heartbroken', 'disgusted'],
		eyes: { x: 48.9, y: 23.3, width: 17, tilt: -7 }
	},
	cavalier: {
		credit: 'Frans Hals, The Laughing Cavalier, 1624',
		source: `${commons}Frans_Hals_–_The_Laughing_Cavalier.jpg`,
		alt: 'A man with an upturned moustache smirks under a wide hat',
		moods: ['laughing', 'scheming'],
		eyes: { x: 39.6, y: 27, width: 15.5, tilt: -10 }
	},
	jurist: {
		credit: 'Giuseppe Arcimboldo, The Lawyer, 1566',
		source: `${commons}The_Lawyer,_possibly_Ulrich_Zasius,_1461-1536,_humanist,_jurist_(Giuseppe_Arcimboldo)_-_Nationalmuseum_-_15897.jpg`,
		alt: 'A lawyer whose face is made of plucked poultry and a fish',
		moods: ['suspicious', 'disgusted'],
		eyes: { x: 40, y: 22.5, width: 22, tilt: 3 },
		expert: 'The Lawyer'
	},
	geographer: {
		credit: 'Johannes Vermeer, The Geographer, 1669',
		source: `${commons}Johannes_Vermeer_-_The_Geographer_-_Google_Art_Project.jpg`,
		alt: 'A geographer looks up from his maps, compass in hand',
		moods: ['bored', 'suspicious'],
		eyes: { x: 26, y: 30.5, width: 11, tilt: 3 },
		expert: 'The Geographer'
	},
	cats: {
		credit: 'The Boxing Cats, Edison film, 1894',
		source: `${commons}The_Boxing_Cats_(Prof._Welton's)_(1894)_Best_Picture_Quality_Available.webm`,
		alt: 'Two cats in boxing gloves fight in a small ring',
		moods: ['outraged', 'unhinged', 'laughing'],
		clip: true,
		oneWay: true
	},
	swallow: {
		credit: 'The Big Swallow, James Williamson, 1901',
		source: `${commons}The_Big_Swallow_(1901).ogv`,
		alt: 'A man argues with the camera, closer and closer',
		moods: ['outraged', 'suspicious'],
		clip: true,
		oneWay: true
	},
	laugh: {
		credit: 'The Big Swallow, James Williamson, 1901',
		source: `${commons}The_Big_Swallow_(1901).ogv`,
		alt: 'A man chews, very pleased with himself',
		moods: ['laughing', 'unhinged'],
		clip: true,
		oneWay: true
	},
	sneeze: {
		credit: 'Fred Ott’s Sneeze, Edison film, 1894',
		source: `${commons}Fred_Ott_Sneeze_L.gif`,
		alt: 'A man with a moustache builds up to a sneeze',
		moods: ['horrified', 'disgusted'],
		clip: true,
		oneWay: true
	},
	letter: {
		credit: 'Nosferatu, F. W. Murnau, 1922',
		source: 'https://archive.org/details/Nosferatu1922_58',
		alt: 'A pale count reads a letter and looks up from it at you, not blinking',
		clip: true,
		moods: ['suspicious', 'scheming'],
		eyes: { x: 46.5, y: 52.5, width: 30, tilt: -9 }
	},
	stunned: {
		credit: 'Nosferatu, F. W. Murnau, 1922',
		source: 'https://archive.org/details/Nosferatu1922_58',
		alt: 'A young man with wild hair stares, slowly understanding',
		clip: true,
		moods: ['horrified'],
		eyes: { x: 53.3, y: 43, width: 27, tilt: 0 }
	},
	glee: {
		credit: 'Nosferatu, F. W. Murnau, 1922',
		source: 'https://archive.org/details/Nosferatu1922_58',
		alt: 'A bald man chuckles over his post',
		clip: true,
		moods: ['laughing', 'scheming']
	},
	window: {
		credit: 'Nosferatu, F. W. Murnau, 1922',
		source: 'https://archive.org/details/Nosferatu1922_58',
		alt: 'A vampire stands at a window, hands on the bars',
		clip: true,
		moods: ['suspicious', 'unhinged'],
		eyes: { x: 49, y: 26, width: 15, tilt: -4 }
	},
	loom: {
		credit: 'Nosferatu, F. W. Murnau, 1922',
		source: 'https://archive.org/details/Nosferatu1922_58',
		alt: 'A vampire leans on a bed and waits for you to finish',
		clip: true,
		moods: ['bored', 'suspicious'],
		eyes: { x: 26.5, y: 35.5, width: 18, tilt: -8 }
	},
	pleading: {
		credit: 'Nosferatu, F. W. Murnau, 1922',
		source: 'https://archive.org/details/Nosferatu1922_58',
		alt: 'An old man begs, then bites his fingers',
		clip: true,
		moods: ['heartbroken', 'unhinged']
	},
	miser: {
		credit: 'The Cabinet of Dr. Caligari, Robert Wiene, 1920',
		source: `${commons}The_Cabinet_of_Dr._Caligari_(1920).webm`,
		alt: 'An old man in round glasses clutches a little bell',
		clip: true,
		moods: ['suspicious', 'scheming']
	},
	wake: {
		credit: 'The Cabinet of Dr. Caligari, Robert Wiene, 1920',
		source: `${commons}The_Cabinet_of_Dr._Caligari_(1920).webm`,
		alt: 'A sleepwalker opens his eyes, not pleased to be awake',
		clip: true,
		moods: ['bored', 'unhinged'],
		eyes: { x: 54, y: 52, width: 50, tilt: 1 }
	},
	glare: {
		credit: 'The Cabinet of Dr. Caligari, Robert Wiene, 1920',
		source: `${commons}The_Cabinet_of_Dr._Caligari_(1920).webm`,
		alt: 'An unshaven man glares, breathing',
		clip: true,
		moods: ['outraged', 'suspicious']
	},
	offended: {
		credit: 'The Cabinet of Dr. Caligari, Robert Wiene, 1920',
		source: `${commons}The_Cabinet_of_Dr._Caligari_(1920).webm`,
		alt: 'A man in a top hat lays a hand on his heart, deeply offended',
		clip: true,
		moods: ['heartbroken', 'disgusted']
	},
	spectacles: {
		credit: 'The Cabinet of Dr. Caligari, Robert Wiene, 1920',
		source: `${commons}The_Cabinet_of_Dr._Caligari_(1920).webm`,
		alt: 'A director takes his time putting his glasses right',
		clip: true,
		moods: ['suspicious', 'disgusted']
	},
	queen: {
		credit: 'The Cabinet of Dr. Caligari, Robert Wiene, 1920',
		source: `${commons}The_Cabinet_of_Dr._Caligari_(1920).webm`,
		alt: 'A woman in a crown looks you over, unimpressed',
		clip: true,
		moods: ['bored', 'suspicious']
	},
	awe: {
		credit: 'The Cabinet of Dr. Caligari, Robert Wiene, 1920',
		source: `${commons}The_Cabinet_of_Dr._Caligari_(1920).webm`,
		alt: 'A man in a hat looks up, mouth open',
		clip: true,
		moods: ['horrified']
	},
	mask: {
		credit: 'The Phantom of the Opera, Rupert Julian, 1925',
		source: `${commons}The_Phantom_of_the_Opera_(1925).webm`,
		alt: 'A masked man lays a hand on his chest',
		clip: true,
		moods: ['heartbroken'],
		eyes: { x: 39, y: 34.5, width: 26, tilt: 0 }
	},
	point: {
		credit: 'The Phantom of the Opera, Rupert Julian, 1925',
		source: `${commons}The_Phantom_of_the_Opera_(1925).webm`,
		alt: 'The Phantom points straight at you',
		clip: true,
		moods: ['outraged', 'laughing'],
		eyes: { x: 40.5, y: 23.5, width: 18, tilt: 0 }
	},
	unmasked: {
		credit: 'The Phantom of the Opera, Rupert Julian, 1925',
		source: `${commons}The_Phantom_of_the_Opera_(1925).webm`,
		alt: 'The Phantom comes closer, showing his teeth',
		clip: true,
		moods: ['horrified', 'unhinged', 'outraged']
	},
	folded: {
		credit: 'The Phantom of the Opera, Rupert Julian, 1925',
		source: `${commons}The_Phantom_of_the_Opera_(1925).webm`,
		alt: 'The Phantom has folded his arms and can wait',
		clip: true,
		moods: ['bored', 'outraged'],
		eyes: { x: 45, y: 27.5, width: 14, tilt: 0 }
	},
	fez: {
		credit: 'The Phantom of the Opera, Rupert Julian, 1925',
		source: `${commons}The_Phantom_of_the_Opera_(1925).webm`,
		alt: 'A man in evening dress has seen something',
		clip: true,
		moods: ['horrified', 'suspicious']
	},
	devil: {
		credit: 'Faust, F. W. Murnau, 1926',
		source: `${commons}Faust_(1926).webm`,
		alt: 'The devil grins at you from under a knitted cap',
		clip: true,
		moods: ['scheming', 'laughing']
	},
	cape: {
		credit: 'Faust, F. W. Murnau, 1926',
		source: `${commons}Faust_(1926).webm`,
		alt: 'The devil, hand on hip, enjoys this very much',
		clip: true,
		moods: ['scheming', 'laughing']
	},
	necklace: {
		credit: 'Faust, F. W. Murnau, 1926',
		source: `${commons}Faust_(1926).webm`,
		alt: 'The devil draws a necklace out of a box, slowly',
		clip: true,
		moods: ['scheming', 'laughing']
	},
	neighbour: {
		credit: 'Faust, F. W. Murnau, 1926',
		source: `${commons}Faust_(1926).webm`,
		alt: 'A woman takes in terrible news',
		clip: true,
		moods: ['heartbroken', 'horrified']
	},
	sip: {
		credit: 'Faust, F. W. Murnau, 1926',
		source: `${commons}Faust_(1926).webm`,
		alt: 'The devil has tasted something and won’t be finishing it',
		clip: true,
		moods: ['disgusted', 'bored']
	},
	taste: {
		credit: 'Faust, F. W. Murnau, 1926',
		source: `${commons}Faust_(1926).webm`,
		alt: 'The devil tastes a drink, catches fire a little, and disapproves',
		clip: true,
		moods: ['disgusted', 'suspicious']
	},
	marthe: {
		credit: 'Faust, F. W. Murnau, 1926',
		source: `${commons}Faust_(1926).webm`,
		alt: 'A woman holds her belly and roars with laughter',
		clip: true,
		moods: ['laughing']
	},
	hearty: {
		credit: 'Faust, F. W. Murnau, 1926',
		source: `${commons}Faust_(1926).webm`,
		alt: 'A man in a doublet throws back his head and laughs',
		clip: true,
		moods: ['laughing']
	},
	pig: {
		credit: 'The Dancing Pig, Pathé, 1907',
		source: `${commons}Le_cochon_danseur_(1907)_-_yt.webm`,
		alt: 'A pig in evening dress flaps its tongue',
		clip: true,
		moods: ['unhinged', 'laughing'],
		eyes: { x: 50, y: 28.5, width: 38, tilt: 0 }
	},
	teeth: {
		credit: 'The Dancing Pig, Pathé, 1907',
		source: `${commons}Le_cochon_danseur_(1907)_-_yt.webm`,
		alt: 'A pig in evening dress laughs with all its teeth',
		clip: true,
		moods: ['laughing', 'unhinged']
	},
	moon: {
		credit: 'A Trip to the Moon, Georges Méliès, 1902',
		source: 'https://archive.org/details/le-voyage-dans-la-lune-1902-georges-melies',
		alt: 'The man in the moon has a rocket in his eye',
		clip: true,
		moods: ['disgusted', 'heartbroken', 'outraged']
	},
	bighead: {
		credit: 'The Man with the Rubber Head, Georges Méliès, 1901',
		source: `${commons}L'homme_à_la_tête_en_caoutchouc_(1901).webm`,
		alt: 'A man’s head is pumped up like a balloon',
		clip: true,
		moods: ['outraged', 'unhinged', 'heartbroken']
	},
	heads: {
		credit: 'The Four Troublesome Heads, Georges Méliès, 1898',
		source: `${commons}Un_homme_de_tête_(1898).webm`,
		alt: 'A man takes off his head and puts it next to his others',
		clip: true,
		moods: ['unhinged', 'bored']
	},
	skeleton: {
		credit: 'The Merry Skeleton, Lumière, 1898',
		source: `${commons}Le_Squelette_Joyeux_-_Film_1898.webm`,
		alt: 'A skeleton dances until it falls apart',
		clip: true,
		moods: ['unhinged', 'heartbroken']
	},
	feast: {
		credit: 'Dream of a Rarebit Fiend, Edwin S. Porter, 1906',
		source: 'https://archive.org/details/dream-of-a-rarebit-fiend-1906',
		alt: 'A man in a top hat drinks, and pours another',
		clip: true,
		moods: ['heartbroken', 'bored']
	},
	bed: {
		credit: 'Dream of a Rarebit Fiend, Edwin S. Porter, 1906',
		source: 'https://archive.org/details/dream-of-a-rarebit-fiend-1906',
		alt: 'A bed spins with someone in it',
		clip: true,
		moods: ['unhinged', 'horrified']
	},
	vane: {
		credit: 'Dream of a Rarebit Fiend, Edwin S. Porter, 1906',
		source: 'https://archive.org/details/dream-of-a-rarebit-fiend-1906',
		alt: 'A man in a nightshirt hangs from a weathervane',
		clip: true,
		moods: ['horrified', 'unhinged']
	},
	hat: {
		credit: 'How a Mosquito Operates, Winsor McCay, 1912',
		source: 'https://archive.org/details/silent-how-a-mosquito-operates',
		alt: 'A mosquito with a briefcase raises its hat',
		clip: true,
		moods: ['bored', 'scheming']
	},
	gertie: {
		credit: 'Gertie the Dinosaur, Winsor McCay, 1914',
		source: `${commons}Winsor_McCay_(1914)Gertie_the_Dinosaur.webm`,
		alt: 'A dinosaur dances on two legs',
		clip: true,
		moods: ['laughing', 'unhinged']
	},
	sulk: {
		credit: 'Gertie the Dinosaur, Winsor McCay, 1914',
		source: `${commons}Winsor_McCay_(1914)Gertie_the_Dinosaur.webm`,
		alt: 'A dinosaur has been told off, and cries',
		clip: true,
		moods: ['heartbroken'],
		eyes: { x: 50.5, y: 7.5, width: 17, tilt: 0 }
	},
	bath: {
		credit: 'Max Takes a Bath, Max Linder, 1910',
		source: `${commons}Max_prend_un_bain_(1910).webm`,
		alt: 'A gentleman explains something from his bath',
		clip: true,
		moods: ['bored', 'laughing']
	},
	nails: {
		credit: 'Strictly Personal, US Army training film, 1940s',
		source: 'https://archive.org/details/gov.archives.arc.36777',
		alt: 'A woman files her nails while you talk',
		clip: true,
		moods: ['bored', 'disgusted']
	},
	yawn: {
		credit: 'Strictly Personal, US Army training film, 1940s',
		source: 'https://archive.org/details/gov.archives.arc.36777',
		alt: 'A woman yawns in the middle of a lecture',
		clip: true,
		moods: ['bored']
	},
	nerves: {
		credit: 'Strictly Personal, US Army training film, 1940s',
		source: 'https://archive.org/details/gov.archives.arc.36777',
		alt: 'A woman bites her nails',
		clip: true,
		moods: ['horrified', 'suspicious'],
		eyes: { x: 58.5, y: 33.5, width: 20, tilt: 0 }
	},
	judge: {
		credit: 'Strictly Personal, US Army training film, 1940s',
		source: 'https://archive.org/details/gov.archives.arc.36777',
		alt: 'A woman behind a desk hears you out, eyes closed',
		clip: true,
		moods: ['disgusted', 'suspicious', 'bored'],
		eyes: { x: 52, y: 25.5, width: 18, tilt: 0 }
	},
	dread: {
		credit: 'Strictly Personal, US Army training film, 1940s',
		source: 'https://archive.org/details/gov.archives.arc.36777',
		alt: 'A woman with a hand to her face dreads what’s coming',
		clip: true,
		moods: ['horrified', 'heartbroken']
	},
	lecture: {
		credit: 'Duck and Cover, US Civil Defense film, 1951',
		source: 'https://archive.org/details/171-66',
		alt: 'A teacher tells the class something for their own good',
		clip: true,
		moods: ['outraged', 'bored']
	},
	reading: {
		credit: 'If You Work for Yourself…, US Information Agency film',
		source: 'https://archive.org/details/306-760',
		alt: 'A man reads the small print',
		clip: true,
		moods: ['suspicious', 'bored'],
		eyes: { x: 53, y: 47, width: 33, tilt: 0 }
	},
	peek: {
		credit: 'Interplanetary Travel, US Information Agency cartoon',
		source: 'https://archive.org/details/306-6376_spanish',
		alt: 'Two enormous eyes look over the edge of a book',
		clip: true,
		moods: ['suspicious', 'scheming'],
		eyes: { x: 50, y: 36, width: 44, tilt: -5 }
	},
	specs: {
		credit: 'Interplanetary Travel, US Information Agency cartoon',
		source: 'https://archive.org/details/306-6376_spanish',
		alt: 'A dog in a jumpsuit lifts his glasses and can’t believe it',
		clip: true,
		moods: ['horrified', 'disgusted']
	},
	giggle: {
		credit: 'Interplanetary Travel, US Information Agency cartoon',
		source: 'https://archive.org/details/306-6376_spanish',
		alt: 'A dog floats in space, laughing at his post',
		clip: true,
		moods: ['laughing']
	},
	scold: {
		credit: 'Interplanetary Travel, US Information Agency cartoon',
		source: 'https://archive.org/details/306-6376_spanish',
		alt: 'A police dog wags his finger and shouts',
		clip: true,
		moods: ['outraged', 'suspicious']
	},
	scheme: {
		credit: 'Interplanetary Travel, US Information Agency cartoon',
		source: 'https://archive.org/details/306-6376_spanish',
		alt: 'A frog in uniform mutters on a small screen',
		clip: true,
		moods: ['scheming', 'outraged'],
		eyes: { x: 45, y: 49.5, width: 32, tilt: -6 }
	},
	gasp: {
		credit: 'Interplanetary Travel, US Information Agency cartoon',
		source: 'https://archive.org/details/306-6376_spanish',
		alt: 'A frog in uniform gasps, hand over his mouth',
		clip: true,
		moods: ['horrified', 'scheming']
	},
	wail: {
		credit: 'Interplanetary Travel, US Information Agency cartoon',
		source: 'https://archive.org/details/306-6376_spanish',
		alt: 'A police dog throws back his head and howls',
		clip: true,
		moods: ['heartbroken', 'outraged']
	},
	sly: {
		credit: 'Interplanetary Travel, US Information Agency cartoon',
		source: 'https://archive.org/details/306-6376_spanish',
		alt: 'A police dog talks somebody into something',
		clip: true,
		moods: ['scheming', 'laughing']
	},
	gossip: {
		credit: 'The Charge of the Tick Brigade, US Department of Agriculture film, 1919',
		source: 'https://archive.org/details/33-103',
		alt: 'A cow reads “How to Be Beautiful Though Married”',
		clip: true,
		moods: ['bored', 'suspicious']
	},
	lounge: {
		credit: 'Food Conservation, US Food Administration cartoon',
		source: 'https://archive.org/details/4-2-food-conservation',
		alt: 'A round man lies on his back, dreaming of a pig',
		clip: true,
		moods: ['bored', 'heartbroken']
	},
	guffaw: {
		credit: 'Food Conservation, US Food Administration cartoon',
		source: 'https://archive.org/details/4-2-food-conservation',
		alt: 'A man in a suit laughs with his whole face',
		clip: true,
		moods: ['laughing']
	}
} as const satisfies Record<string, Piece>;

export type ArtId = keyof typeof art;
export const artIds = Object.keys(art) as [ArtId, ...ArtId[]];

const files = import.meta.glob<string>('./art/*', {
	eager: true,
	query: '?url',
	import: 'default'
});

/**
 * Paintings have the picture itself and a `-thumb`. Clips have both of those as AVIF, a still of
 * each, and a `-story` for the canvas.
 */
export const artUrl = (
	id: ArtId,
	variant: '.webp' | '.avif' | '-still.webp' | '-thumb.webp' | '-thumb.avif' | '-story.mp4'
) => files[`./art/${id}${variant}`];

/** An expert's own pieces only hang with them, so they come up for every mood. */
export function pickArt(expert: Expert, fitting: readonly Mood[] = moods): ArtId {
	const hangs = artIds.filter((id) => {
		const piece: Piece = art[id];
		if (piece.expert) return piece.expert === expert;
		return piece.moods.some((mood) => fitting.includes(mood));
	});
	return hangs[Math.floor(Math.random() * hangs.length)];
}
