(() => {   // keeps the game's own function names, such as open and close, away from the browser's
const $ = id => document.getElementById(id), LV = { k: window.KINDER, ...window.LEVELS_DATA }, REP = window.REPORTS, HB = window.HANDBOOK, LIB = window.LIBRARY, A = window.ART;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const self = !window.claude?.use;            // running on an ordinary website
const cloud = self && window.CLOUD || null;  // sends results to Firestore, see cloud.js
const ASK = cloud ? 4 : 2;                   // which version of the data notice a player has agreed to
const KEY = 'para-elementary-v1';   // keep: saved games live under this name
const COST = window.KINDER.stations.map(s => s.cost);
let K = LV.k, P;   // K is the open classroom's content, P is this player's progress in it

// ---- Settings you may want to tune ----
const ROUNDS = 2;            // good rounds needed before support can be faded
const WAIT = i => 1500 + i * 180;   // wait time per round, in ms
const EARN = i => 4 + i * 2;        // points per round
const RETRY = 8;             // seconds to read feedback before retrying a check
const LEVELS = ['Verbal prompts', 'Gestural prompts', 'Visual prompts', 'Independent'];

const freshLevel = () => ({ id: uid(), rush: 0, last: 0, pts: 0, done: false, ck: {}, sc: {}, cues: {}, t0: 0, act: 0, st: COST.map((c, i) => ({ open: i === 0, lvl: 0, ok: 0 })) });
const fresh = () => ({ v: 2, screen: 'title', grade: 'k', who: '', asked: false, welcomed: false, roomIntro: false, lv: {}, runs: [], saves: {}, gone: [], school: '' });
// A school link ends in ?school=code. The code tags every result played through it.
const codeOf = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const sname = c => c ? String(c).split('-').map(w => w[0]?.toUpperCase() + w.slice(1)).join(' ') : 'No school';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let G = fresh(), busy = {}, dlgOpen = null, cur = 'handbook', sec = null, saveCap = null;

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch {} };
const load = d => {
  if (!d) return;
  if (d.v === 1) {   // games saved by the first version, Kindergarten only
    G = Object.assign(fresh(), { screen: d.screen, welcomed: d.welcomed, roomIntro: d.roomIntro });
    const ck = Object.fromEntries(Object.entries(d.tries || {}).map(([k, n]) => [k, { n, first: null, t: null }]));
    G.lv.k = Object.assign(freshLevel(), { pts: d.pts, done: d.done, ck, st: d.st, sc: Object.fromEntries(Object.entries(d.sc || {}).map(([k, s]) => [k, { done: s.done, a: s.ans.map(v => [v, null, null, null]) }])) });
    if (d.done) G.runs.push(makeRun('k', G.lv.k));
  } else if (d.v === 2) G = Object.assign(fresh(), d);
};
const level = g => { G.grade = g; K = LV[g]; P = G.lv[g] ||= freshLevel(); P.cues ||= {}; P.id ||= uid(); P.rush ||= 0; };
const started = p => !!p && !p.done && (p.pts > 0 || p.st.some(x => x.ok || x.lvl));
const tally = p => ({ ind: p.st.filter(x => x.lvl === 3).length, sc: Object.values(p.sc).filter(s => s.done).length });
const makeRun = (g, p) => ({ id: uid(), g, who: G.who, school: p.school ?? G.school, t0: p.t0 || null, t1: Date.now(), act: p.act, sc: Object.fromEntries(Object.entries(p.sc).map(([k, s]) => [k, s.a])), ck: Object.fromEntries(Object.entries(p.ck).map(([k, c]) => [k, [c.n, c.first, c.t]])), cu: p.cues || {}, rush: p.rush || 0 });

// ---- Moving around ----
let booted = false;
function go(id) {
  if (id === 'library' && G.screen !== 'library') { const b = $('library').querySelector('.back'), r = G.screen === 'room' || G.screen === 'hall'; b.dataset.go = r ? 'hall' : 'lobby'; if (G.screen === 'room' && !P.done) b.dataset.go = 'room'; b.textContent = { room: 'Back to class', hall: 'Hallway', lobby: 'Lobby' }[b.dataset.go]; }
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  const from = booted ? G.screen : 'load'; booted = true;
  if (from === 'room' && id !== 'room') { Object.values(busy).forEach(b => clearTimeout(b.t)); busy = {}; endCue(); if (started(P)) { P.last = Date.now(); sync(); } }
  G.screen = id; save();
  $('lobbyImg').style.cssText = '';
  if (id === 'lobby' && !G.welcomed) setTimeout(welcome, 500);
  if (id === 'hall') { drawHall(); $('door-' + G.grade).scrollIntoView({ inline: 'center', block: 'nearest' }); if (from === 'room') leftNote(); }
  if (id === 'room') { level(G.grade); drawRoom(); const enter = () => { if (!G.roomIntro) roomIntro(); else if (started(P) && (from === 'hall' || from === 'load')) welcomeBack(); else say(P.done ? 'Everyone here is independent. You can look at your results or start over.' : started(P) ? 'Your students are where you left them.' : firstLine()); }; if (G.asked !== ASK) checkIn('first', enter); else enter(); if (!P.t0) { P.t0 = Date.now(); P.school = G.school; save(); } }
  if (id === 'results') drawResults();
  if (id === 'library') drawLib();
}
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
  const d = e.target.closest('[data-door]');
  if (d) { const im = $('lobbyImg'); im.style.transformOrigin = d.dataset.door === 'hall' ? '33% 47%' : '67% 47%'; im.style.transform = 'scale(3.4)'; im.style.opacity = '.2'; setTimeout(() => go(d.dataset.door), 600); }
  const r = e.target.closest('[data-ref]'); if (r) { close(); openRef(r.dataset.ref); }
});

