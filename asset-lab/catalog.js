/** Everything on the lab page. Licenses here must match docs/ASSETS.md. */
import critters from '@dicebear/styles/critters.json';
import jonna from '@dicebear/styles/jonna.json';
import cutouts from '@dicebear/styles/cutouts.json';
import bears from '@dicebear/styles/bears.json';
import thumbs from '@dicebear/styles/thumbs.json';
import voxel from '@dicebear/styles/voxel-art.json';

const OFL = 'SIL Open Font License';
const CC0 = 'CC0, no credit needed';

export const FONTS = [
  { id: 'titan', name: 'Titan One', body: 'Nunito', display: { fontFamily: "'Titan One'" }, text: { fontFamily: "'Nunito Variable'" }, note: 'Round and loud, like a cartoon title card.' },
  { id: 'rammetto', name: 'Rammetto One', body: 'Figtree', display: { fontFamily: "'Rammetto One'" }, text: { fontFamily: "'Figtree Variable'" }, cardSize: 15, note: 'Wonky hand-cut letters. The widest of the set.' },
  { id: 'bungee', name: 'Bungee', body: 'Schibsted Grotesk', display: { fontFamily: "'Bungee'" }, text: { fontFamily: "'Schibsted Grotesk Variable'" }, cardSize: 15, note: 'Shop-sign capitals. No lowercase.' },
  { id: 'dela', name: 'Dela Gothic One', body: 'Onest', display: { fontFamily: "'Dela Gothic One'" }, text: { fontFamily: "'Onest Variable'" }, cardSize: 15, note: 'Heavy poster ink with sharp corners.' },
  { id: 'shrikhand', name: 'Shrikhand', body: 'Hanken Grotesk', display: { fontFamily: "'Shrikhand'" }, text: { fontFamily: "'Hanken Grotesk Variable'" }, note: 'Fat slanted script. Game-show energy.' },
  { id: 'grandstander', name: 'Grandstander', body: 'Atkinson Hyperlegible Next', display: { fontFamily: "'Grandstander Variable'", fontWeight: 900 }, text: { fontFamily: "'Atkinson Hyperlegible Next Variable'" }, note: 'Marker-pen lettering, easy to read when small.' },
  { id: 'anybody', name: 'Anybody', body: 'Familjen Grotesk', display: { fontFamily: "'Anybody Variable'", fontWeight: 900, fontStretch: '125%' }, text: { fontFamily: "'Familjen Grotesk Variable'" }, titleSize: 34, cardStretch: '85%', note: 'One font that stretches: wide for titles, narrow so long names fit.' },
  { id: 'caprasimo', name: 'Caprasimo', body: 'Gabarito', display: { fontFamily: "'Caprasimo'" }, text: { fontFamily: "'Gabarito Variable'" }, note: 'Soft seventies serif.', warn: 'Has no “ć”, so use it for titles only. Modrić and Ibrahimović fall back to another font.' },
  { id: 'lilita', name: 'Lilita One', body: 'Outfit', display: { fontFamily: "'Lilita One'" }, text: { fontFamily: "'Outfit Variable'" }, note: 'Compact and chunky. Fits long names well.', warn: 'Has no “ć”, so use it for titles only. Modrić and Ibrahimović fall back to another font.' },
].map((f) => ({ ...f, license: OFL }));

export const CURRENT_FONT = { id: 'current', name: 'Big Shoulders Display', body: 'Instrument Sans', display: { fontFamily: "'Big Shoulders Display'", fontWeight: 900, textTransform: 'uppercase' }, text: { fontFamily: "'Instrument Sans Variable'" } };

export const ICON_SETS = [
  { id: 'fluent', name: 'Fluent Emoji Flat', license: 'MIT, by Microsoft', note: 'Full color. The friendliest for category cards.' },
  { id: 'game', name: 'Game-icons', license: 'CC BY 3.0, credit each artist', note: 'One color, dramatic, over 4,000 to choose from.' },
  { id: 'phosphor', name: 'Phosphor (duotone)', license: 'MIT, by Phosphor Icons', note: 'Clean line icons. Best for buttons.' },
];

export const CHARACTERS = [
  { id: 'critters', name: 'Critters', style: critters, license: `${CC0}, by DiceBear`, note: 'Little monsters. Works for any player.' },
  { id: 'jonna', name: 'Jonna', style: jonna, license: `${CC0}, by DiceBear`, note: 'People with a bold outline.' },
  { id: 'cutouts', name: 'Cutouts', style: cutouts, license: `${CC0}, by DiceBear`, note: 'Torn-paper faces. The oddest and most original.' },
  { id: 'bears', name: 'Bears', style: bears, license: `${CC0}, by DiceBear`, note: 'Dressed-up bears with moods.' },
  { id: 'thumbs', name: 'Thumbs', style: thumbs, license: `${CC0}, by DiceBear`, note: 'Simple shapes that take any player color.' },
  { id: 'voxel', name: 'Voxel art', style: voxel, license: `${CC0}, by DiceBear`, note: 'Blocky toy people.' },
];

const files = (m) => Object.entries(m).map(([path, url]) => ({ id: path.split('/').pop().replace(/\.\w+$/, ''), url }));
export const ANIMALS = files(import.meta.glob('./assets/animals/*.png', { eager: true, query: '?url', import: 'default' }));
export const PATTERNS = files(import.meta.glob('./assets/patterns/*.png', { eager: true, query: '?url', import: 'default' }));
const sfx = Object.fromEntries(files(import.meta.glob('./assets/sfx/*.mp3', { eager: true, query: '?url', import: 'default' })).map((f) => [f.id, f.url]));

export const SOUNDS = [
  { when: 'Dealing', options: [['shuffle', 'Riffle shuffle'], ['fan', 'Fan out'], ['slide', 'Card slide']] },
  { when: 'Turning a card over', options: [['place', 'Card placed'], ['shove', 'Card pushed']] },
  { when: 'Ruling out', options: [['stamp-soft', 'Soft thump'], ['stamp-wood', 'Wooden knock']] },
  { when: 'Undo', options: [['undo', 'Step back']] },
  { when: 'Asking “Are you sure?”', options: [['question', 'Question']] },
  { when: 'Right guess', options: [['correct', 'Chime'], ['jingle-steel', 'Steel drum'], ['jingle-pizzicato', 'Plucked strings'], ['jingle-sax', 'Saxophone']] },
  { when: 'Wrong guess', options: [['wrong', 'Buzz']] },
  { when: 'Timer', options: [['tick', 'Tick'], ['bong', 'Time’s up']] },
  { when: 'Panels and score', options: [['open', 'Open'], ['close', 'Close'], ['chips', 'Chips stacking']] },
].map((g) => ({ ...g, options: g.options.map(([id, name]) => ({ id, name, url: sfx[id] })) }));

export const TEXTURES = [
  { id: 'grain', name: 'Paper grain', license: 'Ours, drawn in code' },
  { id: 'dots', name: 'Halftone dots', license: 'Ours, drawn in code' },
  { id: 'rays', name: 'Sun rays', license: 'Ours, drawn in code' },
  ...PATTERNS.map((p, i) => ({ id: p.id, name: ['Honeycomb', 'Parquet', 'Feather', 'Woven', 'Rings', 'Zigzag'][i], url: p.url, license: `${CC0}, by Kenney` })),
];
