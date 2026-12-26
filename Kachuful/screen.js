// Everything on the screen. It is drawn again from scratch after each change.
const app = document.getElementById('app'), dlg = document.getElementById('dlg');
let lang = T[kept(localStorage, 'kachufulLang')] ? kept(localStorage, 'kachufulLang') : 'gu', sound = kept(localStorage, 'kachufulSound') !== 0;
let page = 'home', note = '', busy = false, picked = -1, sent = false, hint = '', sureId = -1, copied = false, audio = null;
const fields = { name: '', code: '' }; // what has been typed, kept while the page is drawn again
const invited = ((/^#r=([A-Za-z]{6})$/.exec(location.hash) || [])[1] || '').toUpperCase();

const t = (key, a, b) => String(T[lang][key]).replace('{a}', () => a).replace('{b}', () => b);
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) if (k.startsWith('on')) e[k] = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
  e.append(...kids.flat().filter(k => k != null && k !== false)); return e;
}
const suitEl = s => h('span', { class: 'suit', 'data-s': s }), cardName = c => T[lang].suits[suitOf(c)] + ' ' + RANKS[rankOf(c)];
const cardEl = (c, props = {}) => h(props.onclick ? 'button' : 'div', { 'aria-label': cardName(c), role: props.onclick ? null : 'img', 'data-c': c, ...props, class: 'card ' + (props.class || '') });
const face = (name, i) => h('span', { class: 'face', 'data-who': i, 'aria-hidden': 'true' }, name.startsWith(BOT) ? '🤖' : [...new Intl.Segmenter().segment(name)][0].segment.toUpperCase()); // the first letter; an Indic letter keeps its vowel sign
const btn = (label, onclick, cls, more) => h('button', { class: cls, onclick, type: 'button', ...more }, / two|^chip/.test(cls) ? h('span', { class: 'ink' }, label) : label); // dark words on a light button

function goHome(why = '', to = 'home') { page = invited ? 'join' : to; note = why; busy = false; if (dlg.open) dlg.close(); draw(); }
function setLang(l) { lang = l; keep(localStorage, 'kachufulLang', l); document.documentElement.lang = l; draw(); }
const langs = () => h('div', { class: 'langs' }, [['gu', 'ગુ'], ['hi', 'हि'], ['en', 'En']].map(([l, s]) => btn(s, () => setLang(l), '', { 'aria-pressed': String(l === lang), 'aria-label': { gu: 'ગુજરાતી', hi: 'हिन्दी', en: 'English' }[l] })));
const looks = () => h('div', { class: 'looks', role: 'group', 'aria-label': t('look') }, h('span', null, t('look')), Object.keys(LOOKS).map((l, i) => btn('', () => { wear(l); keep(localStorage, 'kachufulLook', l); draw(); }, '', { 'data-look': l, 'aria-pressed': String(l === look), 'aria-label': t('look') + ' ' + (i + 1) })));
const howTo = () => h('details', { class: 'box' }, h('summary', null, t('how')), h('ul', null, T[lang].rules.map(r => h('li', null, r))));
const field = (key, props) => h('label', null, t(key), h('input', { value: fields[key], autocomplete: 'off', oninput: e => fields[key] = e.target.value, onkeydown: e => { if (e.key === 'Enter') app.querySelector('.go')?.click(); }, ...props }));

