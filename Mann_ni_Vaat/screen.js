// Everything on the screen. It is drawn again from scratch after each change.
const app = document.getElementById('app'), dlg = document.getElementById('dlg');
let lang = T[kept(localStorage, 'vaatLang2')] ? kept(localStorage, 'vaatLang2') : 'en', sound = kept(localStorage, 'vaatSound') !== 0;
let page = 'home', note = '', busy = false, sent = false, sureId = -1, copied = false, audio = null;
let allAsks = false, ready = -1, puzzled = false, hidden = false, sheet = '', sure = null; // chosen ready-made question, own secret covered, which dialog is open, guess waiting for the second tap
const fields = { name: '', code: '', q: '', amount: '', friend: '', find: '', gAmount: '', said: '' }; // what has been typed, kept while the page is drawn again
const ICONS = { any: '🎲', money: '💰', filmy: '🎬', cricket: '🏏', food: '🍛', place: '📍', home: '🏠', friends: '👨‍👩‍👧' };
const invited = ((/^#r=([A-Za-z]{10})$/.exec(location.hash) || [])[1] || '').toUpperCase();

const t = (key, a, b) => String(T[lang][key]).replace('{a}', () => a).replace('{b}', () => b);
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) if (k.startsWith('on')) e[k] = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
  e.append(...kids.flat(9).filter(k => k != null && k !== false && k !== '')); return e;
}
const face = (name, i) => h('span', { class: 'face', 'data-who': i, 'aria-hidden': 'true' }, segs(name)[0].toUpperCase()); // the first letter; an Indic letter keeps its vowel sign
const btn = (label, onclick, cls, more) => h('button', { class: cls, onclick, type: 'button', ...more }, / two/.test(cls) ? h('span', { class: 'ink' }, label) : label); // dark words on a light button
const says = (key, a) => h('p', { class: key, role: 'status' }, a);

function rupees(n) { return '₹' + n.toLocaleString('en-IN'); }
function inWords(n) { // 1250000 -> 12 lakh 50 thousand
  const out = []; for (const [size, i] of [[1e7, 2], [1e5, 1], [1e3, 0]]) if (n >= size) { out.push(Math.floor(n / size) + ' ' + T[lang].units[i]); n %= size; }
  if (!out.length) return ''; if (n) out.push(n); return out.join(' ');
}
const secretName = (g, v) => v === -1 ? '…' : g.cat === 'money' ? rupees(v) : g.cat === 'friends' ? g.friends[v] : WORDS[g.cat][g.kind][v][lang];
const question = (g, q) => q.op === 'text' ? q.s : q.op === 'hint' ? '💡 ' + hintsFor(g)[q.i].text[lang] : q.op === 'ready' ? readyFor(g.cat, g.kind)[q.i][lang] : t(q.op + 'Q', rupees(q.v));

function goHome(why = '', to = 'home') { page = invited ? 'join' : to; note = why; busy = false; if (dlg.open) dlg.close(); draw(); }
function setLang(l) { lang = l; keep(localStorage, 'vaatLang2', l); document.documentElement.lang = l; draw(); if (dlg.open) fillSheet(); }
const langs = () => h('div', { class: 'langs' }, [['en', 'En'], ['gu', 'ગુ'], ['hi', 'हि']].map(([l, s]) => btn(s, () => setLang(l), '', { 'aria-pressed': String(l === lang), 'aria-label': { gu: 'ગુજરાતી', hi: 'हिन्दी', en: 'English' }[l] })));
const looks = () => h('div', { class: 'looks', role: 'group', 'aria-label': t('look') }, h('span', null, t('look')), Object.keys(LOOKS).map((l, i) => btn('', () => { wear(l); keep(localStorage, 'vaatLook', l); draw(); if (dlg.open) fillSheet(); }, '', { 'data-look': l, 'aria-pressed': String(l === look), 'aria-label': t('look') + ' ' + (i + 1) })));
const howTo = () => h('details', { class: 'box' }, h('summary', null, t('how')), h('ul', null, T[lang].rules.map(r => h('li', null, r))));
const enter = go => e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go(); } };
const field = (key, props) => h('label', null, t(key), h('input', { 'data-f': key, value: fields[key], autocomplete: 'off', oninput: e => fields[key] = e.target.value, onkeydown: enter(() => app.querySelector('.go')?.click()), ...props }));

