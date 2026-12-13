/* Menajer — maç motoru
   Konum tabanlı simülasyon: 22 oyuncu sahada gerçek koordinatlarda hareket eder, topu taşıyan oyuncu her an
   seçeneklerini (pas, orta, şut, çalım, taşıma, uzaklaştırma) taktik, rol, bireysel talimat ve özelliklerine göre tartar.
   Saha: x 0..105, y 0..68. Takım bakışı: takım her zaman +x yönüne hücum ediyormuş gibi hesaplanır. */
(function (G) {
'use strict';
// Türkçe ekler (ünlü uyumu): gen = -nın/-nin/-nun/-nün, acc = -ı/-i/-u/-ü, dat = -a/-e
const TRV = 'aıoueiöüAIOUEİÖÜ';
function lastV(w) { w = String(w).toLocaleLowerCase('tr'); for (let i = w.length - 1; i >= 0; i--) { const c = w[i]; if ('aıoueiöüéáóíúàèêâ'.includes(c)) return ({ é: 'e', á: 'a', ó: 'o', í: 'i', ú: 'u', à: 'a', è: 'e', ê: 'e', â: 'a' })[c] || c; } return 'e'; }
function endsV(w) { const c = String(w).toLocaleLowerCase('tr').slice(-1); return 'aıoueiöüéáóíúy'.includes(c); }
const H4 = v => ({ a: 'ı', ı: 'ı', o: 'u', u: 'u', e: 'i', i: 'i', ö: 'ü', ü: 'ü' })[v] || 'i';
const H2 = v => 'aıou'.includes(v) ? 'a' : 'e';
const sfx = {
  gen: w => w + "'" + (endsV(w) ? 'n' : '') + H4(lastV(w)) + 'n',
  acc: w => w + "'" + (endsV(w) ? 'y' : '') + H4(lastV(w)),
  dat: w => w + "'" + (endsV(w) ? 'y' : '') + H2(lastV(w))
};

const L = 105, W = 68, CY = 34;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sig = x => 1 / (1 + Math.exp(-x));
const hyp = Math.hypot;
function mkRng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------- dizilişler ----------------
const FORMATIONS = {
  '4-2-3-1': ['GK','LB','LCB','RCB','RB','LDM','RDM','LW','AM','RW','ST'],
  '4-3-3':   ['GK','LB','LCB','RCB','RB','DM','LCM','RCM','LW','RW','ST'],
  '4-4-2':   ['GK','LB','LCB','RCB','RB','LM','LCM','RCM','RM','LST','RST'],
  '4-1-4-1': ['GK','LB','LCB','RCB','RB','DM','LM','LCM','RCM','RM','ST'],
  '4-4-1-1': ['GK','LB','LCB','RCB','RB','LM','LCM','RCM','RM','AM','ST'],
  '4-3-1-2': ['GK','LB','LCB','RCB','RB','DM','LCM','RCM','AM','LST','RST'],
  '4-2-2-2': ['GK','LB','LCB','RCB','RB','LDM','RDM','LAM','RAM','LST','RST'],
  '4-3-2-1': ['GK','LB','LCB','RCB','RB','LCM','CM','RCM','LAM','RAM','ST'],
  '3-5-2':   ['GK','LCB','CB','RCB','LWB','DM','LCM','RCM','RWB','LST','RST'],
  '3-4-3':   ['GK','LCB','CB','RCB','LWB','LCM','RCM','RWB','LW','RW','ST'],
  '3-4-2-1': ['GK','LCB','CB','RCB','LWB','LCM','RCM','RWB','LAM','RAM','ST'],
  '5-3-2':   ['GK','LWB','LCB','CB','RCB','RWB','LCM','CM','RCM','LST','RST'],
  '5-4-1':   ['GK','LWB','LCB','CB','RCB','RWB','LM','LCM','RCM','RM','ST'],
  '3-4-1-2': ['GK','LCB','CB','RCB','LWB','LCM','RCM','RWB','AM','LST','RST'],
  '4-5-1':   ['GK','LB','LCB','RCB','RB','LM','LCM','CM','RCM','RM','ST'],
  '4-2-4':   ['GK','LB','LCB','RCB','RB','LDM','RDM','LW','RW','LST','RST'],
};
const SLOT_BASE = { GK:[4,34], LCB:[21,25], RCB:[21,43], CB:[19,34], LB:[24,7], RB:[24,61], LWB:[34,5], RWB:[34,63],
  DM:[35,34], LDM:[37,27], RDM:[37,41], LCM:[47,22], RCM:[47,46], CM:[45,34], AM:[61,34], LAM:[60,23], RAM:[60,45],
  LM:[50,8], RM:[50,60], LW:[65,9], RW:[65,59], ST:[76,34], LST:[74,28], RST:[74,40] };
function slotBase(form, slot) {
  const s = FORMATIONS[form], b = SLOT_BASE[slot].slice();
  const three = s.includes('CB');
  if (three && slot === 'LCB') b[1] = 19; if (three && slot === 'RCB') b[1] = 49;
  const five = three && s.includes('LWB') && (s.includes('LM') || s.filter(x => /CM/.test(x)).length === 3);
  if (five && slot === 'LWB') b[0] = 27; if (five && slot === 'RWB') b[0] = 27;
  if (!s.includes('CM') && !s.includes('DM') && slot === 'LCM') b[1] = 27;
  if (!s.includes('CM') && !s.includes('DM') && slot === 'RCM') b[1] = 41;
  if (form === '4-2-2-2' && slot === 'LAM') { b[1] = 16; } if (form === '4-2-2-2' && slot === 'RAM') { b[1] = 52; }
  return b;
}
const SLOT_POS = { GK:'GK', LCB:'CB', CB:'CB', RCB:'CB', LB:'LB', LWB:'LB', RB:'RB', RWB:'RB', DM:'DM', LDM:'DM', RDM:'DM',
  LCM:'CM', CM:'CM', RCM:'CM', AM:'AM', LAM:'AM', RAM:'AM', LM:'LM', RM:'RM', LW:'LW', RW:'RW', ST:'ST', LST:'ST', RST:'ST' };
const slotGroup = s => ({ GK:'GK', CB:'CB', LB:'FB', RB:'FB', DM:'DM', CM:'CM', AM:'AM', LM:'WM', RM:'WM', LW:'W', RW:'W', ST:'ST' })[SLOT_POS[s]] || 'CM';
const isWB = s => s === 'LWB' || s === 'RWB';

// ---------------- roller ----------------
// p: davranış parametreleri. cross/shoot/dribble/risky/through/long/hold/press çarpan; fwd/drop metre; inside/wide 0..1
const ROLES = {
  GK: [ { id:'gk', n:'Kaleci', d:'Kalesini korur, oyunu basit dağıtır.', p:{} },
        { id:'sk', n:'Libero kaleci', d:'Savunma arkasını süpürür, oyun kurulumuna katılır.', p:{ sweep:1, risky:1.3 } } ],
  CB: [ { id:'cb', n:'Stoper', d:'Önce savunma, topu güvenli oynar.', p:{} },
        { id:'bpd', n:'Oyun kurucu stoper', d:'Uzun ve dikine paslarla oyunu ileri taşır.', p:{ long:1.7, risky:1.5, through:1.4, dribble:1.2 } },
        { id:'stp', n:'Agresif stoper', d:'Hattan çıkıp rakibe erken basar.', p:{ press:1.7, step:5 } } ],
  FB: [ { id:'fbd', n:'Bek (savunma)', d:'Geride kalır, nadiren hücuma çıkar.', p:{ fwd:2, cross:0.7, stay:0.7 } },
        { id:'fbs', n:'Bek (destek)', d:'Dengeli; uygun anda hücuma katılır.', p:{ fwd:13, cross:1 } },
        { id:'fba', n:'Bek (hücum)', d:'Sürekli bindirme yapar, orta açar.', p:{ fwd:24, cross:1.35, overlap:1, wide:0.7 } },
        { id:'wb',  n:'Kanat bek', d:'Kanadın tamamını kullanır, ileride orta açar.', p:{ fwd:30, cross:1.6, overlap:1, wide:1, dribble:1.25 } },
        { id:'ifb', n:'İçeri kat eden bek', d:'Hücumda orta sahaya girer, merkezde pas istasyonu olur. Orta açmaz.', p:{ fwd:10, inside:0.66, cross:0.12, risky:1.15, hold:1.1 } } ],
  DM: [ { id:'anc', n:'Ön libero', d:'Savunmanın önünde sabit durur, boşlukları kapatır.', p:{ fwd:-4, stay:1, press:0.8 } },
        { id:'dlp', n:'Derin oyun kurucu', d:'Stoperlerin arasına düşer, uzun ve dikine paslarla oyunu yönetir.', p:{ drop:7, long:1.6, through:1.7, risky:1.45 } },
        { id:'bwm', n:'Top kazanan', d:'Sürekli basar, sert müdahale eder.', p:{ press:1.8, tackle:1.35 } },
        { id:'hb',  n:'Yarı libero', d:'Topla oynarken stoperlerin arasına girip üçlü savunma kurar.', p:{ drop:14, split:1, risky:1.2 } } ],
  CM: [ { id:'cm',  n:'Merkez orta saha', d:'Her iki yönde dengeli çalışır.', p:{ fwd:6 } },
        { id:'b2b', n:'Box-to-box', d:'İki ceza sahası arasında koşar, şut ve pres yapar.', p:{ fwd:17, shoot:1.35, press:1.25 } },
        { id:'pm',  n:'Oyun kurucu', d:'Yaratıcı pasların merkezi, ara pas arar.', p:{ through:1.7, risky:1.35, hold:1.1 } },
        { id:'mez', n:'Mezzala', d:'Yarı alana kayar, ceza sahasına koşu yapar, çalım dener.', p:{ fwd:15, inside:-0.35, dribble:1.35, shoot:1.25 } } ],
  AM: [ { id:'am',  n:'On numara', d:'Son pası arar, ara paslarla forvetleri besler.', p:{ through:1.85, risky:1.45, shoot:1.2 } },
        { id:'ss',  n:'Gölge forvet', d:'Forvetin arkasından ceza sahasına sızar, golcüdür.', p:{ fwd:13, shoot:1.65, run:1 } },
        { id:'enc', n:'Serbest oyun kurucu', d:'Pozisyon tutmaz, topu bulduğu yere gider.', p:{ roam:7, through:1.6, dribble:1.3 } } ],
  WM: [ { id:'wm',  n:'Kanat orta saha', d:'Kanatta kalır, orta açar ve geri döner.', p:{ cross:1.3, fwd:7, wide:0.55 } },
        { id:'iw',  n:'İçe kat eden kanat', d:'Ters ayağıyla içeri girip şut veya pas arar.', p:{ cutIn:0.8, inside:0.25, shoot:1.45, cross:0.45, dribble:1.3 } },
        { id:'dw',  n:'Savunan kanat', d:'Beki korur, kanatta basar.', p:{ fwd:0, press:1.35, stay:0.5, cross:0.9 } } ],
  W:  [ { id:'w',   n:'Kanat', d:'Çizgiye iner, bol orta açar.', p:{ cross:1.75, wide:0.9, dribble:1.3, fwd:6, cutIn:0.08 } },
        { id:'if',  n:'İçe kat eden forvet', d:'İçeri kat edip kaleye yönelir; şut ve gol arar.', p:{ cutIn:0.88, inside:0.3, shoot:1.75, dribble:1.45, cross:0.3, fwd:10 } },
        { id:'wp',  n:'Kanat oyun kurucu', d:'Kanattan içeri gelip kilit pası arar.', p:{ through:1.55, risky:1.3, inside:0.35, cross:0.85, cutIn:0.5 } } ],
  ST: [ { id:'p',   n:'Golcü', d:'Ceza sahasında yaşar, savunma arkasına koşar.', p:{ shoot:1.5, fwd:6, hold:0.6, press:0.7, run:1 } },
        { id:'tm',  n:'Hedef forvet', d:'Uzun topları ve ortaları indirir, sırtı dönük oynar.', p:{ aerial:2.3, hold:1.45, dribble:0.6 } },
        { id:'f9',  n:'Sahte 9', d:'Orta sahaya düşer, stoperleri dışarı çeker, kanatlara alan açar.', p:{ drop:15, through:1.6, risky:1.3, shoot:0.9 } },
        { id:'cf',  n:'Komple forvet', d:'Her şeyi yapar: şut, pas, top tutma.', p:{ shoot:1.2, dribble:1.15, through:1.15, aerial:1.2 } },
        { id:'pf',  n:'Pres forveti', d:'Önde durmadan basar, savunmayı hata yapmaya zorlar.', p:{ press:1.95 } } ],
};
const DEFAULT_ROLE = { GK:'gk', CB:'cb', FB:'fbs', DM:'anc', CM:'cm', AM:'am', WM:'wm', W:'if', ST:'cf' };
function roleOf(slot, id) { const g = slotGroup(slot); const list = ROLES[g]; return list.find(r => r.id === id) || list.find(r => r.id === DEFAULT_ROLE[g]) || list[0]; }

// bireysel talimatlar
const INS_SCALE = { cross:[0.3,1,2.3], shoot:[0.45,1,1.9], dribble:[0.4,1,1.9], risky:[0.6,1,1.7], press:[0.55,1,1.65] };
function buildParams(slot, roleId, ins) {
  const r = roleOf(slot, roleId);
  const p = Object.assign({ cross:1, shoot:1, dribble:1, risky:1, through:1, long:1, hold:1, press:1, fwd:0, drop:0, inside:0, wide:0, cutIn:0, overlap:0, aerial:1, stay:0, roam:0, tackle:1, run:0, step:0, split:0, sweep:0 }, r.p);
  if (isWB(slot) && r.id === 'fbs') p.fwd += 6;
  ins = ins || {};
  for (const k in INS_SCALE) if (ins[k] != null && ins[k] !== 0) p[k] *= INS_SCALE[k][ins[k] + 1];
  if (ins.inside) { p.inside = Math.max(p.inside, 0.62); p.wide = 0; if (/^(LB|RB|LWB|RWB)$/.test(slot)) { p.cross *= 0.35; } }
  if (ins.wide) { p.wide = 1; p.inside = Math.min(p.inside, 0); }
  if (ins.cutIn) { p.cutIn = 0.88; p.cross *= 0.55; }
  if (ins.byline) { p.cutIn = 0.05; p.cross *= 1.4; p.wide = Math.max(p.wide, 0.8); }
  if (ins.overlap) { p.overlap = 1; p.fwd = Math.max(p.fwd, 24); p.wide = Math.max(p.wide, 0.7); }
  if (ins.fwd) p.fwd += ins.fwd * 11;
  if (ins.tackleHard) p.tackle *= 1.35;
  return p;
}

// ---------------- takım talimatları ----------------
const DEFAULT_TACTIC = () => ({
  formation:'4-2-3-1', mentality:2, passing:1, tempo:1, width:1, approach:'mixed', crossFreq:1, crossStyle:'mixed', focus:'mixed',
  gkDist:'mixed', counter:false, counterPress:false, regroup:false, lineHeight:1, engagement:1, pressing:1, offsideTrap:false,
  tackling:1, tightMark:false, preventCrosses:false, timeWasting:0, slots:[],
  sp: { cornerTarget:'mixed', cornerType:'in', screenGK:true, stayBack:2, edge:true, cornerTakerL:null, cornerTakerR:null, fkTaker:null, penTaker:null,
        fkPref:'mixed', defMark:'mixed', posts:1, upfield:1 }
});

// ---------------- yardımcılar ----------------
const POSN = { GK:'KL', CB:'STP', LB:'SLB', RB:'SĞB', DM:'DOS', CM:'MO', AM:'OOS', LM:'SLO', RM:'SĞO', LW:'SLK', RW:'SĞK', ST:'SF', SS:'SF' };
function shortName(n) { const p = String(n).split(' '); return p.length > 1 ? p[p.length - 1] : n; }
function xgOf(ax, y, header) {
  const dx = L - ax, dy = Math.abs(y - CY), d = hyp(dx, dy);
  const a1 = Math.atan2(CY + 3.66 - y, dx), a2 = Math.atan2(CY - 3.66 - y, dx), ang = Math.abs(a1 - a2);
  let v = sig(-1.55 - 0.115 * d + 2.25 * ang);
  if (header) v *= 0.55;
  return clamp(v, 0.003, 0.8);
}
function threat(ax, y) { const d = hyp(L - ax, (y - CY) * 1.25); return 0.62 * Math.exp(-d / 13) + 0.26 * Math.exp(-d / 30) + 0.025 * ax / L; }
function segDist(px, py, ax, ay, bx, by) { const vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay; const c = (vx * wx + vy * wy) / (vx * vx + vy * vy || 1); const t = clamp(c, 0, 1); return [hyp(px - (ax + t * vx), py - (ay + t * vy)), c]; }

// ---------------- maç ----------------
function Match(home, away, opts) {
  opts = opts || {};
  this.rng = mkRng(opts.seed || (Date.now() & 0xffffffff));
  this.t = 0; this.half = 1; this.state = 'pre'; this.events = []; this.commentary = [];
  this.stoppage = [0, 0]; this.listeners = [];
  this.teams = [this._mkTeam(home, 0), this._mkTeam(away, 1)];
  this.ball = { x: L / 2, y: CY, owner: null, flight: null, z: 0 };
  this.poss = 0; this.lastTouch = null; this.restart = null; this.wait = 0; this.cpUntil = [0, 0]; this.ctUntil = [0, 0];
  this.homeAdv = opts.neutral ? 0 : 1;
  this.ko = !!opts.ko; this.agg = opts.agg || null;
  this.detail = opts.detail !== false;
}
const MP = Match.prototype;
MP._mkTeam = function (t, side) {
  const tac = Object.assign(DEFAULT_TACTIC(), t.tactic || {}); tac.sp = Object.assign(DEFAULT_TACTIC().sp, (t.tactic || {}).sp || {});
  const team = { side, club: t.club, name: t.name, short: t.short || t.name, color: t.color || (side ? '#E5484D' : '#2D6BE4'), ai: !!t.ai, tactic: tac,
    famPoss: t.famPoss != null ? t.famPoss : 0.8, famPress: t.famPress != null ? t.famPress : 0.8, spFam: t.spFam || 0, spTrain: t.spTrain || 0, prep: t.prep || 0,
    on: [], bench: [], subsLeft: t.subs != null ? t.subs : 5, subsMade: 0, fam: t.familiarity != null ? t.familiarity : 0.9,
    st: { goals:0, shots:0, sot:0, xg:0, pass:0, passC:0, cross:0, crossC:0, corners:0, fouls:0, yellow:0, red:0, offside:0, tackles:0, inter:0, poss:0, saves:0, drib:0, bigCh:0, fk:0 } };
  const mk = (pl, slot, idx) => ({ id: pl.id, name: pl.name, sn: pl.sn || shortName(pl.name), num: pl.num || idx + 1, a: pl.a, ca: pl.ca || 100, pos: pl.pos, morale: pl.morale != null ? pl.morale : 60,
    cond: pl.cond != null ? pl.cond : 100, foot: pl.foot || 'R', side, slot, role: null, ins: null, prm: null, x: 0, y: 0, tx: 0, ty: 0, yc: 0, red: false, inj: false, out: false,
    posFit: pl.posFit ? pl.posFit(slot ? SLOT_POS[slot] : pl.pos) : 1, posFitFn: pl.posFit || null, mins: 0, onAt: 0, offAt: null,
    s: { pass:0, passC:0, kp:0, shots:0, sot:0, goals:0, ast:0, cross:0, crossC:0, tck:0, int:0, drib:0, fouls:0, saves:0, touches:0, aerW:0, clr:0, xg:0, err:0, conc:0 } });
  const form = FORMATIONS[tac.formation] || FORMATIONS['4-2-3-1'];
  t.players.slice(0, 11).forEach((pl, i) => { const p = mk(pl, form[i], i); team.on.push(p); });
  (t.bench || []).forEach((pl, i) => team.bench.push(mk(pl, null, 11 + i)));
  this._applyTactic(team);
  return team;
};
MP._applyTactic = function (team) {
  const tac = team.tactic, form = FORMATIONS[tac.formation] || FORMATIONS['4-2-3-1'];
  team.on.forEach((p, i) => {
    if (p.out) return;
    const sl = tac.slots[i] || {};
    p.slot = form[i] || p.slot; p.role = sl.role || DEFAULT_ROLE[slotGroup(p.slot)];
    p.ins = sl.ins || {}; p.prm = buildParams(p.slot, p.role, p.ins); p.base = slotBase(tac.formation, p.slot);
    p.posFit = p.posFitFn ? p.posFitFn(SLOT_POS[p.slot]) : 1;
  });
};
MP.on = function (fn) { this.listeners.push(fn); };
MP.emit = function (ev) { ev.t = this.t; ev.min = this.minute(); this.events.push(ev); for (const f of this.listeners) try { f(ev); } catch (e) {} };
MP.minute = function () { const h = this.half, base = [0, 45, 90, 105][h - 1] * 60, len = (h <= 2 ? 45 : 15) * 60, tt = this.t - base; return tt > len ? ([45, 90, 105, 120][h - 1]) + '+' + Math.ceil((tt - len) / 60) : String(Math.floor((base + tt) / 60) + 1); };
MP.minNum = function () { return Math.min(90, Math.floor(this.t / 60)); };
MP.say = function (txt, kind, side, extra) { const lc = this.commentary[this.commentary.length - 1]; if (lc && lc.txt === txt) return; this.commentary.push(Object.assign({ min: this.minute(), txt, kind: kind || 'n', side, sc: [this.teams[0].st.goals, this.teams[1].st.goals] }, extra || null)); this.emit({ type:'say', txt, kind, side }); };

// takım bakışı dönüşümü
MP.dir = function (side) { return (side === 0) === (this.half % 2 === 1) ? 1 : -1; };
MP.tp = function (side, x, y) { return this.dir(side) > 0 ? [x, y] : [L - x, W - y]; };
MP.fp = function (side, ax, ay) { return this.dir(side) > 0 ? [ax, ay] : [L - ax, W - ay]; };

// efektif özellik
MP.eff = function (p, k) {
  const ev = p._ev || (p._ev = {}); let v = ev[k]; if (v == null) v = ev[k] = G.DB ? G.DB.engAttr(p.ca || 100, p.a[k] || 8) : (p.a[k] || 8); const mor = 0.93 + 0.14 * (p.morale / 100);
  const phys = /^(pac|acc|sta|str|agi|bal|jmp)$/.test(k);
  const cond = phys ? 0.72 + 0.28 * (p.cond / 100) : 0.86 + 0.14 * (p.cond / 100);
  const team = this.teams[p.side];
  const fam = /^(dec|pos|ant|otb|tea|cnc|vis)$/.test(k) ? 0.85 + 0.15 * team.fam : 1;
  const home = (p.side === 0 && this.homeAdv ? 1.025 : 1) * (1 + (team.prep || 0));
  const fit = p.slot === 'GK' || k === 'ref' ? 1 : 0.8 + 0.2 * p.posFit;
  return v * mor * cond * fam * home * fit;
};
MP.active = function (side) { return this.teams[side].on.filter(p => !p.out); };
MP.gk = function (side) { return this.teams[side].on.find(p => !p.out && p.slot === 'GK') || this.active(side)[0]; };

// ---------------- başlama ----------------
MP.kickoff = function (side) {
  this.state = 'play';
  this.teams.forEach(t => t.on.forEach(p => { if (p.out) return; const [ax, ay] = p.base; const k = Math.min(ax * 0.62, 49); const [x, y] = this.fp(t.side, k, ay); p.x = x; p.y = y; p.tx = x; p.ty = y; }));
  const att = this.active(side); const st = att.slice().sort((a, b) => b.base[0] - a.base[0])[0];
  st.x = L / 2; st.y = CY; this.giveBall(st, 0.4);
  const [mx, my] = this.fp(side, 50, CY); this.ball.x = mx; this.ball.y = my;
};
MP.giveBall = function (p, hold) {
  const prev = this.poss;
  this.ball.owner = p; this.ball.flight = null; this.ball.x = p.x; this.ball.y = p.y; this.ball.z = 0;
  if (prev !== p.side) { this.onTurnover(p.side); }
  this.poss = p.side; this.lastTouch = p; p.s.touches++;
  p.hold = hold != null ? hold : this.holdTime(p);
  p.carry = null;
};
MP.onTurnover = function (winner) {
  this.dbg = this.dbg || {}; this.dbg.turn = (this.dbg.turn || 0) + 1;
  const loser = 1 - winner, tl = this.teams[loser].tactic, tw = this.teams[winner].tactic;
  if (tl.counterPress) this.cpUntil[loser] = this.t + 5.5;
  // kontra: yalnızca top kendi yarı sahasında kazanıldığında ve rakip ileri çıkmışken anlamlıdır
  if (tw.counter) { const o = this.ball.owner; const qx = o ? this.tp(winner, o.x, o.y)[0] : 50; const upN = this.active(loser).filter(q => this.tp(winner, q.x, q.y)[0] < 55).length; if (qx < 55 && upN >= 5) this.ctUntil[winner] = this.t + 7; }
};
MP.holdTime = function (p) {
  const tac = this.teams[p.side].tactic; const base = [3.3, 2.3, 1.55][tac.tempo];
  const dec = this.eff(p, 'dec'); let h = base * (1.15 - dec / 20 * 0.4) * (0.6 + this.rng() * 0.8) * p.prm.hold;
  if (this.t < this.ctUntil[p.side]) h *= 0.6;
  if (tac.timeWasting && this.leading(p.side) && this.t > 70 * 60) h *= 1 + tac.timeWasting * 0.4;
  return h;
};
MP.leading = function (side) { return this.teams[side].st.goals > this.teams[1 - side].st.goals; };

// ---------------- adım ----------------
MP.step = function (dt) {
  if (this.state === 'pre') { this.kickoff(0); this.say('Hakem düdüğünü çaldı, maç başladı!', 'whistle'); }
  if (this.state === 'ht' || this.state === 'ft') return;
  this.t += dt;
  const lim = this.half === 1 ? 45 * 60 + this.stoppage[0] : this.half === 2 ? 90 * 60 + this.stoppage[1] : this.half === 3 ? 105 * 60 + 30 : 120 * 60 + 60;
  if (this.half === 1 && this.t >= 44.5 * 60 && !this.stoppage[0]) { this.stoppage[0] = 60 * (1 + Math.floor(this.rng() * 3)); this.say('Dördüncü hakem ' + (this.stoppage[0] / 60) + ' dakika uzatma gösterdi.', 'n'); }
  if (this.half === 2 && this.t >= 89.5 * 60 && !this.stoppage[1]) { const ev = this.events.filter(e => e.type === 'goal' || e.type === 'sub' || e.type === 'card' || e.type === 'injury').length; this.stoppage[1] = 60 * clamp(2 + Math.floor(ev / 4 + this.rng() * 2), 2, 7); this.say('Dördüncü hakem ' + (this.stoppage[1] / 60) + ' dakika uzatma gösterdi.', 'n'); }
  if (this.t >= lim && !this.ball.flight && !this.restart?.critical) {
    if (this.half === 1) { this.state = 'ht'; this.t = 45 * 60 + this.stoppage[0]; this.say('İlk yarı sona erdi. ' + this.scoreTxt(), 'whistle'); this.emit({ type:'ht' }); return; }
    if (this.half === 2 && this.ko && this.tied()) { this.state = 'etb'; this.say('Normal süre sona erdi: ' + this.scoreTxt() + '. Eşitlik bozulmadı, uzatmalar oynanacak.', 'whistle'); this.emit({ type:'etb' }); return; }
    if (this.half === 3) { this.half = 4; this.t = 105 * 60; this.teams.forEach(t => t.on.forEach(p => { if (!p.out) p.cond = Math.min(100, p.cond + 2); })); this.kickoff(0); this.say('Uzatmaların ilk yarısı bitti. Takımlar taraf değiştirdi. ' + this.scoreTxt(), 'whistle'); return; }
    if (this.half === 4 && this.tied()) { this.shootout(); }
    this.state = 'ft'; this.say('Maç sona erdi! ' + this.scoreTxt() + (this.pens ? ' (Penaltılar: ' + this.pens.h + '–' + this.pens.a + ')' : ''), 'whistle'); this.emit({ type:'ft' }); this.finish(); return;
  }
  this.teams[this.poss].st.poss += dt;
  this.teams.forEach(t => t.on.forEach(p => { if (!p.out) p.mins += dt / 60; }));
  if (this.wait > 0) { this.wait -= dt; this.moveAll(dt, true); if (this.wait <= 0 && this.restart) this.doRestart(); return; }
  this.targets();
  this.moveAll(dt);
  this.fatigue(dt);
  this.aiManage();
  const b = this.ball;
  if (b.flight) { this.flightStep(dt); return; }
  if (b.owner) { this.ownerStep(dt); return; }
  this.looseStep();
};
MP.scoreTxt = function () { return this.teams[0].short + ' ' + this.teams[0].st.goals + '–' + this.teams[1].st.goals + ' ' + this.teams[1].short; };
MP.resumeSecondHalf = function () { if (this.state !== 'ht') return; this.half = 2; this.t = 45 * 60; this.teams.forEach(t => t.on.forEach(p => { if (!p.out) p.cond = Math.min(100, p.cond + 6); })); this.kickoff(1); this.say('İkinci yarı başladı.', 'whistle'); };
MP.tied = function () { const a = this.agg || [0, 0]; return this.teams[0].st.goals + a[0] === this.teams[1].st.goals + a[1]; };
MP.aggTxt = function () { const a = this.agg; if (!a) return ''; return 'Toplam: ' + (this.teams[0].st.goals + a[0]) + '–' + (this.teams[1].st.goals + a[1]); };
MP.resumeExtraTime = function () { if (this.state !== 'etb') return; this.half = 3; this.t = 90 * 60; this.teams.forEach(t => { t.subsLeft += 1; t.on.forEach(p => { if (!p.out) p.cond = Math.min(100, p.cond + 4); }); }); this.kickoff(1); this.say('Uzatmalar başladı. Takımlara birer ek oyuncu değişikliği hakkı verildi.', 'whistle'); };
MP.shootout = function () {
  const order = side => this.active(side).slice().sort((a, b) => (b.a.pen * 1.2 + b.a.cmp) - (a.a.pen * 1.2 + a.a.cmp));
  const tk = [order(0), order(1)], gk = [this.gk(0), this.gk(1)];
  const seq = [], sc = [0, 0];
  const kick = (s, i) => { const p = tk[s][i % tk[s].length], g = gk[1 - s]; const pr = clamp(0.76 + (p.a.pen - 10) * 0.012 + (p.a.cmp - 10) * 0.008 - ((g ? g.a.ref : 10) - 10) * 0.009 - (p.cond < 50 ? 0.04 : 0), 0.5, 0.93); const ok = this.rng() < pr; if (ok) sc[s]++; seq.push({ side: s, pid: p.id, sn: p.sn, ok }); };
  for (let i = 0; i < 5; i++) { for (const s of [0, 1]) { kick(s, i); const left = [5 - i - 1 + (s === 0 ? 1 : 0), 5 - i - 1]; if (sc[0] + left[0] < sc[1] || sc[1] + left[1] < sc[0]) break; } if (sc[0] + (4 - i) < sc[1] || sc[1] + (4 - i) < sc[0]) break; }
  let i = 5; while (sc[0] === sc[1] && i < 30) { kick(0, i); kick(1, i); i++; }
  this.pens = { seq, h: sc[0], a: sc[1], winner: sc[0] > sc[1] ? 0 : 1 };
  this.say('Penaltı atışları: ' + seq.map(k => (k.ok ? '✓ ' : '✗ ') + k.sn).join(', '), 'big');
  this.emit({ type:'pens', pens: this.pens });
};
MP.runToEnd = function () { let guard = 0; while (this.state !== 'ft' && guard++ < 60000) { if (this.state === 'ht') this.resumeSecondHalf(); if (this.state === 'etb') this.resumeExtraTime(); this.step(0.5); } return this; };

// ---------------- konumlanma ----------------
MP.offLine = function (defSide) { // savunan takımın son ikinci oyuncusunun x'i (savunan takım bakışında)
  const xs = this.active(defSide).map(p => this.tp(defSide, p.x, p.y)[0]).sort((a, b) => a - b);
  return xs[1] != null ? xs[1] : 20;
};
MP.targets = function () {
  const b = this.ball;
  const ownerSide = b.owner ? b.owner.side : (b.flight ? b.flight.side : this.poss);
  for (const team of this.teams) {
    const side = team.side, tac = team.tactic, att = side === ownerSide;
    const [qx, qy] = this.tp(side, b.x, b.y);
    const width = [0.8, 1, 1.18][tac.width], push = [-11, -5, 0, 5, 9][tac.mentality];
    const lineAdj = [-10, 0, 9][tac.lineHeight];
    const oppLine = 105 - this.offLine(1 - side); // rakip savunma çizgisi (bu takım bakışında)
    const phase = clamp((qx - 28) / 42, 0, 1);
    const pressers = att ? [] : this.pressers(side);
    // ceza sahası savunması: tehlikeli rakiplere kale tarafından adam tut
    const guard = new Map();
    if (!att && qx < 40) {
      const myGoal = [0, CY];
      const foes = this.active(1 - side).map(o => { const [ox, oy] = this.tp(side, o.x, o.y); return { o, ox, oy, d: hyp(ox, oy - CY) }; }).filter(f => f.d < 34).sort((u, v) => u.d - v.d);
      const free = team.on.filter(p => !p.out && p.slot !== 'GK' && !pressers.includes(p));
      for (const f of foes) {
        if (!free.length) break;
        let bi = 0, bd = 1e9; free.forEach((p, i) => { const [px, py] = this.tp(side, p.x, p.y); const dd = hyp(px - f.ox, py - f.oy) + (/CB|LB|RB|WB|DM/.test(p.slot) ? -4 : 0); if (dd < bd) { bd = dd; bi = i; } });
        const p = free.splice(bi, 1)[0];
        const k = (f.o === b.owner) ? 2.4 : (team.tactic.tightMark ? 0.9 : 1.4);
        const vx = myGoal[0] - f.ox, vy = myGoal[1] - f.oy, vl = hyp(vx, vy) || 1;
        guard.set(p, [f.ox + vx / vl * k, f.oy + vy / vl * k]);
      }
      for (const p of free) guard.set(p, [clamp(qx * 0.45 + 6, 7, 22), CY + (qy - CY) * 0.3 + (p.base[1] - CY) * 0.35]);
    }
    for (const p of team.on) {
      if (p.out) continue;
      const pr = p.prm, [bx, by] = p.base; let x, y;
      if (p === b.owner) { this.carryTarget(p); continue; }
      if (p.slot === 'GK') {
        if (att) { x = clamp(5 + (qx - 25) * 0.16 + (pr.sweep ? 6 : 0), 4, pr.sweep ? 28 : 18); y = CY + (qy - CY) * 0.1; }
        else { const base = 3.5 + (tac.lineHeight === 2 ? 4 : 0) + (pr.sweep ? 5 : 0); x = clamp(base + (qx < 30 ? (qx - 10) * 0.05 : 0) + Math.max(0, qx - 55) * 0.05, 1.5, 22); y = CY + (qy - CY) * 0.18; }
      } else if (att) {
        x = bx + (qx - 45) * 0.52 + push + pr.fwd * phase - pr.drop * phase;
        y = CY + (by - CY) * width;
        if (pr.inside) y += (CY - y) * pr.inside * Math.max(phase, 0.55);
        if (pr.wide) { const tl = by < CY ? 3 : 65; y += (tl - y) * pr.wide * phase * 0.75; }
        if (pr.overlap && (qy < CY) === (by < CY) && qx > 50) x = Math.max(x, qx + 4);
        if (pr.split && qx < 60) { x = Math.min(x, 24); y = CY + (by - CY) * 0.4; }
        if (pr.stay) x -= pr.stay * 8 * phase;
        y += (qy - CY) * 0.16;
        if (pr.roam) { x += Math.sin(this.t / 7 + p.num) * pr.roam; y += Math.cos(this.t / 9 + p.num) * pr.roam; }
        // savunma oyuncuları geri tutma: hücumda bile topun arkasında kal
        if (/CB/.test(p.slot)) x = Math.min(x, qx - 6, 58 + push);
        // ofsayt sınırı
        const runner = pr.run && this.t < (p.runUntil || 0);
        if (x > oppLine - 0.6 && !runner) x = oppLine - 0.6 - (p.num % 3) * 0.4;
        if (runner) x = Math.min(oppLine + 9, 100);
        x = clamp(x, 6, 101);
      } else {
        const def = /CB|LB|RB|LWB|RWB/.test(p.slot);
        x = bx * 0.86 + (qx - 50) * 0.52 + (def ? lineAdj : lineAdj * 0.55) - 3 + push * 0.3;
        if (tac.regroup && this.t < (this.cpUntil[1 - side] || 0) + 4) x -= 4;
        y = CY + (by - CY) * 0.76 + (qy - CY) * 0.42;
        if (def) x = Math.max(clamp(x, 7, 60), Math.min(qx - 18, 40) * (tac.lineHeight === 0 ? 0.6 : 0.75));
        x = clamp(x, 3, qx + 6);
        // markaj
        const opp = this.nearestOpp(p, 12, true);
        if (opp && (def || qx < 30)) { const k = (tac.tightMark ? 0.55 : 0.3) + (qx < 26 ? 0.3 : 0); const [ox, oy] = this.tp(side, opp.x, opp.y); x += (ox - x - 1.5) * k; y += (oy - y) * k; }
        if (guard.has(p)) { [x, y] = guard.get(p); }
        if (pressers.includes(p) && b.owner) { const [ox, oy] = this.tp(side, b.owner.x, b.owner.y); x = ox - 1.2; y = oy + (CY - oy) * 0.06; }
        // ortaları engelle: kanattaki rakibe yaklaş
        if (tac.preventCrosses && /LB|RB|LM|RM|LW|RW|LWB|RWB/.test(p.slot) && b.owner && Math.abs(qy - CY) > 14 && (qy < CY) === (by < CY)) { x += (qx - 2 - x) * 0.4; y += (qy - y) * 0.5; }
        x = clamp(x, 2, 103);
      }
      const [ax, ay] = this.fp(side, x, clamp(y, 1.5, 66.5)); p.tx = ax; p.ty = ay;
    }
  }
};
MP.pressers = function (side) {
  const tac = this.teams[side].tactic, b = this.ball;
  if (!b.owner || b.owner.side === side) return [];
  const [qx] = this.tp(side, b.x, b.y);
  const cp = this.t < this.cpUntil[side];
  const zone = [36, 62, 120][tac.engagement];
  if (qx > zone && !cp) {
    // blok dışında: yalnızca çok yakındaki oyuncu topa çıkar
    const near = this.active(side).filter(p => p.slot !== 'GK').map(p => [p, hyp(p.x - b.x, p.y - b.y)]).sort((a, c) => a[1] - c[1]);
    return near[0] && near[0][1] < 6 ? [near[0][0]] : [];
  }
  const inten = (cp ? 1.6 : [0.65, 1, 1.45][tac.pressing]) * (0.7 + 0.4 * this.teams[side].famPress);
  const near = this.active(side).filter(p => p.slot !== 'GK').map(p => [p, hyp(p.x - b.x, p.y - b.y) / (p.prm.press * inten)]).sort((a, c) => a[1] - c[1]);
  const n = (cp || inten >= 1.4) && qx > 25 ? 2 : 1;
  return near.slice(0, n).filter(e => e[1] < 22).map(e => e[0]);
};
MP.nearestOpp = function (p, maxD, any) {
  let best = null, bd = maxD || 99;
  for (const o of this.teams[1 - p.side].on) { if (o.out) continue; const d = hyp(o.x - p.x, o.y - p.y); if (d < bd) { bd = d; best = o; } }
  return best;
};
MP.pressureOn = function (p) { let bd = 99; for (const o of this.teams[1 - p.side].on) { if (o.out) continue; const d = hyp(o.x - p.x, o.y - p.y); if (d < bd) bd = d; } return bd; };
MP.moveAll = function (dt, slow) {
  for (const t of this.teams) for (const p of t.on) {
    if (p.out) continue;
    const dx = p.tx - p.x, dy = p.ty - p.y, d = hyp(dx, dy); if (d < 0.05) continue;
    let v = (5.0 + this.eff(p, 'pac') * 0.15) * (slow ? 0.5 : 1);
    if (d < 4) v *= 0.55 + d * 0.11;
    const s = Math.min(d, v * dt); p.x += dx / d * s; p.y += dy / d * s;
    p.sprint = v > 6 && d > 4;
  }
  if (this.ball.owner) { this.ball.x = this.ball.owner.x; this.ball.y = this.ball.owner.y; }
};
MP.fatigue = function (dt) {
  for (const t of this.teams) { const inten = [0.85, 1, 1.4][t.tactic.pressing] * (t.tactic.counterPress ? 1.1 : 1) * [0.95, 1, 1.08][t.tactic.engagement] * ([0.92, 1, 1.08][t.tactic.tempo]);
    for (const p of t.on) { if (p.out) continue; const sta = this.eff(p, 'sta');
      const loss = dt / 60 * (p.slot === 'GK' ? 0.05 : 0.30) * (1.45 - sta / 20 * 0.85) * inten * (p.sprint ? 1.5 : 0.85);
      p.cond = Math.max(15, p.cond - loss); } }
};

// ---------------- topa sahip oyuncu ----------------
MP.carryTarget = function (p) {
  if (!p.carry) { p.tx = p.x; p.ty = p.y; return; }
  const [cx, cy] = this.fp(p.side, p.carry[0], p.carry[1]); p.tx = cx; p.ty = cy;
};
MP.ownerStep = function (dt) {
  const p = this.ball.owner;
  // pres ve top kapma
  const tac = this.teams[1 - p.side].tactic;
  for (const d of this.teams[1 - p.side].on) {
    if (d.out || d.slot === 'GK') continue;
    const dd = hyp(d.x - p.x, d.y - p.y); if (dd > 1.9 || (d.beatenUntil || 0) > this.t) continue;
    const [dqx] = this.tp(d.side, p.x, p.y);
    const rate = 0.11 * (0.8 + 0.3 * this.teams[d.side].famPress) * dt / 0.5 * [0.7, 1, 1.22][tac.tackling] * d.prm.tackle * (d.pressing ? 0.75 : 1) * (dqx < 20 ? 1.8 : dqx < 35 ? 1.3 : 1);
    if (this.rng() > rate) continue;
    this.tackle(d, p); return;
  }
  p.hold -= dt;
  if (p.carry) { const [ax, ay] = this.tp(p.side, p.x, p.y); if (hyp(ax - p.carry[0], ay - p.carry[1]) < 1) p.carry = null; }
  if (this.pressureOn(p) < 2.2) p.hold -= dt * 0.8;
  if (p.hold <= 0) this.decide(p);
};
MP.tackle = function (d, p) {
  const tac = this.teams[d.side].tactic;
  const att = this.eff(d, 'tck') * 0.6 + this.eff(d, 'pos') * 0.2 + this.eff(d, 'str') * 0.2;
  const dfn = this.eff(p, 'dri') * 0.45 + this.eff(p, 'agi') * 0.2 + this.eff(p, 'str') * 0.2 + this.eff(p, 'bal') * 0.15;
  const hard = [0.75, 1, 1.45][tac.tackling] * d.prm.tackle;
  const foulP = clamp(0.1 * hard * (0.6 + this.eff(d, 'agg') / 20 * 0.8) * (1.3 - this.eff(d, 'tck') / 20 * 0.6), 0.02, 0.4);
  const [pax, pay] = this.tp(p.side, p.x, p.y); const inBoxT = pax > 88.5 && Math.abs(pay - CY) < 20.16;
  const foulP2 = inBoxT ? foulP * 0.18 : pax > 75 ? foulP * 0.7 : foulP;
  const r = this.rng();
  if (r < foulP2) { this.foul(d, p, hard); return; }
  const win = sig((att - dfn) / 3.2 - 0.2);
  if (this.rng() < win) {
    d.s.tck++; this.teams[d.side].st.tackles++;
    if (this.rng() < 0.7) this.giveBall(d); else this.loose(d.x, d.y, 4);
    if (this.detail && this.rng() < 0.25) this.say(d.sn + ' araya girip topu kaptı.', 'def', d.side);
  } else { d.beatenUntil = this.t + 1.6; p.s.drib++; this.teams[p.side].st.drib++; if (p.hold > 0.5) p.hold = 0.5; }
};
MP.foul = function (d, p, hard) {
  d.s.fouls++; this.teams[d.side].st.fouls++;
  const [ax, ay] = this.tp(p.side, p.x, p.y);
  let card = null; const cp = 0.09 * hard * (0.5 + this.eff(d, 'agg') / 20) + (ax > 70 ? 0.08 : 0);
  if (this.rng() < cp * 0.06) card = 'red'; else if (this.rng() < cp) card = 'yellow';
  if (card === 'yellow') { d.yc++; this.teams[d.side].st.yellow++; if (d.yc >= 2) card = 'red2'; }
  if (card === 'red' || card === 'red2') { this.teams[d.side].st.red++; this.sendOff(d); }
  this.say(d.sn + ', ' + p.sn + ' karşısında faul yaptı.' + (card === 'yellow' ? ' Sarı kart!' : card === 'red2' ? ' İkinci sarıdan kırmızı kart!' : card === 'red' ? ' Direkt kırmızı kart!' : ''), card ? 'card' : 'n', d.side, card ? { card } : null);
  if (card) this.emit({ type:'card', card, side: d.side, pid: d.id, name: d.name });
  // sakatlık riski
  if (this.rng() < 0.035 * hard) this.injure(p);
  const inBox = ax > 88.5 && Math.abs(ay - CY) < 20.16;
  if (inBox) { this.setRestart({ type:'pen', side: p.side, at:[94, CY], critical:true }, 2.5); this.say('Penaltı!', 'big', p.side); return; }
  this.setRestart({ type:'fk', side: p.side, at:[ax, ay] }, ax > 68 ? 2 : 1);
};
MP.sendOff = function (p) { p.red = true; p.out = true; p.offAt = this.t; this.emit({ type:'sendoff', side:p.side, pid:p.id }); if (this.ball.owner === p) this.ball.owner = null; };
MP.injure = function (p) {
  if (p.inj) return; p.inj = true; const sev = this.rng(); p.injDays = sev < 0.6 ? 3 + Math.floor(this.rng() * 8) : sev < 0.9 ? 10 + Math.floor(this.rng() * 25) : 30 + Math.floor(this.rng() * 90);
  this.say(p.sn + ' acı içinde yerde, sakatlandı gibi görünüyor.', 'inj', p.side); this.emit({ type:'injury', side:p.side, pid:p.id, name:p.name });
  if (this.teams[p.side].ai) this.autoSub(p.side, p);
};

// ---------------- karar ----------------
MP.decide = function (p) {
  const side = p.side, team = this.teams[side], tac = team.tactic, pr = p.prm;
  const [ax, ay] = this.tp(side, p.x, p.y);
  const press = this.pressureOn(p);
  const cands = [];
  const risk = [0.75, 0.88, 1, 1.13, 1.28][tac.mentality] * pr.risky * (this.t < this.ctUntil[side] ? 1.35 : 1);
  const aExp = 4.6 / risk;
  const dirness = [0.6, 1, 1.4][tac.passing] * (this.t < this.ctUntil[side] ? 1.6 : 1);
  const curT = threat(ax, ay);
  const oppSide = 1 - side;
  const opps = this.active(oppSide).map(o => { const [ox, oy] = this.tp(side, o.x, o.y); return { o, x: ox, y: oy }; });
  const oppLine = 105 - this.offLine(oppSide);
  const isGK = p.slot === 'GK';
  // ---- paslar
  for (const r of this.active(side)) {
    if (r === p) continue;
    let [rx, ry] = this.tp(side, r.x, r.y);
    if (r.slot === 'GK' && (ax > 40 || press > 4)) continue;
    let d = hyp(rx - ax, ry - ay); if (d < 3 || d > 65) continue;
    let type = d < 18 ? 's' : d < 32 ? 'm' : 'l';
    if (isGK) { if (tac.gkDist === 'short' && d > 35) continue; if (tac.gkDist === 'long' && d < 30) continue; }
    // ara pas: savunma arkasına koşu
    let through = false;
    if (rx > oppLine - 6 && rx < oppLine + 1 && ax < rx && r.slot !== 'GK' && /ST|AM|W|LM|RM|LST|RST|LAM|RAM|LW|RW/.test(r.slot)) {
      const tx = Math.min(oppLine + 9, 99), ty = ry + (CY - ry) * 0.15;
      if (hyp(tx - ax, ty - ay) < 50) { through = true; rx = tx; ry = ty; d = hyp(rx - ax, ry - ay); type = 't'; }
    }
    const ps = this.passProb(p, r, ax, ay, rx, ry, type, opps, press);
    const v = threat(rx, ry) - curT;
    let w = through ? Math.pow(ps, aExp) * Math.exp(v * 5) : Math.pow(ps, aExp) * Math.exp(v * 7 * dirness + 0.016 * dirness * clamp(rx - ax, -15, 25));
    if (tac.passing === 0) { if (d < 16) w *= 1.45; else if (d > 28) w *= 0.5; }
    if (tac.passing === 2) { if (d > 28) w *= 1.6; if (rx - ax > 15) w *= 1.2; if (d < 14) w *= 0.7; }
    if (type === 'l') w *= pr.long * 0.55;
    if (through) w *= 0.2 * clamp((105 - oppLine) / 38, 0.6, 1.8) * pr.through * (this.eff(p, 'vis') / 13) * (r.prm.run ? 1.3 : 1) * (tac.passing === 0 ? 0.8 : 1);
    if (tac.focus !== 'mixed') { const ch = ry < 22 ? 'left' : ry > 46 ? 'right' : 'center'; if (ch === tac.focus) w *= 1.6; }
    if (rx < ax - 5) w *= (tac.tempo === 2 ? 0.7 : 1) * (ax > 70 ? 0.85 : 1);
    if (r.prm.overlap && rx > ax + 2 && Math.abs(ry - CY) > Math.abs(ay - CY) - 2) w *= 1.9;
    if (r.prm.inside && ax < 50) w *= 1.25;
    if (r.prm.split && ax < 40) w *= 1.3;
    if (isGK && /CB/.test(r.slot) && tac.gkDist === 'short') w *= 2.0;
    if (r.slot === 'GK') w *= 0.35;
    if (team.st.goals > this.teams[oppSide].st.goals && this.t > 80 * 60 && rx < ax) w *= 1.3;
    cands.push({ k: 'pass', r, rx, ry, ps, type, through, w });
  }
  // ---- maç ritmi: çok şut atan takımın karşısında rakip kapanır, hiç şut bulamayan takım daha istekli olur
  const expSh = 2 + 13 * Math.min(this.t, 5400) / 5400; const shRatio = (team.st.shots + 2) / expSh;
  const rhythm = clamp(Math.pow(shRatio, -0.9), 0.3, 2.4);
  // ---- şut
  const goalD = hyp(L - ax, ay - CY);
  if (goalD < 34 && !isGK) {
    const xg = xgOf(ax, ay) * (press < 1.6 ? 0.6 : press < 3 ? 0.85 : 1);
    let w = Math.pow(xg, 1.2) * 3.4 * pr.shoot;
    if (goalD > 18) w *= (this.eff(p, 'lon') / 12) * (tac.approach === 'shootSight' ? 2.2 : tac.approach === 'workBox' ? 0.3 : 1);
    if (tac.approach === 'workBox' && xg < 0.07) w *= 0.4;
    w *= [0.75, 0.85, 1, 1.12, 1.25][tac.mentality] * rhythm;
    cands.push({ k: 'shot', w, xg });
  }
  // ---- orta
  const wide = Math.abs(ay - CY);
  const earlyOk = tac.crossStyle === 'early' || (p.ins && p.ins.cross === 1);
  if (wide > 12 && ax > (earlyOk ? 57 : 70) && !isGK) {
    const nBox = this.active(side).filter(q => { if (q === p) return false; const [qx, qy] = this.tp(side, q.x, q.y); return qx > 86 && Math.abs(qy - CY) < 19; }).length;
    if (nBox > 0) {
      let w = 0.3 * Math.pow(nBox, 0.75) * [0.15, 1, 1.75][tac.crossFreq] * pr.cross * (this.eff(p, 'cro') / 13);
      if (tac.crossStyle === 'early' && ax < 86) w *= 1.8;
      if (ax > 92) w *= 1.4;
      if (pr.inside > 0.4) w *= 0.35;
      cands.push({ k: 'cross', w: w * Math.min(1.3, rhythm) });
    }
  }
  // ---- taşıma / çalım
  if (!isGK) {
    let cone = 99; for (const o of opps) { if (o.x > ax - 1 && Math.abs(o.y - ay) < (o.x - ax) * 0.8 + 3) { const dd = hyp(o.x - ax, o.y - ay); if (dd < cone) cone = dd; } }
    let dirY = 0;
    if (pr.cutIn && wide > 10) dirY = (CY - ay) > 0 ? 1 : -1;
    const cutting = pr.cutIn > 0.5 && wide > 9 && ax > 55;
    if (cone > 7) {
      const len = clamp(cone - 4, 4, 12);
      const cx = Math.min(ax + len * (cutting ? 0.6 : 1), 102), cy = clamp(ay + (cutting ? dirY * len * 0.7 : (CY - ay) * 0.12), 2, 66);
      let w = 0.55 * (0.5 + this.eff(p, 'dri') / 20) * Math.exp((threat(cx, cy) - curT) * 7) * Math.sqrt(pr.dribble) * (cutting ? 1.5 : 1);
      if (/CB/.test(p.slot)) w *= pr.dribble > 1 ? 0.8 : 0.4;
      cands.push({ k: 'carry', cx, cy, w });
    } else if (cone < 4.5) {
      const take = (this.eff(p, 'dri') + this.eff(p, 'agi') + this.eff(p, 'fla') * 0.5) / 2.5;
      let w = 0.07 * pr.dribble * (take / 12) * (ax > 60 ? 1.2 : 0.5) * (cutting ? 1.5 : 1);
      if (/CB|GK/.test(p.slot)) w *= 0.2;
      const cx = Math.min(ax + 7 * (cutting ? 0.5 : 1), 102), cy = clamp(ay + (cutting ? dirY * 6 : (this.rng() - 0.5) * 6), 2, 66);
      cands.push({ k: 'takeon', cx, cy, w });
    }
  }
  // ---- uzaklaştır
  // baskı altında kendi yarısında güvenli oyna: uzaklaştır / uzun oyna
  if (ax < 38 && press < 3.2) { const danger = ax < 22 ? 2.2 : ax < 30 ? 1.4 : 0.8; cands.push({ k: 'clear', w: 0.32 * danger * (press < 1.5 ? 2.4 : press < 2.4 ? 1.5 : 1) * (tac.passing === 2 ? 1.5 : tac.passing === 0 ? 0.6 : 1) * (isGK ? 1.5 : 1) }); }
  if (!cands.length) cands.push({ k: 'clear', w: 1 });
  // seçim: karar özelliği yüksekse en iyiyi daha sık seçer
  const sharp = (0.75 + this.eff(p, 'dec') / 20 * 0.7 * (0.8 + 0.2 * team.fam)) * (tac.tempo === 2 ? 0.85 : 1);
  let tot = 0; for (const c of cands) { c.w = Math.pow(Math.max(c.w, 1e-6), sharp); tot += c.w; }
  let r = this.rng() * tot, pick = cands[cands.length - 1];
  for (const c of cands) { r -= c.w; if (r <= 0) { pick = c; break; } }
  this.execute(p, pick, ax, ay, opps);
};
MP.passProb = function (p, r, ax, ay, rx, ry, type, opps, press) {
  const d = hyp(rx - ax, ry - ay);
  let ps = { s: 0.965, m: 0.9, l: 0.74, t: 0.6 }[type];
  const skill = (this.eff(p, 'pas') * 0.55 + this.eff(p, 'tec') * 0.2 + this.eff(p, (type === 'l' || type === 't') ? 'vis' : 'dec') * 0.25) / 20;
  ps += (skill - 0.6) * 0.38 - d * 0.0012;
  if (press < 2) ps -= 0.09; else if (press < 4) ps -= 0.035;
  ps += (this.teams[p.side].famPoss - 0.75) * 0.07;
  const tmp = this.teams[p.side].tactic.tempo; if (tmp === 2) ps -= 0.035; else if (tmp === 0) ps += 0.015;
  let keep = 1;
  for (const o of opps) {
    const [dl, c] = segDist(o.x, o.y, ax, ay, rx, ry); if (c < 0.05 || c > 1.05) continue;
    const reach = 1.0 + (type === 'l' ? 0.3 : 0.8) + this.eff(o.o, 'ant') / 20 * 1.0;
    if (dl < reach) keep *= 1 - (reach - dl) / reach * (0.55 + this.eff(o.o, 'ant') / 20 * 0.25) * (type === 'l' ? 0.6 : 1);
  }
  ps *= keep;
  let rd = 99; for (const o of opps) { const dd = hyp(o.x - rx, o.y - ry); if (dd < rd) rd = dd; }
  if (type !== 't') { if (rd < 1.4) ps -= 0.14; else if (rd < 3) ps -= 0.05; }
  else { ps += (this.eff(r, 'otb') + this.eff(r, 'acc')) / 40 * 0.2 - 0.1; const dl = this.teams[1 - p.side].tactic.lineHeight; ps += dl === 2 ? 0.12 : dl === 0 ? -0.08 : 0; }
  ps += (this.eff(r, 'fir') - 11) / 20 * 0.08;
  if (rx > 86 && Math.abs(ry - CY) < 21) ps *= 0.85; else if (rx > 72) ps *= 0.9;
  return clamp(ps, 0.03, 0.985);
};

MP.execute = function (p, c, ax, ay, opps) {
  this.dbg = this.dbg || {}; const z = ax < 35 ? 'D' : ax < 70 ? 'M' : ax < 88 ? 'F' : 'B'; this.dbg[c.k + z] = (this.dbg[c.k + z] || 0) + 1;
  const side = p.side, team = this.teams[side];
  if (c.k === 'pass') return this.doPass(p, c, ax, ay, opps);
  if (c.k === 'shot') return this.doShot(p, ax, ay, false);
  if (c.k === 'cross') return this.doCross(p, ax, ay);
  if (c.k === 'carry') { p.carry = [c.cx, c.cy]; p.hold = 1.2 + this.rng() * 1.2; return; }
  if (c.k === 'takeon') {
    const d = this.nearestOpp(p, 6); if (!d) { p.carry = [c.cx, c.cy]; p.hold = 1; return; }
    const att = this.eff(p, 'dri') * 0.45 + this.eff(p, 'agi') * 0.2 + this.eff(p, 'acc') * 0.15 + this.eff(p, 'fla') * 0.1 + this.eff(p, 'tec') * 0.1;
    const df = this.eff(d, 'tck') * 0.35 + this.eff(d, 'mar') * 0.15 + this.eff(d, 'pos') * 0.2 + this.eff(d, 'acc') * 0.15 + this.eff(d, 'agi') * 0.15;
    if (this.rng() < sig((att - df) / 2.6 - (ax > 75 ? 0.75 : 0.45))) {
      p.s.drib++; team.st.drib++; d.beatenUntil = this.t + 1.5; p.carry = [Math.min(c.cx, ax + 4.5), c.cy]; p.hold = 0.9;
      if (this.detail && ax > 65) this.say(p.sn + ' ' + sfx.acc(d.sn) + ' çalımla geçti!', 'att', side);
    } else {
      const tac = this.teams[d.side].tactic; const hard = [0.75, 1, 1.4][tac.tackling] * d.prm.tackle;
      { const [qax, qay] = this.tp(p.side, p.x, p.y); const ib = qax > 88.5 && Math.abs(qay - CY) < 20.16; if (this.rng() < 0.16 * hard * (ib ? 0.15 : 1)) return this.foul(d, p, hard); }
      d.s.tck++; this.teams[d.side].st.tackles++; p.s.err++;
      if (this.rng() < 0.65) this.giveBall(d); else this.loose(p.x, p.y, 3);
    }
    return;
  }
  if (c.k === 'clear') {
    p.s.clr++;
    const [tx, ty] = [clamp(ax + 35 + this.rng() * 25, 40, 100), clamp(ay + (this.rng() - 0.5) * 40, 4, 64)];
    if (this.rng() < 0.22) { this.setRestart({ type:'throw', side: 1 - side, at:[clamp(105 - tx, 5, 100), ty < CY ? 0 : 68] }, 1.5); return; }
    this.longBall(p, tx, ty, 'clear');
  }
};
MP.doPass = function (p, c, ax, ay, opps) {
  const side = p.side, team = this.teams[side];
  p.s.pass++; team.st.pass++;
  const [x2, y2] = this.fp(side, c.rx, c.ry);
  const d = hyp(c.rx - ax, c.ry - ay), speed = c.type === 'l' ? 21 : c.type === 't' ? 17 : 15;
  const ok = this.rng() < c.ps;
  { this.dbg = this.dbg || {}; const z = 'P' + (ax < 35 ? 'D' : ax < 70 ? 'M' : 'F') + c.type; this.dbg[z] = (this.dbg[z] || 0) + 1; this.dbg[z + 'ps'] = (this.dbg[z + 'ps'] || 0) + c.ps; }
  let to = c.r, endX = x2, endY = y2, outcome = 'ok';
  if (!ok) {
    // kim kesti? pas hattına en yakın rakip
    let best = null, bd = 99;
    for (const o of opps) { const [dl, cc] = segDist(o.x, o.y, ax, ay, c.rx, c.ry); if (cc < 0 || cc > 1.1) continue; const sc = dl - this.eff(o.o, 'ant') / 20; if (sc < bd) { bd = sc; best = o; } }
    if (best && bd < 3.5) { to = best.o; outcome = 'int'; const [ix, iy] = [best.o.x, best.o.y]; endX = ix; endY = iy; }
    else if (c.type === 'l' || c.type === 't') { outcome = this.rng() < 0.45 ? 'out' : 'loose'; }
    else outcome = 'loose';
    if (c.through && outcome !== 'int') {
      // ofsayt?
      const tr = this.teams[1 - side].tactic.offsideTrap ? 0.42 : 0.2;
      if (this.rng() < tr * (1.3 - this.eff(c.r, 'otb') / 20 * 0.7)) outcome = 'offside';
    }
  }
  const dur = Math.max(0.35, d / speed);
  this.ball.owner = null; this.lastTouch = p;
  this.ball.flight = { side, from: p, to, x0: p.x, y0: p.y, x1: endX, y1: endY, t: 0, dur, kind: 'pass', type: c.type, outcome, through: c.through };
  if (c.through) { c.r.runUntil = this.t + dur + 1.5; }
  if (ok) { team.st.passC++; p.s.passC++; }
};
MP.longBall = function (p, tx, ty, kind) {
  const side = p.side; const [x1, y1] = this.fp(side, tx, ty);
  this.ball.owner = null; this.lastTouch = p;
  this.ball.flight = { side, from: p, to: null, x0: p.x, y0: p.y, x1, y1, t: 0, dur: Math.max(1, hyp(x1 - p.x, y1 - p.y) / 22), kind: kind || 'long' };
};
MP.flightStep = function (dt) {
  const f = this.ball.flight; f.t += dt; const k = Math.min(1, f.t / f.dur);
  this.ball.x = f.x0 + (f.x1 - f.x0) * k; this.ball.y = f.y0 + (f.y1 - f.y0) * k; this.ball.z = (f.kind === 'cross' || f.type === 'l' || f.kind === 'long' || f.kind === 'clear') ? Math.sin(k * Math.PI) * 5 : 0;
  if (f.to && !f.to.out) { f.to.tx = f.x1; f.to.ty = f.y1; }
  if (k < 1) return;
  if (f.kind === 'pass') {
    if (f.outcome === 'ok' && f.type === 'l' && f.to) { const dd = this.nearestOpp(f.to, 2.6); if (dd) { const A = this.aerial(f.to) + (this.eff(f.to, 'fir') - 10) * 0.2, D = this.aerial(dd); if (this.rng() > sig((A - D) / 2.5 - 0.2)) { dd.s.aerW++; if (this.rng() < 0.5) return this.giveBall(dd); return this.loose(dd.x, dd.y, 5); } f.to.s.aerW++; } }
    if (f.outcome === 'ok') { const r = f.to; r.x = f.x1; r.y = f.y1; this.giveBall(r); if (f.through) { const [ax] = this.tp(r.side, r.x, r.y); if (ax > 82 && this.detail) this.say(sfx.gen(f.from.sn) + ' ara pasıyla ' + r.sn + ' savunmanın arkasında!', 'att', r.side); } return; }
    if (f.outcome === 'int') { const o = f.to; o.s.int++; this.teams[o.side].st.inter++; this.giveBall(o); return; }
    if (f.outcome === 'offside') { this.teams[f.side].st.offside++; const [ax, ay] = this.tp(1 - f.side, this.ball.x, this.ball.y); this.say((f.to ? f.to.sn : 'Hücum oyuncusu') + ' ofsayta yakalandı.', 'n', f.side); this.setRestart({ type:'fk', side: 1 - f.side, at:[clamp(ax, 5, 100), ay], quick:true }, 1); return; }
    if (f.outcome === 'out') { const [ax, ay] = this.tp(1 - f.side, this.ball.x, this.ball.y); if (ax < 2) { this.setRestart({ type:'gk', side: 1 - f.side }, 2); } else this.setRestart({ type:'throw', side: 1 - f.side, at:[clamp(ax, 5, 100), ay < CY ? 0 : 68] }, 1.4); return; }
    return this.loose(this.ball.x, this.ball.y, 2.5);
  }
  if (f.kind === 'cross') return this.resolveCross(f);
  if (f.kind === 'long' || f.kind === 'clear' || f.kind === 'gk') return this.aerialSecond(f);
};
MP.loose = function (x, y, spread) {
  this.ball.owner = null; this.ball.flight = null;
  this.ball.x = clamp(x + (this.rng() - 0.5) * spread * 2, 1, 104); this.ball.y = clamp(y + (this.rng() - 0.5) * spread * 2, 1, 67);
  this.looseT = this.t;
};
MP.looseStep = function () {
  // en yakın oyuncu topu kazanır (önsezi ve hız etkili)
  let best = null, bs = 99;
  for (const t of this.teams) for (const p of t.on) {
    if (p.out) continue; const d = hyp(p.x - this.ball.x, p.y - this.ball.y);
    const sc = d - this.eff(p, 'ant') / 20 * 1.5 - this.eff(p, 'acc') / 20;
    if (sc < bs) { bs = sc; best = p; }
    p.tx = this.ball.x; p.ty = this.ball.y; // herkes topa doğru (yakın olanlar)
  }
  if (best && hyp(best.x - this.ball.x, best.y - this.ball.y) < 1.6) this.giveBall(best);
  else if (this.t - (this.looseT || 0) > 6 && best) { best.x = this.ball.x; best.y = this.ball.y; this.giveBall(best); }
};
MP.aerialSecond = function (f) {
  // uzun top: hedef bölgedeki hava topu mücadelesi
  const bx = this.ball.x, by = this.ball.y;
  const cand = []; for (const t of this.teams) for (const p of t.on) { if (p.out || p.slot === 'GK') continue; const d = hyp(p.x - bx, p.y - by); if (d < 7) cand.push([p, d]); }
  if (!cand.length) return this.loose(bx, by, 3);
  const att = cand.filter(c => c[0].side === f.side).sort((a, b) => a[1] - b[1])[0], def = cand.filter(c => c[0].side !== f.side).sort((a, b) => a[1] - b[1])[0];
  if (att && !def) return this.giveBall(att[0]);
  if (!att) return this.giveBall(def[0]);
  const A = this.aerial(att[0]) - att[1] * 0.6, D = this.aerial(def[0]) - def[1] * 0.6;
  const win = this.rng() < sig((A - D) / 2.5);
  const w = win ? att[0] : def[0]; w.s.aerW++;
  if (this.rng() < 0.55) this.giveBall(w); else this.loose(w.x, w.y, 5);
};
MP.aerial = function (p) { return this.eff(p, 'hea') * 0.4 + this.eff(p, 'jmp') * 0.35 + this.eff(p, 'str') * 0.15 + this.eff(p, 'bra') * 0.1 + (p.prm.aerial - 1) * 2; };

// ---------------- şut ----------------
MP.doShot = function (p, ax, ay, header, ctx) {
  const side = p.side, team = this.teams[side], opp = this.teams[1 - side];
  this.dbg = this.dbg || {}; const dk = (ctx && ctx.sp) || (header ? 'head' : ctx && ctx.ast ? 'cross' : 'open'); this.dbg[dk] = (this.dbg[dk] || 0) + 1; this.dbg['ax' + Math.floor(ax / 10)] = (this.dbg['ax' + Math.floor(ax / 10)] || 0) + 1;
  const press = this.pressureOn(p);
  let xg = xgOf(ax, ay, header);
  if (press < 1.6) xg *= 0.65; else if (press < 3) xg *= 0.85;
  if (ctx && ctx.mult) xg *= ctx.mult;
  { let nb = 0; const g0 = this.gk(1 - side); for (const o of this.active(1 - side)) { if (o === g0) continue; const [ox, oy] = this.tp(side, o.x, o.y); if (ox > ax - 0.5) { const [dl] = segDist(ox, oy, ax, ay, L, CY); if (dl < 3.2) nb++; } } xg *= Math.pow(0.72, Math.min(nb, 4)); }
  xg = clamp(xg * 1.4, 0.005, 0.88);
  p.s.shots++; team.st.shots++; team.st.xg += xg; p.s.xg += xg;
  if (xg > 0.3) team.st.bigCh++;
  const longR = hyp(L - ax, ay - CY) > 18;
  const skill = header ? (this.eff(p, 'hea') * 0.6 + this.eff(p, 'jmp') * 0.2 + this.eff(p, 'cmp') * 0.2) : longR ? (this.eff(p, 'lon') * 0.6 + this.eff(p, 'tec') * 0.25 + this.eff(p, 'cmp') * 0.15) : (this.eff(p, 'fin') * 0.6 + this.eff(p, 'cmp') * 0.25 + this.eff(p, 'tec') * 0.15);
  const gk = this.gk(1 - side);
  const gkS = gk ? (this.eff(gk, 'ref') * 0.45 + this.eff(gk, 'oo') * (longR ? 0.1 : 0.3) + this.eff(gk, 'han') * 0.15 + this.eff(gk, 'pos') * (longR ? 0.3 : 0.1)) : 5;
  const goalP = clamp(xg * 1.3 * (0.52 + skill / 20 * 0.76) * (1.3 - gkS / 20 * 0.62), 0.004, 0.9);
  // blok
  let blockP = 0; for (const o of this.active(1 - side)) { if (o === gk) continue; const [ox, oy] = this.tp(side, o.x, o.y); if (ox > ax && ox < L) { const [dl] = segDist(ox, oy, ax, ay, L, CY); if (dl < 1.3) blockP += 0.15; } }
  blockP = clamp(blockP, 0, 0.45) * (header ? 0.3 : 1);
  const desc = header ? 'kafa vuruşu' : longR ? 'uzaktan şut' : 'şut';
  const r = this.rng();
  if (r < blockP) {
    this.say(sfx.gen(p.sn) + ' ' + desc + 'u savunmaya çarptı.', 'att', side);
    if (this.rng() < 0.38) return this.setRestart({ type:'corner', side, at:[105, ay < CY ? 0 : 68] }, 2);
    return this.loose(this.ball.x + this.dir(side) * 3, this.ball.y, 4);
  }
  const onP = clamp(0.32 + skill / 20 * 0.35 - (longR ? 0.12 : 0) + (header ? -0.08 : 0), 0.15, 0.75);
  const roll = this.rng();
  if (roll < goalP) return this.goal(p, xg, header, longR, ctx);
  if (roll < goalP + onP * (1 - goalP)) {
    p.s.sot++; team.st.sot++; if (gk) { gk.s.saves++; opp.st.saves++; }
    const hard = xg > 0.25;
    this.say((hard ? 'Büyük fırsat! ' : '') + sfx.gen(p.sn) + ' ' + desc + 'unda ' + (gk ? gk.sn : 'kaleci') + (hard ? ' harika bir kurtarış yaptı!' : ' topu kontrol etti.'), hard ? 'big' : 'att', side);
    this.emit({ type:'save', side, pid: p.id, xg });
    const rr = this.rng();
    if (rr < 0.3) return this.setRestart({ type:'corner', side, at:[105, ay < CY ? 0 : 68] }, 2);
    if (rr < 0.5 && !longR) return this.loose(this.fp(side, 97, CY)[0], this.ball.y, 5);
    if (gk) { gk.x = this.ball.x; return this.giveBall(gk, 2.2); }
    return;
  }
  this.say(sfx.gen(p.sn) + ' ' + desc + 'u ' + (this.rng() < 0.3 ? 'direğin yanından' : 'üstten') + ' auta gitti.' + (xg > 0.3 ? ' İnanılmaz kaçtı!' : ''), xg > 0.3 ? 'big' : 'att', side);
  this.emit({ type:'miss', side, pid: p.id, xg });
  this.setRestart({ type:'gk', side: 1 - side }, 2.2);
};
MP.goal = function (p, xg, header, longR, ctx) {
  const side = p.side, team = this.teams[side];
  team.st.goals++; team.st.sot++; p.s.goals++; p.s.sot++;
  let ast = ctx && ctx.ast ? ctx.ast : null;
  if (!ast) { const lt = this.prevTouch; if (lt && lt.side === side && lt !== p && this.t - (this.prevTouchT || 0) < 12) ast = lt; }
  if (ast) ast.s.ast++;
  const how = ctx && ctx.sp ? ctx.sp : header ? 'kafa' : longR ? 'uzaktan' : 'şut';
  this.say('GOOOL! ' + p.sn + (how === 'kafa' ? ' kafayla' : how === 'uzaktan' ? ' uzaktan müthiş bir vuruşla' : how === 'penaltı' ? ' penaltıdan' : how === 'frikik' ? ' frikikten' : '') + ' ağları sarstı!' + (ast ? ' Asist: ' + ast.sn + '.' : '') + ' ' + this.scoreTxt(), 'goal', side, { g: { who: p.sn, ast: ast ? ast.sn : '', how } });
  this.emit({ type:'goal', side, pid: p.id, name: p.name, sn: p.sn, ast: ast ? ast.id : null, astName: ast ? ast.name : null, how, xg });
  this.teams.forEach(t => t.on.forEach(q => { if (!q.out) q.morale = clamp(q.morale + (t.side === side ? 4 : -4), 0, 100); }));
  this.setRestart({ type:'kick', side: 1 - side, critical:true }, 6);
};
MP.giveBallOrig = MP.giveBall;
MP.giveBall = function (p, hold) { if (this.lastTouch && this.lastTouch !== p) { this.prevTouch = this.lastTouch; this.prevTouchT = this.t; } this.giveBallOrig(p, hold); };

// ---------------- orta ----------------
MP.doCross = function (p, ax, ay) {
  const side = p.side, team = this.teams[side], tac = team.tactic, dtac = this.teams[1 - side].tactic;
  p.s.cross++; team.st.cross++;
  let style = tac.crossStyle; if (style === 'mixed' || style === 'early') style = this.rng() < 0.5 ? 'high' : style === 'early' ? 'whip' : 'low';
  const press = this.pressureOn(p);
  let q = (this.eff(p, 'cro') * 0.65 + this.eff(p, 'tec') * 0.2 + this.eff(p, 'dec') * 0.15) / 20;
  if (press < 2) q -= 0.15; if (dtac.preventCrosses) q -= 0.06;
  q += (this.rng() - 0.5) * 0.3;
  if (press < 2.4 && this.rng() < 0.2 + (dtac.preventCrosses ? 0.08 : 0)) {
    if (this.detail) this.say(sfx.gen(p.sn) + ' ortası savunmadan döndü.', 'n', side);
    if (this.rng() < 0.45) return this.setRestart({ type:'corner', side, at:[105, ay < CY ? 0 : 68] }, 2);
    return this.loose(p.x, p.y, 4);
  }
  // isabetsiz orta: kimseye ulaşmadan auta gider ya da savunma rahatça toplar
  if (this.rng() < clamp(0.5 - q * 0.42, 0.14, 0.45)) {
    if (this.detail && this.rng() < 0.4) this.say(sfx.gen(p.sn) + ' ortası isabetsiz.', 'n', side);
    if (this.rng() < 0.5) return this.setRestart({ type:'gk', side: 1 - side, at:[6, CY] }, 1);
    const gk = this.gk(1 - side); if (gk && this.rng() < 0.5) { return this.giveBall(gk, 2); }
    const [x, y] = this.fp(side, 96, CY + (this.rng() - 0.5) * 20); return this.loose(x, y, 4);
  }
  // hedef seçimi
  const tars = this.active(side).filter(r => { if (r === p) return false; const [rx, ry] = this.tp(side, r.x, r.y); return rx > 84 && Math.abs(ry - CY) < 20; });
  let tgt = null, tw = 0;
  for (const r of tars) { const w = style === 'low' ? (this.eff(r, 'otb') + this.eff(r, 'fin')) : (this.aerial(r) * 1.4 * r.prm.aerial + this.eff(r, 'otb') * 0.5); const ww = w * w * (0.6 + this.rng() * 0.8); if (ww > tw) { tw = ww; tgt = r; } }
  const [tx, ty] = tgt ? this.tp(side, tgt.x, tgt.y) : [96, CY];
  const lx = clamp(tx + (style === 'low' ? -1 : 1), 88, 102), ly = clamp(ty + (this.rng() - 0.5) * 5 * (1.2 - q), 22, 46);
  const [x1, y1] = this.fp(side, lx, ly);
  this.ball.owner = null; this.lastTouch = p;
  this.ball.flight = { side, from: p, to: tgt, x0: p.x, y0: p.y, x1, y1, t: 0, dur: Math.max(0.8, hyp(x1 - p.x, y1 - p.y) / 19), kind: 'cross', style, q };
};
MP.resolveCross = function (f) {
  const side = f.side, team = this.teams[side], gk = this.gk(1 - side);
  const [lx, ly] = this.tp(side, f.x1, f.y1);
  const high = f.style !== 'low';
  // kaleci çıkışı
  if (gk) {
    const gkDist = hyp(gk.x - f.x1, gk.y - f.y1);
    let claim = high ? (this.eff(gk, 'aer') + this.eff(gk, 'cmd')) / 40 * (lx > 98 ? 0.7 : lx > 95 ? 0.35 : 0.1) * (1.25 - f.q) : (lx > 99 ? 0.35 : 0.08) * (1.2 - f.q);
    if (gkDist > 9) claim *= 0.5;
    if (this.rng() < claim) { gk.x = f.x1; gk.y = f.y1; this.say(gk.sn + ' ortayı havada kontrol etti.', 'def', 1 - side); return this.giveBall(gk, 2); }
  }
  // mücadele
  const atts = this.active(side).filter(r => r !== f.from && r.slot !== 'GK' && hyp(r.x - f.x1, r.y - f.y1) < 5.5);
  const defs = this.active(1 - side).filter(r => r.slot !== 'GK' && hyp(r.x - f.x1, r.y - f.y1) < 7.5);
  const a = f.to && atts.includes(f.to) ? f.to : atts.sort((u, v) => hyp(u.x - f.x1, u.y - f.y1) - hyp(v.x - f.x1, v.y - f.y1))[0];
  const d = defs.sort((u, v) => hyp(u.x - f.x1, u.y - f.y1) - hyp(v.x - f.x1, v.y - f.y1))[0];
  if (!a) { if (d) { d.s.clr++; return this.clearFromBox(d); } return this.loose(f.x1, f.y1, 4); }
  let A = high ? this.aerial(a) : (this.eff(a, 'otb') * 0.5 + this.eff(a, 'acc') * 0.3 + this.eff(a, 'fin') * 0.2);
  let D = d ? (high ? this.aerial(d) * 0.75 + this.eff(d, 'mar') * 0.25 : (this.eff(d, 'pos') * 0.5 + this.eff(d, 'ant') * 0.3 + this.eff(d, 'mar') * 0.2)) : 0;
  if (d) D -= hyp(d.x - f.x1, d.y - f.y1) * 0.5; if (defs.length > 1) D += 0.8 * (defs.length - 1);
  const win = !d ? this.rng() < 0.75 : this.rng() < sig((A - D) / 2.6 + (f.q - 0.55) * 2.5 - 0.45);
  if (!win && !d) return this.loose(f.x1, f.y1, 4);
  if (!win) {
    d.s.clr++; d.s.aerW += high ? 1 : 0;
    if (this.rng() < 0.4) { this.say(d.sn + ' ortayı kornere uzaklaştırdı.', 'def', 1 - side); return this.setRestart({ type:'corner', side, at:[105, ly < CY ? 0 : 68] }, 2); }
    return this.clearFromBox(d);
  }
  team.st.crossC++; f.from.s.crossC++; f.from.s.kp++;
  a.x = f.x1; a.y = f.y1; this.prevTouch = f.from; this.prevTouchT = this.t; this.lastTouch = a;
  // topa değmek her zaman şut değildir: zayıf temaslar sekip ikinci topa döner
  if (this.rng() < (high ? 0.38 : 0.25)) { if (this.detail && this.rng() < 0.4) this.say(a.sn + ' topa iyi vuramadı.', 'n', side); return this.loose(f.x1 + (this.rng() - 0.5) * 8, f.y1 + (this.rng() - 0.5) * 8, 4); }
  this.doShot(a, lx, ly, high, { ast: f.from, mult: 0.75 + f.q * 0.5 });
};
MP.clearFromBox = function (d) {
  const [ax, ay] = this.tp(d.side, d.x, d.y);
  const tx = clamp(ax + 18 + this.rng() * 22, 20, 70), ty = clamp(ay + (this.rng() - 0.5) * 30, 4, 64);
  const [x, y] = this.fp(d.side, tx, ty);
  this.ball.owner = null; this.loose(x, y, 3);
};

// ---------------- duran toplar ----------------
MP.setRestart = function (r, wait) {
  this.ball.owner = null; this.ball.flight = null; this.restart = r; this.wait = wait || 1;
  if (r.type === 'corner') { this.teams[r.side].st.corners++; if (this.detail) this.say(this.teams[r.side].short + ' korner kazandı.', 'sp', r.side); }
  if (r.type === 'fk') this.teams[r.side].st.fk++;
  // oyuncuları duran topa göre yerleştir (bekleme süresinde yürürler)
  this.placeForRestart(r);
};
MP.placeForRestart = function (r) {
  const s = r.side;
  if (r.type === 'kick') { this.teams.forEach(t => t.on.forEach(p => { if (p.out) return; const [ax, ay] = p.base; const [x, y] = this.fp(t.side, Math.min(ax * 0.62, 49), ay); p.tx = x; p.ty = y; })); return; }
  if (r.type === 'corner' || (r.type === 'fk' && r.at[0] > 72)) {
    const sp = this.teams[s].tactic.sp;
    const att = this.active(s).filter(p => p.slot !== 'GK').sort((a, b) => this.aerial(b) - this.aerial(a));
    const stay = sp.stayBack != null ? sp.stayBack : 2;
    att.forEach((p, i) => { let ax, ay; if (i >= att.length - stay) { ax = 55; ay = 20 + i * 4; } else if (sp.edge && i === att.length - stay - 1) { ax = 82; ay = 34; } else { ax = 92 + (i % 3) * 3; ay = 26 + (i * 5) % 16; } const [x, y] = this.fp(s, ax, ay); p.tx = x; p.ty = y; });
    const def = this.active(1 - s).filter(p => p.slot !== 'GK');
    def.forEach((p, i) => { const [ax, ay] = [i < 9 ? 98 - (i % 3) * 3 : 70, 26 + (i * 5) % 16]; const [x, y] = this.fp(1 - s, 105 - ax, 68 - ay); p.tx = x; p.ty = y; });
  }
};
MP.doRestart = function () {
  const r = this.restart; this.restart = null; if (!r) return;
  const s = r.side, team = this.teams[s];
  if (r.type === 'kick') return this.kickoff(s);
  if (r.type === 'gk') {
    const gk = this.gk(s); const [x, y] = this.fp(s, 5.5, CY); gk.x = x; gk.y = y; this.targets();
    this.giveBall(gk, 0.8); return;
  }
  if (r.type === 'throw') {
    const [x, y] = this.fp(s, r.at[0], r.at[1] === 0 ? 0.5 : 67.5);
    const taker = this.active(s).filter(p => p.slot !== 'GK').sort((a, b) => hyp(a.x - x, a.y - y) - hyp(b.x - x, b.y - y))[0];
    taker.x = x; taker.y = y; this.giveBall(taker, 0.5); return;
  }
  if (r.type === 'pen') return this.penalty(s);
  if (r.type === 'corner') return this.corner(s, r.at[1]);
  if (r.type === 'fk') return this.freeKick(s, r.at[0], r.at[1], r.quick);
};
MP.pickTaker = function (s, id, skill) {
  const act = this.active(s).filter(p => p.slot !== 'GK');
  if (id) { const p = act.find(q => q.id === id); if (p) return p; }
  return act.slice().sort((a, b) => this.eff(b, skill) + this.eff(b, 'tec') * 0.3 - this.eff(a, skill) - this.eff(a, 'tec') * 0.3)[0];
};
MP.penalty = function (s) {
  const sp = this.teams[s].tactic.sp, p = this.pickTaker(s, sp.penTaker, 'pen'), gk = this.gk(1 - s);
  const [x, y] = this.fp(s, 94, CY); p.x = x; p.y = y; this.ball.x = x; this.ball.y = y;
  const conv = clamp(0.76 + (this.eff(p, 'pen') - 13) * 0.013 + (this.eff(p, 'cmp') - 13) * 0.006 - (gk ? (this.eff(gk, 'ref') + this.eff(gk, 'oo') - 26) * 0.005 : 0), 0.5, 0.93);
  this.teams[s].st.shots++; p.s.shots++; this.teams[s].st.xg += 0.76; p.s.xg += 0.76;
  if (this.rng() < conv) { this.lastTouch = p; this.prevTouch = null; return this.goal(p, 0.76, false, false, { sp:'penaltı' }); }
  if (this.rng() < 0.6 && gk) { this.teams[s].st.sot++; p.s.sot++; gk.s.saves++; this.teams[1 - s].st.saves++; this.say(gk.sn + ' penaltıda ' + sfx.acc(p.sn) + ' durdurdu!', 'big', 1 - s); this.emit({ type:'pensave', side:s }); return this.setRestart({ type:'corner', side:s, at:[105, 0] }, 2); }
  this.say(p.sn + ' penaltıyı dışarı attı!', 'big', s); this.emit({ type:'penmiss', side:s });
  this.setRestart({ type:'gk', side:1 - s }, 2);
};
// korner: rutin + markaj sistemi etkili
MP.corner = function (s, edgeY) {
  const team = this.teams[s], sp = team.tactic.sp, dsp = this.teams[1 - s].tactic.sp;
  const left = edgeY < CY; // takım bakışında: sol köşe (y küçük)
  const taker = this.pickTaker(s, left ? sp.cornerTakerL : sp.cornerTakerR, 'cor');
  const [cx, cy] = this.fp(s, 104.5, left ? 0.5 : 67.5); taker.x = cx; taker.y = cy; this.ball.x = cx; this.ball.y = cy; this.lastTouch = taker;
  let target = sp.cornerTarget; if (target === 'mixed') target = ['near','far','spot','near','far','short','edge'][Math.floor(this.rng() * 7)];
  // kısa korner: açık oyunla daha iyi açıdan orta
  if (target === 'short') {
    const mate = this.active(s).filter(p => p !== taker && p.slot !== 'GK').sort((a, b) => this.eff(b, 'cro') - this.eff(a, 'cro'))[0];
    const [mx, my] = this.fp(s, 97, left ? 7 : 61); mate.x = mx; mate.y = my;
    if (this.detail) this.say('Kısa korner: ' + taker.sn + ' topu ' + sfx.dat(mate.sn) + ' çıkardı.', 'sp', s);
    this.giveBall(mate, 0.6); return;
  }
  const typeB = sp.cornerType === 'in' ? 0.06 : sp.cornerType === 'driven' ? 0.03 : 0;
  let q = (this.eff(taker, 'cor') * 0.7 + this.eff(taker, 'tec') * 0.3) / 20 + (this.rng() - 0.5) * 0.3 + typeB + (team.spTrain || 0);
  const zone = { near:[99, left ? 29 : 39], far:[98, left ? 40 : 28], spot:[94, 34], edge:[84, 34] }[target];
  this.say(taker.sn + ' korneri ' + ({ near:'ön direğe', far:'arka direğe', spot:'penaltı noktasına', edge:'ceza sahası dışına' })[target] + ' gönderiyor.', 'sp', s);
  const [zx, zy] = this.fp(s, zone[0], zone[1]); this.ball.x = zx; this.ball.y = zy;
  // ceza sahası dışı: vole
  if (target === 'edge') {
    const sh = this.active(s).filter(p => p.slot !== 'GK' && p !== taker).sort((a, b) => this.eff(b, 'lon') + this.eff(b, 'tec') - this.eff(a, 'lon') - this.eff(a, 'tec'))[0];
    if (q < 0.45 || this.rng() < 0.3) { const d = this.active(1 - s)[3]; if (d) { this.giveBall(d); return; } }
    sh.x = zx; sh.y = zy; this.prevTouch = taker; this.prevTouchT = this.t; this.lastTouch = sh; return this.doShot(sh, 84, 34, false, { ast: taker, mult: 0.9 });
  }
  const gk = this.gk(1 - s);
  // kaleci çıkışı (perdeleme etkili)
  if (gk && target !== 'spot') {
    let claim = (this.eff(gk, 'aer') + this.eff(gk, 'cmd')) / 40 * (target === 'near' ? 0.32 : 0.26) * (1.3 - q) * (sp.screenGK ? 0.65 : 1) * (sp.cornerType === 'out' ? 0.7 : sp.cornerType === 'driven' ? 0.6 : 1.1);
    if (this.rng() < claim) { gk.x = zx; gk.y = zy; this.say(gk.sn + ' korner ortasını yumrukladı.', 'def', 1 - s); return this.clearFromBox(gk); }
  } else if (gk && this.rng() < 0.12 * (1.2 - q)) { gk.x = zx; gk.y = zy; this.say(gk.sn + ' topu kontrol etti.', 'def', 1 - s); return this.giveBall(gk, 2); }
  // hücum ve savunma oyuncuları
  const stay = sp.stayBack != null ? sp.stayBack : 2;
  const atts = this.active(s).filter(p => p.slot !== 'GK' && p !== taker).sort((a, b) => this.aerial(b) - this.aerial(a)).slice(0, Math.max(2, 9 - stay));
  const defsAll = this.active(1 - s).filter(p => p.slot !== 'GK');
  const up = dsp.upfield != null ? dsp.upfield : 1;
  const defs = defsAll.slice().sort((a, b) => this.aerial(b) - this.aerial(a)).slice(0, defsAll.length - up);
  // hedef oyuncu: ön direk için hareketli, arka direk/penaltı için en iyi hava topu oyuncusu
  let a = target === 'near' ? atts.slice(0, 4).sort((u, v) => (this.eff(v, 'otb') + this.eff(v, 'acc')) - (this.eff(u, 'otb') + this.eff(u, 'acc')))[0] : atts[this.rng() < 0.6 ? 0 : Math.min(1, atts.length - 1)];
  if (!a) return this.clearFromBox(defs[0] || gk);
  let A = this.aerial(a), D;
  // savunma sistemi
  const mark = dsp.defMark;
  if (mark === 'man') { const m = defs[atts.indexOf(a)] || defs[0]; D = m ? this.aerial(m) * 0.7 + this.eff(m, 'mar') * 0.3 : 0; if (m && this.eff(a, 'otb') > this.eff(m, 'mar') + 2) D -= 1.2; this.cMarker = m; }
  else if (mark === 'zonal') { const zd = defs.slice(0, 6); D = zd.reduce((s2, m) => s2 + this.aerial(m), 0) / Math.max(1, zd.length) * 0.85 + this.eff(zd[0] || a, 'pos') * 0.15; A += 1.2; this.cMarker = zd[target === 'near' ? 0 : 1] || zd[0]; }
  else { const m = defs[atts.indexOf(a)] || defs[0]; D = m ? this.aerial(m) * 0.6 + this.eff(m, 'mar') * 0.2 + 2 : 0; A += 0.5; this.cMarker = m; }
  if (dsp.posts && target === 'near') D += dsp.posts * 0.6;
  if (target === 'far' && sp.cornerType === 'out') A += 0.6;
  if (target === 'spot') A += (q - 0.5) * 2;
  A += (team.spFam || 0);
  const win = this.rng() < sig((A - D) / 2.5 + (q - 0.55) * 2.6 - 0.35);
  const marker = this.cMarker;
  if (!win) {
    if (marker) { marker.s.clr++; marker.s.aerW++; }
    if (this.rng() < 0.3) { if (this.detail) this.say((marker ? marker.sn : 'Savunma') + ' kafayla yine kornere çeldi.', 'def', 1 - s); return this.setRestart({ type:'corner', side:s, at:[105, left ? 0 : 68] }, 2); }
    if (this.detail) this.say((marker ? marker.sn : 'Savunma') + ' tehlikeyi uzaklaştırdı.', 'def', 1 - s);
    // kontra riski: önde bekleyen rakip sayısı vs geride kalanlarımız
    if (up >= 2 && stay <= 2 && this.rng() < 0.35) { const fw = defsAll.filter(p => !defs.includes(p))[0]; if (fw) { const [fx, fy] = this.fp(1 - s, 60, CY); fw.x = fx; fw.y = fy; this.say(this.teams[1 - s].short + ' hızlı kontra ataklara çıkıyor!', 'att', 1 - s); return this.giveBall(fw, 0.6); } }
    return this.clearFromBox(marker || defs[0] || gk);
  }
  a.s.aerW++; a.x = zx; a.y = zy; this.prevTouch = taker; this.prevTouchT = this.t; this.lastTouch = a;
  if (target === 'near' && this.rng() < 0.35) { // ön direk sekmesi: arka direkte ikinci top
    const b = atts.find(x => x !== a); if (b) { const [bx, by] = this.fp(s, 99, left ? 40 : 28); b.x = bx; b.y = by; this.say(a.sn + ' ön direkte topu arkaya çevirdi!', 'att', s); return this.doShot(b, 99, left ? 40 : 28, false, { ast: a, mult: 0.85 + q * 0.3 }); }
  }
  this.doShot(a, zone[0], zone[1], true, { ast: taker, mult: 0.85 + q * 0.6 });
};
MP.freeKick = function (s, ax, ay, quick) {
  const team = this.teams[s], sp = team.tactic.sp;
  const [x, y] = this.fp(s, ax, ay);
  const goalD = hyp(L - ax, ay - CY);
  if (!quick && goalD < 31 && ax < 88 && Math.abs(ay - CY) < 18 && sp.fkPref !== 'cross') {
    const p = this.pickTaker(s, sp.fkTaker, 'fk'); p.x = x; p.y = y; this.ball.x = x; this.ball.y = y;
    const direct = sp.fkPref === 'shoot' || this.rng() < 0.75;
    if (direct) {
      this.say(p.sn + ' frikiğin başında... şut!', 'sp', s);
      const gk = this.gk(1 - s);
      const xg = clamp(0.085 - (goalD - 18) * 0.004, 0.025, 0.11) * (0.5 + this.eff(p, 'fk') / 20 * 1.0);
      team.st.shots++; p.s.shots++; team.st.xg += xg; p.s.xg += xg;
      const g = xg * (1.25 - (gk ? this.eff(gk, 'ref') : 10) / 20 * 0.5);
      const r = this.rng();
      if (r < g) { this.lastTouch = p; this.prevTouch = null; return this.goal(p, xg, false, true, { sp:'frikik' }); }
      if (r < g + 0.22) { team.st.sot++; p.s.sot++; if (gk) { gk.s.saves++; this.teams[1 - s].st.saves++; } this.say((gk ? gk.sn : 'Kaleci') + ' frikikte topu çeldi.', 'att', s); return this.setRestart({ type:'corner', side:s, at:[105, ay < CY ? 0 : 68] }, 2); }
      if (r < g + 0.5) { this.say('Top barajdan döndü.', 'n', s); return this.loose(x + this.dir(s) * 6, y, 5); }
      this.say('Frikik üstten auta gitti.', 'n', s); return this.setRestart({ type:'gk', side:1 - s }, 2);
    }
  }
  if (!quick && ax > 66) { // kanat frikiği: korner benzeri orta
    const p = this.pickTaker(s, sp.fkTaker, 'cro'); p.x = x; p.y = y; this.ball.x = x; this.ball.y = y; this.lastTouch = p;
    return this.doCross(p, ax, ay);
  }
  const p = this.active(s).filter(q => q.slot !== 'GK' || ax < 20).sort((a, b) => hyp(a.x - x, a.y - y) - hyp(b.x - x, b.y - y))[0];
  p.x = x; p.y = y; this.giveBall(p, 0.6);
};

// ---------------- değişiklik ve yapay zekâ ----------------
MP.substitute = function (side, outId, inId) {
  const t = this.teams[side]; if (t.subsLeft <= 0) return false;
  const i = t.on.findIndex(p => p.id === outId && !p.out), j = t.bench.findIndex(p => p.id === inId);
  if (i < 0 || j < 0) return false;
  const o = t.on[i], n = t.bench[j];
  n.slot = o.slot; n.x = o.x; n.y = o.y; n.side = side; n.onAt = this.t; n.mins = 0;
  o.out = true; o.offAt = this.t;
  t.on[i] = n; t.bench.splice(j, 1); t.bench.push(Object.assign(o, { subbed:true }));
  t.subsLeft--; t.subsMade++;
  this._applyTactic(t);
  if (this.ball.owner === o) this.giveBall(n);
  this.say('Oyuncu değişikliği (' + t.short + '): ' + o.sn + ' çıktı, ' + n.sn + ' girdi.', 'sub', side, { sub: [o.sn, n.sn] });
  this.emit({ type:'sub', side, out:o.id, in:n.id, outName:o.name, inName:n.name });
  return true;
};
MP.setTactic = function (side, tac) { const t = this.teams[side]; const chg = tac.formation !== t.tactic.formation; t.tactic = Object.assign(t.tactic, tac); if (chg) t.fam = Math.max(0.55, t.fam - 0.12); this._applyTactic(t); };
MP.autoSub = function (side, out) {
  const t = this.teams[side]; if (t.subsLeft <= 0) return;
  const pos = SLOT_POS[out.slot];
  const cand = t.bench.filter(b => !b.subbed && !b.out).map(b => [b, (b.posFitFn ? b.posFitFn(pos) : 0.5) * 20 + (b.ca || 0) / 10]).sort((a, c) => c[1] - a[1]);
  if (cand[0]) this.substitute(side, out.id, cand[0][0].id);
};
MP.aiManage = function () {
  const m = Math.floor(this.t / 60); if (m === this.lastAiMin) return; this.lastAiMin = m;
  for (const t of this.teams) {
    if (!t.ai) { if (t.autoInj !== false) for (const p of t.on) if (!p.out && p.inj && !p.injHandled) { p.injHandled = true; if (t.assist) this.autoSub(t.side, p); } continue; }
    for (const p of t.on) if (!p.out && p.inj) this.autoSub(t.side, p);
    const diff = t.st.goals - this.teams[1 - t.side].st.goals;
    if (m >= 58 && t.subsLeft > 0 && m % 6 === 0) {
      const tired = t.on.filter(p => !p.out && p.slot !== 'GK').sort((a, b) => a.cond - b.cond)[0];
      if (tired && (tired.cond < 62 || (diff < 0 && m > 65 && /CB|DM|LB|RB/.test(tired.slot) === false))) this.autoSub(t.side, tired);
    }
    if (m === 70 && diff < 0 && t.tactic.mentality < 3) { t.tactic.mentality = Math.min(4, t.tactic.mentality + (diff < -1 ? 1 : 2)); this.say(t.short + ' daha hücumcu bir oyuna geçti.', 'n', t.side); }
    if (m === 80 && diff === 1 && t.tactic.mentality > 1) { t.tactic.mentality = 1; t.tactic.timeWasting = 1; this.say(t.short + ' skoru korumak için geri çekiliyor.', 'n', t.side); }
  }
};

// ---------------- maç sonu ----------------
MP.finish = function () {
  const tot = this.teams[0].st.poss + this.teams[1].st.poss || 1;
  this.teams.forEach(t => { t.st.possPct = Math.round(t.st.poss / tot * 100); });
  for (const t of this.teams) {
    const opp = this.teams[1 - t.side], cs = opp.st.goals === 0;
    for (const p of t.on.concat(t.bench)) {
      if (p.onAt === undefined || (p.mins || 0) < 0.5 && !p.subbed) { if (!(p.mins > 0)) continue; }
      const s = p.s; let r = 6.1;
      r += s.goals * 1.0 + s.ast * 0.65 + Math.min(s.kp, 6) * 0.13 + Math.min(s.sot, 5) * 0.1 + Math.sqrt(s.drib) * 0.12 + Math.sqrt(s.tck) * 0.17 + Math.sqrt(s.int) * 0.14 + Math.sqrt(s.clr) * 0.08 + Math.sqrt(s.aerW) * 0.06;
      r += s.pass ? (s.passC / s.pass - 0.8) * 1.5 : 0;
      r -= s.err * 0.12 + (p.yc ? 0.25 : 0) + (p.red ? 1.4 : 0);
      if (p.slot === 'GK' || /CB|LB|RB|WB/.test(p.slot || '')) { r += cs ? 0.55 : -opp.st.goals * 0.22; r += s.saves * 0.22; }
      if (/ST|AM|W/.test(p.slot || '') && !s.goals && !s.ast) r -= 0.2;
      r += (t.st.goals - opp.st.goals) * 0.12;
      p.rating = Math.round(clamp(r, 3.5, 10) * 10) / 10;
    }
  }
};
MP.result = function () {
  const pl = t => t.on.concat(t.bench).filter(p => p.mins > 0.4).map(p => ({ id:p.id, mins:Math.round(p.mins), rating:p.rating || 6, goals:p.s.goals, ast:p.s.ast, yc:p.yc, red:p.red, inj:p.inj ? p.injDays : 0, cond:Math.round(p.cond), s:p.s, slot:p.slot }));
  return { hg: this.teams[0].st.goals, ag: this.teams[1].st.goals, pens: this.pens ? { h: this.pens.h, a: this.pens.a } : null, et: this.half >= 3, st:[this.teams[0].st, this.teams[1].st], players:[pl(this.teams[0]), pl(this.teams[1])], events: this.events.filter(e => e.type !== 'say') };
};

// ---------------- hızlı simülasyon (diğer maçlar) ----------------
function quickSim(h, a, rng) {
  rng = rng || Math.random;
  // h,a: {rating (0-200), att, def, players:[{id, w (gol ağırlığı), aw (asist ağırlığı)}], mentality}
  const diff = (h.rating - a.rating) / 30 + 0.22;
  const lamH = clamp(1.38 * Math.exp(diff * 0.42), 0.15, 4.8), lamA = clamp(1.12 * Math.exp(-diff * 0.42), 0.12, 4.5);
  const pois = l => { let L2 = Math.exp(-l), k = 0, p = 1; do { k++; p *= rng(); } while (p > L2); return k - 1; };
  const hg = pois(lamH), ag = pois(lamA);
  const pick = (arr, key) => { const tot = arr.reduce((s, x) => s + (x[key] || 0), 0); let r = rng() * tot; for (const x of arr) { r -= x[key] || 0; if (r <= 0) return x; } return arr[0]; };
  const goals = (t, n, side) => { const out = []; for (let i = 0; i < n; i++) { const sc = pick(t.players, 'w'); let as = rng() < 0.72 ? pick(t.players.filter(x => x !== sc), 'aw') : null; out.push({ side, pid: sc && sc.id, ast: as && as.id, min: 1 + Math.floor(rng() * 90) }); } return out; };
  return { hg, ag, goals: goals(h, hg, 0).concat(goals(a, ag, 1)).sort((x, y) => x.min - y.min) };
}

G.Engine = { Match, FORMATIONS, SLOT_POS, SLOT_BASE, ROLES, DEFAULT_ROLE, DEFAULT_TACTIC, INS_SCALE, slotGroup, roleOf, slotBase, buildParams, quickSim, xgOf, mkRng, POSN };
})(typeof window !== 'undefined' ? window : globalThis);