// ---- before the game ----
function home() {
  const saved = savedRoom();
  return [h('div', { class: 'top' }, langs()), h('div', { class: 'fill' },
    h('div', { class: 'fan' }, [12, 25, 38, 51].map((c, i) => cardEl(c, { 'data-turn': [-15, -5, 5, 15][i] }))),
    h('div', null, h('h1', null, t('title')), h('p', { class: 'mid' }, t('tag'))),
    h('div', { class: 'stack' }, saved && btn(t('resume'), () => { busy = true; page = 'make'; note = 'making'; wakeSound(); createRoom('', saved); draw(); }, 'go red'),
      btn(t('make'), () => { page = 'make'; note = ''; draw(); }, 'go'), btn(t('join'), () => { page = 'join'; note = ''; draw(); }, 'go two'), h('p', { class: 'err', role: 'status' }, note && t(note))), looks()), howTo()];
}
function make() {
  return [h('div', { class: 'top' }, btn(t('back'), () => { leave(); goHome(); }), langs()), h('form', { class: 'fill', onsubmit: e => e.preventDefault() }, h('h2', null, t('make')), field('name', { maxlength: 14 }),
    btn(t('create'), () => {
      const n = clean(fields.name); if (!n) { note = 'needName'; return draw(); }
      busy = true; note = 'making'; wakeSound(); createRoom(n); draw();
    }, 'go', { disabled: busy }), h('p', { class: 'err', role: 'status' }, note && t(note)))];
}
function join() {
  return [h('div', { class: 'top' }, !invited && btn(t('back'), () => { leave(); goHome(); }), langs()), h('form', { class: 'fill', onsubmit: e => e.preventDefault() },
    invited ? h('div', null, h('h1', null, t('title')), h('p', { class: 'mid' }, t('room', invited))) : h('h2', null, t('join')),
    field('name', { maxlength: 14 }), !invited && field('code', { maxlength: 6, class: 'code', autocapitalize: 'characters', spellcheck: 'false' }),
    btn(t('join'), () => {
      const n = clean(fields.name), room = invited || fields.code.trim().toUpperCase(); if (!n) { note = 'needName'; return draw(); }
      if (!/^[A-Z]{6}$/.test(room)) { note = 'needCode'; return draw(); }
      busy = true; note = 'joining'; wakeSound(); joinRoom(n, room); draw();
    }, 'go', { disabled: busy }), h('p', { class: 'err', role: 'status' }, note && t(trouble || note)))];
}
function lobby() {
  const N = people.length, cap = peakCap(Math.max(2, N)), peak = Math.min(opt.peak, cap), seq = roundsFor(peak, opt.down), change = f => e => { f(Number(e.target.value)); step(); };
  const choice = (label, value, list, f) => { const s = h('select', { 'aria-label': label, onchange: change(f) }, list.map(([v, l]) => h('option', { value: v }, l))); s.value = value; return [h('span', null, label), s]; };
  const minutes = list => Math.max(1, Math.round((list.length * (15 + 6 * N) + sum(list) * (2.3 + 4 * N)) / 60)); // a guess: 6 seconds to say a number, 4 to play a card
  const shape = (p, down) => t(down ? 'upDown' : 'upOnly', p), about = list => t('plan', list.length, minutes(list));
  const lengths = [1, 0].flatMap(down => [...Array(cap).keys()].map(i => cap - i).filter(p => p > 2).map(p => [down * 100 + p, shape(p, down) + ' (' + about(roundsFor(p, down)) + ')']));
  return [h('div', { class: 'top' }, leaveBtn(), langs()),
    h('div', { class: 'stack' }, h('p', { class: 'code-big' }, code), btn(t('invite'), invite, isHost && N > 1 ? 'go two' : 'go'), copied && h('p', { class: 'mid', role: 'status' }, copied === true ? t('copied') : copied)),
    h('ul', { class: 'people box' }, people.map((p, i) => h('li', null, face(p.name, i), isHost && p.bot ? h('input', { value: botName(p.id), maxlength: 14, placeholder: t('botHint'), 'aria-label': t('botHint'), autocomplete: 'off', oninput: e => renameBot(p.id, e.target.value) }) : h('b', null, p.name + (p.id === myId ? ' (' + t('you') + ')' : '')),
      isHost && p.id !== 0 && btn(sureId === p.id ? t('sure') : '✕', () => { if (sureId === p.id || p.bot) { sureId = -1; kick(p.id); } else { sureId = p.id; draw(); } }, sureId === p.id ? 'red' : '', { 'aria-label': t('kick', p.name) })))),
    isHost ? h('div', { class: 'stack' },
      h('div', { class: 'top' }, btn(t(locked ? 'unlock' : 'lock'), () => { locked = !locked; draw(); }, '', { 'aria-pressed': String(locked) }), btn(t('bot'), addBot, '', { disabled: N >= MAX_PLAYERS })),
      h('div', { class: 'set box' }, h('label', { class: 'long' }, h('b', null, t('long')), choice(t('long'), opt.down * 100 + peak, lengths, v => { opt.down = v >= 100 ? 1 : 0; opt.peak = v % 100 === cap ? MAX_CARDS : v % 100; })[1]), h('p', { class: 'soft' }, about(seq)), cap < MAX_CARDS && h('p', { class: 'soft' }, t('peakWhy', N, cap)),
        choice(t('score'), opt.score, [[0, t('s0')], [1, t('s1')]], v => opt.score = v), choice(t('hook'), opt.hook, [[1, t('on')], [0, t('off')]], v => opt.hook = v)),
      h('p', { class: 'mid' }, t(N < 2 ? 'need2' : 'ready')), btn(t('start'), () => { wakeSound(); startGame(); }, 'go', { disabled: N < 2 }))
      : h('div', { class: 'stack' }, h('div', { class: 'box' }, h('p', null, h('b', null, shape(peak, opt.down))), h('p', { class: 'soft' }, about(seq)), h('p', { class: 'soft' }, t('score') + ': ' + t(opt.score ? 's1' : 's0'))), trouble ? h('p', { class: 'warn', role: 'status' }, t(trouble)) : h('p', { class: 'mid', role: 'status' }, t('waitHost', people.find(p => p.id === 0)?.name || ''))),
    looks(), howTo()];
}
async function invite() {
  const url = location.origin + location.pathname + '#r=' + code, text = t('inviteText', code);
  try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); copied = true; } catch { copied = url; } draw();
}
function leaveBtn() { const b = btn(t('leave'), () => { if (b.dataset.sure) { leave(); goHome(); } else { b.dataset.sure = 1; b.textContent = t('leaveSure'); b.className = 'red'; paint(); } }); return b; }