// ---- before the game ----
const thought = (side, words, label, more) => h('div', { class: 'think ' + (more || ''), 'data-side': side }, label && h('span', { class: 'ink lab' }, label), h('b', { class: 'ink big' }, words));
const art = () => h('div', { class: 'art', 'aria-hidden': 'true' }, h('div', null, thought('left', '💰 ?'), face('A', 0)), h('div', null, thought('right', '🎬 ?'), face('J', 1)));
function home() {
  const saved = savedRoom();
  return [h('div', { class: 'top' }, langs()), h('div', { class: 'fill' }, art(),
    h('div', null, h('h1', null, t('title')), h('p', { class: 'mid' }, t('tag'))),
    h('div', { class: 'stack' }, saved && btn(t('resume'), () => { busy = true; page = 'make'; note = 'making'; wakeSound(); createRoom('', saved); draw(); }, 'go red'),
      btn(t('make'), () => { page = 'make'; note = ''; draw(); }, 'go'), btn(t('join'), () => { page = 'join'; note = ''; draw(); }, 'go two'), btn('🤖 ' + t('alone'), () => { wakeSound(); playAlone(clean(fields.name) || t('me'), '🤖 ' + t('computer')); }), says('err', note && t(note))), looks()), howTo()];
}
function make() {
  return [h('div', { class: 'top' }, btn(t('back'), () => { leave(); goHome(); }), langs()), h('form', { class: 'fill', onsubmit: e => e.preventDefault() }, h('h2', null, t('make')), field('name', { maxlength: 14 }),
    btn(t('create'), () => {
      const n = clean(fields.name); if (!n) { note = 'needName'; return draw(); }
      busy = true; note = 'making'; wakeSound(); createRoom(n); draw();
    }, 'go', { disabled: busy }), says('err', note && t(note)))];
}
function join() {
  return [h('div', { class: 'top' }, !invited && btn(t('back'), () => { leave(); goHome(); }), langs()), h('form', { class: 'fill', onsubmit: e => e.preventDefault() },
    invited ? h('div', null, h('h1', null, t('title')), h('p', { class: 'mid soft' }, '🔒 ' + t('safe'))) : h('h2', null, t('join')),
    field('name', { maxlength: 14 }), !invited && field('code', { maxlength: 14, class: 'code', autocapitalize: 'characters', spellcheck: 'false' }),
    btn(t('join'), () => {
      const n = clean(fields.name), room = invited || fields.code.toUpperCase().replace(/[^A-Z]/g, ''); if (!n) { note = 'needName'; return draw(); }
      if (room.length !== CODE) { note = 'needCode'; return draw(); }
      busy = true; note = 'joining'; wakeSound(); joinRoom(n, room); draw();
    }, 'go', { disabled: busy }), says('err', note && t(trouble || note)))];
}
function lobby() {
  const N = people.length, names = allFriends(people), short = opt.cat === 'friends' && names.length < MIN_FRIENDS;
  return [h('div', { class: 'top' }, leaveBtn(), langs()),
    N < 2 && h('div', { class: 'stack' }, h('p', { class: 'code-big', 'aria-label': code }, code.slice(0, 5) + ' ' + code.slice(5)), btn(t('invite'), invite, 'go'), copied && says('mid', copied === true ? t('copied') : copied), h('p', { class: 'soft mid' }, '🔒 ' + t('safe'))),
    left && isHost && says('mid', t('gone', left)),
    h('ul', { class: 'people box' }, people.map((p, i) => h('li', null, face(p.name, i), h('b', null, p.name + (p.id === myId ? ' (' + t('you') + ')' : '')), p.wins > 0 && h('span', null, '👑 ' + t('wins', p.wins)),
      isHost && !solo && p.id !== 0 && btn(sureId === p.id ? t('sure') : '✕', () => { if (sureId === p.id) { sureId = -1; kick(p.id); } else { sureId = p.id; draw(); } }, sureId === p.id ? 'red' : '', { 'aria-label': t('kick', p.name) })))),
    isHost && locked && btn(t('unlock'), () => { locked = false; draw(); }),
    isHost ? h('div', { class: 'stack' }, h('b', null, t('pickCat')), h('div', { class: 'cats' }, CATS.filter(c => !solo || c !== 'friends').map(c => btn([h('span', { 'aria-hidden': 'true' }, ICONS[c]), T[lang].cats[c]], () => setCat(c), 'cat', { 'aria-pressed': String(opt.cat === c) }))))
      : h('p', { class: 'mid' }, h('b', null, ICONS[opt.cat] + ' ' + T[lang].cats[opt.cat])),
    !solo && (opt.cat === 'friends' || opt.cat === 'any') && gang(names),
    solo && h('p', { class: 'soft mid' }, t('aloneHow')),
    trouble && says('warn', t(trouble)),
    isHost ? h('div', { class: 'stack' }, says('mid', N < 2 ? t('need2') : short ? t('gangNeed', MIN_FRIENDS - names.length) : ''), btn(t('start'), () => { wakeSound(); startGame(); }, 'go', { disabled: N < 2 || short }))
      : !trouble && says('mid', t('waitHost', people.find(p => p.id === 0)?.name || '')),
    looks(), howTo()];
}
function gang(names) {
  const old = okNames(kept(localStorage, 'vaatFriends')), addName = () => { const more = fields.friend.split(/[,\n،]/); fields.friend = ''; setFriends([...typed, ...more]); draw(); app.querySelector('[data-f=friend]')?.focus(); };
  return h('div', { class: 'box stack' }, h('b', null, '👨‍👩‍👧 ' + t('gang') + (names.length ? ' (' + names.length + ')' : '')), h('p', { class: 'soft' }, opt.cat === 'any' ? t('gangAny') : t('gangHow', MIN_FRIENDS)),
    h('div', { class: 'row' }, h('input', { 'data-f': 'friend', value: fields.friend, maxlength: 200, placeholder: t('gangHint'), 'aria-label': t('gangHint'), autocomplete: 'off', enterkeyhint: 'done', oninput: e => fields.friend = e.target.value, onkeydown: enter(addName) }), btn(t('add'), addName, 'gold')),
    !typed.length && old.length > 0 && btn(t('last'), () => { setFriends(old); draw(); }),
    names.length > 0 && h('div', { class: 'tags' }, names.map(n => { const mine = typed.includes(n); return mine ? btn(n + '  ✕', () => { setFriends(typed.filter(q => q !== n)); draw(); }, 'tag', { 'aria-label': t('drop', n) }) : h('span', { class: 'tag' }, n); })));
}
async function invite() {
  const url = location.origin + location.pathname + '#r=' + code, text = t('inviteText', code);
  try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); copied = true; } catch { copied = url; } draw();
}
function twice(label, again, act, cls = '') { const b = btn(label, () => { if (b.dataset.sure) act(); else { b.dataset.sure = 1; b.textContent = again; b.className = 'red'; paint(); } }, cls); return b; }
const leaveBtn = () => twice(t('leave'), t('leaveSure'), () => { leave(); goHome(); });

