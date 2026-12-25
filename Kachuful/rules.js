// The rules of Kachuful (Judgement). Only the room maker's phone runs these; no screen or network code here.
// A card is a number from 0 to 51: suit * 13 + rank. Suits are in hukam order: 0 kali (spades), 1 chokat (diamonds), 2 fulli (clubs), 3 lal (hearts).
// Rank 0 is the 2 and rank 12 is the ace. A player is a seat number, counted from 0.
const MAX_CARDS = 8, MAX_PLAYERS = 10;
const suitOf = c => Math.floor(c / 13), rankOf = c => c % 13;
const peakCap = players => Math.min(MAX_CARDS, Math.floor(52 / players)); // 6 players: 8 cards, 7: 7, 8: 6, 9 and 10: 5
const roundsFor = (peak, down) => { const up = [...Array(peak).keys()].map(i => i + 1); return down ? up.concat(up.slice().reverse()) : up; }; // 1 2 3 ... peak, then peak ... 3 2 1
const sum = a => a.reduce((x, y) => x + y, 0);

function randomBelow(n) { // every value is equally likely
  const top = 2 ** 32 - 2 ** 32 % n; let v;
  do v = crypto.getRandomValues(new Uint32Array(1))[0]; while (v >= top);
  return v % n;
}
function shuffledDeck() {
  const d = [...Array(52).keys()];
  for (let i = 51; i > 0; i--) { const j = randomBelow(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

// opt.peak: most cards in a round. opt.down: 1 = after the biggest round, play it again and go back down to 1. opt.score: 0 = 10 + bid, 1 = 10 x bid (a bid of 0 gives 10). opt.hook: 1 = the bids may not add up to the number of cards.
function newGame(names, opt) {
  const g = { names, opt: { ...opt, peak: Math.max(1, Math.min(opt.peak, peakCap(names.length))) }, r: -1, first: randomBelow(names.length), pts: names.map(() => 0), hist: [] };
  g.seq = roundsFor(g.opt.peak, g.opt.down); deal(g); return g;
}
function deal(g) {
  const N = g.names.length, deck = shuffledDeck();
  g.r++; g.n = g.seq[g.r]; g.trump = g.r % 4; g.dealer = (g.first + g.r) % N;
  g.hands = g.names.map((_, s) => deck.slice(s * g.n, (s + 1) * g.n).sort((a, b) => suitOf(a) - suitOf(b) || b - a));
  g.bids = g.names.map(() => -1); g.won = g.names.map(() => 0); g.trick = []; g.win = -1;
  g.turn = (g.dealer + 1) % N; g.ph = 'bid'; // the dealer speaks last
}
// The number the last bidder may not say, or -1.
function bannedBid(g) {
  if (g.ph !== 'bid' || !g.opt.hook || g.bids.filter(b => b < 0).length !== 1) return -1;
  return Math.max(-1, g.n - sum(g.bids.filter(b => b >= 0)));
}
function placeBid(g, s, v) {
  if (g.ph !== 'bid' || g.turn !== s || !Number.isInteger(v) || v < 0 || v > g.n || v === bannedBid(g)) return false;
  g.bids[s] = v; g.turn = (s + 1) % g.names.length;
  if (g.bids.every(b => b >= 0)) g.ph = 'play'; // the turn is back at the first bidder, who leads
  return true;
}
function legalCards(hand, trick) { // follow the suit that was led, if you have it
  const same = trick.length ? hand.filter(c => suitOf(c) === suitOf(trick[0][1])) : [];
  return same.length ? same : hand;
}
const beats = (a, b, trump) => suitOf(a) === suitOf(b) ? a > b : suitOf(a) === trump; // b is winning so far
const winning = (trick, trump) => trick.reduce((best, t) => beats(t[1], best[1], trump) ? t : best);
function playCard(g, s, c) {
  if (g.ph !== 'play' || g.turn !== s || !legalCards(g.hands[s], g.trick).includes(c)) return false;
  g.hands[s] = g.hands[s].filter(x => x !== c); g.trick.push([s, c]);
  if (g.trick.length < g.names.length) g.turn = (s + 1) % g.names.length;
  else { g.win = winning(g.trick, g.trump)[0]; g.won[g.win]++; g.ph = 'trick'; }
  return true;
}
const pointsFor = (opt, bid, won) => bid !== won ? 0 : opt.score === 1 ? (bid * 10 || 10) : 10 + bid;
function finishTrick(g) { // called after everyone has had time to look at the cards
  if (g.ph !== 'trick') return;
  g.trick = []; g.turn = g.win; g.win = -1; g.ph = 'play';
  if (g.hands.some(h => h.length)) return;
  const gain = g.names.map((_, s) => pointsFor(g.opt, g.bids[s], g.won[s]));
  gain.forEach((v, s) => g.pts[s] += v); g.hist.push([g.n, g.bids, g.won, gain]);
  g.ph = g.r + 1 < g.seq.length ? 'score' : 'end';
}
// What one player may know. The other hands never leave the room maker's phone.
function viewFor(g, seat) {
  return { me: seat, ph: g.ph, r: g.r, tot: g.seq.length, n: g.n, trump: g.trump, dealer: g.dealer, turn: g.turn, win: g.win, names: g.names, bids: g.bids, won: g.won, pts: g.pts,
    trick: g.trick, opt: g.opt, hist: g.hist, hand: seat < 0 ? [] : g.hands[seat], ban: g.turn === seat ? bannedBid(g) : -1 };
}

// ---- the computer player, also used for someone who has left. It looks only at its own hand and the table. ----
function autoBid(g, s) {
  const N = g.names.length, hand = g.hands[s];
  const hope = sum(hand.map(c => { const k = rankOf(c); return suitOf(c) === g.trump ? .3 + .7 * k / 12 : k === 12 ? .75 : k === 11 ? .4 : k === 10 ? .15 : 0; })) * (N > 5 ? .8 : 1);
  const ban = bannedBid(g), all = [...Array(g.n + 1).keys()].filter(v => v !== ban);
  return all.reduce((a, b) => Math.abs(b - hope) < Math.abs(a - hope) ? b : a);
}
function autoCard(g, s) {
  const force = c => rankOf(c) + (suitOf(c) === g.trump ? 13 : 0), cards = legalCards(g.hands[s], g.trick).slice().sort((a, b) => force(a) - force(b));
  const want = g.bids[s] > g.won[s], low = cards[0], high = cards[cards.length - 1];
  if (!g.trick.length) return want ? high : low;
  const best = winning(g.trick, g.trump)[1], win = cards.filter(c => beats(c, best, g.trump)), lose = cards.filter(c => !win.includes(c));
  if (want) return !win.length ? low : g.trick.length === g.names.length - 1 ? win[0] : win[win.length - 1];
  return lose.length ? lose[lose.length - 1] : low;
}