// ---- the table ----
const nameAt = s => view.names[s], nameYou = s => nameAt(s) + (s === view.me ? ' (' + t('you') + ')' : '');
// Where the players sit, going round the way play goes, from you at the bottom middle. 0 to 1 across and down the table.
const LEFT = { 2: [], 3: [.3], 4: [.5], 5: [.62], 6: [.76, .24], 7: [.82, .4], 8: [.9, .5, .1], 9: [1, .66, .32], 10: [1, .667, .333, 0] };
function places(N) {
  const left = LEFT[N].map(y => [0, y]), top = N === 3 ? [] : N % 2 ? [[.22, 0], [.78, 0]] : [[.5, 0]];
  return [[.5, 1], ...left, ...top, ...left.map(([, y]) => [1, y]).reverse()];
}
function table() {
  const v = view, N = v.names.length, said = v.bids.filter(b => b >= 0), me = Math.max(0, v.me), top = Math.max(...v.pts), cards = [], seats = [];
  places(N).forEach(([x, y], i) => {
    const s = (me + i) % N, c = v.trick.find(q => q[0] === s), turn = (v.ph === 'bid' || v.ph === 'play') && v.turn === s, at = `--x:${x};--y:${y}`;
    if (c) cards.push(cardEl(c[1], { style: at, 'data-small': 1, 'data-x': x, 'data-y': y, class: v.win === s ? 'best' : '' }));
    seats.push(h('div', { 'data-who': s, class: 'seat' + (turn ? ' turn' : '') + (v.win === s ? ' win' : '') + (v.off[s] ? ' off' : ''), style: at },
      h('span', { class: 'nm' }, nameAt(s)),
      h('span', { class: 'bid ink', 'aria-label': t('made') }, v.off[s] ? t('away') : v.bids[s] < 0 ? (s === v.dealer ? t('dealer') : '…') : v.won[s] + ' / ' + v.bids[s]),
      h('span', { class: 'pts ink' }, (top && v.pts[s] === top ? '👑 ' : '') + t('points', v.pts[s]))));
  });
  return [h('div', { class: 'bar' }, h('div', { class: 'trump' }, suitEl(v.trump), h('div', null, h('small', null, t('trump')), h('b', null, T[lang].suits[v.trump]))),
    h('div', { class: 'info' }, h('b', null, t('cards', v.n)), h('span', { class: 'soft' }, t('round', v.r + 1, v.tot))), btn(t('scores'), openScores, 'gold')),
    trouble && h('p', { class: 'warn', role: 'status' }, t(trouble)), h('div', { class: 'stage' }, h('div', { class: 'felt' }), cards.sort((a, b) => a.dataset.y - b.dataset.y), seats),
    h('p', { class: 'mid soft key' }, t('made') + (said.length === N ? ' · ' + t('total', sum(said), v.n) : '')), say(v), v.hand.length ? hand(v) : v.me < 0 ? h('p', { class: 'mid' }, t('watching')) : h('div', { class: 'hand' })];
}
function say(v) {
  const mine = v.turn === v.me, box = h('div', { class: 'say', role: 'status' });
  if (v.ph === 'trick') box.append(h('b', null, v.win === v.me ? t('tookMe') : t('took', v.names[v.win])));
  else if (v.ph === 'bid' && mine) {
    if (v.ban >= 0) box.append(h('span', { class: 'soft' }, t('ban', v.ban, v.n)));
    box.append(h('b', null, t('bidQ')), h('div', { class: 'nums' }, [...Array(v.n + 1).keys()].map(i => btn(String(i), () => { sent = true; send('bid', i); draw(); }, 'chip', { disabled: sent || i === v.ban || !!trouble }))));
  } else if (v.ph === 'play' && mine) box.append(h('b', null, hint || t('yourTurn')), btn(t('throw'), playPicked, 'go', { disabled: picked < 0 || sent || !!trouble }));
  else {
    box.append(h('b', null, t(v.ph === 'bid' ? 'bidding' : 'playing', v.names[v.turn])));
    if (isHost && !v.off[v.turn] && Date.now() - turnAt > 25000 && !who(v.turn)?.bot) box.append(btn(t('playFor', v.names[v.turn]), autoPlay));
  }
  return box;
}
function hand(v) {
  const myPlay = v.ph === 'play' && v.turn === v.me && !sent, legal = legalCards(v.hand, v.trick), n = v.hand.length, w = Math.min(560, innerWidth) - 32, cw = innerHeight <= 700 ? 60 : 66; // the card widths in index.html
  return h('div', { class: 'hand', style: `--lap:${n > 1 ? Math.min(6, Math.floor((w - cw * n) / (n - 1))) : 0}px` }, v.hand.map(c => cardEl(c, {
    class: (myPlay && !legal.includes(c) ? 'no ' : '') + (c === picked ? 'sel' : ''), 'aria-pressed': null, onclick: () => {
      if (!myPlay) return;
      if (!legal.includes(c)) { picked = -1; hint = t('follow', T[lang].suits[suitOf(v.trick[0][1])]); return draw(); }
      if (c === picked) return playPicked(); picked = c; hint = ''; draw();
    } })));
}
function playPicked() { if (picked < 0 || sent || trouble) return; sent = true; const c = picked; send('card', c); draw(); }