// ---- Dialogs ----
const dlg = $('dlg');
function open(who, html, lock) { dlgOpen = lock ? 'lock' : 'free'; $('who').innerHTML = who; $('txt').innerHTML = html; dlg.classList.toggle('wide', html.includes('class="rl"')); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
function close() { dlgOpen = null; if (dlg.open) dlg.close(); }
dlg.addEventListener('cancel', e => { if (dlgOpen === 'lock') e.preventDefault(); });
const JOSH = n => `<img src="Josh${n}.png" alt="Your guide">`;

function welcome() {
  if (G.screen !== 'lobby') return;
  open(JOSH(2), `<h2 id="dh">Welcome to Para Elementary</h2><p>This is where you learn the job by doing it. You have two places to go:</p><p><b>Classrooms, on the left.</b> Pick a grade, support the students, and handle whatever walks through the door.</p><p><b>Conference room, on the right.</b> The handbook and quick cards, whenever you need them.</p><button class="btn" id="ok">Look around</button>`);
  $('ok').onclick = () => { G.welcomed = true; save(); close(); };
}
function roomIntro() {
  open(JOSH(1), `<h2 id="dh">Your job is to be needed less</h2><p><b>Support.</b> Click the blue button under a student to give a prompt, then wait. Each time the student succeeds, you earn support points. Prompting again too soon earns half.</p><p><b>Read the student.</b> When the strip at the top turns yellow, decide: keep waiting, or help now?</p><p><b>Fade.</b> When a student is ready, fade to a lighter prompt until they can do it alone.</p><p><b>Open new stations.</b> Spend support points and pass a handbook check.</p><p><b>Finish.</b> Get all eight students independent, and handle three special scenarios.</p><button class="btn" id="ok">Start the day</button>`);
  if (G.roomIntro) $('ok').textContent = 'Back to class';
  $('ok').onclick = () => { const first = !G.roomIntro; G.roomIntro = true; save(); close(); if (first) say(firstLine()); };
}
const firstLine = () => `${K.stations[0].kid} is your first student today.`;
const slot = n => n.trim().toLowerCase() || 'guest-' + uid();
function switchTo(name) {   // each person on a shared computer keeps their own classrooms
  if (Object.values(G.lv).some(p => p.pts || p.done)) G.saves[slot(G.who)] = { who: G.who, lv: G.lv };
  const k = name.toLowerCase(), s = name && G.saves[k]; G.lv = s ? s.lv : {}; if (s) delete G.saves[k]; else G.roomIntro = false;
  G.who = s ? s.who : name; level(G.grade);
}
function checkIn(mode, next) {
  const title = { first: 'Who is playing?', fix: 'Fix your name', switch: 'Who is playing now?' }[mode];
  open(JOSH(2), `<h2 id="dh">${title}</h2><p>${mode === 'switch' ? 'Your own classrooms will be waiting, or you will get a fresh start. The last player’s work is saved.' : 'Use your name or a staff ID.'}${G.school ? ` Playing with <b>${esc(sname(G.school))}</b>.` : ''}</p><form id="cf"><input class="in" id="who1" maxlength="60" autocomplete="off" aria-label="Name or staff ID"><p class="note">${self && !cloud ? 'Your progress, answers, scores and times are saved under this name in this browser only. You can download a copy to share.' : 'As you play, your progress, answers, scores and times are saved under this name, including classrooms you don’t finish. The people who run this training can see them' + (cloud ? ' and may share them with your school’s leaders.' : '.')}</p><div class="acts"><button class="btn">Continue</button>${mode === 'fix' ? '' : '<button class="btn alt" type="button" id="skip">Play without a name</button>'}${mode === 'first' ? '' : '<button class="btn alt" type="button" id="no">Cancel</button>'}</div></form>`, true);
  $('who1').value = mode === 'switch' ? '' : G.who;
  const done = name => {
    if (mode === 'switch') { if (!name || name.toLowerCase() !== G.who.toLowerCase()) switchTo(name); }
    else { G.runs.forEach(r => { if (r.who === G.who && r.who !== name) { r.who = name; r.sent = false; } }); G.who = name; }
    G.asked = ASK; save(); close(); sync(); next?.();
  };
  $('cf').onsubmit = e => { e.preventDefault(); done($('who1').value.trim()); };
  if ($('skip')) $('skip').onclick = () => done('');
  if ($('no')) $('no').onclick = close;
}
function welcomeBack() {
  const t = tally(P), n = esc(G.who);
  open(JOSH(1), `<h2 id="dh">Welcome back${n ? ', ' + n : ''}</h2><p>In ${REP.gname(G.grade)}, <b>${t.ind} of 8</b> students are independent and you have handled <b>${t.sc} of 3</b> special scenarios.</p><div class="acts"><button class="btn" id="ok">Continue</button><button class="btn alt" id="over">Start over</button></div><p style="margin-top:14px"><button class="link" id="notme">${n ? `Not ${n}?` : 'Someone else?'} Switch player</button></p>`, true);
  $('ok').onclick = () => { close(); say('Your students are where you left them.'); };
  $('over').onclick = () => { close(); $('restart').click(); };
  $('notme').onclick = () => { close(); checkIn('switch', () => { save(); go('room'); }); };
}
function leftNote() {
  if (!started(P)) return;
  const t = tally(P), a = 8 - t.ind, b = 3 - t.sc, h = $('hallHint');
  h.innerHTML = `<span class="saved"><b>Your ${REP.gname(G.grade)} progress is saved.</b> ${[a && `${a} student${a === 1 ? '' : 's'}`, b && `${b} special scenario${b === 1 ? '' : 's'}`].filter(Boolean).join(' and ')} to go.</span>`;
}

// ---- Hallway ----
const mine = () => G.runs.filter(r => (r.who || '').toLowerCase() === G.who.toLowerCase());
function drawHall() {
  $('doors').innerHTML = window.GRADES.map((g, i) => { const p = G.lv[g.id], on = started(p), b = Math.max(0, ...mine().filter(r => r.g === g.id).map(r => REP.sum(r).score)), n = on ? tally(p).ind : 0; return `<button class="door" id="door-${g.id}" aria-label="${g.name}${on ? `, in progress, ${n} of 8 students independent` : b ? `, best score ${b} of 36` : ''}">${A.door(g, i, on ? `${n} of 8` : b ? `${b}/36` : '', on)}</button>`; }).join('');
  $('hallHint').textContent = 'Pick a classroom. Every grade has its own students and scenarios.';
  $('pl').textContent = G.who ? `${G.who} (switch)` : 'Switch player'; $('pl').hidden = G.asked !== ASK;
  $('pl').onclick = () => checkIn('switch', () => { save(); drawHall(); });
  window.GRADES.forEach(g => $('door-' + g.id).onclick = () => { G.grade = g.id; go('room'); });
}

// ---- Classroom ----
// The coach strip: what just happened, then the most useful next step
let hold = 0, cue = null;
const say = (t, keep) => { if (!keep && Date.now() < hold) return; hold = keep ? Date.now() + 5000 : 0; $('say').textContent = t; coach(); };
const ACT = ['Give a verbal prompt', 'Point or gesture', 'Show the picture'];
function coach() {
  if (!$('st0')) return;
  const p = pending(), n = nextLock(), idle = (x, i) => x.open && x.lvl < 3 && !busy[i];
  let t = '', el = null;
  const ready = P.st.findIndex((x, i) => idle(x, i) && x.ok >= ROUNDS), go1 = P.st.findIndex(idle);
  if (P.done) t = 'You finished this classroom. Look at your results, or try another grade.';
  else if (p) { t = 'Next: someone needs you. Click the red button.'; el = $('alert'); }
  else if (ready >= 0) { t = `Next: ${K.stations[ready].kid} is ready for less help. Click “Fade support.”`; el = $('fade' + ready); }
  else if (n > 0 && P.pts >= COST[n]) { t = `Next: you have enough points to open ${K.stations[n].name.toLowerCase()}.`; el = $('buy'); }
  else if (go1 >= 0) { t = `Next: click “${ACT[P.st[go1].lvl]}” to help ${K.stations[go1].kid}${n > 0 ? ` and earn points toward ${K.stations[n].name.toLowerCase()}` : ''}.`; el = $('do' + go1); }
  else if (Object.keys(busy).length) t = 'Now wait. Students need time to try before you prompt again.';
  else if (n > 0) t = 'Independent students keep earning points for you. The next station will be ready soon.';
  $('next').textContent = t;
  document.querySelectorAll('.hintme').forEach(e => { if (e !== el) e.classList.remove('hintme'); }); el?.classList.add('hintme');
}
// "Read the student": the player decides whether to wait or step in
function askCue(i, done) {
  const s = K.stations[i], used = Object.values(P.cues).map(c => c[0]), k = mix(window.CUES.map((c, n) => n).filter(n => !used.includes(n)))[0], c = window.CUES[k], t0 = Date.now();
  cue = i; busy[i].cue = true; $('cueT').textContent = c[1].replaceAll('{kid}', s.kid) + ' What do you do?';
  $('coach').hidden = true; $('cue').hidden = false; $('strip').classList.add('ask'); $('st' + i).classList.add('asking');
  const pick = v => { const ok = v === c[0]; P.cues[s.id] = [k, ok ? 1 : 0, Math.round((Date.now() - t0) / 1000)]; endCue(); done(ok); say(`${ok ? 'Good read, 5 bonus points.' : c[0] === 'wait' ? 'Waiting was the better call.' : 'This one needed you.'} ${c[2]} (Handbook ${c[3]})`, true); };
  $('cueW').onclick = () => pick('wait'); $('cueH').onclick = () => pick('help');
}
function endCue() { cue = null; $('coach').hidden = false; $('cue').hidden = true; $('strip').classList.remove('ask'); document.querySelectorAll('.asking').forEach(e => e.classList.remove('asking')); }
const pending = () => K.scenarios.find(s => !P.sc[s.id]?.done && P.st.filter(x => x.open).length >= s.after);
const nextLock = () => P.st.findIndex(x => !x.open);

function card(s, i) {
  const x = P.st[i], solo = x.lvl === 3, art = A.station(s, solo), nl = nextLock();
  const ready = x.open && !solo && x.ok >= ROUNDS;
  const act = !x.open ? (i === nl ? `<button class="fade" id="buy">Open for ${COST[i]} points</button>` : `<p class="lev">Opens after ${K.stations[i - 1].name}</p>`)
    : solo ? `<p class="lev">${s.kid} can do this alone</p>`
    : `<p class="lev">${LEVELS[x.lvl]}${ready ? '' : `, ${x.ok} of ${ROUNDS}`}</p>${ready ? `<button class="fade" id="fade${i}">Fade support</button>` : `<button class="do" id="do${i}">${ACT[x.lvl]}</button>`}`;
  return `<button class="play" id="play${i}" ${x.open && !solo ? '' : 'disabled'} aria-label="${x.open ? `Support ${s.kid} at ${s.name}` : `${s.name}, locked`}">${art.svg}<span class="wait"><i></i></span></button><div class="info"><h3>${s.name} <small>${s.kid}</small></h3><div class="lad" aria-hidden="true">${[1, 2, 3].map(n => `<i class="${x.lvl >= n ? 'f' : ''}"></i>`).join('')}</div>${act}</div>`;
}
function drawCard(i) {
  const s = K.stations[i], x = P.st[i], el = $('st' + i);
  el.className = 'st' + (x.open ? '' : ' lock') + (x.lvl === 3 ? ' solo' : '');
  el.style.setProperty('--c', A.station(s).bg);
  el.innerHTML = card(s, i);
  $('play' + i).onclick = () => support(i);
  if ($('do' + i)) $('do' + i).onclick = () => support(i);
  if ($('fade' + i)) $('fade' + i).onclick = () => fade(i);
  if (i === nextLock()) $('buy').onclick = () => buy(i);
}
function drawRoom() {
  $('gname').textContent = REP.gname(G.grade); $('frieze').innerHTML = A.frieze(G.grade, K.motto); $('frieze').style.cssText = `--wall:${K.wall};--trim:${K.trim}`;
  if (!$('st0')) $('stations').innerHTML = K.stations.map((s, i) => `<div id="st${i}"></div>`).join('');
  Object.values(busy).forEach(b => clearTimeout(b.t)); busy = {}; endCue();
  K.stations.forEach((s, i) => drawCard(i)); hud();
}
function hud() {
  $('pts').textContent = P.pts; $('ind').textContent = P.st.filter(x => x.lvl === 3).length;
  const p = pending(), a = $('alert'); a.hidden = !p && !P.done; if (P.done) { a.textContent = 'See your results'; a.onclick = () => results(mine().filter(r => r.g === G.grade).pop()); } if (p) { a.textContent = p.alert; a.onclick = () => runScenario(p); }
  coach();
  const b = $('buy'), n = nextLock(); if (b && n > 0) b.style.opacity = P.pts >= COST[n] ? 1 : .55;
  if (!P.done && P.st.every(x => x.lvl === 3) && K.scenarios.every(s => P.sc[s.id]?.done)) { P.done = true; const r = makeRun(G.grade, P); G.runs.push(r); save(); sync(); setTimeout(() => results(r), 900); }
}
function earn(i, n) { if (G.screen !== 'room') return; P.pts += n; const e = document.createElement('span'); e.className = 'plus'; e.textContent = '+' + n; $('st' + i).append(e); setTimeout(() => e.remove(), 1000); hud(); save(); }

// Red warning over the student when someone prompts again too soon
const RUSH = ['Be patient!', 'You’re rushing!', 'Slow down!', 'Give it time!'];
let rushN = 0;
function rushing(i) {
  const el = $('st' + i), old = el.querySelector('.rush'); old?.remove();
  const r = document.createElement('span'); r.className = 'rush'; r.innerHTML = `<b>${RUSH[rushN++ % RUSH.length]}</b><small>Half points this time</small>`;
  el.querySelector('.play').append(r); el.classList.add('rushed');
}
function support(i) {
  const s = K.stations[i], x = P.st[i];
  if (busy[i]?.cue) return $('cueW').focus();
  if (busy[i]) { rushing(i); if (!busy[i].rushed) { busy[i].rushed = true; P.rush++; say(`Give ${s.kid} wait time. ${s.kid} was about to try.`); } return; }
  const el = $('st' + i), ms = WAIT(i), bar = el.querySelector('.wait i');
  el.classList.add('busy'); if ($('do' + i)) $('do' + i).textContent = 'Waiting…';
  const ask1 = x.lvl > 0 && !P.cues[s.id] && cue === null;
  const run = (from, to, t) => { bar.style.transition = 'none'; bar.style.width = from; bar.offsetWidth; bar.style.transition = `width ${t}ms linear`; bar.style.width = to; };
  const finish = (bonus = 0, quiet) => {
    const rushed = busy[i].rushed, over = x.ok >= ROUNDS + 1; delete busy[i];
    if (!rushed) x.ok++;
    el.classList.remove('busy'); drawCard(i);
    earn(i, (rushed || over ? Math.ceil(EARN(i) / 2) : EARN(i)) + bonus);
    if (!quiet) say(rushed ? `${s.kid} got there, but two prompts came close together. Try waiting this time.` : over ? `${s.kid} doesn’t need this much help any more.` : x.ok >= ROUNDS ? `${s.kid} did it again, with the same small amount of help.` : `${s.kid} did it. You gave time to think, and it worked.`);
  };
  if (ask1) { run('0', '55%', ms * .55); busy[i] = { t: setTimeout(() => { if (cue !== null) { run('55%', '100%', ms * .45); busy[i].t = setTimeout(() => finish(), ms * .45); } else askCue(i, ok => finish(ok ? 5 : 0, true)); }, ms * .55) }; }
  else { run('0', '100%', ms); busy[i] = { t: setTimeout(() => finish(), ms) }; }
  say(`You are helping ${s.kid}. ${s.say[x.lvl]}`);
}
function fade(i) {
  if (busy[i]) return say(`${K.stations[i].kid} is still trying. Wait, then fade.`);
  const x = P.st[i], s = K.stations[i]; x.lvl++; x.ok = 0; P.last = Date.now(); if (x.lvl === 3) sync(); drawCard(i); hud(); save();
  say(x.lvl === 3 ? `${s.kid} is independent at ${s.name.toLowerCase()}. That is the goal.` : `You faded to ${LEVELS[x.lvl].toLowerCase()}. ${s.kid} is doing more alone.`);
}
// Independent students keep going without you
setInterval(() => { if (G.screen !== 'room' || dlg.open || document.hidden || P.done) return; const solo = P.st.map((x, i) => x.lvl === 3 ? i : -1).filter(i => i >= 0); if (solo.length) earn(solo[Math.floor(Math.random() * solo.length)], 3); }, 4000);

const mix = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
function buy(i) {
  const s = K.stations[i];
  if (P.pts < COST[i]) return say(`${s.name} needs ${COST[i]} points. You have ${P.pts}.`);
  ask(i);
}
function ask(i) {
  const s = K.stations[i], c = s.check, t0 = Date.now();
  open(A.portrait(s.kid), `<h2 id="dh">Before you open ${s.name.toLowerCase()}</h2><p class="q">${c.q}</p><div class="opts">${mix(c.o.map((t, n) => [t, n])).map(([t, n]) => `<button class="opt" data-n="${n}">${t}</button>`).join('')}</div><div id="fb" role="status"></div>`);
  $('txt').querySelectorAll('.opt').forEach(b => b.onclick = () => {
    const ok = +b.dataset.n === c.a; b.classList.add('pick');
    $('txt').querySelectorAll('.opt').forEach(o => { o.disabled = true; if (o !== b) o.classList.add('dim'); });
    const k = P.ck[s.id] ||= { n: 0, first: null, t: 0 }; k.n++; k.t = Math.round((k.t || 0) + (Date.now() - t0) / 1000); if (k.n === 1) k.first = +b.dataset.n;
    if (ok) { P.pts -= COST[i]; P.st[i].open = true; P.last = Date.now(); }
    save(); dlgOpen = 'lock';
    $('fb').innerHTML = `<div class="fb"><b>${ok ? 'That’s it' : 'Not quite'}</b><p>${ok ? c.fb : `Have another look at the handbook idea behind this one: ${esc(title(c.ref))} (${c.ref}).`}</p></div><div class="acts"><button class="btn" id="ok">${ok ? `Open ${s.name.toLowerCase()}` : 'Try again'}</button></div>`;
    const go2 = $('ok');
    if (ok) go2.onclick = () => { close(); drawCard(i); if (K.stations[i + 1]) drawCard(i + 1); hud(); say(`${s.name} is open. ${s.kid} is ready for you.`); const p = pending(); if (p) setTimeout(() => say(`${p.alert}. Click the red button to respond.`), 1500); };
    else { let t = RETRY; go2.disabled = true; const tick = () => { go2.textContent = t ? `Try again in ${t}` : 'Try again'; if (!t--) { go2.disabled = false; clearInterval(iv); } }; const iv = setInterval(tick, 1000); tick(); go2.onclick = () => ask(i);
      const card = section(c.ref); if (card) $('fb').querySelector('.fb').insertAdjacentHTML('beforeend', blocks(card.b)); }
    go2.focus();
  });
}

// ---- Special scenarios ----
function runScenario(sc) {
  const face = sc.who === 'principal' ? A.principal() : A.portrait(sc.kid, sc.mood);
  const calm = sc.who === 'principal' ? face : A.portrait(sc.kid);
  const ans = [];
  open(face, `<h2 id="dh">${sc.title}</h2><p>${sc.intro}</p><button class="btn" id="ok">Respond</button>`, true);
  const step = n => {
    const q = sc.qs[n], t0 = Date.now();
    open(n === sc.qs.length - 1 ? calm : face, `<h2 id="dh">${sc.title}</h2><p class="note">Decision ${n + 1} of ${sc.qs.length}: ${q.tag.toLowerCase()}</p><p class="q">${q.q}</p><div class="opts">${mix(q.o.map((o, k) => [o, k])).map(([o, k]) => `<button class="opt" data-k="${k}">${o.t}</button>`).join('')}</div><div id="fb" role="status"></div>`, true);
    $('txt').querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const o = q.o[b.dataset.k]; ans[n] = [o.s, +b.dataset.k, Math.round((Date.now() - t0) / 1000), 0]; const t1 = Date.now(); b.classList.add('pick');
      $('txt').querySelectorAll('.opt').forEach(x => { x.disabled = true; if (x !== b) x.classList.add('dim'); });
      $('fb').innerHTML = `<div class="fb"><b>${['', 'Off track', 'Partly there', 'Close', 'Best practice'][o.s]} ${A.stars(o.s)}</b><p>${o.f}</p></div><div class="acts"><button class="btn" id="ok">${n + 1 < sc.qs.length ? 'What happens next' : 'Back to class'}</button></div>`;
      $('ok').onclick = () => { ans[n][3] = Math.round((Date.now() - t1) / 1000); if (n + 1 < sc.qs.length) return step(n + 1); const t = ans.reduce((a, c) => a + c[0], 0); P.sc[sc.id] = { done: true, a: ans }; P.pts += t * 2; save(); close(); hud(); say(`You earned ${t * 2} points for how you handled that.`); };
      $('ok').focus();
    });
  };
  $('ok').onclick = () => step(0);
}

