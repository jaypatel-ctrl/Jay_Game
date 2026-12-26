// The look: four calm colour sets to choose from, and the drawn playing cards. The colours themselves are in index.html.
// Cards are pictures, not styled text, because some phone browsers repaint page colours in dark mode but leave pictures alone.
const LOOKS = ['cream', 'dusk', 'sky', 'night'];
let look = kept(localStorage, 'kachufulLook');
if (!LOOKS.includes(look)) look = matchMedia('(prefers-color-scheme: dark)').matches ? 'dusk' : 'cream';
function wear(name) {
  look = name; document.documentElement.dataset.look = name;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
}
wear(look);

const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], INK = ['#2b3440', '#c0453b'];
const SUITS = [ // drawn in a 24 x 24 square
  'M12 2C9 6.500 3 9.500 3 14.500a4.500 4.500 0 0 0 8 2.800C10.900 19.500 10 21 8.500 22h7c-1.500-1-2.400-2.500-2.500-4.700a4.500 4.500 0 0 0 8-2.800C21 9.500 15 6.500 12 2Z',
  'M12 1.500c2 4 4.500 7.500 7.500 10.500-3 3-5.500 6.500-7.500 10.500-2-4-4.500-7.500-7.500-10.500 3-3 5.500-6.500 7.500-10.500Z',
  'M12 2a4.700 4.700 0 0 0-3.900 7.300A4.700 4.700 0 1 0 11 16.900C10.900 19.400 10 21 8.500 22h7c-1.500-1-2.400-2.600-2.500-5.100a4.700 4.700 0 1 0 2.900-7.600A4.700 4.700 0 0 0 12 2Z',
  'M12 22C9.500 17.500 2.500 13.500 2.500 8A5 5 0 0 1 12 5.800 5 5 0 0 1 21.500 8c0 5.500-7 9.500-9.500 14Z'];
const HEADS = { // jack: a turban with a feather, queen: a tiara, king: a crown. Drawn in a 48 x 34 square
  J: '<path d="M7 30c-3-10 5-18 17-18s20 8 17 18Z"/><path d="M8 25c10-1 20-5 27-12M12 30c11-1 21-5 28-11" fill="none" stroke="#fff" stroke-width="2"/><path d="M27 13c-2-7 2-12 8-13 1 6-2 11-8 13Z"/>',
  Q: '<path d="M4 30c0-6 2-11 4-15l8 8 8-17 8 17 8-8c2 4 4 9 4 15Z"/><circle cx="24" cy="4" r="3"/><circle cx="7" cy="12" r="2.500"/><circle cx="41" cy="12" r="2.500"/><circle cx="24" cy="23" r="3" fill="#fff"/>',
  K: '<path d="M5 30 2 9l11 8L24 3l11 14 11-8-3 21Z"/><path d="M6 25h36" stroke="#fff" stroke-width="2"/><circle cx="24" cy="18" r="2.500" fill="#fff"/>' };
const url = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, pictures = new Map();
const suitAt = (s, x, y, size, more = '') => `<path transform="translate(${x} ${y}) scale(${size / 24})" d="${SUITS[s]}" ${more}/>`;
function cardPicture(c, small) { // small: on the table, with a bigger corner
  const key = c + (small ? 's' : ''); if (pictures.has(key)) return pictures.get(key);
  const s = suitOf(c), r = RANKS[rankOf(c)], ink = INK[s % 2], big = small ? 62 : 46, ten = r === '10';
  let art;
  if (small) art = suitAt(s, 52, 108, 72);
  else if (HEADS[r]) art = `<rect x="52" y="74" width="70" height="112" rx="10" fill="${s % 2 ? '#fbe6dc' : '#e3e9f0'}"/><rect x="57" y="79" width="60" height="102" rx="7" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width="1.500"/><g transform="translate(63 88)" fill="${s % 2 ? '#d9983a' : '#b98b35'}">${HEADS[r]}</g>` + suitAt(s, 65, 128, 44);
  else if (r === 'A') art = `<circle cx="84" cy="132" r="40" fill="none" stroke="${ink}" stroke-opacity=".3" stroke-width="2"/><circle cx="84" cy="132" r="45" fill="none" stroke="${ink}" stroke-opacity=".3" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>` + suitAt(s, 56, 104, 56);
  else art = suitAt(s, 54, 116, 64);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 132 196" fill="${ink}"><defs><linearGradient id="p" x2="0" y2="1"><stop stop-color="#fffefb"/><stop offset="1" stop-color="#f4eee2"/></linearGradient></defs><rect x="1" y="1" width="130" height="194" rx="${small ? 18 : 15}" fill="url(#p)" stroke="#cfc5b2" stroke-width="2"/>`
    + `<text x="${small ? 12 : 10}" y="${small ? 62 : 48}" font-family="Georgia,'Noto Serif',serif" font-weight="700" font-size="${big}"${ten ? ` textLength="${small ? 64 : 46}" lengthAdjust="spacingAndGlyphs"` : ''}>${r}</text>` + (small ? '' : suitAt(s, 12, 56, 30)) + art + '</svg>';
  pictures.set(key, url(svg)); return pictures.get(key);
}
const suitPicture = s => { const key = 'suit' + s; if (!pictures.has(key)) pictures.set(key, url(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect x=".5" y=".5" width="39" height="39" rx="10" fill="#fffdf8" stroke="#cfc5b2"/>${suitAt(s, 7, 7, 26, `fill="${INK[s % 2]}"`)}</svg>`)); return pictures.get(key); };
// Some phone browsers repaint drawings (SVG) too, which can hide the card numbers, but not photo-like pictures. So every picture is turned into one of those.
async function fixPictures() {
  for (let s = 0; s < 4; s++) suitPicture(s);
  for (let c = 0; c < 52; c++) { cardPicture(c); cardPicture(c, true); }
  await Promise.all([...pictures].map(async ([key, css]) => {
    try {
      const im = new Image(); im.src = css.slice(5, -2); await im.decode();
      const cv = document.createElement('canvas'); [cv.width, cv.height] = key.startsWith('suit') ? [120, 120] : key.endsWith('s') ? [138, 205] : [216, 321];
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); pictures.set(key, `url("${cv.toDataURL()}")`);
    } catch {} // the drawing stays
  }));
}