// ---- scores ----
const placed = v => v.names.map((_, s) => s).sort((a, b) => v.pts[b] - v.pts[a]);
function ranking(v) { // old points + this round = new points
  const last = v.hist[v.hist.length - 1], top = Math.max(...v.pts);
  return h('div', { class: 'ranks' }, placed(v).map(s => h('div', { class: 'rk' + (s === v.me ? ' me' : '') }, face(v.names[s], s), h('b', { class: 'nm' }, (top && v.pts[s] === top ? '👑 ' : '') + nameYou(s).replace(BOT, '')), h('b', { class: 'total' }, v.pts[s]),
    last && h('span', null, t('result', last[1][s], last[2][s]) + (last[3][s] ? ' ✓' : ' ✗')), last && h('span', { class: 'plus ' + (last[3][s] ? 'hit' : 'miss') }, `${v.pts[s] - last[3][s]} + ${last[3][s]} = ${v.pts[s]}`))));
}
function allRounds(v) { // each cell is the points won in that round
  return h('div', { class: 'wide', tabindex: 0 }, h('table', null, h('tr', null, h('th', null, t('cards', '').replace(/[:\s]+$/, '').trim()), h('th'), v.names.map((_, s) => h('th', null, nameAt(s)))),
    v.hist.map((r, i) => h('tr', null, h('td', null, r[0]), h('td', { class: 'sym' + i % 2 }, '♠♦♣♥'[i % 4] + '\ufe0e'), r[3].map(p => h('td', { class: p ? 'hit' : 'miss' }, p)))),
    h('tr', { class: 'sum' }, h('td', { colspan: 2 }, t('sum')), v.pts.map(p => h('td', null, p)))));
}
function roundEnd() {
  const v = view, end = v.ph === 'end', top = Math.max(...v.pts), won = v.names.map((_, s) => s).filter(s => v.pts[s] === top);
  return [trouble && h('p', { class: 'warn', role: 'status' }, t(trouble)), h('div', { class: 'fill' }, h('h2', { class: 'mid' }, !end ? t('done', v.r + 1) : won.length === 1 && won[0] === v.me ? t('winMe') : t('wins', won.map(s => v.names[s]).join(', '))), h('p', { class: 'mid soft' }, t(v.opt?.score ? 'earn1' : 'earn0')),
    h('div', { class: 'box' }, ranking(v)), end && h('div', { class: 'box' }, allRounds(v)),
    isHost ? btn(t(end ? 'replay' : 'next'), end ? toLobby : nextRound, 'go') : h('p', { class: 'mid' }, end ? '' : t('soon'))), end && h('div', { class: 'top' }, leaveBtn())];
}
function openScores() { if (!dlg.open) dlg.showModal(); fillScores(); }
function fillScores() {
  const snd = btn(t('sound') + ': ' + t(sound ? 'on' : 'off'), () => { sound = !sound; keep(localStorage, 'kachufulSound', bit(sound)); fillScores(); });
  dlg.replaceChildren(h('canvas', { 'aria-hidden': 'true' }), h('div', { class: 'stack' }, h('h2', null, t('scores')), ranking(view), view.hist.length ? allRounds(view) : '', btn(t('close'), () => dlg.close(), 'go'), h('div', { class: 'top' }, snd, leaveBtn()), langs(), looks(), howTo())); paint();
}

