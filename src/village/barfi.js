import { CREAM, GOLD, Kit } from './kit';
import { spokes } from './props';

const FUR = '#cfcbd0', PALE = '#fdfaf6', SPOT = '#4a4757', NOSE = '#f08a9b', CAP = '#c22b53';

/** Barfi, the snow leopard cub who guides visitors. Stands at the origin and faces z. `wave` lifts a paw. */
export function barfi({ wave = false } = {}) {
  const k = new Kit(), fur = { skin: 'plain', shade: .12, sides: 20 };
  // Body, legs and a pale belly.
  k.ball(.62, FUR, 0, .82, 0, { ...fur, sy: 1.1, sz: .92 }).ball(.48, PALE, 0, .78, .2, { ...fur, sy: 1.05, sz: .85 });
  for (const s of [-1, 1]) {
    k.ball(.27, FUR, s * .33, .22, .16, { ...fur, sz: 1.35, sy: .85 }).ball(.19, PALE, s * .33, .17, .36, { ...fur, sides: 12 });
    if (wave && s > 0) k.ball(.17, FUR, .72, 1.36, .16, { ...fur, sy: 2.1, rz: -.62, sides: 14 }).ball(.2, PALE, .97, 1.72, .22, { ...fur, sides: 14 });
    else k.ball(.17, FUR, s * .56, .86, .2, { ...fur, sy: 1.8, rz: s * .22, rx: -.35, sides: 14 }).ball(.18, PALE, s * .62, .58, .34, { ...fur, sides: 14 });
  }
  // A long, thick tail curls up beside the cub.
  let from = [-.1, .4, -.5];
  for (let i = 1; i <= 11; i++) { const a = i / 11, to = [-.1 - Math.sin(a * 2.5) * .98, .4 + a * a * 1.35, -.5 - Math.sin(a * 3) * .3]; k.ball(.17 + a * .08, i % 3 === 0 ? SPOT : FUR, ...to, { ...fur, sides: 12 }); from = to; }
  k.ball(.24, SPOT, from[0] + .04, from[1] + .12, from[2], { ...fur, sides: 12 });
  // The head is big, as a cub's is.
  k.ball(.78, FUR, 0, 1.98, .06, { ...fur, sy: .86, sx: 1.06, sides: 26 });
  for (const s of [-1, 1]) {
    k.ball(.25, SPOT, s * .66, 2.44, -.1, { ...fur, sz: .5 }).ball(.23, FUR, s * .655, 2.43, -.04, { ...fur, sz: .5 }).ball(.15, NOSE, s * .65, 2.42, .06, { ...fur, sz: .4, sides: 12 });
    k.ball(.25, PALE, s * .17, 1.73, .67, { ...fur, sy: .76, sz: .72 }).cone(.2, .42, PALE, s * .6, 1.72, .3, { rz: -s * 1.9, sides: 9, shade: 0, skin: 'plain' });
    // Eyes with a bright glint.
    k.ball(.185, '#2a2738', s * .3, 2.03, .715, { ...fur, shade: 0, sy: 1.08, sz: .55, ry: s * .35 }).ball(.155, '#57c4dc', s * .305, 2.02, .75, { ...fur, shade: 0, sides: 18, sy: 1.05, sz: .5, ry: s * .35 }).ball(.1, '#1b1a2c', s * .305, 2.03, .79, { ...fur, shade: 0, sides: 14, sy: 1.15, sz: .45 }).ball(.052, '#ffffff', s * .305 + .05, 2.1, .825, { ...fur, shade: 0, sides: 8 });
    for (const [x, y, z, r] of [[.55, 2.22, .47, .062], [.69, 2.1, .34, .07], [.76, 1.96, .16, .075], [.44, 2.31, .54, .05], [.73, 2.25, .14, .06], [.62, 1.62, .4, .05]]) k.ball(r, SPOT, s * x, y, z, { ...fur, sides: 8, shade: 0, sz: .8 });
    for (const [x, y, z, r] of [[.5, 1.16, .02, .08], [.6, .92, -.02, .09], [.55, .66, .02, .08], [.36, 1.3, .2, .05], [.46, .98, .3, .06], [.4, .3, .1, .07], [.45, .72, -.36, .09], [.3, 1.05, -.48, .1]]) k.ball(r, SPOT, s * x, y, z, { ...fur, sides: 8, shade: 0 });
    for (const y of [1.74, 1.64]) k.beam([s * .36, y, .82], [s * .76, y + (y - 1.69) * 1.6, .74], .018, '#ffffff', { shade: 0, skin: 'plain' });
  }
  for (const x of [-.12, 0, .12]) k.ball(.045, SPOT, x, 2.33 - Math.abs(x) * .4, .74, { ...fur, sides: 7, sy: 1.6, sz: .5, shade: 0 });
  k.ball(.105, NOSE, 0, 1.84, .86, { ...fur, sides: 12, sy: .75, shade: 0 }).beam([0, 1.8, .9], [0, 1.68, .9], .035, SPOT, { shade: 0 });
  for (const s of [-1, 1]) k.beam([0, 1.665, .9], [s * .085, 1.635, .895], .035, SPOT, { shade: 0 }).beam([s * .085, 1.635, .895], [s * .17, 1.69, .87], .035, SPOT, { shade: 0 });
  // A Kullu cap with its bright woven band, and a red scarf.
  k.cyl(.6, .66, .42, '#aeb4c4', 0, 2.42, -.06, { sides: 22, skin: 'cloth', shade: .1 }).cyl(.58, .6, .06, '#c9ced9', 0, 2.84, -.06, { sides: 22, skin: 'cloth' });
  k.cyl(.675, .69, .25, CAP, 0, 2.46, -.06, { sides: 22, skin: 'cloth', shade: 0 });
  spokes(14, (a, i) => k.box(.13, .13, .05, i % 2 ? GOLD : '#2f9e6a', Math.sin(a) * .69, 2.52, Math.cos(a) * .69 - .06, { ry: a, rz: 0, shade: 0, skin: 'cloth' }));
  k.cyl(.7, .7, .04, GOLD, 0, 2.7, -.06, { sides: 22, shade: 0 }).cyl(.705, .7, .04, GOLD, 0, 2.44, -.06, { sides: 22, shade: 0 });
  k.ring(.47, .14, '#e23f37', 0, 1.36, .08, { rx: Math.PI / 2, skin: 'cloth' }).box(.26, .52, .1, '#e23f37', .26, .9, .58, { rx: -.12, rz: .12, skin: 'cloth' }).box(.27, .08, .11, CREAM, .26, .95, .59, { rx: -.12, rz: .12, skin: 'cloth' });
  return k;
}
