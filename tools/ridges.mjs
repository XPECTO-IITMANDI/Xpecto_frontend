// Draws public/village/ridges.svg, the valley behind every page: snow peaks, forested ridges and a line of deodars.
// Run `node tools/ridges.mjs`. The colours are see-through, so they suit both skies.
import { writeFile } from 'node:fs/promises';

const W = 1600, H = 520;
let seed = 11;
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296, r = Math.round;
const paths = [], path = (d, fill, more = '') => paths.push(`<path fill="${fill}"${more} d="${d}"/>`);

// Peaks: a sunlit and a shaded side, with snow running down from the top.
const peaks = [[70, 210, 230], [250, 120, 290], [455, 190, 230], [640, 70, 330], [850, 170, 260], [1040, 100, 300], [1240, 185, 240], [1420, 95, 310], [1560, 200, 220]];
let light = '', dark = '', snow = '', shade = '';
for (const [x, y, wide] of peaks) {
  const foot = 430, lean = (random() - .5) * 40;
  light += `M${x},${y} ${x - wide},${foot} ${r(x + lean)},${foot}z`; dark += `M${x},${y} ${r(x + lean)},${foot} ${x + wide},${foot}z`;
  const at = (s, t) => `${r(x + s * wide * t)},${r(y + (foot - y) * t)}`, mid = t => `${r(x + lean * t)},${r(y + (foot - y) * t)}`;
  snow += `M${x},${y} ${at(-1, .34)} ${r(x - wide * .2)},${r(y + (foot - y) * .27)} ${r(x - wide * .14)},${r(y + (foot - y) * .42)} ${r(x - wide * .05)},${r(y + (foot - y) * .3)} ${mid(.44)}z`;
  shade += `M${x},${y} ${mid(.44)} ${r(x + wide * .08)},${r(y + (foot - y) * .3)} ${r(x + wide * .16)},${r(y + (foot - y) * .4)} ${r(x + wide * .2)},${r(y + (foot - y) * .26)} ${at(1, .31)}z`;
}
path(light, '#ffffff1c'); path(dark, '#0b2a732e'); path(snow, '#ffffff66'); path(shade, '#d5e4ff33');

/** A ridge that joins up with itself at both ends, and the height of its edge at any point. */
const ridge = (y, waves) => x => y + waves.reduce((sum, [high, laps, shift]) => sum + high * Math.sin(x / W * Math.PI * 2 * laps + shift), 0);
const fill = (edge, color) => { let d = `M0,${H} 0,${r(edge(0))}`; for (let x = 40; x <= W; x += 40) d += ` ${x},${r(edge(x))}`; path(`${d} ${W},${H}z`, color); };
/** Deodars standing along a ridge: a stack of three tiers. */
const forest = (edge, color, step, tall) => {
  let d = '';
  for (let x = step * .5; x < W; x += step * (.6 + random() * .9)) {
    const h = tall * (.65 + random() * .6), w = h * .3, y = edge(x) + 5;
    d += `M${r(x)},${r(y - h)} ${r(x + w * .5)},${r(y - h * .62)}h${r(-w * .2)}L${r(x + w * .8)},${r(y - h * .32)}h${r(-w * .3)}L${r(x + w)},${r(y)}H${r(x - w)}L${r(x - w * .5)},${r(y - h * .32)}h${r(-w * .3)}L${r(x - w * .3)},${r(y - h * .62)}h${r(-w * .2)}z`;
  }
  path(d, color);
};
const far = ridge(372, [[26, 2, 1], [12, 5, 2]]), near = ridge(434, [[24, 2, 4], [10, 7, 1]]);
fill(far, '#0c3f7a66'); forest(far, '#0c3f7a66', 26, 34);
fill(near, '#0a2f63a6'); forest(near, '#0a2f63a6', 40, 62);
await writeFile(new URL('../public/village/ridges.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${paths.join('')}</svg>`);
