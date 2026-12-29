// The computer player, for trying the game alone on one phone. It needs no room and no connection.
// It answers truthfully, and it finds your secret only from your answers: it never looks at it.
// FACTS: one group for every secret, in the order of words.js, with one letter for every ready-made question: y yes, n no, ? not sure or a matter of opinion.
// After adding a secret in words.js add its group here too. More questions and their facts are in asks.js.
const FACTS = {
  actor: `yny?ny? yyn?ny? yyyynyn ynyy?yn ynyyyy? yyyy?yn yyynnny nyynnn? nnyn?ny nyynnny nyynyny nnnnyn? nyynnn? nnynynn nnynynn yyyy?yn yyy?nyn yyyy?yn yyynyyy yyyyyyn ynyynyn nynnnny ynyyyyn ynyyyyn ?ny??nn ynyynnn yny?ynn ynyy?nn ynyy?y? nynynnn nyyynny nyyynny`,
  actress: `nnyynn? nyyynnn nnyynny nyynnnn nnyynny ynyynyy ynynnyy yyyynyn ynyyyy? nyy?nyn ynyynyn yyyn?yy yyyy?yy ynyynyy y?yynyy yyyynyy ynynnyn nnynnnn nynynn? nn?y?n? nnyynn? nynynn? nynnnnn nn?ynny nn?ynny nnnynnn nnyy?nn nnyynnn`,
  film: `y?nynnnn ynynynnn nyynnnnn nnynnynn nnyn?ynn nynnnnyn ?yn?nnyn nyn?nnyn nnnynnyn ?n?ynnyn nnny?nyn nnynynnn ynynynnn ynynynnn ynyn?nnn ynnynnyn nnnyynyn nnynnynn nnynnnyn nyyn?nnn n?y?nnnn nnnnnny? nynnnnyn nynnnnyn nynnnnyn n?nn?nnn nnyynnnn nnyynnn? nnnynnyy nnnynnyy nnnynnyy nnnynnny`,
  player: `yynny?nn yyn?ynny yynyynnn yynyynnn ynyyynyn y??yynyn y??yyyyn y??yyyyn yynyynnn yynyyyny yynyynny yynyynnn yynyynnn yny?nnnn ynyynnnn ynyynynn yny?nnnn ynyn?nnn yy?n?ynn yynnynnn yynnynn? yynnyynn yynnyynn y?ynynnn yynnynnn ynynynnn ynyn?ynn ynyn?nnn ynyn?yyn yynyyynn yynyynnn nyn?yynn nynnynny nynnynnn nyn?ynnn nyn?yynn nnyyynnn nnyn?nnn nnynnnnn nnynynnn nyn?ynnn n??yyynn nnyyynnn`,
  dish: `nyyyyynn yy?yyynn nny?yynn nnyy?ynn nny?n?nn nny?nyn? nnynnynn n?yy?nn? nnyy??n? nnyyynny nnyyyyny nnyyyyn? nyy?yynn nnyynnn? nnyynnnn ?nyynn?n nnyynnnn nnyynnny nynyyyny nnnyynny n?nnyn?y nnnnynny nynyyyny ny??yyny ny?yy?n? nnnyyyn? nnnyyynn nynyyyny nnny?nny nnnyynny nnny?nnn n?nyynnn nnn?yyn? n?nyynny nnnyynny yyn?nnnn ynnnnnnn ynynnnnn y?ynnnnn ynnnnnnn ynnnynnn ynynnn?n nnynynyn ynnyyyyn`,
  gujarat: `nn?y?n?y ?nnynn?y nnny???y nnnynn?y yn?yn??y yn?y?n?y nn??yn?n nyy?n??y nyynn??? n?nnn??n ynynn??n ynynnn?n yn??n??y nn??yn?y nnnnyn?n n?nnny?n nynnny?n nyynyn?n nyynn??y nnyn?n?n nyynn??? nnynyn?n nnnnyn?? ?nnnnn?n nnnn?n?n ynnnnn?n nnn?nn?n ?nn?ny?n`,
  india: `yn?ynn?? nn?yyn?y yn?nn??y ynnnnn?y ynnnnn?y nyyn?n?? n??y?n?y n??yyn?y nn??yn?y ny?nyn?n ny??yn?n nynnyn?y ny?nyn?? nnnyyn?y nnyyyn?y nny?yn?? nny?yn?n n?y?yn?n nyynyn?n nyynyn?n nyynyn?n nnyyyn?? ?nyynn?? nynn?n?n yn?yny?? nnnyny?y nnnyny?y y??nny?? ynynny?? nyy?ny?n nnynnn?n ny?nnn?y n?yn?n?? ynnnn??n`,
  country: `ynnny?n? nnny??y? nnny?yy? nynny?y? nnnyyny? nnnny?y? ynnn?nn? ynnnnny? ynnnnnn? ynnnnn?? yn?nnnn? yn?nnnn? ynynynn? ynyn??n? ynynnyn? ynyny?n? ynynynn? ynyyn?n? ynnnn?n? ?ynynyn? nynnnyn? nynnn?n? nynnn?n? nynnnyn? nynnnnn? ?nnnnnn? nnnnyn?? nnnn?n?? nnnynnn? yn?ny?n?`,
  thing: `ynynynnn ynyyynnn ynyyy?nn ynyyynnn ynyyynnn ynyyynnn ynyyynnn yny?ynnn yy?nyynn ynnyyynn yynyyynn yyn??ynn yny?ynnn yn?nynnn ?nynynnn ?nynynnn nny?ynyn nnynynyn nnynynyn nnynynyn nnynyn?n nn?ny?yn nnynynyn nyn??y?n nyyy??nn ?ynyyynn nyn??ynn nynnyynn n?ynynnn nyyny?nn ?yynyn?n ??yny?nn nnnnyyny ?ny?y?ny nnn?yyny nnynynn? nnyn??n? nnn??yny ?nn?yynn nnyny?nn nny?nnnn nnyyynnn ?nyynnnn nnyynnnn ?nynyn?n nn?yn?n?`,
};
for (const k in FACTS) FACTS[k] = FACTS[k].split(' ');

