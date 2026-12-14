// Antrenman ekranı: haftalık takvim, seans seçimi, hazır programlar, bireysel antrenman, gelişim raporu
(function () {
const { esc, crest, face, posB, ovr, ptl, bar, shortD, clamp } = UI;
const CIC = {
  fiz: 'M13 2 4 14h7l-1 8 9-12h-7z',
  tek: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5l3.8 2.8-1.4 4.4H9.6l-1.4-4.4z',
  tak: 'M4 5h16v14H4zM7.5 9l3 3M10.5 9l-3 3M14 15.5a2 2 0 1 0 0-.01M14 9.5c2.4 0 3.6 1.6 3 3.6',
  mac: 'M6 21V4M6 4h11l-2.5 4 2.5 4H6',
  sos: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16.5 11a2.5 2.5 0 1 0 0-5M18 14c2 .6 3.3 2.6 3.3 5',
  dinl: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
};
const cic = (c, s) => `<svg class="tr-ic" viewBox="0 0 24 24" width="${s || 14}" height="${s || 14}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${CIC[c]}"/></svg>`;
const FAMN = { form: 'Diziliş uyumu', poss: 'Topla oyun uyumu', press: 'Pres uyumu', sp: 'Duran top uyumu' };
let wOff = 0;

function tags(x) {
  const t = [];
  if (x.a) for (const k of Object.keys(x.a).sort((a, b) => x.a[b] - x.a[a]).slice(0, 3)) t.push(DB.LABEL[k] || k);
  if (x.f) for (const k in x.f) t.push(FAMN[k]);
  if (x.mor) t.push('Moral');
  if (x.harm) t.push('Takım uyumu');
  if (x.prep) t.push('Maç avantajı');
  if (x.load < 0) t.push('Kondisyon toparlar');
  return t;
}
const loadPips = l => l > 0 ? `<span class="tr-pips">${[1, 2, 3, 4].map(i => `<i class="${l >= i - 0.25 ? 'on' : ''}"></i>`).join('')}</span>` : `<span class="tr-pips rec">${l < 0 ? 'toparlar' : 'yük yok'}</span>`;

function matchChip(m, small) {
  const S = Game.S; const home = m.h === S.club; const opp = home ? m.a : m.h; const oc = Game.C(opp);
  return `<span class="tr-mc${small ? ' s' : ''}">${crest(opp, small ? 16 : 20)}<span class="ell">${esc(oc ? oc.name : '')}</span><i>${home ? 'İç saha' : 'Deplasman'}</i></span>`;
}

function calView() {
  const S = Game.S, t = Game.trainInit();
  const today = S.date, ws0 = Game.weekStart(today), ws = Game.addDays(ws0, wOff * 7), we = Game.addDays(ws, 6);
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = Game.addDays(ws, i); return { d, i, p: Game.dayPlan(d), past: d < today, today: d === today }; });
  const lbl = wOff === 0 ? 'Bu hafta' : wOff === 1 ? 'Gelecek hafta' : wOff === -1 ? 'Geçen hafta' : (wOff > 0 ? wOff + ' hafta sonra' : -wOff + ' hafta önce');
  const plan = Game.TR_PLANS.find(p => p.k === t.plan);
  let h = `<div class="tr-top">
    <div class="tr-nav"><button class="tr-ar" data-act="trwk" data-v="${wOff - 1}" aria-label="Önceki hafta">‹</button><div><b>${shortD(ws)} – ${shortD(we)}</b><span class="mu xs">${lbl}</span></div><button class="tr-ar" data-act="trwk" data-v="${wOff + 1}" aria-label="Sonraki hafta">›</button>${wOff ? `<button class="btn sm ghost" data-act="trwk" data-v="0">Bugüne dön</button>` : ''}</div>
    <div class="tr-tools"><span class="mu xs">Varsayılan hafta: <b class="tx2">${plan ? plan.n : 'Özel program'}</b></span><button class="btn sm" data-act="trplan">Hazır programlar</button><button class="tr-tg ${t.ma ? 'on' : ''}" data-act="trma" title="Maçtan önceki gün rakip hazırlığı, sonraki gün toparlanma otomatik planlanır"><i></i>Maça göre otomatik ayarla</button></div>
  </div>`;
  // 6 haftalık şerit
  const sw0 = Game.addDays(ws0, -7);
  h += `<div class="tr-strip">${[0, 1, 2, 3, 4, 5].map(w => { const s = Game.addDays(sw0, w * 7); const off = w - 1;
    return `<button class="tr-sw ${off === wOff ? 'on' : ''}" data-act="trwk" data-v="${off}"><span class="xs mu">${shortD(s)}</span><span class="tr-sd">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = Game.addDays(s, i); const p = Game.dayPlan(d); const l = Game.dayLoad(p.s); return `<i class="${p.match ? 'm' : ''} ${d === today ? 't' : ''}" style="background:${p.match ? 'var(--gold)' : Game.loadCol(l)}"></i>`; }).join('')}</span></button>`; }).join('')}</div>`;
  // takvim ızgarası
  h += `<div class="tr-gw"><div class="tr-g">`;
  h += `<div class="tr-c lab"></div>` + days.map(x => `<div class="tr-c tr-dh ${x.today ? 'today' : ''} ${x.past ? 'past' : ''} ${x.p.match ? 'md' : ''}"><div class="row" style="gap:6px"><span class="tr-dn">${Game.TR_DAYS3[x.i]}</span><b class="num">${+x.d.slice(8)}</b>${x.today ? '<span class="tr-now">Bugün</span>' : ''}${!x.past && !x.p.match && !x.p.auto ? '<span class="tr-ed" title="Elle düzenlendi"></span>' : ''}</div>${x.p.match ? matchChip(x.p.match, true) : `<span class="xs mu">${x.past ? 'Tamamlandı' : x.p.auto ? 'Program' : 'Özel gün'}</span>`}</div>`).join('');
  for (let si = 0; si < 3; si++) {
    h += `<div class="tr-c lab"><span>${Game.TR_SLOTS[si]}</span></div>`;
    h += days.map(x => {
      const k = x.p.s[si]; const s = Game.TR_SB[k];
      if (k === 'match') { const m = x.p.match; const home = m.h === Game.S.club; const opp = Game.C(home ? m.a : m.h);
        return `<div class="tr-c"><div class="tr-s tr-match">${crest(home ? m.a : m.h, 26)}<span class="grow"><b class="ell">${esc(opp ? opp.name : '')}</b><span class="xs">${esc(Game.compName(m.comp))}</span></span>${m.hg != null ? `<b class="num">${home ? m.hg + '-' + m.ag : m.ag + '-' + m.hg}</b>` : ''}</div></div>`; }
      if (!s) return `<div class="tr-c"></div>`;
      const cat = Game.TR_CAT[s.c];
      return `<div class="tr-c"><button class="tr-s" style="--cc:${cat.c}" ${x.past ? 'disabled' : `data-act="trpick" data-d="${x.d}" data-i="${si}"`}><span class="tr-sh">${cic(s.c)}<span class="xs">${cat.n}</span></span><b>${s.n}</b>${loadPips(s.load)}</button></div>`;
    }).join('');
  }
  h += `<div class="tr-c lab"><span>Günlük yük</span></div>` + days.map(x => { const l = Game.dayLoad(x.p.s); return `<div class="tr-c tr-ld"><span class="tr-lb"><i style="width:${clamp((l + 3) / 13 * 100, 4, 100)}%;background:${Game.loadCol(l)}"></i></span><span class="xs" style="color:${Game.loadCol(l)}">${Game.loadTxt(l)}</span></div>`; }).join('');
  h += `</div></div>`;
  h += `<div class="tr-leg">${Object.entries(Game.TR_CAT).map(([k, c]) => `<span style="--cc:${c.c}">${cic(k, 12)}${c.n}</span>`).join('')}<span class="mu xs grow" style="text-align:right">Bir seansa dokunup değiştir. Geçmiş günler kilitlidir.</span></div>`;
  // etkiler + uyum
  const e = Game.weekEffect(ws), fam = Game.familiarity();
  const lv = (v, lo, hi) => v >= hi ? ['Yüksek', 'var(--win)'] : v >= lo ? ['Orta', 'var(--warn)'] : ['Düşük', 'var(--mu)'];
  const eff = [
    ['Fiziksel gelişim', e.fiz / 8, lv(e.fiz, 3, 6)], ['Teknik gelişim', e.tek / 8, lv(e.tek, 3, 6)],
    ['Taktik uyum kazancı', e.tak / 0.075, lv(e.tak, 0.025, 0.05)], ['Duran top', e.sp / 3, lv(e.sp, 1, 2)],
    ['Moral ve kaynaşma', e.mor / 4, lv(e.mor, 1, 2.5)],
  ];
  const avgL = e.load / 7, injP = Math.round((1 - Math.pow(1 - Math.min(0.9, e.inj / 25), 25)) * 1000) / 10;
  const fat = avgL >= 6 ? ['Yüksek', 'var(--loss)'] : avgL >= 3.5 ? ['Orta', 'var(--warn)'] : ['Düşük', 'var(--win)'];
  const injL = injP >= 25 ? ['Yüksek', 'var(--loss)'] : injP >= 10 ? ['Orta', 'var(--warn)'] : ['Düşük', 'var(--win)'];
  const sq = Game.squad(S.club); const avgC = Math.round(sq.reduce((s, p) => s + p.cond, 0) / Math.max(1, sq.length));
  const prepOpp = S.prepFor ? Game.C(S.prepFor) : null;
  const row = (n, v, [tx, col]) => `<div class="tr-ef"><span class="sm">${n}</span><span class="tr-eb"><i style="width:${clamp(v * 100, 3, 100)}%;background:${col}"></i></span><b class="xs" style="color:${col}">${tx}</b></div>`;
  h += `<div class="tr-two">
    <div class="card"><h3>Bu haftanın beklenen etkisi</h3><p class="mu xs" style="margin:4px 0 10px">Etkiler küçük ama birikir: aynı alanı haftalarca çalışmak o özelliklerin gelişme şansını artırır.</p>
      ${eff.map(([n, v, l]) => row(n, v, l)).join('')}${row('Yorgunluk', avgL / 8, fat)}${row('Sakatlık riski', injP / 40, injL)}
      ${e.prep ? `<p class="xs" style="margin:10px 0 0;color:var(--gold)">Rakip hazırlığı planlandı: maçta küçük bir avantaj sağlar.</p>` : ''}</div>
    <div class="card"><h3>Takımın durumu</h3>
      ${[['Diziliş', fam.form], ['Topla oyun', fam.poss], ['Pres ve savunma', fam.press], ['Duran toplar', fam.sp], ['Takım uyumu', (S.harmony || 60) / 100]].map(([n, v]) => `<div class="tr-ef"><span class="sm">${n}</span><span class="tr-eb"><i style="width:${v * 100}%;background:${v > 0.8 ? 'var(--win)' : v > 0.6 ? 'var(--warn)' : 'var(--loss)'}"></i></span><b class="num sm">%${Math.round(v * 100)}</b></div>`).join('')}
      <div class="tr-kp"><div><span class="mu xs">Ortalama kondisyon</span><b class="num" style="color:${UI.condCol(avgC)}">%${avgC}</b></div><div><span class="mu xs">Gelişim temposu</span><b class="num">${Math.round((Game.trainDevFac() - 1) * 100) >= 0 ? '+' : ''}${Math.round((Game.trainDevFac() - 1) * 100)}%</b></div><div><span class="mu xs">Rakip hazırlığı</span><b class="sm">${prepOpp ? esc(prepOpp.name) : 'Yok'}</b></div></div></div>
  </div>`;
  return h;
}