// ---- sound: a soft double tap when it is your turn ----
function wakeSound() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} }
function chime() {
  try { navigator.vibrate?.(60); } catch {}
  if (!audio) return;
  for (const [f, at] of [[520, 0], [780, .13]]) { const o = audio.createOscillator(), g = audio.createGain(), s = audio.currentTime + at; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.18, s); g.gain.exponentialRampToValueAtTime(.001, s + .25); o.connect(g).connect(audio.destination); o.start(s); o.stop(s + .26); }
}
let awake = null;
async function stayAwake() { try { if (phase === 'menu') { awake?.release(); awake = null; } else if ((!awake || awake.released) && !document.hidden) awake = await navigator.wakeLock.request('screen'); } catch {} }

function draw(old) { // old: the view before this one, when a new one has just come in
  const typing = document.activeElement?.tagName === 'INPUT' ? app.querySelectorAll('input') : [], at = [...typing].indexOf(document.activeElement), caret = typing[at]?.selectionStart;
  const key = v => v && [v.r, v.ph, v.turn, v.trick.length].join();
  if (phase !== 'game' || old !== undefined && key(old) !== key(view)) hint = '';
  if (phase === 'game' && old !== undefined) { sent = false; if (!view.hand.includes(picked)) picked = -1; } // a new table has come in
  if (phase === 'game' && view.ph === 'play' && view.turn === view.me && view.hand.length === 1) picked = view.hand[0];
  if (phase === 'game' && sound && arguments.length && key(old) !== key(view) && view.turn === view.me && ['bid', 'play'].includes(view.ph)) chime();
  if (phase !== 'menu') { busy = false; note = ''; } if (phase !== 'lobby') { copied = false; sureId = -1; }
  if (old && view && view.trick.length === old.trick.length + 1 && !calm.matches) { landing.card = view.trick[view.trick.length - 1][1]; landing.at = performance.now(); }
  const parts = phase === 'game' ? (view.ph === 'score' || view.ph === 'end' ? roundEnd() : table()) : phase === 'lobby' ? lobby() : { home, make, join }[page]();
  const open = app.querySelector('details')?.open, y = scrollY; app.replaceChildren(...parts.filter(Boolean)); const d = app.querySelector('details'); if (d && open) d.open = true;
  if (at >= 0) { const f = app.querySelectorAll('input')[at]; f?.focus(); f?.setSelectionRange(caret, caret); } scrollTo(0, y);
  if (dlg.open) { if (phase === 'game') fillScores(); else dlg.close(); }
  paint();
  stayAwake();
}
setInterval(() => { if (isHost && phase === 'game' && ['bid', 'play'].includes(view.ph) && view.turn !== view.me && !app.querySelector('.say button') && Date.now() - turnAt > 25000) draw(); }, 5000);
document.addEventListener('visibilitychange', stayAwake); addEventListener('resize', () => { if (phase === 'game') draw(); });

document.documentElement.lang = lang;
{ // a page that was reloaded in the middle of a game goes straight back to it
  const saved = savedRoom(), mine = kept(sessionStorage, 'kachufulHost'), joined = kept(sessionStorage, 'kachufulJoin');
  page = invited ? 'join' : 'home';
  if (!invited && saved && mine === saved.code) { busy = true; page = 'make'; note = 'making'; createRoom('', saved); }
  else if (joined && /^[A-Z]{6}$/.test(joined.code) && (!invited || invited === joined.code)) { busy = true; page = 'join'; note = 'joining'; fields.name = clean(joined.name); fields.code = joined.code; joinRoom(fields.name, joined.code); }
  draw();
}
wear(look); document.fonts.ready.then(paint); document.fonts.addEventListener('loadingdone', paint);
const sizes = new ResizeObserver(paint); sizes.observe(app); sizes.observe(dlg); addEventListener('resize', paint);
document.addEventListener('toggle', paint, true); // the rules were opened or closed
