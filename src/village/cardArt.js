// Events and workshops without their own photo get the model that fits their words. First match wins.
const MODELS = [
  ['aerial', /drone|aero|flight|\bplane/i], ['racer', /\brac(e|ing|er)\b|rally/i], ['debug', /debug|bug/i],
  ['chess', /chess|strategy/i], ['football', /fifa|football|soccer/i], ['quiz', /quiz|trivia|puzzle/i],
  ['business', /business|case study|finance|startup|management|market/i], ['robotics', /robo|\bbots?\b|mechan|line follow/i],
  ['ai', /\b(ai|ml|data)\b|machine learning|intelligence/i], ['coding', /cod(e|ing)|program|hack|software|security|full.?stack|\b(web|app|cloud|linux)\b/i],
  ['electronics', /electr|circuit|embedded|arduino|\b(iot|pcb|vlsi)\b|hardware/i], ['gaming', /gam(e|ing)|esport|valorant/i], ['design', /design|civil|\bcad\b|architect|bridge/i],
];
/** The picture for a card described by `text`, or `fallback` when no model fits. */
export function cardArt(text, fallback = '/village/cards/general.webp') {
  const model = MODELS.find(([, words]) => words.test(text));
  return model ? `/village/cards/${model[0]}.webp` : fallback;
}

const TINTS = ['#2f8fdc', '#f0862e', '#a144e8', '#14a89a', '#e8483f', '#d99a00'];
/** The same category always gets the same colour. */
export const cardTint = category => TINTS[[...category].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)) % 9973, 7) % TINTS.length];