function libView() {
  let h = `<div class="card"><h3>Antrenman nasıl çalışır?</h3><div class="tr-how">
    <p><b>Takvim.</b> Her gün sabah, öğleden sonra ve akşam olmak üzere üç seans var. Maç günleri takvimde görünür; maçtan önceki gün rakip hazırlığı, sonraki gün toparlanma otomatik planlanır (istersen kapatabilirsin).</p>
    <p><b>Yük.</b> Fiziksel ve taktik seanslar yük getirir. Günlük yük arttıkça kondisyon daha yavaş toparlanır ve sakatlık riski yükselir. Toparlanma ve dinlenme kondisyonu hızlandırır.</p>
    <p><b>Gelişim.</b> Seanslar çalıştırdığı özellikleri oyuncuların hanesine yazar. Genç oyuncular gelişirken artış bu özelliklere yönelir; haftalarca aynı alanı çalışmak potansiyel sınırı içinde küçük ek artışlar getirebilir. Gelişim seansı sayısı genel gelişim temposunu da hafifçe etkiler.</p>
    <p><b>Uyum.</b> Taktik seanslar diziliş, topla oyun, pres ve duran top uyumunu artırır; çalışılmayan uyum zamanla hafifçe düşer.</p></div></div>`;
  for (const [ck, c] of Object.entries(Game.TR_CAT)) {
    const ls = Game.TR_SESS.filter(s => s.c === ck); if (!ls.length) continue;
    h += `<div class="sec"><h2 style="display:flex;align-items:center;gap:8px;color:${c.c}">${cic(ck, 18)}<span style="color:var(--tx)">${c.n}</span></h2></div><div class="tr-lib">${ls.map(s => `<div class="tr-li" style="--cc:${c.c}"><div class="row"><b class="grow">${s.n}</b>${loadPips(s.load)}</div><p class="mu xs">${s.d}</p><div class="tr-tags">${tags(s).map(x => `<span>${esc(x)}</span>`).join('')}</div></div>`).join('')}</div>`;
  }
  return h;
}

