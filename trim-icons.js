/**
 * Every Phosphor icon comes in six weights, and all six would ship: more than half of the game's code was
 * drawings nobody sees. The game draws icons in duotone (components/Icon.jsx), plus the few below, so the
 * build leaves out the rest. tests/unit/icons.test.js fails if the game uses a weight that isn't listed.
 */
export const KEPT = 'duotone';
export const ALSO = {
  ArrowCounterClockwise: ['bold'],
  CaretDown: ['bold'],
  CaretRight: ['bold'],
  Check: ['bold'],
  Heart: ['fill'],
  Plus: ['bold'],
};

const DRAWINGS = /@phosphor-icons\/react\/dist\/defs\/(\w+)\.es\.js$/;
const ONE_WEIGHT = /\n {2}\[\n {4}"(\w+)",\n[\s\S]*?\n {2}\],?/g;
const WEIGHTS = 6;

/** One icon's file with only the weights it needs. */
export function trim(code, icon) {
  const wanted = [KEPT, ...(ALSO[icon] ?? [])];
  let found = 0;
  const trimmed = code.replace(ONE_WEIGHT, (drawing, weight) => {
    found += 1;
    return wanted.includes(weight) ? drawing : '';
  });
  // An update of the package could lay its files out differently. Better no build than blank icons.
  if (found !== WEIGHTS) throw new Error(`trim-icons: expected ${WEIGHTS} weights in ${icon}, found ${found}`);
  return trimmed;
}

export const trimIcons = {
  name: 'trim-icons',
  apply: 'build',
  transform(code, id) {
    const icon = id.match(DRAWINGS)?.[1];
    return icon ? { code: trim(code, icon), map: null } : null;
  },
};
