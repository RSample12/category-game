/** The 3D sets: which of Kenney's models stand where. Photographed by shoot.mjs. x is right, y is up, z is towards us. */
const pet = (name, x, z, rest) => ({ m: `cube-pets/animal-${name}`, x, z, s: 1, ...rest });
const phone = { w: 390, h: 844 };
const strip = { w: 390, h: 130 };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

const wagon = (z, m) => [{ m: 'train/train-carriage-flatbed-wood', z, y: 0.16, s: 2.1 }, { y: 0.62, z, s: 1.25, ...m }];
const rails = range(16, (i) => ({ m: 'train/railroad-straight', z: 7 - i * 1.98, s: 2 }));
const sushi = (m, x, z, s = 0.62, y = 0.4) => [{ m: 'food/plate', x, z, y, s: 1.25 }, { m, x, z, y: y + 0.1, s, r: 25 }];
const pile = ['fox', 'panda', 'bunny', 'tiger', 'crab', 'pig', 'koala', 'chick', 'lion', 'penguin', 'elephant', 'monkey', 'cow', 'parrot', 'bee', 'cat', 'fish', 'giraffe'];
const hat = (x, z, k = 1) => [
  { shape: 'tube', size: [1.5 * k, 1.5 * k, 0.1 * k], at: [x, 0.05 * k, z], color: '#2a2140' },
  { shape: 'tube', size: [1.05 * k, 0.92 * k, 1.5 * k], at: [x, 0.8 * k, z], color: '#2a2140' },
  { shape: 'tube', size: [0.965 * k, 0.945 * k, 0.32 * k], at: [x, 0.28 * k, z], color: '#ffc83d' },
];
const ufo = (x, y, z, k = 1) => [
  { shape: 'ball', size: [1.7 * k], scale: [1, 0.24, 1], at: [x, y, z], color: '#8f7bff' },
  { shape: 'ball', size: [1.25 * k], scale: [1, 0.3, 1], at: [x, y - 0.22 * k, z], color: '#5a45c9' },
  { shape: 'ball', size: [0.8 * k], at: [x, y + 0.2 * k, z], color: '#aef6ff', see: 0.45 },
  ...range(10, (i) => ({ shape: 'ball', size: [0.13 * k], at: [x + Math.cos(i * 0.628) * 1.5 * k, y - 0.04 * k, z + Math.sin(i * 0.628) * 1.5 * k], color: '#ffe36b', glow: 1 })),
];

/** The claw machine again, in layers that can move: the machine, the front row, the claw and each toy. */
const toys = () => {
  const to = 'hunkahunch/art';
  const machine = { to, w: 360, h: 560, cam: [0, 5.2, 21], look: [0, 3.72, 0], fov: 23.5, earth: '#ff9ac6', sun: [-1, 6, 14], fill: 2, sunPower: 2, floor: false, lamps: [{ at: [0, 5.3, 1], color: '#fff2b8', power: 14 }] };
  const heap = (from, till) => pile.slice(from, till).map((n, k) => { const i = k + from; return pet(n, ((i % 4) - 1.5) * 0.98, 0.95 - Math.floor(i / 4) * 0.85, { y: 2.02 + Math.floor(i / 4) * 0.32, r: ((i * 37) % 50) - 25, s: 1.1 }); });
  const box = (size, at, color) => ({ shape: 'box', size, at, color });
  const claw = (k) => ({ to, w: 120, h: 90, cam: [0, 0.3, 12], look: [0, 0, 0], fov: 8.6, floor: false, fill: 2.2, solids: [{ shape: 'tube', size: [0.4, 0.5, 0.34], at: [0, 0.7, 0], color: '#8d93ad' }, ...[-1, 1].flatMap((d) => [{ ...box([0.15, 0.8, 0.3], [d * (0.5 + k * 0.16), 0.22, 0], '#c3c8da'), turn: [0, 0, d * k] }, { ...box([0.15, 0.62, 0.3], [d * (0.62 + k * 0.42), -0.38, 0], '#c3c8da'), turn: [0, 0, -d * (0.75 - k)] }])] });
  return {
    'machine-back': { ...machine, models: heap(4, 12), solids: [box([4.5, 1.9, 3], [0, 0.95, 0], '#ff4f7b'), box([4.5, 0.18, 3], [0, 1.95, 0], '#ffd23f'), box([4.5, 1.5, 3], [0, 6.7, 0], '#ff4f7b'), box([4.5, 0.18, 3], [0, 5.92, 0], '#ffd23f'), { ...box([4.5, 4, 0.1], [0, 4, -1.4], '#6fd3ea'), glow: 0.45 }, ...[-2.13, 2.13].flatMap((x) => [-1.38, 1.38].map((z) => box([0.24, 4, 0.24], [x, 4, z], '#ffd23f')))] },
    'machine-front': { ...machine, models: heap(0, 4) },
    'claw-open': claw(0.5),
    'claw-shut': claw(0.15),
    ...Object.fromEntries(pile.slice(0, 12).map((n) => [`toy-${n}`, { to, w: 180, h: 180, cam: [0, 1.6, 12], look: [0, 0.5, 0], fov: 6.6, floor: false, earth: '#ffc9e0', sun: [-4, 7, 8], models: [pet(n, 0, 0, { r: 14 })] }])),
  };
};