function indView() {
  const S = Game.S, tr = Game.trainInit();
  const sq = Game.squad(S.club).sort((a, b) => Game.age(a) - Game.age(b));
  return `<p class="mu sm">Her oyuncuya bir gelişim odağı ver. Genç ve hırslı oyuncular çok daha hızlı gelişir. Son haftalardaki takım antrenmanında en çok çalışılan özellikler de gösterilir.</p><div class="card flat list">${sq.map(p => { const ind = tr.ind[p.id] || {}; const f = Game.IND_FOCUS.find(x => x.k === (ind.f || 'none'));
    const top = p.tx ? Object.keys(p.tx).sort((a, b) => p.tx[b] - p.tx[a]).slice(0, 3).map(k => DB.LABEL[k] || k) : [];
    return `<button class="li" data-go="player" data-args='{"id":${p.id}}'>${posB(p.pos)}${face(p, 32)}<span class="grow"><span class="ell" style="display:block">${esc(p.name)}</span><span class="mu xs">${Game.age(p)} yaş · Pot. ${ptl(p)}${ind.pos ? ' · Mevki: ' + UI.POS_LONG[ind.pos] : ''}${top.length ? ' · Çalışılan: ' + top.join(', ') : ''}</span></span><span class="pill ${f.k !== 'none' ? 'gold' : ''}">${f.n}</span>${ovr(p)}</button>`; }).join('')}</div>`;
}
function devView() {
  const S = Game.S;
  const sq = Game.squad(S.club).filter(p => p.devLog && p.devLog.length).map(p => [p, p.devLog.slice(-3).reduce((s, x) => s + x.v, 0)]).sort((a, b) => b[1] - a[1]);
  return `<p class="mu sm">Son üç aydaki güç değişimi.</p><div class="card flat list">${sq.map(([p, v]) => `<button class="li" data-go="player" data-args='{"id":${p.id}}'>${face(p, 32)}<span class="grow">${esc(p.name)}<div class="mu xs">${Game.age(p)} yaş</div></span><b class="num" style="color:${v > 0 ? 'var(--win)' : v < 0 ? 'var(--loss)' : 'var(--mu)'}">${v > 0 ? '+' : ''}${v.toFixed(1)}</b>${ovr(p)}</button>`).join('') || '<div class="empty">Gelişim raporu her ayın başında güncellenir.</div>'}</div>`;
}