// ---- the game ----
const them = () => view.names[1 - view.me], stuck = () => sent || !!trouble;
function go(k, v) { if (stuck()) return; sent = true; puzzled = false; ready = -1; fields.said = fields.q = fields.amount = fields.gAmount = fields.find = ''; sure = null; if (dlg.open) dlg.close(); send(k, v); draw(); }
function game() {
  const v = view, mine = v.log.filter(e => e.s === v.me), theirs = v.log.filter(e => e.s !== v.me);
  return [h('div', { class: 'top' }, h('div', { class: 'info' }, h('b', null, ICONS[v.cat] + ' ' + T[lang].cats[v.cat]), h('span', { class: 'soft' }, T[lang].kinds[v.kind || v.cat] + ' · ' + t('round', v.r))), btn(t('menu'), () => openSheet('menu'))),
    trouble ? says('warn', t(trouble)) : v.off[1 - v.me] ? says('warn', t('away', them())) : null,
    h('div', { class: 'own' }, h('button', { class: 'think', type: 'button', onclick: () => { hidden = !hidden; draw(); } }, h('span', { class: 'ink lab' }, t('mine')), h('b', { class: 'ink big' }, hidden ? '• • • •' : secretName(v, v.sec[v.me])),
      h('span', { class: 'ink lab' }, hidden ? t('show') : (v.cat === 'money' && inWords(v.sec[v.me])) || t('hide'))), face(v.names[v.me], v.me)),
    doing(v), v.cat === 'money' && known(v), list(t('iAsked'), mine, v), list(t('theyAsked', them()), theirs, v)];
}
function known(v) {
  const [lo, hi] = range(v.log, v.me); if (lo === 1 && hi === TOP) return null;
  return says('known box', lo > hi ? t('clash') : lo === hi ? t('exact', rupees(lo)) : t('between', rupees(lo), rupees(hi)));
}
function doing(v) { // what to do now
  const my = v.turn === v.me, last = v.log[v.log.length - 1], box = (...kids) => h('div', { class: 'box stack' }, kids), miss = last?.k === 'guess' && !last.ok && h('p', { class: 'soft' }, t(last.s === v.me ? 'myWrong' : 'wrongGuess', them()));
  const other = v.log.filter(e => e.s !== v.me).pop();
  if (['seal', 'check', 'open'].includes(v.ph)) return box(h('b', { role: 'status' }, t('moment')));
  if (v.ph === 'last') {
    if (!my) return box(h('b', { role: 'status' }, t(v.won[v.me] ? 'lastThem' : 'lastWait', them())));
    return box(h('b', { role: 'status' }, t(other?.k === 'give' ? 'lastGave' : 'lastMe', them())), btn(t('guess'), () => openSheet('guess'), 'go', { disabled: stuck() }), twice(t('skip'), t('sure2'), () => go('give')));
  }
  if (v.ph === 'answer') {
    if (my) return box(h('p', { class: 'said' }, question(v, last.q)), h('b', { role: 'status' }, t('waitAns', them())));
    return box(h('span', { class: 'soft' }, t('asks', them())), h('p', { class: 'said', role: 'status' }, question(v, last.q)),
      last.q.op !== 'hint' && h('div', { class: 'row even' }, btn(t('yes'), () => go('ans', 1), 'go', { disabled: stuck() }), btn(t('no'), () => go('ans', 0), 'go', { disabled: stuck() })),
      !checkable(last) && wordAnswer(v, last), btn(t('dk'), () => go('ans', 2), '', { disabled: stuck() }));
  }
  if (!my) return box(miss, h('b', { role: 'status' }, t('waitAsk', them())));
  return box(miss, h('b', { role: 'status' }, t('turn')), hintRow(v), v.cat === 'money' && moneyAsk(), wordAsk(v),
    btn(t('guess'), () => openSheet('guess'), 'go two', { disabled: stuck() }), twice(t('give'), t('giveSure'), () => go('give')));
}
function wordAnswer(v, e) { // an answer in words; for a hint the phone suggests one
  const idea = e.q.op === 'hint' && hintAnswer(v, v.sec[v.me], e.q.i), say = () => { if (clean(fields.said, SAY_MOST)) go('ans', fields.said); };
  return [idea && btn(idea, () => go('ans', idea), 'go', { disabled: stuck() }), h('div', { class: 'row' }, h('input', { 'data-f': 'said', value: fields.said, maxlength: SAY_MOST, placeholder: t('sayHint'), 'aria-label': t('sayHint'), autocomplete: 'off', enterkeyhint: 'send', onkeydown: enter(say), oninput: e => fields.said = e.target.value }), btn(t('sendIt'), say, 'gold', { disabled: stuck() }))];
}
function hintRow(v) {
  const used = v.log.filter(e => e.s === v.me && e.q?.op === 'hint').map(e => e.q.i), left = hintsFor(v).map((_, i) => i).filter(i => !used.includes(i));
  return left.length > 0 && h('div', { class: 'stack hints' }, h('b', null, '💡 ' + t('hints')), h('div', { class: 'tags' }, left.map(i => btn(hintsFor(v)[i].text[lang], () => go('ask', { op: 'hint', i }), 'gold', { disabled: stuck() }))));
}
function wordAsk(v) {
  const used = v.log.filter(e => e.s === v.me && e.q?.op === 'ready').map(e => e.q.i), asks = offered(v.cat, v.kind).filter(i => !used.includes(i)), money = v.cat === 'money';
  const askNow = () => { if (ready >= 0) go('ask', { op: 'ready', i: ready }); else if (clean(fields.q, ASK_MOST)) { if (!solo || botReads(v, clean(fields.q, ASK_MOST))) go('ask', { op: 'text', s: fields.q }); else { puzzled = true; draw(); } } };
  return [h('div', { class: 'row' }, h('input', { 'data-f': 'q', value: fields.q, maxlength: ASK_MOST, placeholder: t(money ? 'other2' : 'hint'), 'aria-label': t('hint'), autocomplete: 'off', enterkeyhint: 'send', onkeydown: enter(askNow), oninput: e => { fields.q = e.target.value; if (ready >= 0) { ready = -1; app.querySelectorAll('.ready').forEach(b => b.setAttribute('aria-pressed', 'false')); paint(); } } })),
    puzzled && says('warn', t('puzzled')), h('div', { class: 'tags' }, asks.slice(0, allAsks ? 99 : 8).map(i => btn(readyFor(v.cat, v.kind)[i][lang], () => { ready = ready === i ? -1 : i; fields.q = ''; puzzled = false; draw(); }, 'ready', { 'aria-pressed': String(ready === i) })), asks.length > 8 && btn((allAsks ? '− ' : '+ ') + t(allAsks ? 'fewer' : 'moreAsks'), () => { allAsks = !allAsks; draw(); }, 'more')),
    btn(t('ask'), askNow, money ? '' : 'go', { disabled: stuck() })];
}
const amountOf = s => { const n = Number(String(s).replace(/[૦-૯]/g, d => d.charCodeAt(0) - 0xAE6).replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(/[^0-9]/g, '')); return n >= 1 && n <= TOP ? n : 0; };
function moneyField(key, buttons) { // typing does not redraw the page: only the words under the box change
  const say = h('p', { class: 'mid', role: 'status' }), input = h('input', { 'data-f': key, class: 'cash', inputmode: 'numeric', value: fields[key], maxlength: 14, placeholder: t('amount'), 'aria-label': t('amount'), autocomplete: 'off' });
  const set = s => { fields[key] = s; input.value = s; look(); };
  const look = () => { const n = amountOf(fields[key]); say.textContent = n ? rupees(n) + (inWords(n) ? ' · ' + inWords(n) : '') : fields[key].trim() ? t('tooBig') : t('roundHint'); buttons.forEach(b => b.disabled = !n || stuck()); paint(); };
  input.oninput = () => { fields[key] = input.value; look(); }; look();
  return [input, h('div', { class: 'units' }, T[lang].units.map((u, i) => btn('× ' + u, () => { const n = (amountOf(fields[key]) || 1) * [1e3, 1e5, 1e7][i]; if (n <= TOP) set(String(n)); else say.textContent = t('tooBig'); })), btn(t('clear'), () => { set(''); input.focus(); })), say];
}
function moneyAsk() {
  const b = ['more', 'less'].map(op => btn(t(op), () => { const n = amountOf(fields.amount); if (n) go('ask', { op, v: n }); }, 'go'));
  return [moneyField('amount', b), h('div', { class: 'row even' }, b)];
}
function list(title, log, v) { // newest first
  return h('section', { class: 'stack' }, h('h3', null, title), h('ul', { class: 'log' }, log.length ? log.slice().reverse().map(e => entry(e, v)) : h('li', { class: 'soft' }, t('none'))));
}
function entry(e, v) {
  const end = v.ph === 'end', lie = !!(end && e.lie);
  if (e.k === 'give') return h('li', null, h('span', { class: 'q' }, '🏳️ ' + t('gaveUp')));
  if (e.k === 'guess') return h('li', null, h('span', { class: 'q' }, h('b', null, t('guessed', secretName(v, e.v)))), h('span', { class: 'ans', 'data-a': e.ok }, e.ok < 0 ? '…' : t(e.ok ? 'right' : 'wrong')));
  const mark = end && e.s === v.me && e.a !== 2 && e.a >= 0 && !checkable(e) && btn(lie ? '✓ ' + t('lie') : t('isLie'), () => { if (!trouble) send('flag', v.log.indexOf(e)); }, 'mark', { 'aria-pressed': String(!!lie) });
  return h('li', { class: lie ? 'lie' : '' }, h('span', { class: 'q' }, question(v, e.q), solo && e.s === v.me && e.q.op === 'text' && h('small', null, t('heard', botReads(v, e.q.s)?.say() || '?')), lie && !mark && h('b', null, ' · ' + t('lie'))), h('span', { class: 'ans', 'data-a': e.a }, e.a < 0 ? '…' : e.a === 3 ? e.said : t(['no', 'yes', 'dk'][e.a])), mark);
}