export const sets = {
  'train-home': {
    ...phone, cam: [5.4, 10.5, 15.5], look: [0.5, 0, -0.2], fov: 38, earth: '#7fae4a',
    models: [
      ...rails,
      { m: 'train/train-locomotive-c', z: 4.1, y: 0.16, s: 2.5 },
      ...wagon(1.75, { m: 'food/donut-sprinkles', s: 1.2, tilt: 0 }), ...wagon(-0.45, pet('dog', 0, -0.45, { s: 1.15, y: 0.62, r: 35 })), ...wagon(-2.65, { m: 'food/watermelon', s: 1.35 }),
      ...wagon(-4.85, pet('parrot', 0, -4.85, { s: 1.15, y: 0.62, r: 35 })), ...wagon(-7.05, { m: 'food/burger', s: 1.1 }), ...wagon(-9.25, pet('panda', 0, -9.25, { s: 1.1, y: 0.62, r: 35 })),
      ...[[-2.4, 3, 'tree_default'], [-3.2, 0.6, 'tree_fat'], [-2.5, -2, 'tree_oak'], [-3.6, -4.4, 'tree_pineRoundA'], [-2.4, -6.6, 'tree_default'], [-4.4, -8, 'tree_fat'], [2.6, -6.4, 'tree_pineRoundC'], [3.4, -9, 'tree_oak'], [2.3, -10.5, 'tree_default'], [-5.4, -1.6, 'tree_detailed'], [4.6, -4.4, 'tree_fat']].map(([x, z, m]) => ({ m: `nature/${m}`, x, z, s: 2.3 })),
      ...[[2, 2.2, 'flower_redA'], [2.6, 0.4, 'flower_yellowB'], [1.9, -1.6, 'flower_purpleA'], [-1.6, 5, 'flower_yellowA'], [2.4, 4.2, 'flower_purpleC'], [-1.7, 1.6, 'flower_redB']].map(([x, z, m]) => ({ m: `nature/${m}`, x, z, s: 0.8 })),
      { m: 'nature/rock_largeA', x: 2.6, z: -3.2, s: 1.1 }, pet('cow', 2.7, 1.2, { r: -30, s: 0.95 }), pet('bunny', -1.9, 3.6, { r: 60, s: 0.6 }),
    ],
  },
  'train-turn': {
    ...strip, cam: [0, 3.2, 11], look: [0.4, 0.75, 0], fov: 15, earth: '#7fae4a',
    models: [...range(6, (i) => ({ m: 'train/railroad-straight', x: i * 1.98 - 5, r: 90, s: 2 })), { m: 'train/train-locomotive-c', x: 2.7, y: 0.16, s: 2.1, r: 90 }, { m: 'train/train-carriage-flatbed-wood', x: -2.3, y: 0.16, s: 2.1, r: 90 }, pet('dog', -2.3, 0, { y: 0.62, s: 1.15, r: 22 })],
  },
  'telly-home': {
    ...phone, cam: [0, 6.6, 24], look: [0, 2.2, 0], fov: 25, sunPower: 1.6, fill: 1.5, sky: '#ffe9d6', earth: '#c76a5a', sun: [-4, 8, 8], lamps: [{ at: [0, 3, 1.6], color: '#9fe8ff', power: 3 }, { at: [2.9, 4.4, 0.4], color: '#ffd08a', power: 9 }],
    solids: [{ shape: 'box', size: [40, 30, 0.2], at: [0, 14, -2], color: '#d9553f' }, { shape: 'box', size: [40, 0.2, 30], at: [0, -0.1, 0], color: '#a8432f' }, { shape: 'tube', size: [3.1, 3.1, 0.06], at: [0, 0.03, 3], color: '#ffc861' }, { shape: 'tube', size: [2.4, 2.4, 0.07], at: [0, 0.035, 3], color: '#f58a3c' }, { shape: 'tube', size: [1.7, 1.7, 0.08], at: [0, 0.04, 3], color: '#ffe3ae' },
      { shape: 'box', size: [5.2, 1, 1.7], at: [0, 0.5, -0.6], color: '#7a3f22' }],
    models: [{ m: 'furniture/televisionVintage', y: 1, z: -0.5, s: 4.1 }, { m: 'furniture/televisionAntenna', y: 3.55, z: -0.6, s: 1.9 }, { m: 'furniture/lampRoundFloor', x: 2.9, z: -0.9, s: 4.2 }, { m: 'furniture/pottedPlant', x: -2.9, z: -0.5, s: 2.2 },
      pet('fox', -1.5, 3, { r: 172, s: 1.25 }), pet('panda', 0, 3.5, { r: 185, s: 1.35 }), pet('bunny', 1.45, 2.9, { r: 38, s: 1.2 }), { m: 'food/popsicle', x: 2.3, z: 4.4, s: 0.5 }],
  },
  'telly-turn': {
    ...strip, cam: [0, 2, 12], look: [0, 0.72, 0], fov: 9.5, floor: true, earth: '#c76a5a',
    models: [pet('bunny', -2.15, 0, { r: 22, s: 1.5 }), { m: 'furniture/televisionVintage', x: 1.7, s: 1.6, r: -22 }],
  },
  'sushi-home': {
    ...phone, cam: [0, 13, 8.6], look: [0, 0, -0.2], fov: 35, earth: '#e8b8a0', sun: [-5, 10, 3], dark: 0.3,
    solids: [{ shape: 'box', size: [30, 0.4, 2.1], at: [0, 0.2, -3.1], color: '#3b4a5e' }, { shape: 'box', size: [30, 0.42, 1.7], at: [0, 0.2, -3.1], color: '#55687f' }, { shape: 'box', size: [30, 0.4, 3.4], at: [0, 0.2, 0], color: '#3b4a5e' }, { shape: 'box', size: [30, 0.42, 3], at: [0, 0.2, 0], color: '#55687f' }, { shape: 'tube', size: [1.42, 1.05, 0.16], at: [0, 0.5, 0], color: '#e8434e' }],
    models: [
      ...sushi('food/fries', -2, -3.1, 0.95), ...sushi('food/sushi-egg', -0.6, -3.1, 0.85), ...sushi('food/pizza', 0.8, -3.1, 0.95), ...sushi('food/maki-salmon', 2.2, -3.1),
      { m: 'food/burger-cheese-double', y: 0.6, z: 0, s: 1.75, r: 20 }, ...sushi('food/watermelon', -2.55, 0, 1.1), ...sushi('food/donut-chocolate', 2.55, 0, 0.95),
      { m: 'food/cup-tea', x: 1.9, z: 2.55, s: 1.15 }, { m: 'food/soy', x: 0.75, z: 2.7, s: 0.8 }, { m: 'food/chopstick', x: -1.5, z: 2.6, s: 2.2, r: 78, y: 0.05 }, { m: 'food/chopstick', x: -1.4, z: 2.85, s: 2.2, r: 84, y: 0.05 },
    ],
  },
  'sushi-turn': { ...strip, cam: [0, 5.4, 9], look: [0, 0.3, 0], fov: 12, earth: '#e8b8a0', models: [...sushi('food/burger-cheese', -2.2, 0, 0.95, 0), ...sushi('food/fries', 1.05, 0.1, 0.9, 0), ...sushi('food/sushi-egg', 2.3, 0.1, 0.85, 0)] },
  'pirate-home': {
    ...phone, cam: [0, 10, 18], look: [0, 0.9, 0], fov: 34, earth: '#59c7d6', sun: [6, 10, 5], dark: 0.12,
    solids: [{ shape: 'ball', size: [3.6], scale: [1, 0.12, 0.92], at: [0, 0, 1.4], color: '#ffe1a0' }, { shape: 'ball', size: [4.2], scale: [1, 0.02, 0.92], at: [0, 0.02, 1.4], color: '#8be8e2' }],
    models: [{ m: 'pirate/chest', y: 0.38, z: 2, s: 1.9, r: 14 }, { m: 'pirate/palm-detailed-bend', x: -1.9, y: 0.3, z: 0.6, s: 4 }, { m: 'pirate/palm-detailed-straight', x: 1.95, y: 0.3, z: 0.1, s: 3.3, r: 60 }, { m: 'pirate/ship-pirate-large', x: 0.4, z: -7.5, s: 6.2, r: 58 }, { m: 'pirate/rocks-sand-a', x: 2.4, y: 0.1, z: 2.6, s: 1.1 }, { m: 'pirate/barrel', x: -1.6, y: 0.33, z: 2.4, s: 0.85 }, { m: 'pirate/tool-shovel', x: 1.35, y: 0.3, z: 2.7, s: 1.2, tilt: 14 },
      pet('monkey', -1.2, 3.5, { y: 0.28, r: 15, s: 1.1 }), pet('parrot', 0.05, 1.9, { y: 1.55, r: 0, s: 0.8 }), pet('crab', 1.2, 3.8, { y: 0.24, r: -20, s: 0.85 }), { m: 'pirate/bottle', x: 0.1, y: 0.25, z: 4.1, s: 0.55, tilt: 80 }, { m: 'pirate/boat-row-small', x: -3.1, z: -2.4, s: 1.7, r: 40 }],
  },
  'pirate-turn': { ...strip, cam: [0, 2.6, 12], look: [0, 0.8, 0], fov: 10, earth: '#59c7d6', models: [pet('monkey', -2.3, 0, { r: 20, s: 1.6 }), { m: 'pirate/chest', x: 1.8, s: 1.45, r: -22 }] },
  'claw-home': {
    ...phone, cam: [0, 5.2, 21], look: [0, 3.35, 0], fov: 32, earth: '#ff9ac6', sun: [-3, 8, 9], fill: 2, sunPower: 2.4, lamps: [{ at: [0, 5.3, 1], color: '#fff2b8', power: 18 }],
    solids: [{ shape: 'box', size: [4.5, 1.9, 3], at: [0, 0.95, 0], color: '#ff4f7b' }, { shape: 'box', size: [4.5, 0.18, 3], at: [0, 1.95, 0], color: '#ffd23f' }, { shape: 'box', size: [4.5, 1.5, 3], at: [0, 6.7, 0], color: '#ff4f7b' }, { shape: 'box', size: [4.5, 0.18, 3], at: [0, 5.92, 0], color: '#ffd23f' }, { shape: 'box', size: [4.1, 4, 0.1], at: [0, 4, -1.4], color: '#7fdcf0' },
      ...[-2.13, 2.13].flatMap((x) => [-1.38, 1.38].map((z) => ({ shape: 'box', size: [0.24, 4, 0.24], at: [x, 4, z], color: '#ffd23f' }))),
      { shape: 'tube', size: [0.05, 0.05, 1.2], at: [0.1, 5.3, 0.3], color: '#7b7f96' }, { shape: 'tube', size: [0.28, 0.34, 0.24], at: [0.1, 4.75, 0.3], color: '#7b7f96' }, ...[-1, 1].map((k) => ({ shape: 'box', size: [0.09, 0.62, 0.16], at: [0.1 + k * 0.42, 4.5, 0.3], color: '#a9aec2', turn: [0, 0, k * 0.35] })),
      { shape: 'box', size: [4, 4, 0.02], at: [0, 4, 1.48], color: '#e6fbff', see: 0.13 }],
    models: [...pile.slice(0, 12).map((n, i) => pet(n, ((i % 4) - 1.5) * 0.98, 0.95 - Math.floor(i / 4) * 0.85, { y: 2.02 + Math.floor(i / 4) * 0.32, r: ((i * 37) % 50) - 25, s: 1.1 })), pet('chick', 0.1, 0.3, { y: 3.55, r: 8, s: 1.05 })],
  },
  'claw-turn': { ...strip, cam: [0, 2, 12], look: [0, 0.62, 0], fov: 9, earth: '#ff9ac6', models: [pet('chick', -2.05, 0, { r: 20, s: 1.4 }), pet('tiger', 1.45, 0, { r: -10, s: 1.05 }), pet('pig', 2.3, 0.2, { r: -30, s: 0.85 })] },
  'ufo-home': {
    ...phone, cam: [0, 3.6, 17], look: [0, 3.3, 0], fov: 34, sky: '#9aa0ff', earth: '#ff8a5c', sun: [-7, 5, 4], sunColor: '#ffb27a', sunPower: 2.6, fill: 1.3, floor: false, lamps: [{ at: [0, 3.6, 0.4], color: '#b6fff0', power: 26 }],
    solids: [{ shape: 'ball', size: [13], at: [0, -13.02, -2], color: '#d8683f' }, { shape: 'ball', size: [6], at: [-6.5, -4.4, -9], color: '#8f3d5c' }, { shape: 'ball', size: [7], at: [6.5, -4.9, -10], color: '#a5475a' }, ...ufo(0, 5.5, 0, 1.15), { shape: 'tube', size: [0.75, 1.9, 5.3], at: [0, 2.6, 0], color: '#c9fff2', see: 0.3, glow: 0.7 }],
    models: [pet('deer', 0, 0, { y: 2.2, r: 24, tilt: 14, s: 1.7 }), { m: 'nature/cactus_tall', x: -2.7, y: -0.5, z: -1.6, s: 2.8 }, { m: 'nature/cactus_tall', x: 2.75, y: -0.8, z: -2.4, s: 2.6, r: 90 }, { m: 'nature/rock_largeC', x: -1.8, y: -0.25, z: 2.2, s: 0.9 }, pet('fox', 2, 0.4, { y: -0.2, r: -35, s: 1 }), pet('bunny', -1.75, 0.8, { y: -0.2, r: 35, s: 0.9 })],
  },
  'ufo-turn': { ...strip, cam: [0, 2, 12], look: [0, 0.75, 0], fov: 10, floor: false, sky: '#b9bdff', earth: '#ff8a5c', solids: ufo(1.9, 0.95, 0, 0.5), models: [pet('deer', -2.35, 0, { r: 22, s: 1.5 })] },
  'magic-home': {
    ...phone, cam: [0, 8, 19], look: [0, 1.5, 0], fov: 34, earth: '#7a2a8a', sun: [-3, 10, 6], sunPower: 3.2, fill: 1.1, dark: 0.35, lamps: [{ at: [0, 5, 3], color: '#ffd98a', power: 20 }],
    solids: [{ shape: 'tube', size: [3.5, 3.5, 0.3], at: [0, -0.15, 0], color: '#ffc83d' }, { shape: 'tube', size: [3.3, 3.3, 0.32], at: [0, -0.14, 0], color: '#12967f' }, { shape: 'tube', size: [3.1, 3.2, 9], at: [0, -4.8, 0], color: '#0c6f66' }, ...hat(0, 0, 1.15), { shape: 'tube', size: [0.08, 0.08, 2.1], at: [1.3, 0.12, 2.2], color: '#2a2140', turn: [0, 0.5, 1.571] }, { shape: 'tube', size: [0.085, 0.085, 0.35], at: [2.07, 0.12, 1.78], color: '#ffffff', turn: [0, 0.5, 1.571] }],
    models: [pet('bunny', 0, 0, { y: 1.35, s: 1.75, r: 8 }), pet('chick', -1.9, 1.6, { r: 25, s: 0.8 })],
  },
  'magic-turn': { ...strip, cam: [0, 2.4, 12], look: [0, 0.78, 0], fov: 10, earth: '#7a2a8a', solids: hat(1.85, 0, 0.6), models: [pet('bunny', -2.35, 0, { r: 20, s: 1.5 }), pet('chick', 1.85, 0, { y: 0.72, s: 0.8, r: -15 })] },
  ...toys(),
};