const factOf = (kind, s, i) => i < 8 ? FACTS[kind][s][i] || '?' : TRUE[kind][i][s];

// ---- reading a typed question. No server and no language model: words are compared by how they sound, in Gujarati, Hindi and English, in any of the three scripts ----
const SOUNDS = ['k', 'kh', 'g', 'gh', 'n', 'ch', 'chh', 'j', 'jh', 'n', 't', 'th', 'd', 'dh', 'n', 't', 'th', 'd', 'dh', 'n', 'n', 'p', 'ph', 'b', 'bh', 'm', 'y', 'r', 'r', 'l', 'l', 'l', 'v', 'sh', 'sh', 's', 'h']; // letters 0x15 to 0x39, the same places in both scripts
const SIGNS = { 0x3e: 'a', 0x3f: 'i', 0x40: 'i', 0x41: 'u', 0x42: 'u', 0x43: 'ru', 0x45: 'e', 0x47: 'e', 0x48: 'e', 0x49: 'o', 0x4b: 'o', 0x4c: 'o', 0x4d: '' }, VOWELS = { 5: 'a', 6: 'a', 7: 'i', 8: 'i', 9: 'u', 10: 'u', 11: 'ru', 13: 'e', 15: 'e', 16: 'e', 17: 'o', 19: 'o', 20: 'o' };
function latin(text) {
  let out = '', open = false; // open: the last letter still carries its own "a"
  for (const ch of text.normalize('NFD')) {
    const c = ch.charCodeAt(0), at = c >= 0x900 && c < 0x980 ? c - 0x900 : c >= 0xa80 && c < 0xb00 ? c - 0xa80 : -1;
    if (at < 0) { open = false; out += ch; continue; }
    if (at >= 0x66 && at <= 0x6f) { open = false; out += at - 0x66; } else if (at in SIGNS) { open = false; out += SIGNS[at]; }
    else if (at === 0x3c || at === 0x3d) continue; // the dot under a letter
    else { if (open) out += 'a'; open = at >= 0x15 && at <= 0x39; out += open ? SOUNDS[at - 0x15] : at === 1 || at === 2 ? 'n' : VOWELS[at] || ''; }
  }
  return out;
}
function loose(word) { // one spelling for all the ways a word gets typed
  if (/^\d+$/.test(word)) return word;
  let w = word.replace(/chh|ch/g, 'C').replace(/sh/g, 's').replace(/ph/g, 'f').replace(/([kgtdbj])h/g, '$1').replace(/w/g, 'v').replace(/z/g, 'j').replace(/ck|c|q/g, 'k').replace(/x/g, 'ks').replace(/aa+/g, 'a').replace(/ee+/g, 'i').replace(/oo+/g, 'u').replace(/ai|ei/g, 'e').replace(/au|ou/g, 'o').replace(/y/g, 'i').replace(/(.)\1+/g, '$1');
  return w.length > 3 ? w.replace(/[aeiou]$/, '') : w; // moto, moti, motu, mota
}
const cut = text => latin(text.toLowerCase()).replace(/(\d)[,.](?=\d)/g, '$1').replace(/(\d)([a-z])/g, '$1 $2').replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean);
function apart(a, b) { // how many letters differ
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; }
  return row[b.length];
}
const near = (typed, word) => typed === word || word.length >= 4 && typed.startsWith(word) && typed.length <= word.length + 4 || word.length >= 6 && typed.length >= 5 && typed[0] === word[0] && apart(typed, word) <= 1;
const set = s => new Set(s.split(' ').map(loose)), has = (words, s) => words.some(w => s.has(w));
const MORE = set('vadhare vadhu vadare vadhre upar uper mota moti motu moto jyada zyada jada above over more older greater bigger pachi pachhi after baad bada badi badu plus mongu monghu mehnga'), LESS = set('ochu ochi ochho ochhi ocha niche nichi nana nani nanu nano kam under below less younger pehla pela pehle pahela pahele before andar smaller chota choti sastu sasta sasti sudhi within limit'), NOT = set('nathi nahi nai nahin not isnt vagar without bina'), START = set('start starts sharu saru shuru letter akshar aksar begins thi se first pehlo naam name');
const TENS = { vis: 20, bis: 20, tris: 30, chalis: 40, pachas: 50, sath: 60, saath: 60, sitter: 70, sattar: 70, eshi: 80, so: 100, sau: 100, hundred: 100, fifty: 50, forty: 40, thirty: 30, sixty: 60, twenty: 20 }, TIMES = { hajar: 1e3, hazar: 1e3, thousand: 1e3, k: 1e3, lakh: 1e5, lac: 1e5, laakh: 1e5, crore: 1e7, karod: 1e7, cr: 1e7, kror: 1e7 };
const byLoose = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [loose(k), v])), TENS_ = byLoose(TENS), TIMES_ = byLoose(TIMES);
function numberIn(words, spoken) { // the amount in the question, or 0
  for (let i = 0; i < words.length; i++) {
    let n = /^\d+$/.test(words[i]) ? Number(words[i]) : spoken && TENS_[words[i]] || 0; if (!n && TIMES_[words[i]] && words[i] !== 'k') return TIMES_[words[i]]; if (!n) continue;
    if (TIMES_[words[i + 1]]) n *= TIMES_[words[i + 1]]; return n;
  }
  return 0;
}
const flat3 = { 1: 0, 0: 1, 2: 2 }, yes = b => b ? 1 : 0;

