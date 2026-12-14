/* Menajer — tribün: kulübe özgü atmosfer, sahanın üstünde canlı taraftar şeridi (doluluk, renkler, sevinç/yuh) ve sentezlenmiş stat sesleri (uğultu, gol, ıslık, tezahürat, düdük) */
(function (G) {
'use strict';
const Game = G.Game;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------------- kulübe özgü atmosfer ----------------
// ülke futbol kültürü + kulüp büyüklüğü + stat tipi (kapalı/eski statlar daha gürültülü) + son durum
const CULT = { 'Türkiye': 0.95, 'Arjantin': 1, 'Brezilya': 0.92, 'Yunanistan': 0.92, 'Sırbistan': 0.9, 'Hırvatistan': 0.85, 'İngiltere': 0.82, 'İskoçya': 0.88, 'Almanya': 0.9, 'İtalya': 0.85, 'İspanya': 0.78, 'Portekiz': 0.8, 'Hollanda': 0.8, 'Polonya': 0.85, 'Fransa': 0.72, 'Belçika': 0.72, 'Romanya': 0.8, 'Rusya': 0.75, 'Japonya': 0.7, 'Güney Kore': 0.65, 'Çekya': 0.75 };
Game.atmo = function (cid) {
  const c = Game.C(cid); if (!c) return 0.6; const L = Game.L(c.lg) || {};
  let a = (CULT[L.country] || 0.72) * 0.55 + clamp(c.rep / 100, 0.2, 1) * 0.3 + 0.15;
  // tribünü sahaya yakın, kapalı yeni statlar sesi tutar; uzak pistli/aşırı büyük statlar atmosferi dağıtır
  if (c.stadKind === 'arena') a += 0.06; else if (c.stadKind === 'bowl') a -= 0.02; else if (c.stadKind === 'expanded') a += 0.01;
  if (c.seats > 60000 && c.rep < 70) a -= 0.04;
  return clamp(a, 0.3, 1);
};
// ev sahibi avantajı: atmosfer ve doluluk (boş tribün itmez). 1.012 … 1.038
Game.homeAdv = function (fx) {
  if (fx.neutral) return 1; const a = Game.atmo(fx.h); const att = Game.attendance ? Game.attendance(fx) : { fill: 0.8 };
  return 1 + 0.008 + a * 0.024 * clamp(att.fill, 0.3, 1) + (att.derby ? 0.004 : 0);
};
Game.atmoText = a => a >= 0.85 ? 'Cehennem gibi' : a >= 0.72 ? 'Ateşli' : a >= 0.58 ? 'Canlı' : a >= 0.45 ? 'Ilımlı' : 'Sessiz';

// ---------------- tribün şeridi ----------------
const SKIN = ['#F1C9A5', '#E0AC83', '#C68B5E', '#8D5A3B', '#5E3A24', '#F5D7BC'];
function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function shade(hex, f) { const n = parseInt((hex || '#888888').slice(1), 16); let r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; r = clamp(Math.round(r * f), 0, 255); g = clamp(Math.round(g * f), 0, 255); b = clamp(Math.round(b * f), 0, 255); return `rgb(${r},${g},${b})`; }
// st: { att:{fill}, hc, hc2, ac, atmo, name, derby }
function build(W, H, st) {
  const R = rng(7 + Math.round((st.fill || 0.8) * 1000)); const fans = []; const rows = 3; const sz = Math.max(9, H * 0.2);
  const awayFrom = 0.84; // deplasman tribünü sağ köşede
  for (let r = 0; r < rows; r++) {
    const y = H * 0.1 + r * sz * 1.16; const n = Math.floor(W / (sz * 0.92));
    for (let i = 0; i < n; i++) {
      const xr = i / n; const away = xr > awayFrom; const gap = Math.abs(xr - awayFrom) < 0.012; if (gap) continue;
      const occ = away ? (st.awayFill || 0.5) : st.fill; if (R() > occ) { fans.push({ x: (i + 0.5) * sz * 0.92 + (r % 2) * sz * 0.4, y, s: sz, empty: true, away }); continue; }
      const kit = away ? (R() < 0.7 ? st.ac : '#2A2F36') : (R() < 0.55 ? st.hc : R() < 0.5 ? st.hc2 : ['#1E252C', '#39424C', '#D8DCE0', '#2B3A4A'][Math.floor(R() * 4)]);
      fans.push({ x: (i + 0.5) * sz * 0.92 + (r % 2) * sz * 0.4, y, s: sz, away, kit, skin: SKIN[Math.floor(R() * SKIN.length)], ph: R() * 6.28, flag: !away && R() < 0.025 + st.atmo * 0.03, scarf: R() < 0.25 + st.atmo * 0.25, eager: 0.6 + R() * 0.8 });
    }
  }
  return fans;
}
// mood: { k:'idle'|'tense'|'cheer'|'away'|'boo'|'oh', t0 }
function draw(cv, st, mood, now) {
  const dpr = window.devicePixelRatio || 1; const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv._fans = null; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!cv._fans || cv._key !== st.key) { cv._fans = build(W, H, st); cv._key = st.key; }
  // çatı ve beton
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#05080B'); bg.addColorStop(0.18, '#121A22'); bg.addColorStop(1, '#1A242E'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.05)'; for (let r = 0; r < 3; r++) { const z = Math.max(9, H * 0.2); const y = H * 0.1 + r * z * 1.16 + z; g.fillRect(0, y, W, 1); }
  // ışıklar
  for (let i = 0; i < 4; i++) { const lx = W * (0.12 + i * 0.25); const lg = g.createRadialGradient(lx, 2, 0, lx, 2, 46); lg.addColorStop(0, 'rgba(255,250,225,.35)'); lg.addColorStop(1, 'rgba(255,250,225,0)'); g.fillStyle = lg; g.fillRect(lx - 46, 0, 92, 46); }
  const t = now / 1000; const age = mood.t0 ? t - mood.t0 / 1000 : 99; const k = mood.k;
  const act = age < (k === 'cheer' || k === 'away' ? 6 : k === 'boo' ? 7 : 2.2);
  for (const f of cv._fans) {
    const s = f.s; let dy = 0, arms = 0, dim = 1;
    if (f.empty) { g.fillStyle = f.away ? '#2C333B' : '#232B33'; g.fillRect(f.x - s * 0.3, f.y + s * 0.35, s * 0.6, s * 0.42); continue; }
    const mine = !f.away;
    if (act && ((k === 'cheer' && mine) || (k === 'away' && f.away))) { dy = -Math.abs(Math.sin(t * 7.5 * f.eager + f.ph)) * s * 0.55 * Math.max(0.3, 1 - age / 7); arms = 1; }
    else if (act && k === 'oh' && mine) { arms = 0.6; dy = -s * 0.08; }
    else if (act && k === 'boo' && mine) { dim = 0.7; arms = Math.sin(t * 3 + f.ph) > 0.6 ? -1 : 0; }
    else if ((k === 'cheer' && f.away) || (k === 'away' && mine)) { dim = 0.75; }
    else { dy = Math.sin(t * (1.4 + st.atmo * 1.8) + f.ph) * s * 0.06 * (0.5 + st.atmo); if (k === 'tense' && mine) dy -= s * 0.06; }
    const x = f.x, y = f.y + dy;
    g.fillStyle = dim < 1 ? shade(f.kit, dim) : f.kit; g.beginPath(); g.roundRect ? g.roundRect(x - s * 0.32, y + s * 0.38, s * 0.64, s * 0.62, s * 0.18) : g.rect(x - s * 0.32, y + s * 0.38, s * 0.64, s * 0.62); g.fill();
    if (f.scarf) { g.fillStyle = f.away ? st.ac : st.hc2; g.fillRect(x - s * 0.3, y + s * 0.38, s * 0.6, s * 0.12); }
    g.fillStyle = dim < 1 ? shade(f.skin, dim) : f.skin; g.beginPath(); g.arc(x, y + s * 0.22, s * 0.21, 0, 6.29); g.fill();
    if (arms) { g.strokeStyle = g.fillStyle; g.lineWidth = Math.max(1.2, s * 0.12); g.beginPath();
      if (arms > 0) { g.moveTo(x - s * 0.28, y + s * 0.48); g.lineTo(x - s * 0.42, y - s * 0.1 * arms); g.moveTo(x + s * 0.28, y + s * 0.48); g.lineTo(x + s * 0.42, y - s * 0.1 * arms); }
      else { g.moveTo(x + s * 0.28, y + s * 0.5); g.lineTo(x + s * 0.5, y + s * 0.62); } g.stroke(); }
    if (f.flag) { const fw = Math.sin(t * 4 + f.ph) * s * 0.25; g.strokeStyle = '#ccc'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + s * 0.3, y + s * 0.5); g.lineTo(x + s * 0.3, y - s * 0.9); g.stroke();
      g.fillStyle = st.hc; g.beginPath(); g.moveTo(x + s * 0.3, y - s * 0.9); g.quadraticCurveTo(x + s * 0.9, y - s * 0.75 + fw, x + s * 1.45, y - s * 0.85); g.lineTo(x + s * 1.45, y - s * 0.35); g.quadraticCurveTo(x + s * 0.9, y - s * 0.25 + fw, x + s * 0.3, y - s * 0.4); g.fill(); }
  }
  // gol sevinci: meşale ve duman (ateşli tribünlerde)
  if (act && k === 'cheer' && st.atmo > 0.7) { for (let i = 0; i < 4; i++) { const px = W * (0.12 + i * 0.2) + Math.sin(t + i) * 6, py = H * 0.45; const r = 6 + Math.sin(t * 9 + i) * 2; const fg = g.createRadialGradient(px, py, 0, px, py, r * 2.2); fg.addColorStop(0, 'rgba(255,190,90,.75)'); fg.addColorStop(0.4, 'rgba(255,90,40,.35)'); fg.addColorStop(1, 'rgba(255,90,40,0)'); g.fillStyle = fg; g.fillRect(px - r * 2.2, py - r * 2.2, r * 4.4, r * 4.4); } }
  // reklam panoları
  const by = H - Math.max(9, H * 0.13); g.fillStyle = '#0B1117'; g.fillRect(0, by, W, H - by);
  const segW = 150; const off = (t * 12) % segW; g.font = `700 ${Math.round((H - by) * 0.62)}px "Barlow Condensed", sans-serif`; g.textBaseline = 'middle';
  for (let xx = -off; xx < W; xx += segW) { g.fillStyle = Math.round((xx + off) / segW) % 2 ? st.hc : '#E8EDF2'; g.globalAlpha = 0.85; g.fillText((Math.round((xx + off) / segW) % 2 ? (st.name || '').toUpperCase() : 'MENAJER LİG'), xx + 10, by + (H - by) / 2 + 1); }
  g.globalAlpha = 1;
  if (k === 'boo' && act) { g.fillStyle = 'rgba(229,83,75,.16)'; g.fillRect(0, 0, W, by); }
}