UI.screen('training', function () {
  const S = Game.S; if (!S.club) return UI.ph('Antrenman', '', false) + `<div class="empty">Bir kulübünüz yok.</div>`;
  Game.trainInit();
  let [tb, cur] = UI.tabs('trT', [['cal', 'Takvim'], ['ind', 'Bireysel'], ['dev', 'Gelişim raporu'], ['lib', 'Seanslar ve kurallar']]);
  if (!['cal', 'ind', 'dev', 'lib'].includes(cur)) { cur = 'cal'; UI.tab.trT = 'cal'; [tb] = UI.tabs('trT', [['cal', 'Takvim'], ['ind', 'Bireysel'], ['dev', 'Gelişim raporu'], ['lib', 'Seanslar ve kurallar']]); }
  let h = UI.ph('Antrenman', `Antrenman tesisi ${S.trainFac}/20 · Günde 3 seans`, false) + tb;
  h += cur === 'cal' ? calView() : cur === 'ind' ? indView() : cur === 'dev' ? devView() : libView();
  return h;
});
UI.act('trwk', d => { wOff = clamp(+d.v, -8, 26); UI.render(); });
UI.act('trma', () => { const t = Game.trainInit(); t.ma = !t.ma; UI.render(); });
UI.act('trpick', d => {
  const t = Game.trainInit(); const day = d.d, si = +d.i; const pl = Game.dayPlan(day); const cur = pl.s[si];
  const wd = (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7;
  let h = `<h2>${Game.TR_DAYS[wd]} ${shortD(day)} · ${Game.TR_SLOTS[si]}</h2>${pl.match ? `<div style="margin:8px 0">${matchChip(pl.match)}</div>` : ''}<p class="mu sm" style="margin:4px 0 12px">Günün yükü: <b style="color:${Game.loadCol(Game.dayLoad(pl.s))}">${Game.loadTxt(Game.dayLoad(pl.s))}</b>. Seans seç:</p><div class="tr-pk">`;
  for (const [ck, c] of Object.entries(Game.TR_CAT)) {
    const ls = Game.TR_SESS.filter(s => s.c === ck && (s.k !== 'walk' || pl.match)); if (!ls.length) continue;
    h += `<div class="tr-pg"><span class="tr-pgh" style="color:${c.c}">${cic(ck, 14)}${c.n}</span>${ls.map(s => `<button class="tr-po ${s.k === cur ? 'on' : ''}" style="--cc:${c.c}" data-k="${s.k}"><span class="row"><b class="grow">${s.n}</b>${loadPips(s.load)}</span><span class="mu xs">${s.d}</span><span class="tr-tags">${tags(s).map(x => `<span>${esc(x)}</span>`).join('')}</span></button>`).join('')}</div>`;
  }
  h += `</div><div class="row" style="margin-top:12px">${t.days[day] ? `<button class="btn ghost grow" data-x="auto">Günü programa döndür</button>` : ''}<button class="btn ghost grow" data-x="all">Seçimi tüm haftaya uygula</button></div>`;
  const pn = UI.sheet(h);
  pn.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const s = pl.s.slice(); s[si] = b.dataset.k; if (pl.match) s[2] = 'match'; t.days[day] = s; UI.closeSheet(); UI.render(); });
  const ab = pn.querySelector('[data-x=auto]'); if (ab) ab.onclick = () => { delete t.days[day]; UI.closeSheet(); UI.render(); };
  pn.querySelector('[data-x=all]').onclick = () => {
    const ws = Game.weekStart(day); const k = pl.s[si];
    for (let i = 0; i < 7; i++) { const dd = Game.addDays(ws, i); if (dd < Game.S.date) continue; const p = Game.dayPlan(dd); if (p.past || (p.match && si === 2)) continue; const s = p.s.slice(); s[si] = k; if (p.match) s[2] = 'match'; t.days[dd] = s; }
    UI.closeSheet(); UI.render();
  };
});
UI.act('trplan', () => {
  const t = Game.trainInit(); const S = Game.S; const ws = Game.addDays(Game.weekStart(S.date), wOff * 7);
  const prev = w => `<span class="tr-pv">${[0, 1, 2].map(si => w.map(d => `<i style="background:${Game.TR_CAT[Game.TR_SB[d[si]].c].c}"></i>`).join('')).join('')}</span>`;
  const h = `<h2>Hazır programlar</h2><p class="mu sm" style="margin:4px 0 12px">Bir programı sadece gösterilen haftaya (${shortD(ws)} – ${shortD(Game.addDays(ws, 6))}) uygulayabilir ya da her hafta için varsayılan yapabilirsin. Maç günleri ve maça göre otomatik günler korunur.</p>
    <div class="tr-plans">${Game.TR_PLANS.map(p => `<div class="tr-pl ${t.plan === p.k ? 'on' : ''}">${prev(p.w)}<div class="grow"><b>${p.n}</b>${t.plan === p.k ? ' <span class="pill gold">Varsayılan</span>' : ''}<div class="mu xs">${p.d}</div><div class="row" style="margin-top:8px;gap:6px"><button class="btn sm" data-w="${p.k}">Bu haftaya uygula</button><button class="btn sm ghost" data-def="${p.k}">Her hafta kullan</button></div></div></div>`).join('')}</div>
    <button class="btn ghost wide" style="margin-top:12px" data-x="clr">Bu haftadaki elle yapılan değişiklikleri sil</button>`;
  const pn = UI.sheet(h);
  pn.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const p = Game.TR_PLANS.find(x => x.k === b.dataset.w);
    for (let i = 0; i < 7; i++) { const d = Game.addDays(ws, i); if (d < S.date) continue; const pl = Game.dayPlan(d); if (pl.past || pl.match) continue;
      if (t.ma && (Game.userMatchOn(Game.addDays(d, -1)) || Game.userMatchOn(Game.addDays(d, 1)))) { delete t.days[d]; continue; }
      t.days[d] = p.w[i].slice(); }
    UI.closeSheet(); UI.toast(`${p.n} bu haftaya uygulandı.`); UI.render(); });
  pn.querySelectorAll('[data-def]').forEach(b => b.onclick = () => { const p = Game.TR_PLANS.find(x => x.k === b.dataset.def); t.week = p.w.map(x => x.slice()); t.plan = p.k; UI.closeSheet(); UI.toast(`${p.n} artık varsayılan hafta.`); UI.render(); });
  pn.querySelector('[data-x=clr]').onclick = () => { for (let i = 0; i < 7; i++) delete t.days[Game.addDays(ws, i)]; UI.closeSheet(); UI.render(); };
});
// ana ekran paneli için küçük hafta görünümü
UI.trainMini = function () {
  const S = Game.S; Game.trainInit(); const ws = Game.weekStart(S.date);
  const ds = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = Game.addDays(ws, i); return { d, i, p: Game.dayPlan(d) }; });
  const td = Game.dayPlan(S.date);
  return `<div class="tr-mini">${ds.map(x => `<div class="${x.d === S.date ? 'on' : ''}"><span>${Game.TR_DAYS3[x.i]}</span>${x.p.s.map(k => k === 'match' ? `<i class="m"></i>` : `<i style="background:${Game.TR_CAT[(Game.TR_SB[k] || { c: 'dinl' }).c].c}"></i>`).join('')}</div>`).join('')}</div>
    <div class="xs" style="margin-top:10px;display:flex;flex-direction:column;gap:3px">${td.s.map((k, i) => `<span><span class="mu">${Game.TR_SLOTS[i]}:</span> ${k === 'match' ? '<b>Maç</b>' : esc((Game.TR_SB[k] || {}).n || '')}</span>`).join('')}</div>`;
};
})();
