/* Menajer — maç günü: rakip raporu, basın toplantısı, takım konuşmaları, canlı 2D maç, değişiklik, maç içi taktik, devre arası, uzatma, penaltılar, maç sonu */
(function () {
'use strict';
const Game = window.Game, E = window.Engine, DB = window.DB, UI = window.UI;
const { esc, crest, face, posB, ovr, bar, form, money, ic } = UI;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const app = () => document.getElementById('app');
const SPEEDS = [[2.4, 'Yavaş'], [5, 'Normal'], [14, 'Hızlı'], [90, 'Turbo']];
const spdGet = () => { try { const r = localStorage.getItem('menajer_speed'); const v = r == null ? 1 : +r; return v >= 0 && v <= 3 ? v : 1; } catch (e) { return 1; } };

UI.openMatch = function (fx) {
  const S = Game.S;
  const side = fx.h === S.club ? 0 : 1;
  UI.match = { view: (() => { try { return localStorage.getItem('menajer_view') || '3d'; } catch (e) { return '3d'; } })(), fx, side, phase: 'pre', m: null, speed: spdGet(), playing: false, tab: 'comm', preTab: 'opp', shown: 0, pressDone: {}, talks: {} };
  window.scrollTo(0, 0);
  drawPre();
};
const M = () => UI.match;
function oppId() { const x = M(); return x.side === 0 ? x.fx.a : x.fx.h; }

// ---------------- maç öncesi ----------------
function drawPre() {
  const S = Game.S, x = M(), fx = x.fx; const rep = Game.scoutReport(oppId());
  const xi = Game.myXI(); const bench = Game.myBench();
  const missing = xi.filter(p => !p).length;
  const press = S.pendingPress && S.pendingPress.fx && S.pendingPress.fx.d === fx.d ? S.pendingPress : null;
  const tabsL = [['opp', 'Rakip raporu'], ['xi', 'Kadron'], ...(press ? [['press', 'Basın toplantısı']] : [])];
  let body = '';
  if (x.preTab === 'opp') {
    const oc = Game.C(oppId());
    body = `<div class="grid2"><div class="card"><div class="row" style="margin-bottom:8px">${crest(oc.id, 36)}<div class="grow"><h3>${esc(oc.name)}</h3><div class="mu sm">Teknik direktör: ${esc(rep.coach)}</div></div></div>
      <div class="row wrap" style="gap:6px;margin-bottom:8px"><span class="pill gold">${rep.style.n}</span><span class="pill">Muhtemel diziliş ${rep.form}</span>${form(rep.res)}</div>
      <p class="tx2 sm" style="margin:0 0 8px">${esc(rep.style.d)}</p><p class="sm" style="margin:0;padding:10px 12px;border-radius:10px;background:var(--s2)"><b>Yardımcı antrenör:</b> ${esc(rep.tip)}</p>
      ${rep.inj.length ? `<p class="mu xs" style="margin-bottom:0">Eksikleri: ${esc(rep.inj.join(', '))}</p>` : ''}</div>
      <div class="card"><h3 style="margin-bottom:8px">Dikkat edilmesi gerekenler</h3>${rep.key.map(p => `<div class="row" style="padding:6px 0">${face(p, 34)}<span class="grow"><b class="sm">${esc(p.name)}</b><div class="mu xs">${UI.POS_LONG[p.pos]} · ${Game.age(p)} yaş</div></span>${ovr(p)}</div>`).join('')}
      <h3 style="margin:14px 0 4px">Yardımcının notları</h3>${Game.asstAdvice().slice(0, 3).map(a => `<div class="adv"><i class="mood" style="margin-top:6px;background:${a.k === 'warn' ? 'var(--warn)' : a.k === 'good' ? 'var(--win)' : 'var(--info)'}"></i><span class="tx2">${esc(a.t)}</span></div>`).join('')}
      <div class="mu xs" style="margin-top:8px">Bizim taktik: ${S.tactic.formation} · ${['Çok defansif', 'Defansif', 'Dengeli', 'Hücum', 'Çok hücum'][S.tactic.mentality]} · Uyum %${Math.round(Game.familiarity().overall * 100)}</div></div></div>`;
  } else if (x.preTab === 'xi') {
    const slots = E.FORMATIONS[S.tactic.formation];
    body = `${missing ? `<div class="card" style="border-color:var(--loss)">İlk 11'de ${missing} eksik mevki var.</div>` : ''}<div class="grid2"><div class="card flat list">${xi.map((p, i) => p ? `<div class="li"><span class="posb pos-${UI.posGrp(E.SLOT_POS[slots[i]])}">${UI.POS_TR[E.SLOT_POS[slots[i]]]}</span>${face(p, 32)}<span class="grow ell">${esc(p.name)}</span><span class="num xs" style="color:${UI.condCol(p.cond)}">%${Math.round(p.cond)}</span><i class="mood" style="background:${UI.moodCol(p.morale)}"></i>${ovr(p)}</div>` : '').join('')}</div>
      <div><div class="card flat list">${bench.map(p => `<div class="li">${posB(p.pos)}<span class="grow ell sm">${esc(p.name)}</span><span class="num xs" style="color:${UI.condCol(p.cond)}">%${Math.round(p.cond)}</span>${ovr(p)}</div>`).join('')}</div>
      <button class="btn wide" style="margin-top:10px" data-m="edit">${ic('tactic')} Taktik ve kadroyu düzenle</button></div></div>`;
  } else {
    body = `<div class="card pr-launch"><div class="row" style="gap:16px;align-items:flex-start"><span class="pr-mic big">${ic('chat')}</span><div class="grow"><h3 style="margin:0 0 4px">${press.derby ? 'Derbi öncesi basın toplantısı' : 'Maç öncesi basın toplantısı'}</h3><p class="mu sm" style="margin:0 0 10px">${press.qs.length} gazeteci soru sormak için bekliyor. Cevapların oyuncuların, yönetimin ve taraftarın sana bakışını etkiler.</p>
      <ul class="pr-topics">${press.qs.map(q => `<li><b>${esc(q.outlet)}</b><span>${esc(q.q)}</span></li>`).join('')}</ul></div></div>
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn pri grow" data-m="pressgo">Basın odasına gir</button><button class="btn ghost" data-m="skippress">Yardımcıya bırak</button></div></div>`;
  }
  app().innerHTML = `<div class="mx">
    <div class="row" style="margin-bottom:10px"><button class="back" data-m="leave">${ic('back')}</button><div class="grow"><div class="mu sm">${esc(Game.compName(fx.comp))} · ${esc(fx.rn || (fx.r ? fx.r + '. hafta' : ''))}${fx.leg === 2 ? ' · ' + esc(aggLine()) : ''}</div><b>${esc(Game.C(fx.h).stad || 'Stat')}${fx.neutral ? ' (tarafsız saha)' : ''}</b>${(() => { const a = Game.attendance(fx); return a ? `<div class="att"><span>Beklenen seyirci <b>${a.n.toLocaleString('tr-TR')}</b> / ${a.seats.toLocaleString('tr-TR')}</span><i><em style="width:${Math.round(a.fill * 100)}%"></em></i>${a.fill > 0.97 ? '<span class="pill gold">Kapalı gişe</span>' : a.fill < 0.45 ? '<span class="pill">İlgi düşük</span>' : ''}</div>` : ''; })()}</div></div>
    <div class="hero" style="--oc:${Game.C(oppId()).color}"><div class="bgc"></div><div class="in"><div class="vs" style="margin:6px 0"><div class="t">${crest(fx.h, 64)}<b>${esc(Game.C(fx.h).name)}</b></div><div class="mid"><div class="big">vs</div><div class="d">${Game.fmtDate(fx.d, true)}</div></div><div class="t">${crest(fx.a, 64)}<b>${esc(Game.C(fx.a).name)}</b></div></div></div></div>
    <div class="tabs" style="margin-top:12px">${tabsL.map(([k, n]) => `<button class="${x.preTab === k ? 'on' : ''}" data-pt="${k}">${n}</button>`).join('')}</div>
    ${body}
    <button class="btn club wide" style="height:54px;font-size:17px;margin-top:16px" data-m="totalk" ${missing ? 'disabled' : ''}>Soyunma odasına geç</button>
  </div>`;
  const root = app();
  root.querySelectorAll('[data-pt]').forEach(b => b.onclick = () => { x.preTab = b.dataset.pt; drawPre(); });
  root.querySelectorAll('[data-pq]').forEach(b => b.onclick = () => { const qi = +b.dataset.pq; S.pendingPress.qs[qi].a = S.pendingPress.qs[qi].a; x.pressDone[qi] = Game.answerPress(qi, +b.dataset.pa); if (Object.keys(x.pressDone).length >= press.qs.length) S.pendingPress = null; drawPre(); });
  bindM(root);
}
function aggLine() { const x = M(); const a = Game.aggFor(x.fx); return a ? `İlk maç: ${Game.C(x.fx.a).name} ${a[1]}–${a[0]} ${Game.C(x.fx.h).name}` : ''; }
function bindM(root) {
  root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => MA[b.dataset.m] && MA[b.dataset.m](b.dataset, b));
}
const MA = {
  leave() { if (M().phase === 'pre') { UI.match = null; UI.render(); } },
  edit() { UI.match.resume = true; const x = UI.match; UI.match = null; UI._resumeMatch = x; UI.go('tactics'); UI.toast('Düzenlemeyi bitirince alttaki "Maça git" düğmesine dokun.', 4500); },
  pressgo() { const pr = Game.S.pendingPress; UI.pressRoom(pr, () => { M().preTab = 'opp'; drawPre(); }); },
  skippress() { Game.S.pendingPress = null; Game.S.board.conf = clamp(Game.S.board.conf - 1, 0, 100); M().preTab = 'opp'; drawPre(); },
  totalk() { const x = M(); x.m = Game.buildMatch(x.fx); x.att = Game.attendance(x.fx); x.m.on(onEvent); talkSheet('pre', () => { try { x.m.say(Game.crowdLine('kickoff', x), 'crowd'); } catch (e) {} startLive(); }); },
  play() { const x = M(); x.playing = !x.playing; if (x.playing) loop(); drawCtl(); },
  speed(d) { M().speed = +d.v; try { localStorage.setItem('menajer_speed', d.v); } catch (e) {} drawCtl(); },
  view() { const x = M(); x.view = x.view === '2d' ? '3d' : '2d'; try { localStorage.setItem('menajer_view', x.view); } catch (e) {} drawCtl(); paint(1); },
  subs() { subsSheet(); }, tac() { tacSheet(); }, skip() { skipToEnd(); },
};
// ---------------- takım konuşması ----------------
function talkSheet(ctx, done) {
  const x = M(); const t = x.m.teams[x.side], o = x.m.teams[1 - x.side];
  const score = [t.st.goals, o.st.goals];
  const title = ctx === 'pre' ? 'Maç öncesi konuşma' : ctx === 'ht' ? 'Devre arası konuşması' : 'Maç sonu konuşması';
  const sub = ctx === 'pre' ? 'Oyuncular sözlerine kişiliklerine göre tepki verir. Takım liderlerinin tepkisi diğerlerini de etkiler.' : `Skor: ${t.short} ${score[0]}–${score[1]} ${o.short}`;
  const pn = UI.sheet(`<h2>${title}</h2><p class="mu sm">${esc(sub)}</p><div class="talk">${Game.TALKS[ctx].map(k => `<button data-k="${k.k}"><b>${esc(k.n)}</b><div class="mu xs">Ton: ${k.tone}</div></button>`).join('')}</div><button class="btn ghost wide" style="margin-top:8px" data-k="">Konuşma yapma</button>`, { lock: true });
  pn.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    if (!b.dataset.k) { UI.closeSheet(); done(); return; }
    const rs = Game.doTeamTalk(x.m, ctx, b.dataset.k); const avg = rs.reduce((s, r) => s + r.v, 0) / Math.max(1, rs.length);
    const pn2 = UI.sheet(`<h2>Oyuncuların tepkisi</h2><p class="tx2">${avg >= 4 ? 'Takım çok motive oldu, gözlerinde ateş var.' : avg >= 1 ? 'Oyuncular sözlerini olumlu karşıladı.' : avg >= -2 ? 'Konuşma soyunma odasında pek karşılık bulmadı.' : 'Bazı oyuncular sözlerine tepki gösterdi; atmosfer gergin.'}</p>
      <div class="react">${rs.filter(r => !r.p.out || r.p.subbed === undefined).slice(0, 16).map(r => `<div class="r">${face(r.p, 26)}<span class="grow"><b class="ell" style="display:block">${esc(r.p.sn)}</b><span style="color:${r.v >= 3 ? 'var(--win)' : r.v <= -3 ? 'var(--loss)' : 'var(--mu)'}">${esc(r.txt)}</span></span></div>`).join('')}</div>
      <button class="btn pri wide" style="margin-top:14px" id="tgo">Devam</button>`, { lock: true });
    pn2.querySelector('#tgo').onclick = () => { UI.closeSheet(); done(); };
  });
}
// ---------------- canlı maç ----------------
function startLive() {
  const x = M(); x.phase = 'live'; x.playing = true; x.acc = 0; x.last = performance.now();
  drawLive(); loop();
}
function drawLive() {
  const x = M(), m = x.m, fx = x.fx;
  app().innerHTML = `<div class="mx live">
    <div class="board" style="--hc:${m.teams[0].color};--ac:${m.teams[1].color}"><div class="tm">${crest(fx.h, 34)}<b class="ell">${esc(m.teams[0].short)}</b></div><div><div class="sc" id="msc">0<i></i>0</div><div class="clock" id="mclk">0'</div></div><div class="tm r"><b class="ell">${esc(m.teams[1].short)}</b>${crest(fx.a, 34)}</div></div>
    ${fx.leg === 2 ? `<div class="mu xs" style="text-align:center;margin-top:4px" id="magg"></div>` : ''}
    <div class="ptch"><canvas id="mcv"></canvas><div id="mflash"></div><div id="mtick" class="tick" aria-live="polite"></div></div>
    <div class="mctl" id="mctl"></div>
    <div class="side"><div class="tabs" style="margin-top:10px">${[['comm', 'Anlatım'], ['stats', 'İstatistik'], ['pl', 'Oyuncular']].map(([k, n]) => `<button class="${x.tab === k ? 'on' : ''}" data-mt="${k}">${n}</button>`).join('')}</div>
    <div id="mpane"></div></div></div>`;
  app().querySelectorAll('[data-mt]').forEach(b => b.onclick = () => { x.tab = b.dataset.mt; app().querySelectorAll('[data-mt]').forEach(y => y.classList.toggle('on', y === b)); x.shown = 0; drawPane(true); });
  x.cv = document.getElementById('mcv'); sizeCanvas(); window.onresize = sizeCanvas;
  drawCtl(); drawPane(true); paint(1);
}
function sizeCanvas() { const x = M(); if (!x || !x.cv) return; const r = x.cv.getBoundingClientRect(); const d = window.devicePixelRatio || 1; x.cv.width = Math.round(r.width * d); x.cv.height = Math.round(r.height * d); paint(1); }
function drawCtl() {
  const x = M(); const el = document.getElementById('mctl'); if (!el) return;
  el.innerHTML = `<button class="btn ${x.playing ? '' : 'pri'}" data-m="play" aria-label="${x.playing ? 'Duraklat' : 'Oynat'}">${ic(x.playing ? 'pause' : 'play')}</button>
    <div class="seg grow">${SPEEDS.map((s, i) => `<button class="${x.speed === i ? 'on' : ''}" data-m="speed" data-v="${i}">${s[1]}</button>`).join('')}</div>
    <button class="btn" data-m="view" aria-label="Kamera">${x.view === '2d' ? '3D' : '2D'}</button><button class="btn" data-m="subs">${ic('swap')} <span class="sm">${x.m.teams[x.side].subsLeft}</span></button><button class="btn" data-m="tac">${ic('tactic')}</button><button class="btn" data-m="skip" aria-label="Sonuca git">${ic('ff')}</button>`;
  bindM(el);
}
function loop() {
  const x = M(); if (!x || !x.playing || x.phase !== 'live') return;
  const now = performance.now(); let dt = Math.min(0.25, (now - (x.last || now)) / 1000); x.last = now;
  if (x.hold > 0) { x.hold -= dt; dt = 0; }
  // tehlikeli bölgede (kaleye yakın) yavaş ve normal hızda oyunu biraz daha ağırlaştır: pozisyonlar okunabilsin
  const bx = x.m.ball ? x.m.ball.x : 52; const near = bx < 30 || bx > 75; const slow = x.speed <= 1 && near ? 0.6 : x.speed === 2 && near ? 0.8 : 1;
  x.acc += dt * SPEEDS[x.speed][0] * slow;
  let steps = 0;
  while (x.acc >= 0.5 && steps < 400 && x.phase === 'live' && !(x.hold > 0)) { snap(); x.m.step(0.5); x.acc -= 0.5; steps++; if (x.m.state !== 'play') break; }
  paint(clamp(x.acc / 0.5, 0, 1));
  updHud();
  const st = x.m.state;
  if (st === 'ht' || st === 'etb' || st === 'ft') { x.playing = false; x.acc = 0; drawCtl(); return phaseBreak(st); }
  x.raf = requestAnimationFrame(() => { x.last = x.last || performance.now(); loop(); });
}
function snap() { const x = M(); const pr = x.prev = x.prev || {}; for (const t of x.m.teams) for (const p of t.on) pr[p.id] = [p.x, p.y]; pr.ball = [x.m.ball.x, x.m.ball.y, x.m.ball.z || 0]; }
function onEvent(ev) {
  const x = M(); if (!x) return;
  if (ev.type !== 'say' && x.att && x.m) { const m = x.m, hg = m.teams[0].st.goals, ag = m.teams[1].st.goals, mn = m.minute(), mood = x.att.mood;
    if (ev.type === 'goal') m.say(Game.crowdLine(ev.side === 0 ? 'homeGoal' : (hg < ag && mood < 0.2 ? 'awayGoalBoo' : 'awayGoal'), x), 'crowd');
    else if (mn >= 70 && !x.cBoo && hg < ag && mood < 0.15) { x.cBoo = 1; m.say(Game.crowdLine('boo70', x), 'crowd'); }
    else if (mn >= 60 && !x.cPr && hg <= ag && mood > -0.5) { x.cPr = 1; m.say(Game.crowdLine('pressure', x), 'crowd'); } }
  if (ev.type === 'goal') { const mine = ev.side === x.side; flash(mine ? 'GOL!' : 'Gol', `${esc(ev.sn || ev.name)}${ev.astName ? ` <span class="mu" style="font-size:15px">· asist ${esc(Game.shortN(ev.astName))}</span>` : ''}`, mine); if (x.speed < 3) x.hold = 1.8; }
  if (ev.type === 'injury' && ev.side === x.side && x.phase === 'live' && !x.fast) { x.playing = false; drawCtl(); UI.toast(`${esc(ev.name)} sakatlandı! Değişiklik yapmalısın.`, 4500); setTimeout(() => subsSheet(ev.pid), 300); }
  if ((ev.type === 'sendoff' || (ev.type === 'card' && (ev.card === 'red' || ev.card === 'red2'))) && x.speed < 3) { flash('Kırmızı kart', esc(ev.name || ''), false, true); x.hold = 1.4; }
  if (ev.type === 'pen' && x.speed < 3) { flash('Penaltı!', '', ev.side === x.side); x.hold = 1.2; }
}
function flash(t, s, good, red) { const el = document.getElementById('mflash'); if (!el) return; el.innerHTML = `<div class="flash" style="${good ? '' : red ? 'border-color:var(--loss);color:#FF8A82' : 'border-color:var(--tx2);color:var(--tx)'}">${t}${s ? `<div style="font:600 16px var(--fb);letter-spacing:0;margin-top:4px;color:var(--tx)">${s}</div>` : ''}</div>`; clearTimeout(flash.t); flash.t = setTimeout(() => el.innerHTML = '', 1900); }
function updHud() {
  const x = M(), m = x.m; const sc = document.getElementById('msc'); if (!sc) return;
  sc.innerHTML = `${m.teams[0].st.goals}<i></i>${m.teams[1].st.goals}`;
  document.getElementById('mclk').textContent = m.minute() + "'";
  const tk = document.getElementById('mtick'), cm = m.commentary;
  if (tk && cm.length && cm.length !== x.tickN) { const now = performance.now(); const e = cm[cm.length - 1]; const imp = /goal|big|card|crowd|whistle/.test(e.kind || '');
    if (imp || !x.tickImp || now - (x.tickT || 0) > 2600) { x.tickN = cm.length; x.tickT = now; x.tickImp = imp;
      tk.className = 'tick on k-' + (e.kind || 'n') + (e.side === 0 ? ' s0' : e.side === 1 ? ' s1' : ''); tk.style.setProperty('--tc', e.side === 1 ? m.teams[1].color : e.side === 0 ? m.teams[0].color : 'rgba(255,255,255,.35)');
      tk.innerHTML = `<span class="tm">${esc(e.min)}'</span><span class="tt">${esc(e.txt)}</span>`; } }
  const ag = document.getElementById('magg'); if (ag) ag.textContent = m.aggTxt();
  drawPane(false);
}