// ---------------- ses (WebAudio sentezi; dosya gerekmez) ----------------
const Snd = { on: (() => { try { return localStorage.getItem('menajer_snd') !== '0'; } catch (e) { return true; } })(), ac: null, amb: null, lvl: 0.5 };
function noiseBuf(ac, sec) { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate); const d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5 + w * 0.12; } return b; }
Snd.init = function () {
  if (Snd.ac || !Snd.on) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { Snd.ac = new AC(); } catch (e) { return; } const ac = Snd.ac;
  Snd.master = ac.createGain(); Snd.master.gain.value = 0.9; Snd.master.connect(ac.destination);
  Snd.nb = noiseBuf(ac, 4);
  // ortam uğultusu
  const src = ac.createBufferSource(); src.buffer = Snd.nb; src.loop = true;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.5;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
  const gn = ac.createGain(); gn.gain.value = 0;
  src.connect(bp); bp.connect(lp); lp.connect(gn); gn.connect(Snd.master); src.start();
  Snd.amb = gn; Snd.ambF = bp;
};
Snd.resume = function () { if (Snd.ac && Snd.ac.state === 'suspended') Snd.ac.resume(); };
Snd.setAmb = function (v) { if (!Snd.amb) return; const ac = Snd.ac; Snd.amb.gain.setTargetAtTime(Snd.on ? v : 0, ac.currentTime, 0.6); Snd.ambF.frequency.setTargetAtTime(420 + v * 900, ac.currentTime, 0.8); };
function env(g, t, a, peak, hold, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel); }
function noiseHit(f0, f1, q, peak, a, hold, rel, type) {
  const ac = Snd.ac; if (!ac || !Snd.on) return; const t = ac.currentTime;
  const s = ac.createBufferSource(); s.buffer = Snd.nb; s.loop = true; const f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + a + hold * 0.7); const g = ac.createGain(); env(g, t, a, peak, hold, rel);
  s.connect(f); f.connect(g); g.connect(Snd.master); s.start(t, Math.random() * 3); s.stop(t + a + hold + rel + 0.1);
}
Snd.roar = (big) => { noiseHit(380, 900, 0.35, big ? 1.1 : 0.75, 0.25, big ? 2.6 : 1.6, 3.2); noiseHit(1400, 2600, 0.6, big ? 0.35 : 0.2, 0.3, 1.8, 2.5); Snd.clap(3.5, 0.5); };
Snd.ooh = () => noiseHit(320, 760, 0.9, 0.45, 0.35, 0.5, 1.1);
Snd.groan = () => noiseHit(600, 260, 0.9, 0.35, 0.2, 0.4, 1.0);
Snd.clap = (dur, peak) => { const ac = Snd.ac; if (!ac || !Snd.on) return; const t = ac.currentTime; const s = ac.createBufferSource(); s.buffer = Snd.nb; s.loop = true;
  const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1700; const g = ac.createGain(); g.gain.value = 0; const am = ac.createGain(); am.gain.value = 0;
  const lfo = ac.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 11; const lg = ac.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain); am.gain.value = 0.5;
  s.connect(hp); hp.connect(am); am.connect(g); g.connect(Snd.master); env(g, t, 0.15, peak || 0.35, dur * 0.5, dur * 0.5); s.start(t, Math.random() * 3); lfo.start(t); s.stop(t + dur + 0.3); lfo.stop(t + dur + 0.3); };
