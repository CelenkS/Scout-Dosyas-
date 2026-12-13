// Stadyum: seyirci sayısı (kapasite, kulüp büyüklüğü, form, taraftar ruh hali, rakip, derbi), gelir ve tribün tepkileri
(function (G) {
'use strict';
const Game = G.Game;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function recentForm(cid) {
  const S = Game.S;
  if (cid === S.club) return (S.form || []).slice(-5);
  const c = Game.C(cid); const t = Game.table(c.lg).find(x => x.id === cid); return t ? t.form.slice(-5) : [];
}
// fx: {h, a, comp, rn}; dönüş: { n, seats, fill, mood: -1..1 }
Game.attendance = function (fx) {
  const S = Game.S, home = Game.C(fx.h), away = Game.C(fx.a); if (!home) return null;
  const seats = home.seats || 12000;
  const lg = Game.L(home.lg) || { tier: 1 };
  // kulübün taraftar tabanı: itibar arttıkça daha büyük; büyük statlar küçük kulüpler için daha zor dolar
  const CULT = { GB1: 1.4, GB2: 1.5, L1: 1.45, L2: 1.3, ES1: 1.1, FR1: 1.05, NL1: 1.3, SC1: 1.2 };
  const base = 1500 + 118 * Math.exp(0.0707 * home.rep) * (lg.tier === 2 ? 0.8 : 1) * (CULT[home.lg] || 1);
  let fill = clamp(base / seats, 0.18, 1.05);
  const f = recentForm(fx.h); const pts = f.reduce((s, r) => s + (r === 'G' ? 3 : r === 'B' ? 1 : 0), 0);
  const formAdj = f.length ? (pts / (f.length * 3) - 0.45) * 0.28 : 0.04; // sezon açılışı heyecanı
  const mood = fx.h === S.club ? (S.fans - 55) / 45 : formAdj * 3;
  fill += formAdj + (fx.h === S.club ? (S.fans - 55) / 260 : 0);
  if (away) fill += clamp((away.rep - home.rep) / 140, -0.05, 0.14) + (away.rep >= 80 ? 0.06 : 0);
  const derby = Game.derbyOf ? Game.derbyOf(fx.h, fx.a) : null; if (derby) fill += 0.38;
  if (fx.comp !== home.lg) { const r = String(fx.rn || ''); fill += /final/i.test(r) && !/yarı|çeyrek/i.test(r) ? 0.3 : /yarı/i.test(r) ? 0.15 : fx.lp ? 0.12 : -0.08; }
  if (fx.neutral) fill = 0.85;
  fill = clamp(fill + (((fx.h * 31 + fx.a * 17 + (fx.d ? fx.d.length : 0)) % 9) - 4) / 220, 0.14, 1);
  const n = Math.round(seats * fill / 10) * 10;
  return { n, seats, fill: n / seats, mood: clamp(mood, -1, 1), derby };
};
Game.ticketPrice = c => Math.round(12 + c.rep * 0.45);
// tribün tepkileri (canlı anlatım için)
const pickR = a => a[Math.floor(Math.random() * a.length)];
Game.crowdLine = function (k, ctx) {
  const n = ctx.att ? ctx.att.n.toLocaleString('tr-TR') : '';
  const L = {
    homeGoal: [`Stat yıkılıyor! ${n} kişi ayakta.`, 'Tribünlerden müthiş bir uğultu yükseliyor, gol sevinci sahaya taşıyor.', 'Ev sahibi tribünleri coştu, marşlar başladı.'],
    awayGoal: ['Statta derin bir sessizlik. Yalnızca deplasman tribününden sesler geliyor.', 'Deplasman tribünü bayram yapıyor, ev sahibi taraftar şaşkın.', 'Tribünlerde homurdanmalar var.'],
    awayGoalBoo: ['Tribünlerden ıslıklar yükselmeye başladı.', 'Ev sahibi taraftar takımına tepkili: ıslıklar ve öfkeli bağırışlar.'],
    pressure: ['Tribünler sabırsızlanıyor, her geri pasta uğultu yükseliyor.', 'Taraftarlar takımlarını ileri çağırıyor: "Hücum, hücum!"'],
    boo70: ['Tribünlerden yoğun ıslıklar. Taraftar oyundan hiç memnun değil.', 'Statta "yönetim istifa" tezahüratları başladı.', 'Bazı taraftarlar daha maç bitmeden stadı terk ediyor.'],
    htBoo: ['Takım devre arasına ıslıklarla gidiyor.', 'İlk yarının bitiş düdüğüyle tribünlerden tepki yükseliyor.'],
    htCheer: ['Takım devre arasına alkışlarla uğurlanıyor.', 'İlk yarı bitti, tribünler oyuncularını ayakta alkışlıyor.'],
    ftWin: ['Maç bitti! Oyuncular tribünlerin önünde selamlaşıyor, stat bayram yerine döndü.', 'Son düdük! Taraftarlar marşlarla oyuncularını alkışlıyor.'],
    ftBoo: ['Son düdükle birlikte tribünlerden yoğun ıslık ve yuhalamalar yükseliyor.', 'Maç bitti; taraftarlar takımı yuhalıyor, teknik direktör aleyhine tezahüratlar var.'],
    ftDraw: ['Maç bitti. Tribünlerden karışık tepkiler, kısa bir alkış ve birkaç ıslık.'],
    ftAwayWin: ['Deplasman tribünü oyuncularını alkışlıyor; ev sahibi tribünler çoktan boşalmaya başladı.'],
    kickoff: ctx.att && ctx.att.fill > 0.92 ? [`Tribünler tıklım tıklım! ${n} kişi maça hazır.`, `Kapalı gişe! ${n} taraftar stadı doldurdu.`] : ctx.att && ctx.att.fill < 0.45 ? [`Tribünlerde boş koltuklar dikkat çekiyor; ${n} seyirci var.`, `Statta ${n} seyirci var, ilgi beklenenin altında.`] : [`Maçı ${n} seyirci izliyor.`]
  };
  if (k === 'kickoff' && ctx.att && ctx.att.derby && ctx.att.fill > 0.8) return `${ctx.att.derby} atmosferi! ${n} kişi stadı doldurdu, meşaleler ve koreografiler tribünlerde.`;
  return pickR(L[k] || ['']);
};
})(typeof window !== 'undefined' ? window : globalThis);