const KEYK = /goal|card|sub|whistle|big|inj/;
const FI = {
  goal: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#fff"/><path d="M12 7.2l3.2 2.3-1.2 3.8h-4l-1.2-3.8z" fill="#0d1319"/><path d="M12 3v4.2M15.2 9.5l4.3-1.6M14 13.3l2.6 3.6M10 13.3l-2.6 3.6M8.8 9.5 4.5 7.9" stroke="#0d1319" stroke-width="1.3"/></svg>',
  yellow: '<svg viewBox="0 0 24 24"><rect x="7" y="3.5" width="11" height="16" rx="2" transform="rotate(8 12 12)" fill="#F5C518"/></svg>',
  red: '<svg viewBox="0 0 24 24"><rect x="7" y="3.5" width="11" height="16" rx="2" transform="rotate(8 12 12)" fill="#E5484D"/></svg>',
  red2: '<svg viewBox="0 0 24 24"><rect x="4.5" y="4" width="10" height="14.5" rx="2" transform="rotate(-6 10 11)" fill="#F5C518"/><rect x="9.5" y="5" width="10" height="14.5" rx="2" transform="rotate(9 14 12)" fill="#E5484D"/></svg>',
  sub: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 19V6m0 0L4.5 9.5M8 6l3.5 3.5" stroke="#3DD68C"/><path d="M16 5v13m0 0 3.5-3.5M16 18l-3.5-3.5" stroke="#FF6B6B"/></svg>',
  whistle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h9l3-3h3v4a6 6 0 1 1-12 3"/><circle cx="12" cy="14" r="1.6" fill="currentColor"/></svg>',
  big: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/></svg>',
  inj: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="#E5484D"/><path d="M12 7.5v9M7.5 12h9" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
  crowd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l7 4V6L7 10zM17.5 9a4 4 0 0 1 0 6M19.8 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  sp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V3l10 4-10 4"/></svg>'
};
const HOW = { kafa: 'Kafa vuruşu', uzaktan: 'Ceza sahası dışından', penaltı: 'Penaltı', frikik: 'Serbest vuruş', şut: '' };
function visC(c) { return UI.lumOf && UI.lumOf(c) < 50 ? '#8A96A3' : c; }
function feedRow(e, m, x, fresh) {
  const k = e.kind || 'n', s = e.side, t = s === 0 || s === 1 ? m.teams[s] : null;
  const tc = t ? visC(t.color) : 'rgba(255,255,255,.28)', mine = s === x.side;
  const nw = fresh ? ' nw' : '', st = `style="--tc:${tc}"`, mn = `<span class="fe-m">${esc(e.min)}'</span>`;
  const sc = e.sc ? `${e.sc[0]}–${e.sc[1]}` : '';
  if (k === 'goal' && e.g) {
    const id = s === 0 ? x.fx.h : x.fx.a; const how = [HOW[e.g.how] || '', e.g.ast ? 'Asist: ' + esc(e.g.ast) : ''].filter(Boolean).join(' · ');
    return `<div class="fe k-goal${mine ? ' mine' : ''}${nw}" ${st}>${mn}<div class="fe-b"><div class="g-top"><span class="g-tag">${FI.goal}GOL</span><span class="g-sc">${esc(m.teams[0].short)} <b>${sc}</b> ${esc(m.teams[1].short)}</span></div>
      <div class="g-who">${crest(id, 22)}<span class="ell">${esc(e.g.who)}</span></div>${how ? `<div class="g-how">${how}</div>` : ''}</div></div>`;
  }
  if (k === 'whistle') {
    const head = esc(String(e.txt).split(/[.!]/)[0]);
    return `<div class="fe k-wh${nw}"><span class="wh-l"></span><span class="wh-t">${FI.whistle}<span>${head}</span>${e.min > 0 ? `<b>${sc}</b>` : ''}</span><span class="wh-l"></span></div>`;
  }
  if (k === 'sub' && e.sub) return `<div class="fe k-sub${nw}" ${st}>${mn}<i class="fe-dot"></i><div class="fe-b"><span class="fe-ic">${FI.sub}</span><div><div class="sb-in">${esc(e.sub[1])}</div><div class="sb-out">${esc(e.sub[0])}</div></div><span class="fe-tm">${esc(t.short)}</span></div></div>`;
  if (k === 'card') { const cd = e.card || (/kırmızı/i.test(e.txt) ? 'red' : 'yellow');
    return `<div class="fe k-card c-${cd}${nw}" ${st}>${mn}<i class="fe-dot"></i><div class="fe-b"><span class="fe-ic">${FI[cd]}</span><span class="fe-t">${esc(e.txt)}</span></div></div>`; }
  if (k === 'crowd') return `<div class="fe k-crowd${nw}">${mn}<i class="fe-dot"></i><div class="fe-b"><span class="fe-ic">${FI.crowd}</span><span class="fe-t">${esc(e.txt)}</span></div></div>`;
  if (k === 'big') return `<div class="fe k-big${nw}" ${st}>${mn}<i class="fe-dot"></i><div class="fe-b"><span class="fe-ic">${FI.big}</span><span class="fe-t">${esc(e.txt)}</span></div></div>`;
  if (k === 'inj') return `<div class="fe k-inj${nw}" ${st}>${mn}<i class="fe-dot"></i><div class="fe-b"><span class="fe-ic">${FI.inj}</span><span class="fe-t">${esc(e.txt)}</span></div></div>`;
  return `<div class="fe k-${k}${nw}" ${st}>${mn}<i class="fe-dot"></i><div class="fe-b">${k === 'sp' ? `<span class="fe-ic sm">${FI.sp}</span>` : ''}<span class="fe-t">${esc(e.txt)}</span></div></div>`;
}
const MW = { goal: 3, big: 2, att: 1, sp: 0.6 };
const mnum = v => parseInt(v, 10) || 0;
function momentum(force) {
  const x = M(), m = x.m, sv = document.getElementById('mmom'); if (!sv) return;
  const now = performance.now(); if (!force && now - (x.momT || 0) < 1200) return; x.momT = now;
  const end = Math.max(90, mnum(m.minute()) > 90 ? 120 : 90), nb = end / 5, b = [new Array(nb).fill(0), new Array(nb).fill(0)];
  for (const e of m.commentary) { const w = MW[e.kind]; if (!w || (e.side !== 0 && e.side !== 1)) continue; b[e.side][Math.min(nb - 1, Math.floor(Math.max(0, mnum(e.min) - 1) / 5))] += w; }
  const mx = Math.max(4, ...b[0], ...b[1]), W = 360, bw = W / nb, mid = 37, h = 31;
  const c0 = visC(m.teams[0].color), c1 = visC(m.teams[1].color); let o = '';
  for (let i = 0; i < nb; i++) { const a = b[0][i] / mx * h, d = b[1][i] / mx * h; const xx = (i * bw + 1.5).toFixed(1), ww = (bw - 3).toFixed(1);
    if (a) o += `<rect x="${xx}" y="${(mid - a - 1).toFixed(1)}" width="${ww}" height="${a.toFixed(1)}" rx="2" fill="${c0}"/>`;
    if (d) o += `<rect x="${xx}" y="${mid + 1}" width="${ww}" height="${d.toFixed(1)}" rx="2" fill="${c1}"/>`; }
  const cur = Math.min(end, mnum(m.minute())) / end * W;
  o = `<rect x="${cur.toFixed(1)}" y="0" width="${(W - cur).toFixed(1)}" height="74" fill="rgba(0,0,0,.28)"/>` + o;
  o += `<line x1="0" x2="${W}" y1="${mid}" y2="${mid}" stroke="rgba(255,255,255,.22)"/><line x1="${W / 2}" x2="${W / 2}" y1="4" y2="70" stroke="rgba(255,255,255,.16)" stroke-dasharray="2 3"/>`;
  for (const e of m.commentary) if (e.kind === 'goal' && (e.side === 0 || e.side === 1)) { const gx = Math.min(end, mnum(e.min)) / end * W; o += `<circle cx="${gx.toFixed(1)}" cy="${mid}" r="4.6" fill="#fff" stroke="${e.side ? c1 : c0}" stroke-width="2"/>`; }
  o += `<line x1="${cur.toFixed(1)}" x2="${cur.toFixed(1)}" y1="2" y2="72" stroke="var(--gold)" stroke-width="1.5"/>`;
  sv.innerHTML = o;
  const k = document.getElementById('mmomk'); if (k) { const ci = Math.min(nb - 1, Math.floor(Math.max(0, mnum(m.minute()) - 1) / 5)); const r = b.map(a => a.slice(Math.max(0, ci - 2), ci + 1).reduce((p, q) => p + q, 0)); k.textContent = r[0] > r[1] * 1.6 && r[0] > 2 ? m.teams[0].short + ' baskı kuruyor' : r[1] > r[0] * 1.6 && r[1] > 2 ? m.teams[1].short + ' baskı kuruyor' : 'Dengeli'; }
}
function drawPane(force) {
  const x = M(), m = x.m; const el = document.getElementById('mpane'); if (!el) return;
  if (x.tab === 'comm') {
    const c = m.commentary; if (!force && c.length === x.shown) { momentum(false); return; }
    if (force || !el.querySelector('.feed')) {
      el.innerHTML = `<div class="mc-mom"><div class="mc-hd"><span>Maç akışı</span><span class="mu xs" id="mmomk"></span></div><svg id="mmom" viewBox="0 0 360 74" preserveAspectRatio="none" aria-hidden="true"></svg></div>
        <div class="seg mc-flt">${[['all', 'Tümü'], ['key', 'Önemli anlar']].map(([k, n]) => `<button class="${(x.feedF || 'all') === k ? 'on' : ''}" data-ff="${k}">${n}</button>`).join('')}</div>
        <div class="feed" role="log" aria-live="off"></div>`;
      el.querySelectorAll('[data-ff]').forEach(b => b.onclick = () => { x.feedF = b.dataset.ff; x.shown = 0; drawPane(true); });
      x.shown = 0; x.momT = 0;
    }
    const box = el.querySelector('.feed'); const fresh = !force && x.shown > 0;
    const keyOnly = x.feedF === 'key';
    const add = c.slice(x.shown).filter(e => !keyOnly || KEYK.test(e.kind || '')).reverse().map(e => feedRow(e, m, x, fresh)).join('');
    box.insertAdjacentHTML('afterbegin', add); x.shown = c.length;
    if (!box.children.length) box.innerHTML = `<div class="fe-empty mu sm">${keyOnly ? 'Henüz önemli bir an yok.' : 'Maç birazdan başlıyor.'}</div>`;
    else { const em = box.querySelector('.fe-empty'); if (em && box.children.length > 1) em.remove(); }
    while (box.children.length > 160) box.lastChild.remove();
    momentum(true);
  } else {
    const now = performance.now(); if (!force && now - (x.paneT || 0) < 900) return; x.paneT = now;
    if (x.tab === 'stats') el.innerHTML = statsHtml(m);
    else el.innerHTML = plHtml(m, x.side);
  }
}
function statsHtml(m) {
  const a = m.teams[0].st, b = m.teams[1].st; const tp = a.poss + b.poss || 1;
  const rows = [['Topa sahip olma', Math.round(a.poss / tp * 100), Math.round(b.poss / tp * 100), '%'], ['Şut', a.shots, b.shots], ['İsabetli şut', a.sot, b.sot], ['Gol beklentisi (xG)', +a.xg.toFixed(2), +b.xg.toFixed(2)], ['Büyük fırsat', a.bigCh, b.bigCh],
    ['Pas', a.pass, b.pass], ['Pas isabeti', Math.round(a.passC / Math.max(1, a.pass) * 100), Math.round(b.passC / Math.max(1, b.pass) * 100), '%'], ['Orta', a.cross, b.cross], ['Korner', a.corners, b.corners], ['Top kapma', a.tackles, b.tackles], ['Pas arası', a.inter, b.inter], ['Çalım', a.drib, b.drib], ['Kurtarış', a.saves, b.saves], ['Faul', a.fouls, b.fouls], ['Ofsayt', a.offside, b.offside], ['Sarı kart', a.yellow, b.yellow], ['Kırmızı kart', a.red, b.red]];
  const hc = m.teams[0].color, ac = m.teams[1].color;
  return `<div class="card">${rows.map(([n, va, vb, u]) => { const t = (va + vb) || 1; return `<div class="stat"><span class="v">${va}${u || ''}</span><span class="mid">${n}<span class="dual"><i style="flex:${va / t || 0.001};background:${hc}"></i><i style="flex:${vb / t || 0.001};background:${ac}"></i></span></span><span class="v">${vb}${u || ''}</span></div>`; }).join('')}</div>`;
}
function liveRating(p, t, o) { const s = p.s; let r = 6.1 + s.goals * 1.0 + s.ast * 0.65 + Math.min(s.kp, 6) * 0.13 + Math.min(s.sot, 5) * 0.1 + Math.sqrt(s.drib) * 0.12 + Math.sqrt(s.tck) * 0.17 + Math.sqrt(s.int) * 0.14 + Math.sqrt(s.clr) * 0.08 + (s.pass ? (s.passC / s.pass - 0.8) * 1.5 : 0) - s.err * 0.12 - (p.yc ? 0.25 : 0); if (p.slot === 'GK' || /CB|LB|RB|WB/.test(p.slot || '')) r += (o.st.goals === 0 ? 0.3 : -o.st.goals * 0.22) + s.saves * 0.22; return clamp(Math.round(r * 10) / 10, 3.5, 10); }
function rateCls(r) { return r >= 7.3 ? 'r-hi' : r >= 6.2 ? 'r-md' : 'r-lo'; }
function plHtml(m, side) {
  const t = m.teams[side], o = m.teams[1 - side];
  return `<div class="card flat list">${t.on.map(p => { const r = p.rating || liveRating(p, t, o); return `<div class="li"><span class="posb pos-${UI.posGrp(E.SLOT_POS[p.slot] || p.pos)}">${UI.POS_TR[E.SLOT_POS[p.slot]] || p.slot}</span><span class="grow"><span class="ell" style="display:block;font-weight:600">${esc(p.sn)}${p.yc ? ' 🟨' : ''}${p.red ? ' 🟥' : ''}${p.inj ? ' ✚' : ''}${p.s.goals ? ' ⚽'.repeat(p.s.goals) : ''}</span><span class="mu xs">${E.roleOf(p.slot, p.role).n} · Pas ${p.s.passC}/${p.s.pass} · Şut ${p.s.shots}</span></span><span style="width:60px">${bar(p.cond, UI.condCol(p.cond))}</span><span class="rate ${rateCls(r)}">${r.toFixed(1)}</span></div>`; }).join('')}</div>`;
}
// ---------------- saha çizimi ----------------
function paint(alpha) {
  const x0 = M(); if (x0 && x0.cv && x0.m && x0.view !== '2d') return paint3d(alpha);
  const x = M(); if (!x || !x.cv || !x.m) return; const cv = x.cv, g = cv.getContext('2d'); const W = cv.width, H = cv.height; const k = W / 105;
  g.clearRect(0, 0, W, H);
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#1A5A3C' : '#1D6342'; g.fillRect(i * W / 12, 0, W / 12 + 1, H); }
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1, k * 0.18);
  const R = (a, b, c, d) => g.strokeRect(a * k, b * k, c * k, d * k);
  R(0.6, 0.6, 103.8, 66.8); g.beginPath(); g.moveTo(52.5 * k, 0.6 * k); g.lineTo(52.5 * k, 67.4 * k); g.stroke();
  g.beginPath(); g.arc(52.5 * k, 34 * k, 9.15 * k, 0, 7); g.stroke();
  R(0.6, 13.85, 16.5, 40.3); R(87.9, 13.85, 16.5, 40.3); R(0.6, 24.85, 5.5, 18.3); R(98.9, 24.85, 5.5, 18.3);
  g.beginPath(); g.arc(11 * k, 34 * k, 9.15 * k, -0.93, 0.93); g.stroke(); g.beginPath(); g.arc(94 * k, 34 * k, 9.15 * k, Math.PI - 0.93, Math.PI + 0.93); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(-0.2 * k, 30.3 * k, 0.8 * k, 7.4 * k); g.fillRect(104.4 * k, 30.3 * k, 0.8 * k, 7.4 * k);
  const pr = x.prev || {}; const lerp = (a, b) => a + (b - a) * alpha;
  const m = x.m; const own = m.ball.owner;
  for (const t of m.teams) {
    for (const p of t.on) { if (p.out) continue; const q = pr[p.id] || [p.x, p.y]; const px = lerp(q[0], p.x) * k, py = lerp(q[1], p.y) * k; const r = Math.max(6.5, k * 1.75);
      g.beginPath(); g.arc(px, py + r * 0.25, r, 0, 7); g.fillStyle = 'rgba(0,0,0,.25)'; g.fill();
      g.beginPath(); g.arc(px, py, r, 0, 7); g.fillStyle = p.slot === 'GK' ? (t.side ? '#F2E14C' : '#111827') : t.color; g.fill();
      g.lineWidth = own === p ? Math.max(2, k * 0.35) : Math.max(1, k * 0.15); g.strokeStyle = own === p ? '#F4C542' : 'rgba(255,255,255,.9)'; g.stroke();
      g.fillStyle = p.slot === 'GK' && !t.side ? '#fff' : textOn(p.slot === 'GK' ? (t.side ? '#F2E14C' : '#111827') : t.color); g.font = `700 ${Math.round(r * 1.05)}px "Barlow Semi Condensed",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.num, px, py + 0.5);
      if (own === p && W > 420) { g.font = `600 ${Math.round(Math.max(10, k * 1.6))}px Outfit,sans-serif`; g.fillStyle = '#fff'; g.fillText(p.sn, px, py - r - k * 1.2); } }
  }
  const b = m.ball; const qb = pr.ball || [b.x, b.y, b.z || 0]; const bx = lerp(qb[0], b.x) * k, by = lerp(qb[1], b.y) * k, bz = lerp(qb[2], b.z || 0);
  const br = Math.max(3, k * 0.55) * (1 + bz * 0.08);
  g.beginPath(); g.arc(bx + bz * k * 0.3, by + bz * k * 0.4, br * 0.9, 0, 7); g.fillStyle = 'rgba(0,0,0,.3)'; g.fill();
  g.beginPath(); g.arc(bx, by - bz * k * 0.2, br, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#0B1520'; g.lineWidth = 1; g.stroke();
}
// ---------------- 3D yayın kamerası ----------------
// Saha koordinatı: X 0–105 (uzunluk), Y 0–68 (0 = karşı taç çizgisi), Z yükseklik (m). Kamera yakın tribünde, yüksekte ve topu takip eder.
function paint3d(alpha) {
  const x = M(); const cv = x.cv, g = cv.getContext('2d'); const W = cv.width, H = cv.height; const m = x.m;
  const pr = x.prev || {}; const lerp = (a, b) => a + (b - a) * alpha;
  const b = m.ball, qb = pr.ball || [b.x, b.y, b.z || 0]; const bx = lerp(qb[0], b.x), by = lerp(qb[1], b.y), bz = lerp(qb[2], b.z || 0);
  // iğne-deliği kamera: ana tribün çatısında, aşağı eğik; odak sahayı tuvale sığdıracak şekilde hesaplanır
  const Hc = 30, Yc = 68 + 45, th = 0.42, cs = Math.cos(th), sn = Math.sin(th);
  const raw = (Y, Z) => { const du = Yc - Y, dz = (Z || 0) - Hc; const d = du * cs - dz * sn; return [(du * sn + dz * cs) / d, d]; };
  const top = H * 0.24, bot = H * 0.93; const vf = raw(0)[0], vn = raw(68)[0]; const F = (bot - top) / (vf - vn), c0 = top + F * vf;
  const span = W * raw(34)[1] / F; const tgt = clamp(bx, span / 2 - 10, 105 - span / 2 + 10);
  x.camX = x.camX == null ? tgt : x.camX + (tgt - x.camX) * 0.05; const cx = x.camX;
  const P = (X, Y, Z) => { const [v, d] = raw(Y, Z); const sc = F / d; return [W / 2 + (X - cx) * sc, c0 - F * v, sc]; };
  const poly = (pts, fill) => { g.beginPath(); pts.forEach((q, i) => { const r = P(q[0], q[1], q[2]); i ? g.lineTo(r[0], r[1]) : g.moveTo(r[0], r[1]); }); g.closePath(); g.fillStyle = fill; g.fill(); };
  const hc = m.teams[0].color, ac = m.teams[1].color;
  // --- tribün (önbelleğe alınmış kalabalık dokusu) ---
  if (!x.crowd || x.crowd.width !== W) { const o = document.createElement('canvas'); o.width = W; o.height = Math.ceil(H * 0.3); const og = o.getContext('2d'); og.fillStyle = '#0A1016'; og.fillRect(0, 0, o.width, o.height);
    const pal = ['#1B242C', '#252F38', '#2E3943', '#3A4550', hc, hc, ac, '#C9CED3', '#8A6E5A'];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rows = 18; for (let r = 0; r < rows; r++) { const y = o.height * (r / rows); const sz = 1.2 + r / rows * 2.2; for (let i = 0; i < W / (sz * 1.3); i++) { const full = rnd() < ((x.att && x.att.fill) || 0.85) * 1.04; og.globalAlpha = full ? 0.35 + rnd() * 0.5 : 0.5; og.fillStyle = full ? pal[Math.floor(rnd() * pal.length)] : (r % 2 ? '#2A3540' : '#222C36'); og.fillRect(i * sz * 1.3 + rnd() * sz, y + rnd() * 2, sz, sz * 1.25); } }
    og.globalAlpha = 1; for (let r = 1; r < 4; r++) { og.fillStyle = 'rgba(0,0,0,.55)'; og.fillRect(0, o.height * r / 4 - 1, o.width, 3); }
    x.crowd = o; }
  const farY = P(cx, -6, 0)[1];
  let gr = g.createLinearGradient(0, 0, 0, farY); gr.addColorStop(0, '#03060A'); gr.addColorStop(1, '#0B1219'); g.fillStyle = gr; g.fillRect(0, 0, W, farY + 1);
  const roof = farY * 0.12; g.drawImage(x.crowd, 0, roof, W, farY - roof);
  gr = g.createLinearGradient(0, roof, 0, farY); gr.addColorStop(0, 'rgba(3,6,10,.85)'); gr.addColorStop(0.5, 'rgba(3,6,10,.25)'); gr.addColorStop(1, 'rgba(3,6,10,.05)'); g.fillStyle = gr; g.fillRect(0, roof, W, farY - roof);
  g.fillStyle = '#05080C'; g.fillRect(0, 0, W, roof); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, roof, W, Math.max(1, H * 0.003));
  for (let i = 0; i < 9; i++) { const lx = W * (0.06 + i * 0.11); g.fillStyle = 'rgba(255,248,225,.9)'; g.fillRect(lx, roof * 0.55, W * 0.012, Math.max(1.5, H * 0.004)); }
  // --- saha zemini ---
  poly([[-8, -6], [113, -6], [113, 76], [-8, 76]], '#123E29');
  for (let i = 0; i < 14; i++) poly([[i * 7.5, 0], [i * 7.5 + 7.5, 0], [i * 7.5 + 7.5, 68], [i * 7.5, 68]], i % 2 ? '#1A5737' : '#1D603D');
  for (let j = 0; j < 4; j++) poly([[0, j * 17], [105, j * 17], [105, j * 17 + 8.5], [0, j * 17 + 8.5]], 'rgba(255,255,255,.018)');
  // ışık: ortada parlak, kenarlarda gölge
  const mid = P(52.5, 34, 0); let rg = g.createRadialGradient(W / 2, mid[1], 0, W / 2, mid[1], W * 0.75); rg.addColorStop(0, 'rgba(255,255,230,.07)'); rg.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = rg; g.fillRect(0, farY, W, H - farY);
  // uzak LED panolar
  const led = (Y, ys) => { const a1 = P(-8, Y, 0), a2 = P(113, Y, 0), t1 = P(-8, Y, 0.95); const h = a1[1] - t1[1];
    g.fillStyle = '#060A0E'; g.fillRect(0, t1[1], W, h + 1); const lg = g.createLinearGradient(0, t1[1], 0, a1[1]); lg.addColorStop(0, hc); lg.addColorStop(1, '#000'); g.globalAlpha = 0.55; g.fillStyle = lg; g.fillRect(0, t1[1] + h * 0.12, W, h * 0.76); g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,.9)'; g.font = `800 ${Math.max(6, h * 0.55)}px "Barlow Condensed","Barlow Semi Condensed",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const hn = (m.teams[0].short || '').toLocaleUpperCase('tr'); let k = 0; for (let X = -20; X < 130; X += ys, k++) { const q = P(X, Y, 0.48); g.fillText(k % 2 ? hn : 'MENAJER', q[0], q[1]); } };
  led(-3.5, 18);
  // --- çizgiler ---
  g.strokeStyle = 'rgba(245,250,245,.82)'; g.lineCap = 'round'; g.lineJoin = 'round';
  const line = pts => { g.beginPath(); let lw = 1; pts.forEach(([X, Y], i) => { const q = P(X, Y); lw = Math.max(lw, q[2] * 0.12); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.lineWidth = Math.min(lw, W / 300); g.stroke(); };
  const rect = (x1, y1, x2, y2) => line([[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]);
  const arc = (X, Y, r, a0, a1) => { const pts = []; for (let i = 0; i <= 40; i++) { const a = a0 + (a1 - a0) * i / 40; pts.push([X + Math.cos(a) * r, Y + Math.sin(a) * r]); } line(pts); };
  rect(0, 0, 105, 68); line([[52.5, 0], [52.5, 68]]); arc(52.5, 34, 9.15, 0, Math.PI * 2);
  rect(0, 13.85, 16.5, 54.15); rect(88.5, 13.85, 105, 54.15); rect(0, 24.85, 5.5, 43.15); rect(99.5, 24.85, 105, 43.15);
  arc(11, 34, 9.15, -0.93, 0.93); arc(94, 34, 9.15, Math.PI - 0.93, Math.PI + 0.93);
  for (const [X, Y] of [[52.5, 34], [11, 34], [94, 34]]) { const q = P(X, Y); g.fillStyle = 'rgba(245,250,245,.9)'; g.beginPath(); g.ellipse(q[0], q[1], q[2] * 0.25, q[2] * 0.12, 0, 0, 7); g.fill(); }
  for (const [X, Y, a0] of [[0, 0, 0], [105, 0, Math.PI / 2], [105, 68, Math.PI], [0, 68, -Math.PI / 2]]) arc(X, Y, 1, a0, a0 + Math.PI / 2);
  // --- kaleler (file örgüsü + direkler) ---
  const goal = (X, dir) => { const D = 2.2, y1 = 30.34, y2 = 37.66, h = 2.44;
    poly([[X, y1, h], [X - dir * D, y1, h * 0.85], [X - dir * D, y2, h * 0.85], [X, y2, h]], 'rgba(255,255,255,.06)');
    poly([[X - dir * D, y1, 0], [X - dir * D, y1, h * 0.85], [X - dir * D, y2, h * 0.85], [X - dir * D, y2, 0]], 'rgba(255,255,255,.08)');
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 0.7;
    for (let k = 0; k <= 12; k++) { const yy = y1 + (y2 - y1) * k / 12; const a = P(X - dir * D, yy, 0), c = P(X - dir * D, yy, h * 0.85), d = P(X, yy, h); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.stroke(); }
    for (let k = 0; k <= 5; k++) { const zz = h * 0.85 * k / 5; const a = P(X - dir * D, y1, zz), c = P(X - dir * D, y2, zz); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.stroke(); }
    const a = P(X, y1, 0), bb = P(X, y1, h), c = P(X, y2, h), d = P(X, y2, 0); g.strokeStyle = '#F4F6F8'; g.lineWidth = Math.max(1.6, a[2] * 0.14); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(bb[0], bb[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.stroke(); };
  goal(0, 1); goal(105, -1);
  // --- oyuncular ve top: derinlik sırasıyla ---
  const own = m.ball.owner; const ents = [];
  for (const t of m.teams) for (const p of t.on) { if (p.out) continue; const q = pr[p.id] || [p.x, p.y]; ents.push({ p, t, X: lerp(q[0], p.x), Y: lerp(q[1], p.y), dx: p.x - q[0] }); }
  ents.push({ ball: true, X: bx, Y: by }); ents.sort((u, v) => u.Y - v.Y);
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(clamp(f < 0 ? v * (1 + f) : v + (255 - v) * f, 0, 255))); return `rgb(${c})`; };
  for (const e of ents) {
    if (e.ball) { const s0 = P(bx, by, 0), s1 = P(bx, by, bz + 0.11); const r = Math.max(3, s1[2] * 0.3);
      g.fillStyle = `rgba(0,0,0,${0.4 / (1 + bz * 0.3)})`; g.beginPath(); g.ellipse(s0[0], s0[1], r * (1.2 + bz * 0.1), r * 0.45, 0, 0, 7); g.fill();
      const bg = g.createRadialGradient(s1[0] - r * 0.35, s1[1] - r * 0.35, r * 0.1, s1[0], s1[1], r); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#B9C0C6'); g.fillStyle = bg; g.beginPath(); g.arc(s1[0], s1[1], r, 0, 7); g.fill(); continue; }
    const { p, t } = e; const [sx, sy, sc] = P(e.X, e.Y, 0); const hgt = 1.85 * sc * 1.25, wd = hgt * 0.27;
    const gk = p.slot === 'GK'; const shirt = gk ? (t.side ? '#D9E34A' : '#2A3038') : t.color; const ink = textOn(shirt.startsWith('#') ? shirt : '#2A3038');
    const shorts = gk ? '#15191E' : (UI.lumOf && UI.lumOf(t.color) < 60 ? '#F2F2F2' : (t.side ? '#F2F2F2' : '#171B20'));
    const socks = gk ? '#15191E' : shirt;
    g.fillStyle = 'rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(sx + wd * 0.35, sy + wd * 0.05, wd * 1.05, wd * 0.3, 0, 0, 7); g.fill();
    if (own === p) { g.strokeStyle = 'rgba(242,179,61,.95)'; g.lineWidth = Math.max(1.5, sc * 0.07); g.beginPath(); g.ellipse(sx, sy, wd * 1.5, wd * 0.5, 0, 0, 7); g.stroke(); }
    const ph = (m.t * 7 + p.id * 1.7); const mv = Math.min(1, Math.abs(e.dx) * 6 + (p.sprint ? 1 : 0.4)); const sw = Math.sin(ph) * wd * 0.45 * mv;
    const hip = sy - hgt * 0.47, knee = hgt * 0.24;
    // bacaklar: tozluk + çorap + krampon
    for (const [s0, k] of [[-1, sw], [1, -sw]]) { const fx = sx + s0 * wd * 0.22 + k; g.strokeStyle = '#D7B08A'; g.lineWidth = Math.max(1.2, wd * 0.3); g.beginPath(); g.moveTo(sx + s0 * wd * 0.2, hip); g.lineTo(fx, sy - knee * 0.55); g.stroke();
      g.strokeStyle = socks; g.beginPath(); g.moveTo(fx, sy - knee * 0.6); g.lineTo(fx, sy - hgt * 0.03); g.stroke(); g.fillStyle = '#0D0F12'; g.fillRect(fx - wd * 0.2, sy - hgt * 0.035, wd * 0.42, hgt * 0.035); }
    // şort
    g.fillStyle = shorts; g.beginPath(); g.moveTo(sx - wd * 0.52, hip - hgt * 0.1); g.lineTo(sx + wd * 0.52, hip - hgt * 0.1); g.lineTo(sx + wd * 0.56, hip + hgt * 0.04); g.lineTo(sx - wd * 0.56, hip + hgt * 0.04); g.closePath(); g.fill();
    // kollar
    g.strokeStyle = '#D7B08A'; g.lineWidth = Math.max(1, wd * 0.22); const sh = sy - hgt * 0.8;
    g.beginPath(); g.moveTo(sx - wd * 0.55, sh); g.lineTo(sx - wd * 0.7 - sw * 0.5, sh + hgt * 0.3); g.moveTo(sx + wd * 0.55, sh); g.lineTo(sx + wd * 0.7 + sw * 0.5, sh + hgt * 0.3); g.stroke();
    // forma: gölgeli gövde
    const tg = g.createLinearGradient(sx - wd * 0.6, 0, sx + wd * 0.6, 0); tg.addColorStop(0, shade(shirt.startsWith('#') ? shirt : '#2A3038', 0.18)); tg.addColorStop(1, shade(shirt.startsWith('#') ? shirt : '#2A3038', -0.35)); g.fillStyle = tg;
    g.beginPath(); g.moveTo(sx - wd * 0.62, sh - hgt * 0.02); g.lineTo(sx + wd * 0.62, sh - hgt * 0.02); g.lineTo(sx + wd * 0.52, hip - hgt * 0.08); g.lineTo(sx - wd * 0.52, hip - hgt * 0.08); g.closePath(); g.fill();
    g.fillStyle = shirt; g.fillRect(sx - wd * 0.85, sh - hgt * 0.01, wd * 0.3, hgt * 0.1); g.fillRect(sx + wd * 0.55, sh - hgt * 0.01, wd * 0.3, hgt * 0.1);
    // baş
    g.fillStyle = '#D2A986'; g.beginPath(); g.arc(sx, sh - hgt * 0.1, wd * 0.3, 0, 7); g.fill(); g.fillStyle = '#1E1712'; g.beginPath(); g.arc(sx, sh - hgt * 0.12, wd * 0.3, Math.PI * 1.05, Math.PI * 1.95); g.fill();
    if (hgt > H * 0.075) { g.fillStyle = ink; g.font = `700 ${Math.round(hgt * 0.17)}px "Barlow Condensed","Barlow Semi Condensed",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.num, sx, sh + hgt * 0.13); }
    if (own === p) { const fs = Math.round(Math.max(11, W / 58)); g.font = `600 ${fs}px Outfit,sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; const tw = g.measureText(p.sn).width; const bx0 = sx - (tw + fs * 1.6) / 2, by0 = sh - hgt * 0.42 - fs * 1.5;
      g.fillStyle = 'rgba(5,9,13,.82)'; g.fillRect(bx0, by0, tw + fs * 1.6, fs * 1.5); g.fillStyle = t.color; g.fillRect(bx0, by0, fs * 0.35, fs * 1.5); g.fillStyle = '#fff'; g.fillText(p.sn, bx0 + fs * 0.9, by0 + fs * 0.78); }
  }
  // --- yayın grafikleri: skor künyesi ---
  const fs = Math.round(Math.max(11, W / 52)), pad = fs * 0.6; g.font = `700 ${fs}px "Barlow Condensed","Barlow Semi Condensed",sans-serif`; g.textBaseline = 'middle';
  const ab = s => (s || '').replace(/[^A-Za-zÇĞİÖŞÜçğıöşü ]/g, '').trim().split(/\s+/)[0].slice(0, 3).toLocaleUpperCase('tr');
  const n0 = ab(m.teams[0].short), n1 = ab(m.teams[1].short), sc0 = String(m.teams[0].st.goals), sc1 = String(m.teams[1].st.goals), mn = m.minute() + "'";
  const cw = g.measureText('WWW').width + pad * 2, sw2 = fs * 2.2, bx1 = W * 0.025, by1 = H * 0.035, bh = fs * 1.6;
  g.fillStyle = 'rgba(5,9,13,.88)'; g.fillRect(bx1, by1, cw * 2 + sw2 + fs * 2.8, bh);
  g.fillStyle = hc; g.fillRect(bx1, by1 + bh - 3, cw, 3); g.fillStyle = ac; g.fillRect(bx1 + cw + sw2, by1 + bh - 3, cw, 3);
  g.fillStyle = '#F2F4F6'; g.textAlign = 'center'; g.fillText(n0, bx1 + cw / 2, by1 + bh / 2); g.fillText(n1, bx1 + cw * 1.5 + sw2, by1 + bh / 2);
  g.fillStyle = '#F2B33D'; g.fillRect(bx1 + cw, by1, sw2, bh); g.fillStyle = '#0B0E12'; g.fillText(sc0 + '-' + sc1, bx1 + cw + sw2 / 2, by1 + bh / 2);
  g.fillStyle = 'rgba(242,244,246,.85)'; g.fillText(mn, bx1 + cw * 2 + sw2 + fs * 1.4, by1 + bh / 2);
  // vinyet
  rg = g.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, W * 0.8); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
function textOn(hex) { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150 ? '#0B1520' : '#fff'; }
// ---------------- değişiklik ----------------
function subsSheet(preOut) {
  const x = M(), m = x.m, t = m.teams[x.side]; let out = preOut || null;
  const draw = () => {
    const on = t.on.filter(p => !p.out), bench = t.bench.filter(p => !p.subbed && !p.out);
    const pn = UI.sheet(`<div class="row"><h2 class="grow">Oyuncu değişikliği</h2><span class="pill">${t.subsLeft} hak</span></div><p class="mu sm">Önce çıkacak oyuncuyu, sonra girecek oyuncuyu seç. Giren oyuncu çıkanın mevkisinde oynar.</p>
      <div class="grid2"><div><h3 style="margin-bottom:6px">Sahada</h3><div class="card flat list">${on.map(p => `<button class="li" data-o="${p.id}" style="${out === p.id ? 'background:rgba(244,197,66,.12)' : ''}"><span class="posb pos-${UI.posGrp(E.SLOT_POS[p.slot])}">${UI.POS_TR[E.SLOT_POS[p.slot]]}</span><span class="grow ell sm">${esc(p.sn)}${p.inj ? ' <span class="tag inj">Sakat</span>' : ''}${p.yc ? ' 🟨' : ''}</span><span style="width:54px">${bar(p.cond, UI.condCol(p.cond))}</span></button>`).join('')}</div></div>
      <div><h3 style="margin-bottom:6px">Yedekler</h3><div class="card flat list">${bench.map(p => { const fit = out ? (p.posFitFn ? p.posFitFn(E.SLOT_POS[on.find(q => q.id === out).slot]) : 1) : null; return `<button class="li" data-i="${p.id}" ${!out || t.subsLeft <= 0 ? 'disabled style="opacity:.55"' : ''}>${posB(p.pos)}<span class="grow ell sm">${esc(p.sn)}</span>${fit != null ? `<span class="xs" style="color:${fit >= 0.9 ? 'var(--win)' : fit >= 0.7 ? 'var(--warn)' : 'var(--loss)'}">%${Math.round(fit * 100)}</span>` : ''}</button>`; }).join('')}</div></div></div>
      <button class="btn wide" style="margin-top:12px" data-x="close">Kapat</button>`);
    pn.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { out = +b.dataset.o; draw(); });
    pn.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { if (!out) return; if (m.substitute(x.side, out, +b.dataset.i)) { out = null; drawPane(true); drawCtl(); } draw(); });
    pn.querySelector('[data-x=close]').onclick = () => { UI.closeSheet(); if (x.phase === 'live' && x.resumeOnClose) { x.playing = true; drawCtl(); loop(); } };
  };
  x.resumeOnClose = x.playing || !!preOut; x.playing = false; drawCtl(); draw();
}
// ---------------- maç içi taktik ----------------
function tacSheet() {
  const x = M(), m = x.m, t = m.teams[x.side]; const was = x.playing; x.playing = false; drawCtl();
  const tac = t.tactic;
  const row = (k, n, opts) => `<div class="q" style="flex-wrap:wrap"><div class="l">${n}</div><div class="chips">${opts.map(([v, l]) => `<button class="chip ${tac[k] === v ? 'on' : ''}" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div></div>`;
  const tg = (k, n) => `<div class="q"><div class="l">${n}</div><button class="tog ${tac[k] ? 'on' : ''}" data-t="${k}"></button></div>`;
  const draw = () => {
    const pn = UI.sheet(`<h2>Maç içi taktik</h2><p class="mu sm">Değişiklikler hemen sahaya yansır. Diziliş değiştirmek uyumu bir süre düşürür.</p>
      <div class="opt">${row('mentality', 'Mentalite', [[0, 'Çok def.'], [1, 'Defansif'], [2, 'Dengeli'], [3, 'Hücum'], [4, 'Çok hücum']])}${row('passing', 'Pas', [[0, 'Kısa'], [1, 'Karışık'], [2, 'Direkt']])}${row('tempo', 'Tempo', [[0, 'Yavaş'], [1, 'Normal'], [2, 'Yüksek']])}${row('width', 'Genişlik', [[0, 'Dar'], [1, 'Normal'], [2, 'Geniş']])}${row('crossFreq', 'Orta', [[0, 'Az'], [1, 'Normal'], [2, 'Sık']])}${row('lineHeight', 'Savunma hattı', [[0, 'Derin'], [1, 'Normal'], [2, 'Yüksek']])}${row('engagement', 'Baskı çizgisi', [[0, 'Geride'], [1, 'Orta'], [2, 'Önde']])}${row('pressing', 'Pres', [[0, 'Az'], [1, 'Normal'], [2, 'Yoğun']])}${row('timeWasting', 'Zaman geçir', [[0, 'Hayır'], [1, 'Bazen'], [2, 'Sık']])}${tg('counter', 'Kontra atak')}${tg('counterPress', 'Top kaybında bas')}</div>
      <h3 style="margin:14px 0 8px">Diziliş</h3><div class="chips">${Object.keys(E.FORMATIONS).map(f => `<button class="chip ${tac.formation === f ? 'on' : ''}" data-f="${f}">${f}</button>`).join('')}</div>
      <button class="btn pri wide" style="margin-top:14px" data-x="close">Tamam</button>`);
    pn.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const v = +b.dataset.v; m.setTactic(x.side, { [b.dataset.k]: v }); draw(); });
    pn.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { m.setTactic(x.side, { [b.dataset.t]: !tac[b.dataset.t] }); draw(); });
    pn.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { m.setTactic(x.side, { formation: b.dataset.f, slots: [] }); draw(); });
    pn.querySelector('[data-x=close]').onclick = () => { UI.closeSheet(); if (was && x.phase === 'live') { x.playing = true; drawCtl(); loop(); } };
  };
  draw();
}
// ---------------- devre arası / uzatma / maç sonu ----------------
function phaseBreak(st) {
  const x = M(), m = x.m;
  if (x.att && !x['c_' + st] && (st === 'ht' || st === 'ft')) { x['c_' + st] = 1; const hg = m.teams[0].st.goals, ag = m.teams[1].st.goals;
    const k = st === 'ht' ? (hg < ag && x.att.mood < 0.35 ? 'htBoo' : hg > ag ? 'htCheer' : '') : (hg > ag ? 'ftWin' : hg < ag ? (x.att.mood < 0.4 ? 'ftBoo' : 'ftAwayWin') : 'ftDraw');
    if (k) { x.crowdFT = Game.crowdLine(k, x); try { m.say(x.crowdFT, 'crowd'); } catch (e) {} } }
  if (st === 'ht') {
    if (x.fast) { m.resumeSecondHalf(); return; }
    const pn = UI.sheet(`<h2>Devre arası</h2><div class="board" style="margin:10px 0"><div class="tm">${crest(x.fx.h, 28)}<b class="ell">${esc(m.teams[0].short)}</b></div><div class="sc">${m.teams[0].st.goals}<i></i>${m.teams[1].st.goals}</div><div class="tm r"><b class="ell">${esc(m.teams[1].short)}</b>${crest(x.fx.a, 28)}</div></div>
      ${statsHtml(m).replace('class="card"', 'class="card" style="max-height:220px;overflow:auto"')}
      <div class="row wrap" style="margin-top:12px;gap:8px"><button class="btn grow" data-h="talk" ${x.talks.ht ? 'disabled' : ''}>${ic('chat')} Takım konuşması</button><button class="btn grow" data-h="subs">${ic('swap')} Değişiklik</button><button class="btn grow" data-h="tac">${ic('tactic')} Taktik</button></div>
      <button class="btn club wide" style="margin-top:10px;height:50px" data-h="go">İkinci yarıyı başlat</button>`, { lock: true });
    pn.querySelector('[data-h=talk]').onclick = () => talkSheet('ht', () => { x.talks.ht = true; phaseBreak('ht'); });
    pn.querySelector('[data-h=subs]').onclick = () => { subsSheet(); const pane = document.querySelector('#sheet [data-x=close]'); if (pane) pane.onclick = () => phaseBreak('ht'); };
    pn.querySelector('[data-h=tac]').onclick = () => { tacSheet(); const b = document.querySelector('#sheet [data-x=close]'); if (b) b.onclick = () => phaseBreak('ht'); };
    pn.querySelector('[data-h=go]').onclick = () => { UI.closeSheet(); m.resumeSecondHalf(); x.prev = null; x.playing = true; x.last = performance.now(); drawCtl(); loop(); };
    return;
  }
  if (st === 'etb') {
    if (x.fast) { m.resumeExtraTime(); return; }
    const pn = UI.sheet(`<h2>Uzatmalar</h2><p class="tx2">${esc(m.scoreTxt())}${m.agg ? ' · ' + esc(m.aggTxt()) : ''}. Eşitlik bozulmadı: 2×15 dakika uzatma oynanacak, ardından gerekirse penaltılar. Her takıma bir ek değişiklik hakkı verildi.</p>
      <div class="row" style="gap:8px"><button class="btn grow" data-h="subs">${ic('swap')} Değişiklik</button><button class="btn grow" data-h="tac">${ic('tactic')} Taktik</button></div><button class="btn club wide" style="margin-top:10px;height:50px" data-h="go">Uzatmaları başlat</button>`, { lock: true });
    pn.querySelector('[data-h=subs]').onclick = () => { m.resumeExtraTime(); m.state = 'etb'; m.half = 2; subsSheet(); const b = document.querySelector('#sheet [data-x=close]'); if (b) b.onclick = () => phaseBreak('etb'); };
    pn.querySelector('[data-h=tac]').onclick = () => { tacSheet(); const b = document.querySelector('#sheet [data-x=close]'); if (b) b.onclick = () => phaseBreak('etb'); };
    pn.querySelector('[data-h=go]').onclick = () => { UI.closeSheet(); if (m.state === 'etb') m.resumeExtraTime(); x.prev = null; x.playing = true; x.last = performance.now(); drawCtl(); loop(); };
    return;
  }
  // maç sonu
  x.phase = 'ft';
  if (m.pens && !x.fast) return pensShow(() => finalScreen());
  finalScreen();
}
function pensShow(done) {
  const x = M(), m = x.m, p = m.pens; let i = 0;
  const pn = UI.sheet(`<h2>Penaltı atışları</h2><div class="board" style="margin:12px 0"><div class="tm">${crest(x.fx.h, 28)}<b class="ell">${esc(m.teams[0].short)}</b></div><div class="sc" id="pss">0<i></i>0</div><div class="tm r"><b class="ell">${esc(m.teams[1].short)}</b>${crest(x.fx.a, 28)}</div></div><div class="card flat list" id="psl"></div><button class="btn pri wide" style="margin-top:12px" id="psg" disabled>Devam</button>`, { lock: true });
  const sc = [0, 0];
  const tick = () => { if (i >= p.seq.length) { pn.querySelector('#psg').disabled = false; return; } const k = p.seq[i++]; if (k.ok) sc[k.side]++;
    pn.querySelector('#pss').innerHTML = `${sc[0]}<i></i>${sc[1]}`; pn.querySelector('#psl').insertAdjacentHTML('afterbegin', `<div class="li" style="${k.side ? 'flex-direction:row-reverse;text-align:right' : ''}"><b style="color:${k.ok ? 'var(--win)' : 'var(--loss)'}">${k.ok ? 'Gol' : 'Kaçtı'}</b><span class="grow">${esc(k.sn)}</span></div>`); setTimeout(tick, 900); };
  setTimeout(tick, 600);
  pn.querySelector('#psg').onclick = () => { UI.closeSheet(); done(); };
}
function finalScreen() {
  const x = M(), m = x.m, S = Game.S; const me = m.teams[x.side], op = m.teams[1 - x.side];
  if (!m.teams[0].on[0].rating) m.finish && m.finish();
  const res = m.result(); x.res = res;
  const all = res.players[0].map(r => [r, 0]).concat(res.players[1].map(r => [r, 1]));
  const motm = all.slice().sort((a, b) => b[0].rating - a[0].rating)[0];
  const nm = (side, id) => { const t = m.teams[side]; const p = t.on.concat(t.bench).find(q => q.id === id); return p ? p.sn : ''; };
  const goals = m.events.filter(e => e.type === 'goal');
  const win = me.st.goals > op.st.goals || (m.pens && m.pens.winner === x.side), loss = me.st.goals < op.st.goals || (m.pens && m.pens.winner !== x.side);
  app().innerHTML = `<div class="mx">
    <div class="hero" style="--oc:${Game.C(oppId()).color}"><div class="bgc"></div><div class="in">
      <div class="comp">${ic('trophy')} ${esc(Game.compName(x.fx.comp))} · Maç sonucu</div>
      <div class="vs"><div class="t">${crest(x.fx.h, 60)}<b>${esc(m.teams[0].short)}</b></div><div class="mid"><div class="big" style="font-size:46px">${m.teams[0].st.goals}–${m.teams[1].st.goals}</div><div class="d">${m.pens ? `Penaltılar ${m.pens.h}–${m.pens.a}` : m.half >= 3 ? 'Uzatmalarda' : 'Maç sonu'}${m.agg ? '<br>' + esc(m.aggTxt()) : ''}</div></div><div class="t">${crest(x.fx.a, 60)}<b>${esc(m.teams[1].short)}</b></div></div>
      <div class="row wrap" style="justify-content:center;gap:10px">${goals.map(g => `<span class="pill ${g.side === x.side ? 'gold' : ''}">⚽ ${esc(g.sn)} ${g.min}'</span>`).join('')}</div></div></div>
    ${x.att ? `<div class="crowdb ${/ıslık|yuh/i.test(x.crowdFT || '') ? 'neg' : ''}"><span>${ic('squad')}</span><div><b>${x.att.n.toLocaleString('tr-TR')} seyirci · ${esc(Game.C(x.fx.h).stad || '')}</b><div class="sm tx2">${esc(x.crowdFT || '')}</div></div></div>` : ''}
    <div class="card" style="margin-top:12px"><div class="row">${UI.face({ name: nm(motm[1], motm[0].id), img: (Game.P(motm[0].id) || {}).img }, 46)}<div class="grow"><div class="mu xs">Maçın oyuncusu</div><b style="font:700 19px var(--fh)">${esc(nm(motm[1], motm[0].id))}</b></div><span class="rate r-hi" style="font-size:18px;height:32px;min-width:46px">${motm[0].rating.toFixed(1)}</span></div></div>
    <div class="grid2" style="margin-top:12px">${[0, 1].map(s => `<div><div class="sec" style="margin-top:0"><h3>${esc(m.teams[s].short)}</h3></div><div class="card flat list">${res.players[s].slice().sort((a, b) => b.rating - a.rating).map(r => `<div class="li"><span class="grow ell sm">${esc(nm(s, r.id))}${r.goals ? ' ⚽'.repeat(r.goals) : ''}${r.ast ? ' <span class="mu xs">A' + r.ast + '</span>' : ''}${r.inj ? ' <span class="tag inj">Sakat ' + r.inj + 'g</span>' : ''}${r.red ? ' 🟥' : r.yc ? ' 🟨' : ''}</span><span class="mu xs">${r.mins}'</span><span class="rate ${rateCls(r.rating)}">${r.rating.toFixed(1)}</span></div>`).join('')}</div></div>`).join('')}</div>
    <div class="sec"><h2>İstatistikler</h2></div>${statsHtml(m)}
    <button class="btn club wide" style="height:54px;font-size:17px;margin:16px 0" id="ftgo">${x.talks.ft ? 'Devam' : 'Soyunma odasına'}</button></div>`;
  window.scrollTo(0, 0);
  document.getElementById('ftgo').onclick = () => { if (!x.talks.ft) { x.talks.ft = true; talkSheet('ft', () => finish()); } else finish(); };
  if (win && !x.fast) flash('Galibiyet', '', true);
}
function finish() {
  const x = M(); if (!x || x.applied) return; x.applied = true;
  Game.applyResult(x.fx, x.res, true);
  // maçta sakatlanan oyuncular için sağlık ekibi raporu
  for (const r of x.res.players[x.side]) if (r.inj) { const p = Game.P(r.id); Game.mail('Sağlık ekibi', `${p.name} sakatlandı`, `${p.name} maçta sakatlandı ve yaklaşık <b>${r.inj} gün</b> sahalardan uzak kalacak.`, 'med', { pid: p.id }); }
  let post = null; try { if (Game.S.club && Game.makePress && Game.pressSummary) post = Game.makePress('post', x.fx, Game.pressSummary(x.fx, x.m, x.side)); } catch (e) { post = null; }
  window.onresize = null; cancelAnimationFrame(x.raf); UI.match = null; UI.stack = []; UI.view = 'home';
  UI.autosave();
  if (post && post.qs && post.qs.length) UI.pressRoom(post, () => { UI.autosave(); UI.render(); }); else UI.render();
}
function skipToEnd() {
  const x = M(), m = x.m; x.fast = true; x.playing = false; m.teams[x.side].assist = true;
  UI.toast('Maç sonuçlanıyor…', 1200);
  setTimeout(() => { m.runToEnd(); x.prev = null; updHud(); phaseBreak('ft'); }, 30);
}
// taktik ekranından maça dönüş
const _cont = null;
const oldRender = UI.render;
UI.render = function () {
  if (UI._resumeMatch && !UI.match) {
    oldRender();
    const btn = document.querySelector('.btn-go'); if (btn) { btn.textContent = 'Maça dön'; btn.onclick = e => { e.stopPropagation(); const r = UI._resumeMatch; UI._resumeMatch = null; UI.match = r; r.preTab = 'xi'; drawPre(); }; }
    return;
  }
  return oldRender();
};
})();