function results(run) {
  if (!run) return;
  const s = REP.sum(run), rows = REP.decisions(run);
  open(JOSH(1), `<h2 id="dh">Everyone is doing it on their own</h2><p>You scored <b>${s.score} of ${s.max}</b> on the special scenarios, and got <b>${s.first} of ${s.checks}</b> handbook checks right the first time.${s.cues ? ` You read <b>${s.cuesOk} of ${s.cues}</b> student cues correctly.` : ''}${run.rush != null ? ` You rushed <b>${run.rush}</b> prompt${run.rush === 1 ? '' : 's'}.` : ''}</p><div class="rl">${rows.map(r => `<div class="res"><span>${r.q.tag}</span>${A.stars(r.score)}<button class="link" data-ref="${r.q.ref}">Read ${r.q.ref}</button></div>`).join('')}</div><p class="note" id="rec"></p><div class="acts"><button class="btn" id="rpdf">PDF report</button><button class="btn" id="rcsv">CSV data</button><button class="btn alt" id="ok">Hallway</button><button class="btn alt" id="again">Play again</button></div><p class="note" id="fmsg" role="status"></p>`);
  recNote(run);
  $('rpdf').onclick = () => file(`${nm(run)}.pdf`, () => REP.runPDF(run), $('fmsg'));
  $('rcsv').onclick = () => file(`${nm(run)}.csv`, () => REP.detailCSV([run]), $('fmsg'));
  $('ok').onclick = () => { close(); go('hall'); };
  $('again').onclick = restart;
}
const recNote = run => { if ($('rec')) { $('rec').dataset.run = run.id; $('rec').textContent = run.sent ? 'Recorded. The people who run this training can see it.' : cloud ? 'Saved in this browser. It will be sent when you’re connected.' : 'Saved in this browser. Download a copy if someone else needs to see it.'; } };
const nm = r => `Para Elementary ${REP.gname(r.g)} ${(r.who || 'Unnamed').replace(/[^\p{L}\p{N} ._-]/gu, '')} ${REP.stamp(r.t1).slice(0, 10)}`;
function restart() { G.gone = [...G.gone, P.id].slice(-50); G.lv[G.grade] = freshLevel(); G.welcomed = G.roomIntro = true; close(); go('room'); }
$('how').onclick = roomIntro;
$('restart').onclick = () => {
  open(JOSH(2), `<h2 id="dh">Start ${REP.gname(G.grade)} over?</h2><p>This clears your points, stations and answers in this room. Finished results stay on the Results page.</p><div class="acts"><button class="btn" id="ok">Start over</button><button class="btn alt" id="no">Keep playing</button></div>`);
  $('ok').onclick = restart; $('no').onclick = close;
};
// Active time counts only while the room is open and someone is using it
let last = Date.now(); ['pointerdown', 'pointermove', 'keydown'].forEach(e => addEventListener(e, () => { last = Date.now(); }, { passive: true }));
setInterval(() => { if (G.screen === 'room' && P && !P.done && !document.hidden && Date.now() - last < 120000) { P.act++; if (P.act % 15 === 0) save(); } }, 1000);

