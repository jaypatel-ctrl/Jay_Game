'use strict';
{
const app = document.getElementById('app');
const inClaude = !!window.claude;             // the copy inside Claude has the real AI teacher
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plain = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- lesson data ---------- */
const C = UNITS.map((u, ui) => ({ ...u,
  words: u.words.split('\n').map((r, i) => { const [en, say, gu, hi, pic] = r.split('|'); return { id: ui + 'w' + i, en, say, gu, hi, pic }; }),
  lines: u.lines.split('\n').map(r => { const [raw, say, gu, hi, bad] = r.split('|'); return { raw, en: raw.replace(/\*/g, ''), gap: raw.match(/\*(.+?)\*/)[1], say, gu, hi, bad: bad.split(',') }; }),
  qa: u.qa.split('\n').map(r => { const [en, right, w1, w2, gu, hi] = r.split('|'); return { en, right, wrong: [w1, w2], gu, hi }; }) }));
const WORDS = C.flatMap(u => u.words);
const wordById = Object.fromEntries(WORDS.map(w => [w.id, w]));

/* ---------- what the learner reads: [gujarati, hindi] ---------- */
const T = {
  today: ['આજે', 'आज'], lessons: ['પાઠ', 'पाठ'], robot: ['બોલુ', 'बोलू'], me: ['મારું', 'मेरा'],
  next: ['આગળનું સ્ટેશન', 'अगला स्टेशन'], start: ['પાઠ શરૂ કરો', 'पाठ शुरू करें'],
  streak: ['સળંગ દિવસ', 'लगातार दिन'], points: ['પોઇન્ટ', 'अंक'], learned: ['શબ્દો શીખ્યા', 'शब्द सीखे'],
  tasks: ['આજનાં કામ', 'आज के काम'], allDone: ['આજનું બધું કામ પૂરું! કાલે નવાં કામ આવશે.', 'आज के सारे काम पूरे! कल नए काम आएँगे।'],
  lesson: ['એક પાઠ પૂરો કરો', 'एक पाठ पूरा करें'], lessonS: ['નવા શબ્દો અને વાક્યો', 'नए शब्द और वाक्य'],
  words: ['6 શબ્દો યાદ કરો', '6 शब्द याद करें'], wordsS: ['શીખેલા શબ્દો ફરીથી', 'सीखे हुए शब्द दोबारा'],
  qa: ['5 સવાલના જવાબ આપો', '5 सवालों के जवाब दें'], qaS: ['અંગ્રેજીમાં સવાલ-જવાબ', 'अंग्रेज़ी में सवाल-जवाब'],
  talk: ['બોલુ સાથે વાત કરો', 'बोलू से बात करें'], talkS: ['એક વાતચીત પૂરી કરો', 'एक बातचीत पूरी करें'],
  writing: ['5 વાક્ય અંગ્રેજીમાં લખો', '5 वाक्य अंग्रेज़ी में लिखें'], writingS: ['સવાલ ગુજરાતીમાં, જવાબ તમે અંગ્રેજીમાં લખો', 'सवाल हिंदी में, जवाब आप अंग्रेज़ी में लिखें'],
  hint: ['મદદ', 'मदद'], nearly: ['લગભગ સાચું! બરાબર આમ લખાય:', 'लगभग सही! ठीक ऐसे लिखते हैं:'], one: ['સાચો જવાબ આમ લખાય:', 'सही जवाब ऐसे लिखते हैं:'],
  speak: ['3 વાક્ય બોલો', '3 वाक्य बोलें'], speakS: ['સાંભળો, પછી મોટેથી બોલો', 'सुनिए, फिर ज़ोर से बोलिए'],
  done: ['થઈ ગયું', 'हो गया'], cont: ['આગળ', 'आगे'], check: ['તપાસો', 'जाँचें'], skip: ['છોડી દો', 'छोड़ दें'], close: ['બંધ કરો', 'बंद करें'],
  newWord: ['નવો શબ્દ', 'नया शब्द'], pickMean: ['આનો અર્થ શું?', 'इसका मतलब क्या है?'], pickEn: ['અંગ્રેજીમાં શું કહેવાય?', 'अंग्रेज़ी में क्या कहेंगे?'],
  hear: ['સાંભળીને સાચો જવાબ પસંદ કરો', 'सुनकर सही जवाब चुनें'], match: ['જોડી બનાવો', 'जोड़ी बनाएँ'],
  build: ['શબ્દો ગોઠવીને વાક્ય બનાવો', 'शब्द जोड़कर वाक्य बनाएँ'], fill: ['ખાલી જગ્યા પૂરો', 'ख़ाली जगह भरें'],
  answer: ['સાચો જવાબ પસંદ કરો', 'सही जवाब चुनें'], write: ['અંગ્રેજીમાં લખો', 'अंग्रेज़ी में लिखें'], writeHere: ['અહીં લખો', 'यहाँ लिखें'],
  aloud: ['મોટેથી બોલો', 'ज़ोर से बोलें'], mic: ['બોલો', 'बोलें'], listening: ['સાંભળું છું…', 'सुन रहा हूँ…'], iSaid: ['મેં બોલ્યું', 'मैंने बोल दिया'],
  heard: ['મને સંભળાયું', 'मुझे सुनाई दिया'], noMic: ['માઇક ચાલતું નથી. સાંભળીને જાતે બોલો.', 'माइक नहीं चल रहा। सुनकर ख़ुद बोलिए।'],
  tip: ['બોલુની ટિપ', 'बोलू की टिप'], good: ['સાચું!', 'सही!'], bad: ['ખોટું. સાચો જવાબ:', 'ग़लत। सही जवाब:'],
  fin: ['શાબાશ!', 'शाबाश!'], right: ['પહેલી વારમાં સાચા', 'पहली बार में सही'], got: ['પોઇન્ટ મળ્યા', 'अंक मिले'],
  slow: ['ધીમે', 'धीरे'], listen: ['સાંભળો', 'सुनिए'],
  hello: ['નમસ્તે! હું બોલુ છું, તમારો અંગ્રેજી શીખવનાર રોબોટ.', 'नमस्ते! मैं बोलू हूँ, आपको अंग्रेज़ी सिखाने वाला रोबोट।'],
  choose: ['કઈ વાત કરવી છે?', 'किस बारे में बात करनी है?'],
  ai: ['AI સાથે છૂટથી વાત', 'AI से खुलकर बात'], aiS: ['કંઈ પણ પૂછો કે કહો, હું જવાબ આપીશ', 'कुछ भी पूछिए या कहिए, मैं जवाब दूँगा'],
  scripted: ['આ તૈયાર વાતચીત છે. બોલુ સામાન્ય ભૂલો જ પકડી શકે છે.', 'ये तैयार बातचीत हैं। बोलू सिर्फ़ आम ग़लतियाँ पकड़ सकता है।'],
  better: ['આમ કહો:', 'ऐसे कहें:'], english: ['અંગ્રેજીમાં કહો. જેમ કે:', 'अंग्रेज़ी में कहिए। जैसे:'], again: ['આ સવાલનો જવાબ આમ આપી શકાય:', 'इस सवाल का जवाब ऐसे दे सकते हैं:'],
  typeEn: ['અંગ્રેજીમાં લખો…', 'अंग्रेज़ी में लिखें…'], send: ['મોકલો', 'भेजें'], think: ['વિચારું છું…', 'सोच रहा हूँ…'],
  aiHi: ['ગુજરાતી, હિન્દી કે અંગ્રેજીમાં પૂછી શકો. ભૂલ થાય તો હું સુધારીશ.', 'गुजराती, हिंदी या अंग्रेज़ी में पूछ सकते हैं। ग़लती होगी तो मैं सुधारूँगा।'],
  aiErr: ['અત્યારે AI જવાબ નથી આપી શકતું. થોડી વાર પછી ફરી મોકલો.', 'अभी AI जवाब नहीं दे पा रहा। थोड़ी देर बाद फिर भेजें।'],
  aiNo: ['AI ને મંજૂરી નથી મળી. તૈયાર વાતચીત વાપરી શકો.', 'AI को अनुमति नहीं मिली। तैयार बातचीत इस्तेमाल कर सकते हैं।'],
  aiLimit: ['તમારા Claude ખાતાની મર્યાદા આવી ગઈ. પછી ફરી પ્રયત્ન કરો.', 'आपके Claude खाते की सीमा आ गई। बाद में फिर कोशिश करें।'],
  lang: ['કઈ ભાષામાં શીખવું છે?', 'किस भाषा में सीखना है?'], week: ['છેલ્લા 7 દિવસ', 'पिछले 7 दिन'], myWords: ['મારા શબ્દો', 'मेरे शब्द'],
  noWords: ['હજી કોઈ શબ્દ નથી. પહેલો પાઠ કરો એટલે શબ્દો અહીં આવશે.', 'अभी कोई शब्द नहीं है। पहला पाठ कीजिए, शब्द यहाँ आ जाएँगे।'],
  install: ['ફોનમાં ઍપની જેમ રાખો', 'फ़ोन में ऐप की तरह रखें'], installS: ['બ્રાઉઝરના મેનૂમાં “Add to Home screen” દબાવો.', 'ब्राउज़र के मेन्यू में “Add to Home screen” दबाएँ।'],
  saved: ['તમારી પ્રગતિ આ ફોનના બ્રાઉઝરમાં જ સચવાય છે.', 'आपकी प्रगति इसी फ़ोन के ब्राउज़र में सहेजी जाती है।'],
  parts: [['શબ્દ', 'शब्द'], ['શબ્દ', 'शब्द'], ['વાત', 'बात'], ['ટેસ્ટ', 'टेस्ट'], ['લખો', 'लिखें']]
};
const t = k => T[k][S.lang === 'hi' ? 1 : 0];
const mine = o => o[S.lang];

// The sound of an English word in the learner's own letters.
function sound(s) {
  s = s.normalize('NFD').replace(/व्ह/g, 'व');
  if (S.lang === 'hi') return s.replace(/ध/g, 'द').replace(/फ़?/g, 'फ़').replace(/ऍ/g, 'ऐ').replace(/(आ|मा|बा)य(?= |$)/g, '$1ई');
  return s.replace(/ज़/g, 'झ').replace(/़/g, '').replace(/आय(?= |$)/g, 'आइ').replace(/[\u0900-\u0963]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x180));
}

