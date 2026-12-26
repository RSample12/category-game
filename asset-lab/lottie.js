/** Small original Lottie animations written for Guesswork, so there is no license to track. */
const still = (k) => ({ a: 0, k });
const ease = { i: { x: [0.3], y: [1] }, o: { x: [0.4], y: [0] } };
const tween = (...keys) => ({ a: 1, k: keys.map(([t, s], n) => (n < keys.length - 1 ? { t, s, ...ease } : { t, s })) });
const at = (p, s = still([100, 100, 100]), r = still(0), o = still(100)) => ({ p, s, r, o, a: still([0, 0, 0]) });
const inner = { ty: 'tr', p: still([0, 0]), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100) };
const layer = (ind, ks, it) => ({ ddd: 0, ind, ty: 4, nm: `l${ind}`, sr: 1, ks, ao: 0, shapes: [{ ty: 'gr', it: [...it, inner] }], ip: 0, op: 60, st: 0, bm: 0 });
const comp = (layers) => ({ v: '5.7.0', fr: 60, ip: 0, op: 60, w: 200, h: 200, nm: 'guesswork', ddd: 0, assets: [], layers });

const COLORS = [[1, 0.82, 0.25], [0.95, 0.36, 0.33], [0.18, 0.29, 0.85], [0.16, 0.69, 0.55]];

export const burst = comp(
  Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const far = i % 2 ? 88 : 62;
    return layer(
      i + 1,
      at(
        tween([0, [100, 100, 0]], [48, [100 + Math.cos(a) * far, 100 + Math.sin(a) * far, 0]]),
        tween([0, [20, 20, 100]], [16, [100, 100, 100]], [58, [0, 0, 100]]),
        tween([0, [0]], [58, [i % 2 ? 200 : -200]]),
      ),
      [{ ty: 'rc', p: still([0, 0]), s: still(i % 3 ? [14, 14] : [22, 8]), r: still(2) }, { ty: 'fl', c: still([...COLORS[i % 4], 1]), o: still(100), r: 1 }],
    );
  }),
);

export const ring = comp([
  layer(1, at(still([100, 100, 0]), undefined, still(-90)), [
    { ty: 'el', p: still([0, 0]), s: still([130, 130]) },
    { ty: 'tm', s: still(0), e: tween([0, [100]], [59, [0]]), o: still(0), m: 1 },
    { ty: 'st', c: still([0.18, 0.29, 0.85, 1]), o: still(100), w: still(20), lc: 2, lj: 2 },
  ]),
]);