// ---- the end: both secrets and every answer ----
function ending() {
  const v = view, me = v.won[v.me], they = v.won[1 - v.me], lies = v.log.filter(e => e.lie).length, away = v.off[1 - v.me];
  return [h('div', { class: 'top' }, h('div', { class: 'info' }, h('b', null, ICONS[v.cat] + ' ' + T[lang].cats[v.cat]), h('span', { class: 'soft' }, t('round', v.r))), btn(t('menu'), () => openSheet('menu'))),
    trouble && says('warn', t(trouble)), h('h2', { class: 'mid', role: 'status' }, (me || they ? '🎉 ' : '🤷 ') + (me && they ? t('both') : me ? t('winMe') : they ? t('winThem', them()) : t('nobody'))),
    h('div', { class: 'art' }, [v.me, 1 - v.me].map((s, i) => h('div', null, thought(i ? 'right' : 'left', secretName(v, v.sec[s]), i ? t('mind', v.names[s]) : t('mine'), v.won[1 - s] ? 'right' : ''), h('div', { class: 'who' }, face(v.names[s], s), h('span', null, v.names[s]), h('b', null, '👑 ' + v.wins[s]))))),
    v.foul.map((f, s) => f ? says('warn', '⚠️ ' + t('foul', v.names[s])) : null),
    away ? says('warn', t('away', them())) : null,
    isHost ? h('div', { class: 'stack' }, btn(t('again2'), startGame, 'go', { disabled: !!away }), btn(t('change'), toLobby, 'go two')) : says('mid', t('soon', them())),
    h('div', { class: lies ? 'lie pad' : 'box pad' }, h('b', null, lies ? '🤥 ' + t('lies', lies) : '😇 ' + t('honest')), h('p', null, t(v.cat === 'money' ? 'flagMoney' : 'flagHow'))),
    list(t('iAsked'), v.log.filter(e => e.s === v.me), v), list(t('theyAsked', them()), v.log.filter(e => e.s !== v.me), v)];
}