/* ---------- saved progress ---------- */
const KEY = 'bolu-english-1';
let S = { lang: '', xp: 0, days: {}, done: {}, words: {} };
const good = d => d && typeof d === 'object' && ['days', 'done', 'words'].every(k => d[k] && typeof d[k] === 'object') && Number.isFinite(d.xp);
try { const d = JSON.parse(localStorage.getItem(KEY)); if (good(d)) S = { ...S, ...d }; } catch { }
if (!['gu', 'hi', ''].includes(S.lang)) S.lang = '';
let cloud = null, cloudTimer = 0;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { }
  if (cloud) { clearTimeout(cloudTimer); cloudTimer = setTimeout(() => cloud.set(JSON.parse(JSON.stringify(S))).catch(() => { }), 800); }
}
const dayKey = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dayNo = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const TASKS = [['lesson', '📘'], ['words', '🔁'], ['qa', '❓'], ['writing', '✍️'], ['talk', '🤖'], ['speak', '🎤']];
const doneToday = () => S.days[dayKey()] || [];
function streak() { let n = 0, i = doneToday().length ? 0 : 1; while ((S.days[dayKey(i)] || []).length) { n++; i++; } return n; }
function finishTask(id) {   // extra points the first time each day
  const d = doneToday(); if (d.includes(id)) return 0;
  S.days[dayKey()] = [...d, id];
  return S.days[dayKey()].length === TASKS.length ? 60 : 10;
}
function remember(id, ok) {   // words come back after 1, 2, 4, 8, then 16 days
  const w = S.words[id] || { b: 0, d: 0 }; w.b = ok ? Math.min(5, w.b + 1) : 0; w.d = dayNo() + (ok ? 2 ** (w.b - 1) : 1); S.words[id] = w;
}
const nextLesson = () => { for (let u = 0; u < C.length; u++) for (let l = 0; l < 5; l++) if (!S.done[u + '.' + l]) return [u, l]; return [C.length - 1, 4]; };
const reached = () => Math.max(1, nextLesson()[0] + 1);

