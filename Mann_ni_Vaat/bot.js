// The computer player, for trying the game alone on one phone. It needs no room and no connection.
// It answers truthfully, and it finds your secret only from your answers: it never looks at it.
// FACTS: one group for every secret, in the order of words.js, with one letter for every ready-made question: y yes, n no, ? not sure or a matter of opinion.
// After adding a secret in words.js add its group here too.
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

const plain = s => same(s).replace(/[^\p{L}\p{M}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
function named(g, text) { // the secret whose name is in the question, or -1
  const q = ' ' + plain(text) + ' '; let best = -1, size = 0;
  (WORDS[g.cat]?.[g.kind] || []).forEach((w, i) => { for (const n of Object.values(w).map(plain)) if (n.length > size && q.includes(' ' + n + ' ')) { best = i; size = n.length; } });
  return best;
}
function botReads(g, text) { // a typed question as one the computer can answer, or null
  const i = readyFor(g.cat, g.kind).findIndex(q => Object.values(q).some(s => plain(s) === plain(text)));
  return i >= 0 ? { op: 'ready', i } : named(g, text) >= 0 ? { op: 'text', s: text } : null;
}
function botAnswer(g, seat, q) { // 1 yes, 0 no, 2 don't know
  const s = g.sec[seat];
  if (checkable({ q })) return (q.op === 'more' ? s > q.v : s < q.v) ? 1 : 0;
  if (q.op === 'text') { const n = named(g, q.s); return n < 0 ? 2 : n === s ? 1 : 0; }
  return q.op === 'ready' ? { y: 1, n: 0 }[FACTS[g.kind][s][q.i]] ?? 2 : 2;
}
function botMove(g, seat) { // [move, value] for the computer's turn, from its own questions only
  const mine = g.log.filter(e => e.s === seat), tried = mine.filter(e => e.k === 'guess').map(e => e.v), money = g.cat === 'money', facts = FACTS[g.kind];
  const all = (money ? MONEY : facts.map((_, i) => i)).filter(x => x !== g.sec[seat] && !tried.includes(x)), asked = mine.filter(e => e.k === 'ask' && e.a < 2);
  // how many of your answers a secret goes against: opinions differ and people lie, so nothing is ruled out for good
  const against = x => asked.filter(e => money ? (e.q.op === 'more' ? x > e.q.v : x < e.q.v) !== (e.a === 1) : facts[x][e.q.i] === (e.a ? 'n' : 'y')).length;
  const marks = all.map(against), least = Math.min(...marks), left = all.filter((_, i) => marks[i] === least), guess = ['guess', pick(left)];
  if (g.ph === 'last' || left.length < 3) return guess;
  if (money) { const at = left[Math.floor(left.length / 2) - 1]; return mine.some(e => e.k === 'ask' && e.q.v === at) ? guess : ['ask', { op: 'more', v: at }]; }
  const used = mine.filter(e => e.k === 'ask').map(e => e.q.i), count = (i, c) => left.filter(x => facts[x][i] === c).length;
  const split = readyFor(g.cat, g.kind).map((_, i) => ({ i, n: used.includes(i) ? 0 : Math.min(count(i, 'y'), count(i, 'n')) })).filter(q => q.n).sort((a, b) => b.n - a.n);
  return split.length ? ['ask', { op: 'ready', i: pick(split.slice(0, 2)).i }] : guess;
}