// ---- dialogs: the menu and the guess ----
function openSheet(which) { sheet = which; sure = null; fields.find = fields.gAmount = ''; if (!dlg.open) dlg.showModal(); fillSheet(); dlg.scrollTop = 0; }
function fillSheet() { dlg.replaceChildren(h('canvas', { 'aria-hidden': 'true' }), h('div', { class: 'stack' }, sheet === 'guess' ? guessing() : menu())); paint(); }
function menu() {
  return [h('h2', null, t('menu')), btn(t('sound') + ': ' + t(sound ? 'on' : 'off'), () => { sound = !sound; keep(localStorage, 'vaatSound', bit(sound)); fillSheet(); }), langs(), looks(), howTo(),
    isHost && btn(t('change'), () => { dlg.close(); toLobby(); }), leaveBtn(), btn(t('close'), () => dlg.close(), 'go')];
}
function guessing() {
  const v = view, head = [h('h2', null, t('guessQ', them())), v.ph === 'ask' && h('p', { class: 'soft' }, t('guessCost'))], close = btn(t('close'), () => dlg.close());
  if (v.cat === 'money') { const b = btn(t('guess'), () => { const n = amountOf(fields.gAmount); if (n) go('guess', n); }, 'go'); return [head, moneyField('gAmount', [b]), b, close]; }
  const all = v.cat === 'friends' ? v.friends.map(n => ({ en: n, gu: n, hi: n })) : WORDS[v.cat][v.kind], tried = v.log.filter(e => e.k === 'guess' && e.s === v.me).map(e => e.v);
  const order = all.map((w, i) => i).filter(i => !tried.includes(i) && (!solo || i !== v.sec[v.me])).sort((a, b) => all[a][lang].localeCompare(all[b][lang], lang)), rows = h('div', { class: 'picks' });
  const fill = () => { const q = same(fields.find.trim()); rows.replaceChildren(...order.filter(i => !q || Object.values(all[i]).some(n => same(n).includes(q))).map(i => btn(sure === i ? t('sureGuess', all[i][lang]) : all[i][lang], () => { if (sure === i) go('guess', i); else { sure = i; fill(); } }, sure === i ? 'go' : '', { 'data-i': i }))); paint(); };
  fill(); return [head, h('input', { 'data-f': 'find', value: fields.find, placeholder: '🔍 ' + t('search'), 'aria-label': t('search'), autocomplete: 'off', oninput: e => { fields.find = e.target.value; sure = null; fill(); } }), rows, close];
}
dlg.onclose = () => { sheet = ''; sure = null; };