/* ---------- voice ---------- */
let voice = null, claudeVoice = null;
const synth = window.speechSynthesis;
const findVoice = () => { const v = synth ? synth.getVoices() : []; voice = v.find(x => /^en[-_]IN/i.test(x.lang)) || v.find(x => /^en[-_](GB|US)/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; };
if (synth) { findVoice(); synth.addEventListener?.('voiceschanged', findVoice); }
function say(text, slow) {
  if (synth && (voice || !claudeVoice)) {
    synth.cancel(); const u = new SpeechSynthesisUtterance(text);
    u.lang = voice ? voice.lang : 'en-IN'; if (voice) u.voice = voice; u.rate = slow ? .55 : .9; synth.speak(u);
  } else claudeVoice?.speak(text, { language: 'en', rate: slow ? .7 : .95 }).catch(() => { });
}
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
let micOff = !Rec, rec = null;
function listen(cb) {   // cb(text) with what was heard, or cb(null) when it did not work
  stopMic(); synth?.cancel();
  let out = null, r; try { r = rec = new Rec(); } catch { micOff = true; return cb(null); }
  r.lang = 'en-IN'; r.maxAlternatives = 1; r.interimResults = false;
  r.onresult = e => { out = e.results[0][0].transcript; };
  r.onerror = e => { if (/not-allowed|service|audio-capture|language/.test(e.error)) micOff = true; };
  r.onend = () => { if (rec !== r) return; rec = null; cb(out); };
  try { r.start(); } catch { rec = null; cb(null); }
}
function stopMic() { if (rec) { const r = rec; rec = null; try { r.abort(); } catch { } } }

/* ---------- pictures ---------- */
const robot = (cls = 'bob') => `<svg class="${cls}" viewBox="0 0 170 190" aria-hidden="true"><ellipse cx="85" cy="183" rx="46" ry="6" fill="#0002"/>
<rect x="60" y="158" width="18" height="24" rx="6" fill="#123a75"/><rect x="92" y="158" width="18" height="24" rx="6" fill="#123a75"/>
<path d="M44 128q-22 4-22 26" fill="none" stroke="#123a75" stroke-width="11" stroke-linecap="round"/><path d="M126 128q24-6 22-34" fill="none" stroke="#123a75" stroke-width="11" stroke-linecap="round"/>
<path d="M148 96V56" stroke="#5b3a1c" stroke-width="4"/><path d="M148 56q10-7 21 0v20q-11-7-21 0z" fill="#14703a"/>
<rect x="42" y="112" width="86" height="52" rx="18" fill="#2f6fc9"/><path d="M110 112q18 0 18 18v16q0 18-18 18z" fill="#1b4f9c"/><rect x="62" y="124" width="46" height="24" rx="6" fill="#ffcb05" stroke="#161616" stroke-width="3"/><path d="M69 136h32M69 142h20" stroke="#161616" stroke-width="3"/>
<rect x="28" y="38" width="114" height="78" rx="26" fill="#2f6fc9"/><path d="M118 38q24 2 24 26v26q0 24-24 26z" fill="#1b4f9c"/><rect x="40" y="52" width="90" height="50" rx="18" fill="#fff"/>
<circle cx="66" cy="73" r="8" fill="#161616"/><circle cx="104" cy="73" r="8" fill="#161616"/><circle cx="69" cy="70" r="2.6" fill="#fff"/><circle cx="107" cy="70" r="2.6" fill="#fff"/><path d="M72 87q13 11 26 0" fill="none" stroke="#c5221f" stroke-width="5" stroke-linecap="round"/>
<path d="M36 40q4-30 49-30t49 30z" fill="#c5221f"/><path d="M96 11q34 4 38 29h-28z" fill="#981513"/><rect x="34" y="34" width="102" height="10" rx="5" fill="#ffcb05"/><path d="M30 46q55-12 110 0l-8 5q-47-9-94 0z" fill="#161616"/></svg>`;
const scene = `<svg viewBox="0 0 620 270" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#5fb0ea"/><stop offset="1" stop-color="#d6edfb"/></linearGradient></defs>
<rect width="620" height="270" fill="url(#sky)"/><path d="M0 170q90-50 190-18t200-22 230 20v90H0z" fill="#a9cfe6"/>
<g><rect x="-20" y="112" width="660" height="92" rx="8" fill="#1b4f9c"/><rect x="-20" y="112" width="660" height="13" fill="#e8edf3"/><rect x="-20" y="172" width="660" height="9" fill="#ffcb05"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${10 + i * 78}" y="134" width="54" height="28" rx="4" fill="#cfe6f5" stroke="#123a75" stroke-width="4"/>`).join('')}</g>
<rect y="204" width="620" height="66" fill="#c9b79c"/><rect y="204" width="620" height="10" fill="#ffcb05"/><rect y="214" width="620" height="5" fill="#9b8866"/></svg>`;
const ICON = { today: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>', lessons: '<path d="M8 3v18M16 3v18M5 7h14M5 12h14M5 17h14"/>', robot: '<rect x="4" y="8" width="16" height="11" rx="4"/><path d="M12 8V4M9 13v1M15 13v1"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4 21q1-7 8-7t8 7"/>' };

/* ---------- main pages ---------- */
let tab = 'today', sample = null, aiBlocked = false, installEvent = null;
const page = html => { app.innerHTML = `<div class="page">${html}</div><nav><div>${Object.keys(ICON).map(k => `<button data-do="tab" data-v="${k}" ${tab === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${t(k)}</button>`).join('')}</div></nav>`; };
function sign(u) { const o = S.lang === 'gu' ? 'hi' : 'gu'; return `<b>${esc(u[S.lang])}</b><span>${esc(u.en)} · ${esc(u[o])}</span>`; }
function show() {
  run = null; talk = null; stopMic(); scrollTo(0, 0);
  if (!S.lang) return welcome();
  document.documentElement.lang = S.lang;
  ({ today: pageToday, lessons: pageLessons, robot: pageRobot, me: pageMe })[tab]();
}
function welcome() {
  app.innerHTML = `<div class="scene">${scene}<div style="position:absolute;inset:auto 0 6px;text-align:center">${robot().replace('<svg', '<svg width="180" height="200"')}</div></div>
  <div class="wrap sec"><div class="sign" style="margin-bottom:18px"><b>Bolu English</b><span>અંગ્રેજી શીખો · अंग्रेज़ी सीखें</span></div>
  <button class="btn" data-do="lang" data-v="gu" style="margin-bottom:14px">ગુજરાતીમાં શીખો</button><button class="btn" data-do="lang" data-v="hi">हिंदी में सीखें</button></div>`;
}
function pageToday() {
  const [u, l] = nextLesson(), d = doneToday();
  page(`<div class="scene">${scene}<div class="sign"><span>${t('next')}</span>${sign(C[u])}</div><div style="position:absolute;bottom:4px;right:max(4px,calc(50% - 300px))">${robot().replace('<svg', '<svg width="152" height="170"')}</div></div>
  <div class="stats"><div><b>${streak()}</b>${t('streak')}</div><div><b>${S.xp}</b>${t('points')}</div><div><b>${Object.keys(S.words).length}</b>${t('learned')}</div></div>
  <div class="wrap"><div class="sec"><button class="btn" data-do="lesson" data-v="${u}.${l}">${t('start')}</button></div>
  <div class="sec"><h2><span>${t('tasks')}</span><span>${d.length}/${TASKS.length}</span></h2>
  ${d.length === TASKS.length ? `<p class="note">${t('allDone')}</p>` : ''}
  ${TASKS.map(([id, i]) => `<button class="task ${d.includes(id) ? 'done' : ''}" data-do="task" data-v="${id}"><span class="dot">${d.includes(id) ? '✓' : i}</span><span><b>${t(id)}</b><small>${t(id + 'S')}</small></span><span class="end">${d.includes(id) ? t('done') : '+10'}</span></button>`).join('')}</div></div>`);
}
function pageLessons() {
  const n = nextLesson().join('.');
  page(`<div class="wrap sec">${C.map((u, ui) => `<section class="unit"><h2 class="sign"><span>${sign(u)}</span></h2><div class="stops">${T.parts.map((p, l) => { const k = ui + '.' + l; return `<button class="stop ${S.done[k] ? 'done' : k === n ? 'next' : ''}" data-do="lesson" data-v="${k}"><b>${S.done[k] ? '✓' : l + 1}</b>${p[S.lang === 'hi' ? 1 : 0]}</button>`; }).join('')}</div></section>`).join('')}</div>`);
  if (n !== '0.0') app.querySelector('.next')?.scrollIntoView({ block: 'center' });
}
function pageRobot() {
  page(`<div class="head"><div class="wrap">${robot()}<h1>${t('choose')}</h1></div></div><div class="wrap sec">
  ${sample && !aiBlocked ? `<button class="task ai" data-do="ai"><span class="dot">✨</span><span><b>${t('ai')}</b><small>${t('aiS')}</small></span></button>` : ''}
  ${TALKS.map(k => `<button class="task" data-do="talk" data-v="${k.id}"><span class="dot">${k.icon}</span><span><b>${esc(mine(k))}</b><small>${esc(k.en)}</small></span><span class="end">${S.done['t.' + k.id] ? '✓' : ''}</span></button>`).join('')}
  <p class="soft small">${t('scripted')}</p></div>`);
}
function pageMe() {
  const names = S.lang === 'hi' ? ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'] : ['ર', 'સો', 'મં', 'બુ', 'ગુ', 'શુ', 'શ'];
  const w = Object.keys(S.words).filter(i => wordById[i]).reverse();
  page(`<div class="stats" style="padding-top:8px"><div><b>${streak()}</b>${t('streak')}</div><div><b>${S.xp}</b>${t('points')}</div><div><b>${w.length}</b>${t('learned')}</div></div><div class="wrap">
  <div class="sec"><h2>${t('week')}</h2><div class="week">${[6, 5, 4, 3, 2, 1, 0].map(b => { const d = new Date(); d.setDate(d.getDate() - b); const n = (S.days[dayKey(b)] || []).length; return `<div class="${n ? 'on' : ''}"><i>${n || ''}</i>${names[d.getDay()]}</div>`; }).join('')}</div></div>
  <div class="sec"><h2>${t('lang')}</h2><div class="row"><button class="btn ${S.lang === 'gu' ? '' : 'plain'}" data-do="lang" data-v="gu">ગુજરાતી</button><button class="btn ${S.lang === 'hi' ? '' : 'plain'}" data-do="lang" data-v="hi">हिंदी</button></div></div>
  ${inClaude || matchMedia('(display-mode: standalone)').matches ? '' : `<div class="sec"><h2>${t('install')}</h2>${installEvent ? `<button class="btn plain" data-do="install">${t('install')}</button>` : `<p>${t('installS')}</p>`}</div>`}
  <div class="sec"><h2>${t('myWords')}</h2>${w.length ? `<div class="wordlist">${w.map(i => `<button data-do="say" data-v="${esc(wordById[i].en)}"><span>${wordById[i].pic}</span><b>${esc(wordById[i].en)}</b><span>${esc(mine(wordById[i]))}</span></button>`).join('')}</div>` : `<p class="note">${t('noWords')}</p>`}</div>
  ${inClaude ? '' : `<p class="soft small sec">${t('saved')}</p>`}</div>`);
}

/* ---------- exercises ---------- */
let run = null;
const three = (pool, not, key) => shuffle(pool.filter(x => key(x) !== key(not))).filter((x, i, a) => a.findIndex(y => key(y) === key(x)) === i).slice(0, 3);
const ex = {
  intro: w => ({ k: 'intro', w }),
  mean: w => ({ k: 'pick', id: w.id, h: 'pickMean', q: w.en, sub: sound(w.say), hear: w.en, right: mine(w), opts: shuffle([w, ...three(C[+w.id.split('w')[0]].words, w, mine)]).map(mine) }),
  eng: w => ({ k: 'pick', id: w.id, h: 'pickEn', pic: w.pic, q: mine(w), after: w.en, right: w.en, opts: shuffle([w, ...three(C[+w.id.split('w')[0]].words, w, x => x.en)]).map(x => x.en) }),
  hear: w => ({ k: 'pick', id: w.id, h: 'hear', hear: w.en, big: 1, right: mine(w), info: w.en, opts: shuffle([w, ...three(C[+w.id.split('w')[0]].words, w, mine)]).map(mine) }),
  type: w => ({ k: 'type', id: w.id, w }),
  write: s => ({ k: 'type', w: s, long: 1 }),
  match: ws => ({ k: 'match', ws }),
  build: s => { const r = s.en.replace(/[.?!]$/, '').split(' '); return { k: 'build', s, right: r, tiles: shuffle([...r, s.bad[0]]) }; },
  gap: s => ({ k: 'pick', h: 'fill', q: s.raw, gap: 1, sub: mine(s), after: s.en, right: s.gap, opts: shuffle([s.gap, ...s.bad]) }),
  qa: q => ({ k: 'pick', h: 'answer', q: q.en, sub: mine(q), hear: q.en, after: q.right, right: q.right, opts: shuffle([q.right, ...q.wrong]) }),
  speak: s => ({ k: 'speak', s }),
  tip: u => ({ k: 'tip', text: S.lang === 'hi' ? u.tipHi : u.tipGu })
};
function lessonSteps(ui, l) {
  const u = C[ui], w = u.words, s = u.lines, q = u.qa;
  if (l < 2) { const a = w.slice(l * 4, l * 4 + 4), b = s.slice(l * 2, l * 2 + 2);
    return [ex.intro(a[0]), ex.intro(a[1]), ex.mean(a[0]), ex.hear(a[1]), ex.intro(a[2]), ex.intro(a[3]), ex.eng(a[2]), ex.mean(a[3]), ex.match(a), ex.gap(b[0]), ex.build(b[0]), ex.build(b[1]), ex.speak(b[1])]; }
  if (l === 2) return [ex.tip(u), ex.gap(s[4]), ex.build(s[4]), ex.qa(q[0]), ex.gap(s[5]), ex.build(s[5]), ex.qa(q[1]), ex.speak(s[4]), ex.qa(q[2]), ex.write(s[4]), ex.speak(s[5])];
  if (l === 4) return [...shuffle(w).slice(0, 3).map(ex.type), ...shuffle(s).map(ex.write)];
  const ws = shuffle(w), ss = shuffle(s);
  return shuffle([ex.eng(ws[0]), ex.hear(ws[1]), ex.type(ws[2]), ex.type(ws[3]), ex.gap(ss[0]), ex.gap(ss[1]), ex.build(ss[2]), ex.write(ss[3]), ex.write(ss[4]), ex.qa(shuffle(q)[0])]);
}
function reviewWords() {
  const now = dayNo(), all = Object.keys(S.words).filter(i => wordById[i]).sort((a, b) => S.words[a].d - S.words[b].d || S.words[a].b - S.words[b].b).map(i => wordById[i]);
  const due = all.filter(w => S.words[w.id].d <= now), ws = [...due, ...all.filter(w => !due.includes(w)), ...WORDS.filter(w => !S.words[w.id])].slice(0, 6);
  return ws.flatMap((w, i) => S.words[w.id] ? [[ex.mean, ex.eng, ex.hear, ex.type][Math.min(3, (S.words[w.id].b + i) % 4)](w)] : [ex.intro(w), ex.mean(w)]);
}
function begin(steps, key, task) {
  run = { steps, i: 0, key, task, total: steps.length, right: 0, asked: 0, missed: new Set() };
  if (!inClaude && location.hash !== '#go') location.hash = 'go';
  step();
}
const leave = () => { if (!inClaude && location.hash === '#go') history.back(); else show(); };
const ear = (text, big) => `<button class="ear ${big ? 'huge' : ''}" data-do="say" data-v="${esc(text)}" aria-label="${t('listen')}">🔊${big ? '' : ' ' + t('listen')}</button><button class="ear" data-do="slow" data-v="${esc(text)}">🐢 ${t('slow')}</button>`;
function step() {
  stopMic(); scrollTo(0, 0);
  const e = run.steps[run.i]; if (!e) return finish();
  run.state = null; run.picked = null;
  let h = '', body = '', foot = `<button class="btn" id="go" data-do="check" disabled>${t('check')}</button>`;
  const cont = `<button class="btn" id="go" data-do="next">${t('cont')}</button>`;
  if (e.k === 'intro') { h = t('newWord'); foot = cont; body = `<div class="card"><div class="pic">${e.w.pic}</div><div class="big" lang="en">${esc(e.w.en)}</div><p class="say">${esc(sound(e.w.say))}</p>${ear(e.w.en)}</div><p class="big mid">${esc(mine(e.w))}</p>`; say(e.w.en); }
  if (e.k === 'tip') { h = t('tip'); foot = cont; body = `<div class="mid">${robot()}</div><p class="note" style="font-size:19px">${esc(e.text)}</p>`; }
  if (e.k === 'pick') { h = t(e.h);
    const q = e.gap ? esc(e.q).replace(/\*(.+?)\*/, '<span class="gap" id="gap">&nbsp;</span>') : esc(e.q || '');
    body = `<div class="card">${e.pic ? `<div class="pic">${e.pic}</div>` : ''}${e.big ? ear(e.hear, 1) : `<div class="big">${q}</div>`}${e.sub ? `<p class="${e.h === 'pickMean' ? 'say' : 'soft'}">${esc(e.sub)}</p>` : ''}${e.hear && !e.big ? ear(e.hear) : ''}</div>
    <div class="opts ${e.opts.every(o => o.length < 15) ? 'two' : ''}">${e.opts.map((o, i) => `<button class="opt" data-do="pick" data-v="${i}">${esc(o)}</button>`).join('')}</div>`; if (e.hear) say(e.hear); }
  if (e.k === 'type') { h = t('write'); body = `<div class="card">${e.w.pic ? `<div class="pic">${e.w.pic}</div>` : ''}<div class="big">${esc(mine(e.w))}</div>${e.long ? `<button class="ear" id="hint" data-do="hint">💡 ${t('hint')}</button>` : ''}</div><input class="field" id="answer" lang="en" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="${t('write')}" placeholder="${t('writeHere')}">`; }
  if (e.k === 'build') { h = t('build'); run.state = []; body = `<p class="big" style="font-size:25px;margin-bottom:14px">${esc(mine(e.s))}</p><div class="slots" id="slots"></div><div class="tiles" id="tiles"></div>`; }
  if (e.k === 'match') { h = t('match'); foot = ''; run.state = { left: null, n: 0, bad: 0 };
    const a = shuffle(e.ws), b = shuffle(e.ws); body = `<div class="opts two">${a.map((w, i) => `<button class="opt" data-do="match" data-v="${w.id}" data-side="en">${esc(w.en)}</button><button class="opt" data-do="match" data-v="${b[i].id}" data-side="my">${esc(mine(b[i]))}</button>`).join('')}</div>`; }
  if (e.k === 'speak') { h = t('aloud'); body = `<div class="card"><div class="big" lang="en">${esc(e.s.en)}</div><p class="say">${esc(sound(e.s.say))}</p><p class="soft">${esc(mine(e.s))}</p>${ear(e.s.en)}</div><p class="mid" id="heard" aria-live="polite">${micOff ? t('noMic') : ''}</p>`; foot = speakFoot(); say(e.s.en); }
  app.innerHTML = `<div class="run"><div class="wrap" style="width:100%"><div class="top"><button class="x" data-do="leave" aria-label="${t('close')}">✕</button><div class="bar"><i style="width:${Math.round(run.i / run.steps.length * 100)}%"></i></div></div></div>
  <div class="ask wrap" style="width:100%"><h2>${h}</h2>${body}</div>${foot ? `<div class="foot" id="foot"><div class="wrap">${foot}</div></div>` : '<div class="foot" id="foot" hidden></div>'}</div>`;
  if (e.k === 'build') tiles();
}
const speakFoot = () => micOff ? `<button class="btn" data-do="said">${t('iSaid')}</button>` : `<div class="row" style="margin:0"><button class="btn plain" data-do="next">${t('skip')}</button><button class="btn" id="mic" data-do="mic">🎤 ${t('mic')}</button></div>`;
function tiles() {
  const e = run.steps[run.i], st = run.state;
  slots.innerHTML = st.map((i, n) => `<button class="opt" data-do="untile" data-v="${n}">${esc(e.tiles[i])}</button>`).join('');
  document.getElementById('tiles').innerHTML = e.tiles.map((w, i) => `<button class="opt ${st.includes(i) ? 'used' : ''}" data-do="tile" data-v="${i}">${esc(w)}</button>`).join('');
  go.disabled = !st.length;
}
function verdict(ok, answer, title, why) {
  const e = run.steps[run.i], first = !run.missed.has(e);
  if (first) { run.asked++; if (ok) run.right++; }
  const id = e.id; if (id && first) remember(id, ok);
  if (!ok) { run.missed.add(e); run.steps.push(e); }
  save();
  foot.className = 'foot ' + (ok ? 'ok' : 'no'); foot.hidden = false;
  foot.innerHTML = `<div class="wrap" role="status"><h3>${title || (ok ? t('good') : t('bad'))}</h3>${answer ? `<p>${esc(answer)}</p>` : ''}${why ? `<p>${esc(why)}</p>` : ''}<button class="btn" data-do="next">${t('cont')}</button></div>`;
  foot.querySelector('button').focus({ preventScroll: true });
}
function check() {
  const e = run.steps[run.i];
  if (run.over) return; run.over = true;
  if (e.k === 'pick') {
    const ok = e.opts[run.picked] === e.right;
    app.querySelectorAll('.opt').forEach((b, i) => { b.disabled = true; b.classList.remove('sel'); if (e.opts[i] === e.right) b.classList.add('ok'); else if (i === run.picked) b.classList.add('no'); });
    if (e.after) say(e.after);
    verdict(ok, e.info ? e.info + ' = ' + e.right : ok ? (e.after !== e.right ? e.after : '') : e.after || e.right);
  }
  if (e.k === 'type') {
    const g = grade(answer.value, e.w.en), why = g ? null : correct(answer.value.trim()); answer.disabled = true; say(e.w.en);
    verdict(g > 0, e.long || g === 1 ? e.w.en : e.w.en + ' = ' + mine(e.w), g === 1 ? t('nearly') : g ? '' : t('one'), why && why.why);
  }
  if (e.k === 'build') { const ok = plain(run.state.map(i => e.tiles[i]).join(' ')) === plain(e.right.join(' ')); app.querySelectorAll('.opt').forEach(b => b.disabled = true); say(e.s.en); verdict(ok, e.s.en); }
}
// A written answer: 2 right, 1 right but for a small slip, 0 wrong.
const SHORT = [[/\bcan't\b|\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/n't\b/g, ' not'], [/\bdont\b/g, 'do not'], [/\bdidnt\b/g, 'did not'], [/\bdoesnt\b/g, 'does not'], [/\bim\b/g, 'i am'], [/'m\b/g, ' am'], [/'re\b/g, ' are'], [/'ll\b/g, ' will'], [/'ve\b/g, ' have'], [/'d\b/g, ' would'],
  [/\b(it|he|she|what|where|who|how|that|name)'s\b/g, '$1 is'], [/\blet's\b/g, 'let us'], [/\bo ?clock\b/g, "o'clock"], [/\beveryday\b/g, 'every day'], [/\bok\b/g, 'okay'], [/\bplease\b/g, ''], [/\bshe\b/g, 'he'], [/\bher\b/g, 'his']];
const NUMS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
function simple(s0) { let s = plain(s0); for (const [a, b] of SHORT) s = s.replace(a, b); return s.replace(/\b(\d|10)\b/g, n => NUMS[n]).replace(/\s+/g, ' ').trim() || plain(s0); }
function slip(a, b) {   // one letter missing, extra, wrong or two swapped, in a longer word, but not a different ending
  a = a.replace(/(.)\1/g, '$1'); b = b.replace(/(.)\1/g, '$1');   // tommorow, tomorow
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || a.replace(/(s|es|d|ed)$/, '') === b.replace(/(s|es|d|ed)$/, '')) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const KNOWN = new Set(plain([...C.flatMap(u => [...u.words, ...u.lines, ...u.qa].map(x => x.en + ' ' + (x.bad || x.wrong || []).join(' '))), ...Object.values(ALSO).flat()].join(' ')).split(' '));
function grade(text, en) {
  const v = simple(text), all = [en, ...(ALSO[en] || [])].map(simple), bare = s => s.split(' ').filter(w => !/^(a|an|the)$/.test(w));
  if (!v || /\b(father|mother)\b/.test(v) && /\bshe\b/i.test(text) !== /\bshe\b|mother/i.test(en) && /\b(she|he)\b/i.test(text)) return 0;
  if (all.includes(v)) return 2;
  const arts = s => (s.match(/\b(a|an|the)\b/g) || []).length;
  return all.some(x => { const a = bare(v), b = bare(x); return a.length === b.length && Math.abs(arts(v) - arts(x)) < 2 && a.every((w, i) => w === b[i] || !KNOWN.has(w) && slip(w, b[i])); }) ? 1 : 0;
}
function matchTap(b) {
  const st = run.state, e = run.steps[run.i];
  if (b.dataset.side === 'en') say(wordById[b.dataset.v].en);
  if (!st.left || st.left.dataset.side === b.dataset.side) { st.left?.classList.remove('sel'); st.left = b; b.classList.add('sel'); return; }
  const a = st.left; st.left = null; a.classList.remove('sel');
  if (a.dataset.v === b.dataset.v) { for (const x of [a, b]) { x.classList.add('ok', 'gone'); x.disabled = true; } if (++st.n === e.ws.length) verdict(true, ''); }
  else { for (const x of [a, b]) { x.classList.add('no'); setTimeout(() => x.classList.remove('no'), 500); } }
}
function mic() {
  const e = run.steps[run.i], b = document.getElementById('mic'), at = run; b.disabled = true; b.textContent = t('listening');
  listen(text => {
    if (run !== at || run.steps[run.i] !== e) return;
    if (text === null) { heard.textContent = micOff ? t('noMic') : ''; foot.querySelector('.wrap').innerHTML = speakFoot(); return; }
    const want = plain(e.s.en).split(' '), got = plain(text).split(' '), hit = want.filter(w => got.includes(w)).length;
    heard.textContent = t('heard') + ': ' + text;
    if (hit / want.length >= .6) { run.over = true; verdict(true, ''); }
    else foot.querySelector('.wrap').innerHTML = speakFoot();
  });
}
function finish() {
  const r = run; let pts = 10 + r.right * 2;
  if (r.key) { S.done[r.key] = 1; pts += finishTask('lesson'); }
  if (r.task) pts += finishTask(r.task);
  S.xp += pts; save();
  party(pts, r.asked ? r.right + '/' + r.asked : '');
}
function party(pts, score) {
  scrollTo(0, 0);
  app.innerHTML = `<div class="run"><div class="ask wrap mid" style="width:100%;padding-top:9vh">${robot()}<h1 style="font-size:40px">${t('fin')}</h1><div class="score">${score ? `<div><b>${score}</b>${t('right')}</div>` : ''}<div><b>+${pts}</b>${t('got')}</div><div><b>${streak()}</b>${t('streak')}</div></div></div><div class="foot"><div class="wrap"><button class="btn" data-do="leave">${t('cont')}</button></div></div></div>`;
}

/* ---------- talking with the robot ---------- */
let talk = null;
function openTalk(def) {
  talk = { def, i: 0, log: [], turns: [], tries: 0, sent: 0, ideas: [] };
  if (!inClaude && location.hash !== '#go') location.hash = 'go';
  if (def) botStep(); else { const o = { say: 'Hello! I am Bolu. How are you today?', gu: 'નમસ્તે! હું બોલુ છું. આજે તમે કેમ છો?', hi: 'नमस्ते! मैं बोलू हूँ। आज आप कैसे हैं?' };
    talk.turns.push({ role: 'assistant', content: JSON.stringify({ reply: o.say }) }); talk.log.push({ who: 'note', text: t('aiHi') }); bot(o.say, mine(o)); talk.ideas = ['I am fine, thank you.', S.lang === 'hi' ? '“since” और “for” में क्या फ़र्क़ है?' : '“since” અને “for” માં શું ફરક છે?']; }
  drawTalk();
}
function bot(text, my) { talk.log.push({ who: 'bot', text, my }); say(text); }
function botStep() { const s = talk.def.steps[talk.i]; bot(s.say, mine(s)); talk.ideas = s.try; talk.tries = 0; }
function drawTalk() {
  const old = document.getElementById('box')?.value || '';
  app.innerHTML = `<div class="run"><div class="wrap" style="width:100%"><div class="top"><button class="x" data-do="leave" aria-label="${t('close')}">✕</button><b style="flex:1">${talk.def ? esc(mine(talk.def)) : t('ai')}</b></div></div>
  <div class="chat wrap" style="width:100%" aria-live="polite">${talk.log.map(m => m.who === 'bot' ? `<div class="msg bot"><strong lang="en">${esc(m.text)}</strong>${m.my ? `<p class="soft">${esc(m.my)}</p>` : ''}<button class="ear" data-do="say" data-v="${esc(m.text)}">🔊 ${t('listen')}</button></div>` : m.who === 'fix' ? `<div class="msg fix">${m.pre || t('better')} <b>${esc(m.text)}</b>${m.my ? `<p>${esc(m.my)}</p>` : ''}</div>` : m.who === 'note' ? `<p class="note" style="margin:0">${esc(m.text)}</p>` : `<div class="msg me">${esc(m.text)}</div>`).join('')}${talk.busy ? `<p class="soft">${t('think')}</p>` : ''}</div>
  <div class="foot"><div class="wrap">${talk.over ? `<button class="btn" data-do="talkdone">${t('cont')}</button>` : `<div class="ideas">${talk.ideas.map(x => `<button class="opt" data-do="idea" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
  <form class="type" id="form">${micOff ? '' : `<button type="button" class="mic" id="mic" data-do="talkmic" aria-label="${t('mic')}">🎤</button>`}<input class="field" id="box" maxlength="400" autocomplete="off" aria-label="${t('typeEn')}" placeholder="${t('typeEn')}"><button aria-label="${t('send')}" ${talk.busy ? 'disabled' : ''}>➤</button></form>`}</div></div></div>`;
  const b = document.getElementById('box'); if (b) b.value = old;
  scrollTo(0, document.documentElement.scrollHeight);
}
function correct(text) {
  let out = text; const why = [];
  for (const [re, to, gu, hi] of MISTAKES) { const m = out.match(re); if (!m) continue; out = out.replace(re, to); why.push((S.lang === 'hi' ? hi : gu).replace('$1', m[1] || '')); }
  if (!why.length) return null;
  return { text: out.charAt(0).toUpperCase() + out.slice(1), why: why.join(' ') };
}
function reply(text) {
  text = text.trim(); if (!text || talk.busy || talk.over) return;
  const box = document.getElementById('box'); if (box) box.value = '';
  synth?.cancel(); talk.log.push({ who: 'me', text }); talk.sent++;
  if (!talk.def) return askAI(text);
  const s = talk.def.steps[talk.i];
  if (!/[a-z]/i.test(text) || /[\u0900-\u0AFF]/.test(text)) { talk.log.push({ who: 'fix', pre: t('english'), text: s.try[0] }); return drawTalk(); }
  const c = correct(text); if (c) talk.log.push({ who: 'fix', text: c.text, my: c.why });
  if (s.ok && !new RegExp(s.ok, 'i').test(text) && !talk.tries) { talk.tries = 1; talk.log.push({ who: 'fix', pre: t('again'), text: s.try[0] }); return drawTalk(); }
  talk.i++;
  if (talk.i < talk.def.steps.length) botStep();
  else { talk.over = true; talk.ideas = []; bot('Well done! You spoke very well.', S.lang === 'hi' ? 'शाबाश! आपने बहुत अच्छा बोला।' : 'શાબાશ! તમે બહુ સરસ બોલ્યા.'); }
  drawTalk();
}
const RULES = () => `You are Bolu, a warm, patient robot who teaches spoken English to a beginner in India inside a learning app. The learner's own language is ${S.lang === 'hi' ? 'Hindi (Devanagari script)' : 'Gujarati (Gujarati script)'}. The learner may write in English, Gujarati, Hindi, or Gujarati/Hindi typed in Latin letters.
Keep the conversation going in very simple English, one or two short sentences, usually ending in one easy question. When the learner asks how to say something or asks about a rule, answer that first. Correct only real mistakes in their latest English sentence, not missing capitals or punctuation, because their words may come from a microphone. Keep topics suitable for all ages. If they seem to be in danger or distress, reply kindly and suggest a trusted person or local emergency help.
Reply with only a JSON object, all values strings except ideas:
{"reply":"your simple English","meaning":"the same reply, plus any explanation they asked for, in the learner's own language and script","fix":"their latest sentence in correct English, or empty when it was fine or not English","why":"one short reason for the correction in the learner's own language, or empty","ideas":["two short English replies","the learner could give next"]}`;
async function askAI(text) {
  const at = talk; at.turns.push({ role: 'user', content: text }); at.busy = true; at.ideas = []; drawTalk();
  try {
    const recent = at.turns.slice(-16);
    const r = await sample.json([{ role: 'user', content: RULES() }, ...recent], { cache: false });
    if (talk !== at) return;
    if (!r || typeof r.reply !== 'string' || !r.reply) throw { code: 'invalid_json' };
    const str = x => typeof x === 'string' ? x : '';
    at.turns.push({ role: 'assistant', content: JSON.stringify(r) });
    if (str(r.fix) && plain(r.fix) !== plain(text)) at.log.push({ who: 'fix', text: r.fix, my: str(r.why) });
    bot(r.reply, str(r.meaning)); at.ideas = Array.isArray(r.ideas) ? r.ideas.filter(x => typeof x === 'string').slice(0, 2) : [];
    if (at.sent === 4) { const p = finishTask('talk'); S.xp += 10 + p; save(); }
  } catch (e) {
    if (talk !== at) return;
    at.turns.pop();
    if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(e?.code)) { aiBlocked = true; at.over = true; at.log.push({ who: 'note', text: t('aiNo') }); }
    else { at.log.push({ who: 'note', text: t(e?.code === 'rate_limited' ? 'aiLimit' : 'aiErr') }); at.ideas = [text]; }
  }
  at.busy = false; drawTalk();
}
function talkMic(b) {
  if (rec) return stopMic(), drawTalk();
  const at = talk; b.classList.add('on');
  listen(x => { if (talk !== at) return; if (x) { drawTalk(); document.getElementById('box').value = x; } else { if (micOff) at.log.push({ who: 'note', text: t('noMic') }); drawTalk(); } });
}