Snd.boo = () => { const ac = Snd.ac; if (!ac || !Snd.on) return; const t = ac.currentTime; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 1.2; const g = ac.createGain(); env(g, t, 0.5, 0.22, 2.2, 1.6); lp.connect(g); g.connect(Snd.master);
  for (let i = 0; i < 7; i++) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(105 + Math.random() * 45, t); o.frequency.linearRampToValueAtTime(95 + Math.random() * 30, t + 4); const og = ac.createGain(); og.gain.value = 0.12; o.connect(og); og.connect(lp); o.start(t + Math.random() * 0.4); o.stop(t + 4.6); }
  noiseHit(250, 200, 1.5, 0.18, 0.5, 2, 1.5); };
Snd.whistle = (n, long) => { const ac = Snd.ac; if (!ac || !Snd.on) return; let t = ac.currentTime + 0.05;
  for (let i = 0; i < n; i++) { const d = long && i === n - 1 ? 1.1 : 0.32; const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = 2950; const v = ac.createOscillator(); v.frequency.value = 34; const vg = ac.createGain(); vg.gain.value = 95; v.connect(vg); vg.connect(o.frequency);
    const g = ac.createGain(); env(g, t, 0.02, 0.09, d, 0.06); o.connect(g); g.connect(Snd.master); o.start(t); v.start(t); o.stop(t + d + 0.12); v.stop(t + d + 0.12); t += d + 0.16; } };