// ---- sound: a soft double tap when it is your move ----
function wakeSound() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} }
function chime(notes) {
  try { navigator.vibrate?.(60); } catch {}
  if (!audio) return;
  notes.forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), s = audio.currentTime + i * .13; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.18, s); g.gain.exponentialRampToValueAtTime(.001, s + .25); o.connect(g).connect(audio.destination); o.start(s); o.stop(s + .26); });
}
let awake = null;
async function stayAwake() { try { if (phase === 'menu') { awake?.release(); awake = null; } else if ((!awake || awake.released) && !document.hidden) awake = await navigator.wakeLock.request('screen'); } catch {} }

const myMove = v => ['seal', 'check', 'open'].includes(v.ph) ? false : v.ph === 'answer' ? v.turn !== v.me : v.ph !== 'end' && v.turn === v.me;
function draw(old) { // old: the view before this one, when a new one has just come in
  const f = document.activeElement?.dataset?.f, caret = f && document.activeElement.selectionStart, arrived = arguments.length > 0, moved = arrived && phase === 'game' && (old?.r !== view.r || old?.n !== view.n);
  if (phase === 'game' && arrived) sent = false;
  if (moved) {
    if (old?.r !== view.r) { hidden = puzzled = false; ready = -1; fields.said = fields.q = fields.amount = ''; }
    if (sheet === 'guess' && !(myMove(view) && view.ph !== 'answer')) dlg.close();
    if (sound) { if (view.ph === 'end') { if (old?.ph !== 'end') chime([520, 660, 780, 1040]); } else if (myMove(view)) chime([520, 780]); }
  }
  if (phase !== 'menu') { busy = false; note = ''; } if (phase !== 'lobby') { copied = false; sureId = -1; } if (phase !== 'game' && dlg.open) dlg.close();
  const parts = phase === 'game' ? (view.ph === 'end' ? ending() : game()) : phase === 'lobby' ? lobby() : { home, make, join }[page]();
  const open = app.querySelector('details')?.open, y = scrollY; app.replaceChildren(...parts.flat(9).filter(Boolean)); const d = app.querySelector('details'); if (d && open) d.open = true;
  if (f && !dlg.open) { const e = app.querySelector(`[data-f=${f}]`); e?.focus({ preventScroll: true }); try { e?.setSelectionRange(caret, caret); } catch {} }
  scrollTo(0, moved && (view.ph === 'end' && old?.ph !== 'end' || myMove(view)) ? 0 : y); // a new move is shown at the top
  paint(); stayAwake();
}
document.addEventListener('visibilitychange', stayAwake);

document.documentElement.lang = lang;
{ // a page that was reloaded in the middle of a game goes straight back to it
  const saved = savedRoom(), mine = kept(sessionStorage, 'vaatHost'), joined = kept(sessionStorage, 'vaatJoin');
  page = invited ? 'join' : 'home';
  if (!invited && saved && mine === saved.code) { busy = true; page = 'make'; note = 'making'; createRoom('', saved); }
  else if (joined && /^[A-Z]{10}$/.test(joined.code) && (!invited || invited === joined.code)) { busy = true; page = 'join'; note = 'joining'; fields.name = clean(joined.name); fields.code = joined.code; joinRoom(fields.name, joined.code); }
  draw();
}
wear(look); document.fonts.ready.then(paint); document.fonts.addEventListener('loadingdone', paint);
const sizes = new ResizeObserver(paint); sizes.observe(app); sizes.observe(dlg); addEventListener('resize', paint);
document.addEventListener('toggle', paint, true); // the rules were opened or closed