/* ---------- taps ---------- */
const startTask = {
  lesson: () => { const [u, l] = nextLesson(); begin(lessonSteps(u, l), u + '.' + l); },
  words: () => begin(reviewWords(), null, 'words'),
  qa: () => begin(shuffle(C.slice(0, Math.max(2, reached())).flatMap(u => u.qa)).slice(0, 5).map(ex.qa), null, 'qa'),
  talk: () => { tab = 'robot'; show(); },
  writing: () => begin(shuffle(C.slice(0, reached()).flatMap(u => [...u.lines, ...u.qa])).slice(0, 5).map(ex.write), null, 'writing'),
  speak: () => begin(shuffle(C.slice(0, reached()).flatMap(u => u.lines)).slice(0, 3).map(ex.speak), null, 'speak')
};
const DO = {
  tab: v => { tab = v; show(); }, lang: v => { S.lang = v; save(); show(); },
  lesson: v => { const [u, l] = v.split('.').map(Number); begin(lessonSteps(u, l), v); },
  task: v => startTask[v](), talk: v => openTalk(TALKS.find(x => x.id === v)), ai: () => openTalk(null),
  say: v => say(v), slow: v => say(v, true), leave, check, mic,
  next: () => { run.over = false; run.i++; step(); },
  said: () => { run.over = false; run.i++; step(); },
  pick: (v, b) => { if (run.over) return; run.picked = +v; app.querySelectorAll('.opt').forEach(x => x.classList.toggle('sel', x === b)); const g = document.getElementById('gap'); if (g) g.textContent = b.textContent; go.disabled = false; },
  hint: (v, b) => { const p = document.createElement('p'); p.className = 'say'; p.textContent = shuffle(plain(run.steps[run.i].w.en).split(' ')).join(' · '); b.replaceWith(p); document.getElementById('answer').focus(); },
  tile: v => { if (run.over || run.state.includes(+v)) return; run.state.push(+v); tiles(); }, untile: v => { if (run.over) return; run.state.splice(+v, 1); tiles(); },
  match: (v, b) => matchTap(b), idea: v => reply(v), talkmic: (v, b) => talkMic(b),
  talkdone: () => { if (!talk.def) return leave(); const pts = 15 + finishTask('talk'); S.done['t.' + talk.def.id] = 1; S.xp += pts; save(); talk = null; party(pts, ''); },
  install: async () => { const e = installEvent; installEvent = null; await e.prompt(); show(); }
};
app.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) DO[b.dataset.do](b.dataset.v, b); });
app.addEventListener('submit', e => { e.preventDefault(); reply(document.getElementById('box').value); });
app.addEventListener('input', e => { if (e.target.id === 'answer') go.disabled = !e.target.value.trim(); });
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'answer' && e.target.value.trim()) { e.preventDefault(); check(); } });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; if (tab === 'me' && !run && !talk && S.lang) show(); });

/* ---------- start ---------- */
if (!inClaude) {
  if (location.hash) history.replaceState(null, '', location.pathname);
  addEventListener('hashchange', () => { if (location.hash !== '#go') show(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
}
show();
if (inClaude) {
  const use = n => window.claude.use(n).catch(() => null), idle = () => !run && !talk;
  use('sample').then(s => { sample = s; if (s && tab === 'robot' && idle()) show(); });
  use('tts').then(s => { claudeVoice = s; });
  Promise.all([use('db'), use('user')]).then(async ([db, user]) => {
    const id = db && user && await user.id(); if (!id) return;
    const doc = db.doc('data/users/' + id + '/progress'), snap = await doc.get();
    if (snap.metadata?.fromCache) return;              // not the real answer: do not write over it
    const d = snap.exists ? JSON.parse(JSON.stringify(snap.data())) : null;
    if (good(d) && d.xp > S.xp) { S = { ...S, ...d }; if (idle()) show(); }
    cloud = doc; if (S.xp) save();
  }).catch(() => { });
}
}
