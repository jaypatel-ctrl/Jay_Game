// The rules of Mann ni Vaat. Only the room maker's phone runs the moves; no screen or network code here.
// Two players, seats 0 and 1. Each has a secret of the same category and tries to find the other's.
// On your turn you ask one yes/no question or make one guess. A wrong guess costs only that turn.
// When someone guesses right (or gives up), the other player gets one last guess. Everyone who was right wins, so both can win.
const MAX_PLAYERS = 2, TOP = 1e8, MIN_FRIENDS = 4, MAX_FRIENDS = 30, ASK_MOST = 90, LOG_MOST = 150;
const CATS = ['any', 'money', 'filmy', 'cricket', 'food', 'place', 'home', 'friends'];
const MONEY = []; // round amounts only, so a guess can be exact: 1 to 9, then 10, 15, 20, 25 ... up to 10 crore
for (let p = 1; p < TOP; p *= 10) for (const m of p === 1 ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 7.5, 8, 9]) MONEY.push(m * p);
MONEY.push(TOP);

function randomBelow(n) { // every value is equally likely
  const top = 2 ** 32 - 2 ** 32 % n; let v;
  do v = crypto.getRandomValues(new Uint32Array(1))[0]; while (v >= top);
  return v % n;
}
const pick = a => a[randomBelow(a.length)];

function newRound(names, wanted, friends, past) { // past: { r: rounds played, cat: last category, used: { key: secrets already seen } }
  const open = CATS.filter(c => c !== 'any' && (c !== 'friends' || friends.length >= MIN_FRIENDS));
  const cat = open.includes(wanted) ? wanted : pick(open.filter(c => c !== past.cat)), kind = WORDS[cat] ? pick(Object.keys(WORDS[cat])) : '';
  const all = cat === 'money' ? MONEY : cat === 'friends' ? friends : WORDS[cat][kind].map((_, i) => i), key = cat + kind;
  let left = all.filter(x => !(past.used[key] || []).includes(x)); if (left.length < 2) { left = all.slice(); past.used[key] = []; }
  const a = pick(left), b = pick(left.filter(x => x !== a)); (past.used[key] ||= []).push(a, b);
  const place = x => cat === 'friends' ? friends.indexOf(x) : x; // friends are remembered by name, because the list can change between rounds
  const first = past.r % 2; past.r++; past.cat = cat;
  return { r: past.r, n: 0, ph: 'ask', turn: first, cat, kind, names, friends: cat === 'friends' ? friends : [], sec: [place(a), place(b)], log: [], won: [0, 0] };
}

const okSecret = (g, v) => Number.isInteger(v) && (g.cat === 'money' ? v >= 1 && v <= TOP : v >= 0 && v < (g.cat === 'friends' ? g.friends : WORDS[g.cat][g.kind]).length);
function okQuestion(g, q) { // returns a clean copy, or null
  if (!q || typeof q !== 'object') return null;
  if (q.op === 'voice') return { op: 'voice' };
  if (q.op === 'text') { const s = clean(q.s, ASK_MOST); return s ? { op: 'text', s } : null; }
  if (q.op === 'ready') return Number.isInteger(q.i) && readyFor(g.cat, g.kind)[q.i] ? { op: 'ready', i: q.i } : null;
  if ((q.op === 'more' || q.op === 'less') && g.cat === 'money' && Number.isInteger(q.v) && q.v >= 1 && q.v <= TOP) return { op: q.op, v: q.v };
  return null;
}
function move(g, seat, k, v) { // returns true if the move was allowed
  const other = 1 - seat;
  if (k === 'flag') { // after the round the one who asked can mark an answer as false
    const e = Number.isInteger(v) ? g.log[v] : null; if (g.ph !== 'end' || !e || e.k !== 'ask' || e.s !== seat || e.a === 2 || checkable(e)) return false;
    e.lie = e.lie ? 0 : 1; return true;
  }
  if (k === 'ans') {
    if (g.ph !== 'answer' || g.turn !== other || ![0, 1, 2].includes(v)) return false;
    g.log[g.log.length - 1].a = v; g.ph = 'ask'; g.turn = seat; return true;
  }
  if (g.turn !== seat || g.ph !== 'ask' && g.ph !== 'last') return false;
  if (k === 'ask') {
    const q = okQuestion(g, v); if (!q || g.ph !== 'ask') return false;
    g.log.push({ k: 'ask', s: seat, q, a: -1, lie: 0 }); if (g.log.length > LOG_MOST) g.log.shift(); g.ph = 'answer'; return true;
  }
  if (k === 'guess') {
    if (!okSecret(g, v)) return false;
    const ok = v === g.sec[other] ? 1 : 0; g.log.push({ k: 'guess', s: seat, v, ok }); if (ok) g.won[seat] = 1;
    if (g.ph === 'last') finish(g); else { g.turn = other; if (ok) g.ph = 'last'; }
    return true;
  }
  if (k === 'give') { g.log.push({ k: 'give', s: seat }); if (g.ph === 'last') finish(g); else { g.ph = 'last'; g.turn = other; } return true; }
  return false;
}
const checkable = e => e.q.op === 'more' || e.q.op === 'less';
function finish(g) { // more/less answers can be checked by the phone itself
  g.ph = 'end';
  for (const e of g.log) if (e.k === 'ask' && checkable(e) && e.a !== 2 && e.a >= 0) { const s = g.sec[1 - e.s]; e.lie = (e.q.op === 'more' ? s > e.q.v : s < e.q.v) === (e.a === 1) ? 0 : 1; }
}
function viewFor(g, seat) { return { ...g, sec: g.sec.map((x, s) => s === seat || g.ph === 'end' ? x : -1), me: seat }; }
function range(log, seat) { // what the answers say about the other player's amount
  let lo = 1, hi = TOP;
  for (const e of log) if (e.k === 'ask' && e.s === seat && checkable(e) && (e.a === 0 || e.a === 1)) {
    const { op, v } = e.q, yes = e.a === 1;
    if (op === 'more') { if (yes) lo = Math.max(lo, v + 1); else hi = Math.min(hi, v); } else if (yes) hi = Math.min(hi, v - 1); else lo = Math.max(lo, v);
  }
  return [lo, hi];
}