// tezahürat: koro "o-le" motifi (formant filtreli testere dalgalar)
Snd.chant = (atmo) => { const ac = Snd.ac; if (!ac || !Snd.on) return; const t0 = ac.currentTime + 0.05; const notes = [[0, 220, 0.42], [0.45, 247, 0.42], [0.9, 277, 0.7], [1.7, 247, 0.42], [2.15, 220, 0.9]];
  const f1 = ac.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 650; f1.Q.value = 3; const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1100; f2.Q.value = 4;
  const out = ac.createGain(); out.gain.value = 0.11 + atmo * 0.12; f1.connect(out); f2.connect(out); out.connect(Snd.master);
  for (const [dt, fr, d] of notes) for (let v = 0; v < 5; v++) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr * (1 + (Math.random() - 0.5) * 0.025); const g = ac.createGain(); env(g, t0 + dt + Math.random() * 0.05, 0.06, 0.2, d * 0.7, 0.18); o.connect(g); g.connect(f1); g.connect(f2); o.start(t0 + dt); o.stop(t0 + dt + d + 0.4); } };
Snd.toggle = function () { Snd.on = !Snd.on; try { localStorage.setItem('menajer_snd', Snd.on ? '1' : '0'); } catch (e) {} if (Snd.on) { Snd.init(); Snd.resume(); } else if (Snd.amb) Snd.amb.gain.setTargetAtTime(0, Snd.ac.currentTime, 0.2); return Snd.on; };
Snd.stop = function () { if (Snd.amb) Snd.amb.gain.setTargetAtTime(0, Snd.ac.currentTime, 0.3); };

G.Crowd = { draw, Snd };
})(typeof window !== 'undefined' ? window : globalThis);