// ---- Recording ----
let db = null, me = null, boss = false, team = null, syncing = null;

// Classrooms that were started but not finished, for everyone who plays in this browser
const players = () => [{ who: G.who, lv: G.lv }, ...Object.values(G.saves)];
const doneIds = () => players().flatMap(s => Object.values(s.lv)).filter(p => p.done && p.id).map(p => p.id);
const openList = (all = players()) => all.flatMap(s => Object.entries(s.lv).filter(([, p]) => started(p) && p.id).map(([g, p]) => { const t = tally(p); return { id: p.id, g, who: s.who, school: p.school ?? G.school, ind: t.ind, sc: t.sc, open: p.st.filter(x => x.open).length, act: Math.round(p.act / 60), t1: p.last || p.t0 || 0, rush: p.rush || 0 }; }));
function sync() { if (cloud && !db) connect(); return syncing = (syncing || Promise.resolve()).then(async () => {
  if (!db || !me || G.asked !== ASK) return;
  const todo = G.runs.filter(r => !r.sent), open = openList(), sig = JSON.stringify(open); if (!todo.length && sig === G.openSig) return;
  const ref = db.doc('runs/' + me), snap = await ref.get(), old = snap.exists ? snap.data().plays || [] : [], ids = new Set(todo.map(r => r.id));
  const here = new Set([...open.map(o => o.id), ...G.gone, ...doneIds()]), others = (snap.exists && snap.data().open || []).filter(o => !here.has(o.id));
  const clean = todo.map(({ sent, ...r }) => r);
  const plays = [...old.filter(r => !ids.has(r.id)), ...clean].slice(-100), opens = [...others, ...open].slice(-60), lastRun = plays.filter(r => LV[r.g]).sort((a, b) => b.t1 - a.t1)[0], ls = lastRun && REP.sum(lastRun);
  const info = { school: G.school, names: [...new Set([...plays, ...opens].map(r => r.who || 'Unnamed'))].slice(0, 40), finished: plays.length, in_progress: opens.length, last_level: lastRun ? REP.gname(lastRun.g) : '', last_score: ls ? `${ls.score} of ${ls.max}` : '' };
  const body = { plays, open: opens };
  await (cloud ? ref.set(body, info) : ref.set(body)); G.openSig = sig;
  todo.forEach(r => { r.sent = true; }); save();
  const n = $('rec'), r = n && G.runs.find(x => x.id === n.dataset.run); if (r) recNote(r);
  if (G.screen === 'results') drawResults();
}).catch(e => console.warn('Results not recorded yet', e)); }
let connecting = false;
addEventListener('online', () => connect());
async function connect() {
  if (cloud) {
    if (db || connecting) return; connecting = true;
    try { const c = await cloud.start(); db = c.db; me = c.me; boss = c.boss; } catch (e) { console.warn('Database not reachable yet', e); } finally { connecting = false; }
    if (db) { await sync(); if (G.screen === 'results') drawResults(); }
    return;
  }
  if (self) return;
  const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]).catch(() => []);
  if (!d || !u) return; db = d; me = await u.id(); boss = await u.canEdit(); await sync(); if (G.screen === 'results') drawResults();
}
async function file(name, make, msg) {
  const tell = t => { if (msg) msg.textContent = t; };
  tell('Preparing your file…');
  let data; try { data = await make(); } catch { return tell('The file couldn’t be made. Check your connection and try again.'); }
  if (saveCap) { try { await saveCap.save({ filename: name, data }); return tell('Saved.'); } catch (e) { return tell(e?.code === 'declined' ? 'Not saved.' : 'This app couldn’t save the file. Try opening the page in a web browser.'); } }
  if (self) { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: 'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return tell('Saved.'); }
  if (typeof data === 'string') { try { await navigator.clipboard.writeText(data); return tell('Downloads aren’t available here, so the data was copied. Paste it into a spreadsheet.'); } catch {} }
  tell('Downloads aren’t available in this view.');
}

// ---- Results page ----
let filter = 'all', teamOpen = [], school = 'all', anon = false;
async function drawResults() {
  const box = $('rsBody');
  if (boss && db) { try { const s = await db.collection('runs').get(); team = s.docs.flatMap(d => d.data().plays || []); teamOpen = s.docs.flatMap(d => d.data().open || []); } catch { team = null; } } else team = null;
  if (!team) school = 'all';
  const own = team ? G.runs : mine(), seen = new Set((team || []).map(r => r.id));
  const all = (team ? [...team, ...own.filter(r => !seen.has(r.id))] : own).filter(r => LV[r.g] && r.sc && r.ck).sort((a, b) => b.t1 - a.t1);
  const shown = openList(team ? undefined : [{ who: G.who, lv: G.lv }]), have = new Set([...shown.map(o => o.id), ...G.gone, ...doneIds()]);
  const allOpen = (team ? [...shown, ...teamOpen.filter(o => !have.has(o.id))] : shown).filter(o => LV[o.g]).sort((a, b) => b.t1 - a.t1);
  const schools = [...new Set([...all, ...allOpen].map(r => codeOf(r.school)))].sort();
  if (school !== 'all' && !schools.includes(school)) school = 'all';
  const fits = r => (filter === 'all' || r.g === filter) && (school === 'all' || codeOf(r.school) === school);
  const runs = all.filter(fits), opn = allOpen.filter(fits), any = runs.length || opn.length, last = o => LV[o.g].stations[o.open - 1]?.name || '';
  const sk = REP.skills(runs), low = sk[0], sc = r => team ? `<td>${esc(sname(codeOf(r.school)))}</td>` : '', sh = team ? '<th>School</th>' : '';
  const headline = !all.length && !allOpen.length ? 'No results yet' : !low ? 'No finished classrooms yet' : low.avg >= 3.5 ? 'Strong across every skill' : `${low.tag} needs the most practice`;
  box.innerHTML = `<div><h2>${headline}</h2><p>${team ? 'Everyone’s results.' : 'Your results in this browser.'}${G.school && !team ? ` Playing with ${esc(sname(G.school))}.` : ''}</p>
<div class="row">${team ? `<select class="sel" id="rs" aria-label="School"><option value="all">All schools</option>${schools.map(c => `<option value="${esc(c)}">${esc(sname(c))}</option>`).join('')}</select>` : ''}<select class="sel" id="rf" aria-label="Grade"><option value="all">All grades</option>${window.GRADES.map(g => `<option value="${g.id}">${g.name}</option>`).join('')}</select>
${any ? '<button class="btn" id="xls">Excel workbook</button>' : ''}${runs.length ? '<button class="btn" id="xpdf">Leadership report (PDF)</button><button class="btn alt" id="xsum">Summary (CSV)</button><button class="btn alt" id="xdet">Every answer (CSV)</button>' : ''}</div>
${team && any ? `<label class="anon"><input type="checkbox" id="xanon" ${anon ? 'checked' : ''}> Leave names out of downloads</label>` : ''}<p class="note" id="xmsg" role="status"></p></div>
${!all.length ? '<div class="panel"><p>Finish any classroom and the scores, answers and times will appear here, ready to download.</p><button class="btn" data-go="hall">Choose a classroom</button></div>' : ''}
${runs.length ? `<div class="panel"><h3>Average score by skill, out of 4</h3>${sk.map(k => `<div class="sk ${k.avg < 3 ? 'low' : ''}"><span>${k.tag}</span><span><i style="width:${k.avg * 25}%"></i></span><b>${k.avg.toFixed(1)} <small class="note">(${k.n})</small></b></div>`).join('')}<p class="note">Red is under 3. The number in brackets is how many answers are in the average.</p></div>
<div class="panel"><h3>Completed levels</h3><div class="scroll"><table class="tb"><thead><tr><th>Finished</th><th>Name or ID</th>${sh}<th>Grade</th><th>Scenarios</th><th>Checks</th><th>Cues</th><th>Rushed</th><th>Minutes</th><th></th></tr></thead><tbody>${runs.map((r, i) => { const s = REP.sum(r); return `<tr><td>${REP.stamp(r.t1)}</td><td>${esc(r.who || 'Unnamed')}</td>${sc(r)}<td>${REP.gname(r.g)}</td><td>${s.score} of ${s.max}</td><td>${s.first} of ${s.checks}</td><td>${s.cues ? `${s.cuesOk} of ${s.cues}` : ''}</td><td>${esc(r.rush ?? '')}</td><td>${s.min ?? ''}</td><td><button class="link" data-one="${i}">PDF</button></td></tr>`; }).join('')}</tbody></table></div></div>` : ''}
${opn.length ? `<div class="panel"><h3>In progress</h3><p class="note">Started but not finished. These aren’t in the skill averages.</p><div class="scroll"><table class="tb"><thead><tr><th>Last played</th><th>Name or ID</th>${sh}<th>Grade</th><th>Independent</th><th>Scenarios</th><th>Newest station</th><th>Minutes</th></tr></thead><tbody>${opn.map(o => `<tr><td>${REP.stamp(o.t1)}</td><td>${esc(o.who || 'Unnamed')}</td>${sc(o)}<td>${REP.gname(o.g)}</td><td>${+o.ind} of 8</td><td>${+o.sc} of 3</td><td>${last(o)}</td><td>${+o.act}</td></tr>`).join('')}</tbody></table></div><div class="acts"><button class="btn alt" id="xopen">In progress (CSV)</button></div></div>` : ''}
${team && self ? '<div class="panel"><h3>Make a school link</h3><p>Everyone who plays through a school’s link is tagged with that school. Use one link per school, and keep the name the same every time.</p><form id="mkf" class="row"><input class="in mk" id="mkn" maxlength="60" placeholder="School name, such as Lincoln Elementary" aria-label="School name"><button class="btn">Make link</button></form><div id="mko"></div></div>' : ''}
<div class="row"><span>Playing as <b>${esc(G.who || 'Unnamed')}</b></span><button class="btn alt" id="rename">Fix my name</button><button class="btn alt" id="swap">Switch player</button>${cloud && db ? `<button class="btn alt" id="lead">${boss ? 'Leader sign-out' : 'Leader sign-in'}</button>` : ''}<span class="note" id="lmsg" role="status"></span></div>`;
  $('rf').value = filter; $('rf').onchange = e => { filter = e.target.value; drawResults(); };
  if ($('rs')) { $('rs').value = school; $('rs').onchange = e => { school = e.target.value; drawResults(); }; }
  if ($('xanon')) $('xanon').onchange = e => { anon = e.target.checked; };
  const m = $('xmsg'), day = REP.stamp(Date.now()).slice(0, 10), place = school === 'all' ? '' : ' ' + sname(school);
  const scope = `${school === 'all' ? (team && schools.length > 1 ? 'all schools, ' : '') : sname(school) + ', '}${filter === 'all' ? 'all grades' : REP.gname(filter)}`;
  // The same person gets the same number in every sheet of a download
  const people = {}, tag = r => people[`${codeOf(r.school)}|${(r.who || '').toLowerCase()}`] ||= `Person ${Object.keys(people).length + 1}`;
  const prep = list => list.map((r, i) => ({ ...r, school: sname(codeOf(r.school)), ...(anon && team ? { who: tag(r), id: `level-${i + 1}` } : {}) }));
  const on = (id, name, make) => { if ($(id)) $(id).onclick = () => file(`Para Elementary${place} ${name}`, () => make(prep(runs), prep(opn)), m); };
  on('xls', `results ${day}.xlsx`, (r, o) => REP.workbook(r, o, scope));
  on('xpdf', `results ${day}.pdf`, (r, o) => REP.teamPDF(r, scope, o));
  on('xsum', `summary ${day}.csv`, r => REP.summaryCSV(r));
  on('xdet', `answers ${day}.csv`, r => REP.detailCSV(r));
  on('xopen', `in progress ${day}.csv`, (r, o) => REP.openCSV(o));
  box.querySelectorAll('[data-one]').forEach(b => b.onclick = () => { const r = prep(runs)[b.dataset.one]; file(`${nm(r)}.pdf`, () => REP.runPDF(r), m); });
  if ($('mkf')) $('mkf').onsubmit = e => {
    e.preventDefault(); const c = codeOf($('mkn').value), out = $('mko'); if (!c) { out.innerHTML = '<p class="note">Type a school name first.</p>'; return; }
    const link = `${location.origin}${location.pathname}?school=${c}`;
    out.innerHTML = `<p>Players will see <b>${esc(sname(c))}</b>.${schools.includes(c) ? ' This school already has results, so new ones will join them.' : ''}</p><div class="row"><input class="in mk" id="mkl" readonly value="${esc(link)}" aria-label="School link"><button class="btn" id="mkc">Copy link</button><span class="note" id="mkm" role="status"></span></div>`;
    $('mkc').onclick = async () => { $('mkl').select(); try { await navigator.clipboard.writeText(link); $('mkm').textContent = 'Copied.'; } catch { $('mkm').textContent = 'Press Ctrl+C to copy.'; } };
  };
  $('rename').onclick = () => checkIn('fix', drawResults); $('swap').onclick = () => checkIn('switch', drawResults);
  if ($('lead')) $('lead').onclick = async () => {
    if (boss) { await cloud.signOut(); boss = false; return drawResults(); }
    $('lmsg').textContent = 'Opening Google sign-in…'; const why = await cloud.signIn();
    if (why) return void ($('lmsg').textContent = why); boss = true; drawResults();
  };
}

// ---- Conference room ----
const allSecs = HB.flatMap(c => c.s.map(s => ({ ...s, c })));
const section = id => allSecs.find(s => s.id === id && s.t);
const title = id => section(id)?.t || '';
function blocks(b) { let h = '', inl = 0; for (const [k, t] of b) { if (k === 'p') { if (inl) h += '</ul>'; inl = 0; h += `<p>${esc(t)}</p>`; } else { if (!inl) h += '<ul>'; inl = 1; h += `<li class="${k === 'lii' ? 'in' : ''}">${esc(t)}</li>`; } } return h + (inl ? '</ul>' : ''); }
const cardHTML = c => c.blocks.map(([k, v]) => k === 'p' ? `<p>${v}</p>` : k === 'h' ? `<h3>${v}</h3>` : k === 'dl' ? `<dl>${v.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>` : `<${k === 'steps' ? 'ol' : 'ul'}>${v.map(x => `<li>${x}</li>`).join('')}</${k === 'steps' ? 'ol' : 'ul'}>`).join('');

function drawLib() {
  $('shelf').innerHTML = [{ id: 'handbook', title: 'Paraeducator handbook', sub: '2025–2026, all 18 sections', color: '#16365f' }, ...LIB].map(b => `<button class="bind" id="b-${b.id}" style="--c:${b.color}" aria-current="${b.id === cur}"><span><b>${b.title}</b>${b.sub}</span></button>`).join('');
  $('shelf').querySelectorAll('.bind').forEach(b => b.onclick = () => { cur = b.id.slice(2); sec = null; drawLib(); if (innerWidth <= 760) $('sheet').scrollIntoView(); });
  cur === 'handbook' ? drawBook() : drawCardSheet(LIB.find(c => c.id === cur));
}
function saveBtn(label) { return `<button class="btn" id="dl" ${saveCap || self ? '' : 'hidden'}>${label}</button>`; }
function drawCardSheet(c) {
  $('sheet').innerHTML = `<h2>${c.title}</h2>${cardHTML(c)}<div class="acts">${saveBtn('Download this card')}${c.refs.filter(section).map(r => `<button class="btn alt" data-ref="${r}">Handbook ${/\d/.test(r) ? r : 'appendix ' + r}</button>`).join('')}</div>`;
  $('dl').onclick = () => put(`${c.title.replace(/[^\w -]/g, '')}.html`, new Blob([`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>${c.title}</title><style>body{font:16px/1.5 Verdana,sans-serif;max-width:640px;margin:40px auto;padding:0 20px;color:#1d2a3d}h1,h3{color:#16365f}dt{font-weight:bold;margin-top:10px}dd{margin:0}li{margin:5px 0}</style><h1>${c.title}</h1>${cardHTML(c)}<p><small>Para Elementary quick card. Follow your school’s procedures and each student’s plan.</small></p></html>`], { type: 'text/html' }));
}
function drawBook() {
  $('sheet').innerHTML = `<h2>Special Education Paraeducator Handbook</h2><p class="note">Farrell B. Howell ECE-8, school year 2025–2026</p><div class="find"><input id="hbq" type="search" placeholder="Search, such as fading or recess" aria-label="Search the handbook"></div><select class="sel" id="hbs" aria-label="Choose a section">${HB.map((c, i) => `<option value="${i}">${c.n === 'A' ? '18' : c.n}. ${esc(c.t)}</option>`).join('')}</select><div id="hbb"></div><div class="acts">${saveBtn('Download the full PDF')}</div>`;
  const show = (i, id) => { $('hbs').value = i; $('hbb').innerHTML = HB[i].s.map(s => `${s.t ? `<h3 id="sec-${s.id}">${/\d/.test(s.id) ? s.id : 'Appendix ' + s.id + ':'} ${esc(s.t)}</h3>` : ''}${blocks(s.b)}`).join(''); if (id) $('sec-' + id)?.scrollIntoView({ block: 'start' }); };
  $('hbs').onchange = e => { $('hbq').value = ''; show(+e.target.value); };
  $('hbq').oninput = e => {
    const q = e.target.value.trim().toLowerCase(); if (q.length < 3) return show(+$('hbs').value);
    const hits = allSecs.filter(s => s.t && (s.t + ' ' + s.b.map(b => b[1]).join(' ')).toLowerCase().includes(q));
    $('hbb').innerHTML = `<p class="note">${hits.length} ${hits.length === 1 ? 'section mentions' : 'sections mention'} “${esc(q)}”</p>` + hits.map(s => { const l = s.b.map(b => b[1]).find(t => t.toLowerCase().includes(q)) || '', p = l.toLowerCase().indexOf(q); const a = Math.max(0, p - 50); return `<button class="hit" data-ref="${s.id}"><b>${s.id} ${esc(s.t)}</b><small>${p < 0 ? '' : (a ? '…' : '') + esc(l.slice(a, p)) + '<mark>' + esc(l.slice(p, p + q.length)) + '</mark>' + esc(l.slice(p + q.length, p + q.length + 70))}</small></button>`; }).join('');
  };
  $('dl').onclick = async () => { try { const r = await fetch('Paraeducator-Handbook.pdf'); if (!r.ok) throw 0; put('Paraeducator Handbook.pdf', await r.blob()); } catch { $('dl').textContent = 'The PDF isn’t available here'; } };
  const i = sec ? HB.findIndex(c => c.s.some(s => s.id === sec && s.t)) : 0; show(Math.max(0, i), sec);
}
function openRef(id) { cur = 'handbook'; sec = id; go('library'); }
const put = (name, data) => file(name, () => data);
window.claude?.use?.('downloads').then(d => { saveCap = d; if (d && $('dl')) $('dl').hidden = false; }).catch(() => {});

// ---- Never leave anyone guessing that there is more to see ----
function cues() {
  const d = $('doors'), over = d.scrollWidth - d.clientWidth;
  $('goL').hidden = over < 8 || d.scrollLeft < 8; $('goR').hidden = over < 8 || d.scrollLeft > over - 8;
  const box = { room: '.floor', library: '.lib', results: '.rs' }[G.screen], el = box && document.querySelector(`#${G.screen} ${box}`);
  $('more').hidden = !el || dlg.open || el.scrollTop > 40 || el.scrollHeight - el.clientHeight - el.scrollTop < 40;
}
$('goL').onclick = () => $('doors').scrollBy({ left: -$('doors').clientWidth * .7, behavior: 'smooth' });
$('goR').onclick = () => $('doors').scrollBy({ left: $('doors').clientWidth * .7, behavior: 'smooth' });
$('more').onclick = () => { const el = document.querySelector('.screen.on .floor, .screen.on .lib, .screen.on .rs'); el?.scrollBy({ top: el.clientHeight * .75, behavior: 'smooth' }); };
document.addEventListener('scroll', cues, true); addEventListener('resize', cues); setInterval(cues, 400);

// ---- Start ----
let stored = null; try { stored = JSON.parse(localStorage.getItem(KEY)); } catch {}
window.claude?.hot?.snapshot?.(() => G);
load(stored);
if (self) { const c = codeOf(new URLSearchParams(location.search).get('school')); if (c && c !== G.school) { G.school = c; G.asked = false; } }
level(LV[G.grade] ? G.grade : 'k'); go('title'); connect();   // always open on the landing page; progress is kept
})();