const FILL = new Set(['che', 'chhe', 'hai', 'shu', 'kya', 'is', 'it', 'to']); // "cha chhe" is not "chhachh"
function named(g, raw) { // the secret whose name is in the question: { i, size, from, to }, or null
  let best = null; const list = WORDS[g.cat]?.[g.kind] || [];
  list.forEach((w, i) => { for (const full of new Set(Object.values(w).map(x => cut(x).join('')))) { const n = loose(full); for (let from = 0; from < raw.length; from++) for (let to = from + 1; to <= Math.min(raw.length, from + 5); to++) {
    if (to - from > 1 && FILL.has(raw[to - 1]) && !full.endsWith(raw[to - 1])) continue; const typed = raw.slice(from, to).join(''), said = loose(typed), off = said === n ? 0 : n.length >= 5 && said[0] === n[0] ? apart(said, n) : 9, size = n.length - off * 3 + (typed === full ? .5 : 0);
    if (off <= Math.floor((n.length + 1) / 6) && (!best || size > best.size)) best = { i, size, from, to };
  } } });
  return best;
}
function namePart(g, words) { // "Kapoor?": everybody with that word in the name
  if (!['actor', 'actress', 'player'].includes(g.kind)) return null;
  for (const w of words) { const who = WORDS[g.cat][g.kind].map((x, i) => cut(x.en).some(p => p.length > 3 && loose(p) === w) ? i : -1).filter(i => i >= 0); if (who.length) return who; }
  return null;
}
const FILLER = new Set('pan male mane mate ghanu ghana ghani hase kare kari karyu karo ena ene enu eni ema manas manaso loko hal badha badhu badhi sathe bahu sauthi saras tene ane'.split(' ')); // small words that sound like something else
const RELATED = new Set('najik near pase paas baju jevu jevo jevi jeva sathe dikro dikri son daughter wife husband friend mitra dost pati patni papa mummy'.split(' ')); // "near Rajkot?" is not "Rajkot?"
function topic(g, raw) { // the question of words.js and asks.js that fits best: { i, turn, size }
  let best = null; const words = [...raw, ...raw.slice(1).map((w, i) => raw[i] + w)].map(loose); // also pairs: "mara mari" is one word
  (MEANS[groupOf(g.cat, g.kind)] || []).forEach((list, i) => { let size = 0, turn = false;
    for (const p of list) { const q = p.replace('!', '').split(' ').map(loose); if (q.every(w => words.some(x => near(x, w)))) { const s = q.join('').length + q.length; if (s > size) { size = s; turn = p[0] === '!'; } } }
    if (size && HIDE[groupOf(g.cat, g.kind)][i] === 'all') size = Math.max(1, size - 4); // the offered questions first
    if (size && (!best || size > best.size)) best = { i, turn, size };
  });
  return best;
}
// What a typed question means: { say: words for the screen, a: s => 1, 0 or 2 for a secret s }, or null
const OPEN = set('kai kay kayu kaya kayo kyu kon kone kaun kaunsa konsa ketla ketli ketlu kitna kitne kitni kahan kaha kya shema semathi shu su sena shena which who what how where when hint clue'), NOTOPEN = new Set(['shu', 'su', 'kya', 'kai', 'kay']); // "shu e gujarati che?" is a yes/no question
function openRead(g, full) { // "kai team no che?": the hint it asks for, or -1
  const words = full.map(loose), wh = full.filter(w => OPEN.has(loose(w))); if (!wh.length) return -1;
  let best = -1, size = 0, at = 0; hintsFor(g).forEach((x, i) => { for (const p of x.words) { const q = p.split(' ').map(loose), n = q.join('').length; if (n > size && q.every(w => words.some(y => near(y, w)))) { best = i; size = n; at = words.findIndex(y => near(y, q[0])); } } });
  if (wh.some(w => !NOTOPEN.has(w))) return best; // with only "shu" or "kya" it is open when the thing comes straight after it: "kya desh no che?"
  return best >= 0 && at > 0 && (NOTOPEN.has(full[at - 1]) || at === full.length - 1) ? best : -1;
}
function botReads(g, text) {
  const full = cut(text), related = full.some(w => RELATED.has(w)), raw = full.filter(w => !FILLER.has(w)), all = raw.map(loose); if (!full.length) return null;
  // "... or not?" at the end is not a "not"
  let words = all.slice(); const end = words.length - 1; if (end > 0 && has([words[end]], NOT) || words[end] === 'na') { if (['k', 'ke', 'ki', 'ia', 'or'].includes(words[end - 1])) words = words.slice(0, -2); else if (words[end] === 'na') words = words.slice(0, -1); }
  const not = has(words, NOT), tell = (say, a) => ({ say: not ? () => t('opposite', say()) : say, a: s => not ? flat3[a(s)] : a(s) });
  const more = has(words, MORE), less = has(words, LESS), n = numberIn(words, more || less), compare = (value, about = 1) => s => { const v = value(s); return !v || !more && !less ? v ? yes(v === n) : 2 : v < n * about && v * about > n && about > 1 ? 2 : yes(less && !more ? v < n : v > n); };
  const sign = () => t(less && !more ? 'under' : more ? 'above' : 'equal', g.cat === 'money' || COST[g.kind] ? rupees(n) : n);
  const hint = HIDE[groupOf(g.cat, g.kind)] && readyFor(g.cat, g.kind).some(q => Object.values(q).some(s => cut(s).join(' ') === full.join(' '))) || (x => x && x.to - x.from > 2)(named(g, full)) ? -1 : openRead(g, full); if (hint >= 0) return { hint, say: () => hintsFor(g)[hint].text[lang], a: () => 2 };
  if (g.cat === 'money') return moneyReads(full.map(loose), n, more, less, tell);
  // the ready-made question itself, word for word
  const same3 = readyFor(g.cat, g.kind).findIndex(q => Object.values(q).some(s => cut(s).join(' ') === full.join(' '))); if (same3 >= 0) return tellTopic(g, same3, false);
  // numbers: age, year, price
  if (n && BORN[g.kind] && n >= 10 && n <= 100 && !(n === 90 && words.includes('s'))) { const now = new Date().getFullYear(); return tell(() => t('age') + ' ' + sign(), s => { const v = now - BORN[g.kind][s]; return v === n && (more || less) ? 2 : compare(() => v)(s); }); }
  if (n >= 1900 && n < 2100 && BORN[g.kind] && has(words, set('janm janam born birth janmya'))) return tell(() => t('born') + ' ' + sign(), compare(s => BORN[g.kind][s]));
  if (n && MADE[g.kind] && (n >= 1900 && n < 2100 || n >= 50 && n < 100)) { if (n < 100) { const d = 1900 + n; return tell(() => t('year') + ' ' + d + '–' + (d + 9), s => MADE[g.kind][s] ? yes(MADE[g.kind][s] >= d && MADE[g.kind][s] < d + 10) : 2); } return tell(() => t('year') + ' ' + sign(), compare(s => MADE[g.kind][s])); }
  if (n >= 10 && COST[g.kind] && (more || less || has(words, set('rupiya rupya rs price kimat bhav')))) return tell(() => t('price') + ' ' + sign(), more || less ? compare(s => COST[g.kind][s], 1.4) : () => 2);
  // the first letter: "S thi naam sharu thay chhe?"
  const letters = text.normalize('NFC').split(/[^\p{L}\p{M}]+/u), one = letters.find(x => /^[a-z]$/i.test(x) && !/^[k]$/i.test(x) || /^[\u0A85-\u0AB9\u0905-\u0939]$/.test(x)) || (/\bk\b/i.test(text) && has(words, set('letter akshar start sharu shuru')) ? 'k' : '');
  if (one && has(words.filter(w => w !== loose(one)), START)) { const key = /[a-z]/i.test(one) ? 'en' : one < '\u0A80' ? 'hi' : 'gu'; return tell(() => t('letter', one.toUpperCase()), s => yes(WORDS[g.cat][g.kind][s][key].toUpperCase().startsWith(one.toUpperCase()))); }
  // a name, unless the rest of the question asks something about it
  const name = named(g, raw), about = topic(g, raw), rest = name && topic(g, raw.filter((_, i) => i < name.from || i >= name.to));
  if (name && (!rest || rest.size <= name.size) && !(about && about.size >= name.size * 1.5)) { if (related) return null; }
  if (name && (!rest || rest.size <= name.size) && !(about && about.size >= name.size * 1.5)) return tell(() => t('isIt', WORDS[g.cat][g.kind][name.i][lang]), s => yes(s === name.i));
  const part = namePart(g, words); if (part && related) return null; if (part) { const w = raw.find(x => namePart(g, [loose(x)])); return tell(() => t('inName', w[0].toUpperCase() + w.slice(1)), s => yes(part.includes(s))); }
  return about ? tellTopic(g, about.i, about.turn) : null;
  function tellTopic(g, i, turn) {
    const say = () => { const q = readyFor(g.cat, g.kind)[i][lang]; return turn !== (not && same3 < 0) ? t('opposite', q) : q; }, flip = turn !== (not && same3 < 0);
    return { ready: flip ? -1 : i, say, a: s => { const v = { y: 1, n: 0 }[factOf(g.kind, s, i)] ?? 2; return flip ? flat3[v] : v; } };
  }
}
function moneyReads(words, n, more, less, tell) {
  if (has(words, set('even beki')) || has(words, set('odd eki'))) { const odd = has(words, set('odd eki')); return tell(() => t(odd ? 'odd' : 'even'), s => yes(s % 2 === (odd ? 1 : 0))); }
  const small = n || words.map(w => ({ ek: 1, be: 2, do: 2, tran: 3, tin: 3, car: 4, Car: 4, panC: 5, Ca: 6, sat: 7, at: 8, nav: 9, das: 10 })[w]).find(Boolean) || 0;
  const ends = [...new Set(words.flatMap((w, i) => /^\d+$/.test(w) ? [Number(w) * (TIMES_[words[i + 1]] || 1)] : []))].sort((a, b) => a - b);
  if (ends.length === 2 && has(words, set('vachche vache vacche between biC beech bich'))) return tell(() => rupees(ends[0]) + ' – ' + rupees(ends[1]), s => yes(s >= ends[0] && s <= ends[1]));
  if (n && has(words, set('sharu saru start starts shuru pehlo'))) return tell(() => t('firstDigit', n), s => yes(String(s).startsWith(String(n))));
  if (!small && has(words, set('zero zeros shunya mindu minda'))) return tell(() => '0 ' + t('zeros'), s => yes(String(s).includes('0')));
  if (small && has(words, set('digit digits akda aankda ankda ank akdo zero zeros shunya mindu minda'))) { const zero = has(words, set('zero zeros shunya mindu minda')); return tell(() => small + ' ' + t(zero ? 'zeros' : 'digits') + (more ? ' +' : less ? ' −' : ''), s => { const v = zero ? String(s).match(/0*$/)[0].length : String(s).length; return yes(more ? v > small : less ? v < small : v === small); }); }
  const unit = words.map(w => TIMES_[w]).find(Boolean); // "is it in lakhs?"
  if (unit && n === unit && !more && !less) { const top = unit === 1e7 ? 1e9 : unit * 100; return tell(() => rupees(unit) + ' – ' + rupees(Math.min(top, TOP)), s => yes(s >= unit && s < top)); }
  if (!n) return null;
  if (more || less) return tell(() => t(less && !more ? 'lessQ' : 'moreQ', rupees(n)), s => yes(less && !more ? has(words, set('sudhi within limit andar')) ? s <= n : s < n : s > n));
  const known = set('che chhe rupiya rupya rs hai shu kya tari taru tamari pase rakam is it ke na nathi'); // anything else in the question means it asks something more
  return words.every(w => known.has(w) || NOT.has(w) || /^\d+$/.test(w) || TIMES_[w]) ? tell(() => t('isIt', rupees(n)), s => yes(s === n)) : null;
}
function botAnswer(g, seat, q) { // 1 yes, 0 no, 2 don't know
  const s = g.sec[seat]; if (q.op === 'hint') return hintAnswer(g, s, q.i) || 2;
  if (checkable({ q })) return (q.op === 'more' ? s > q.v : s < q.v) ? 1 : 0;
  if (q.op === 'text') { const r = botReads(g, q.s); return r?.hint >= 0 ? hintAnswer(g, s, r.hint) || 2 : r?.a(s) ?? 2; }
  return q.op === 'ready' ? { y: 1, n: 0 }[factOf(g.kind, s, q.i)] ?? 2 : 2;
}
function botMove(g, seat) { // [move, value] for the computer's turn, from its own questions only
  const mine = g.log.filter(e => e.s === seat), tried = mine.filter(e => e.k === 'guess').map(e => e.v), money = g.cat === 'money', facts = FACTS[g.kind];
  const all = (money ? MONEY : facts.map((_, i) => i)).filter(x => x !== g.sec[seat] && !tried.includes(x)), asked = mine.filter(e => e.k === 'ask' && e.a < 2);
  // how many of your answers a secret goes against: opinions differ and people lie, so nothing is ruled out for good
  const against = x => asked.filter(e => money ? (e.q.op === 'more' ? x > e.q.v : x < e.q.v) !== (e.a === 1) : factOf(g.kind, x, e.q.i) === (e.a ? 'n' : 'y')).length;
  const marks = all.map(against), least = Math.min(...marks), left = all.filter((_, i) => marks[i] === least), guess = ['guess', pick(left)];
  if (g.ph === 'last' || left.length < 3) return guess;
  if (money) { const at = left[Math.floor(left.length / 2) - 1]; return mine.some(e => e.k === 'ask' && e.q.v === at) ? guess : ['ask', { op: 'more', v: at }]; }
  const used = mine.filter(e => e.k === 'ask').map(e => e.q.i), count = (i, c) => left.filter(x => factOf(g.kind, x, i) === c).length;
  const split = offered(g.cat, g.kind).map(i => ({ i, n: used.includes(i) ? 0 : Math.min(count(i, 'y'), count(i, 'n')) })).filter(q => q.n).sort((a, b) => b.n - a.n);
  return split.length ? ['ask', { op: 'ready', i: pick(split.slice(0, 3)).i }] : guess;
}
