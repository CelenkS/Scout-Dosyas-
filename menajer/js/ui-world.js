/* Menajer — rekabet (lig, kupa, Avrupa), takvim, transfer, kulüp, rakip kulüp */
(function () {
'use strict';
const Game = window.Game, E = window.Engine, DB = window.DB, UI = window.UI;
const { esc, crest, face, posB, ovr, rt, ptl, bar, form, shortD, statusN, money, ic } = UI;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------------- rekabet ----------------
UI.screen('comps', function () {
  const S = Game.S; const myLg = S.club ? Game.myClub().lg : 'TR1';
  const comp = UI.tab.comp || myLg;
  const myComps = S.club ? [...new Set(Game.allFixturesOf(S.club).map(m => m.comp))] : [myLg];
  const chips = myComps.map(c => `<button class="chip ${comp === c ? 'on' : ''}" data-tab="${c}" data-tabk="comp">${esc(Game.compName(c))}</button>`).join('') + `<button class="chip" data-act="pickcomp">Diğer turnuvalar</button>`;
  let h = UI.ph(esc(Game.compName(comp)), Game.L(comp) ? esc(Game.L(comp).country) : (S.cups[comp] && S.cups[comp].type === 'euro' ? 'UEFA' : ''), false) + `<div class="chips" style="margin-bottom:12px">${chips}</div>`;
  if (Game.L(comp)) h += leagueView(comp); else if (S.cups[comp]) h += S.cups[comp].type === 'euro' ? euroView(comp) : cupView(comp);
  return h;
});
UI.act('pickcomp', () => {
  const S = Game.S, W = Game.W; const byC = {};
  for (const l of Object.values(W.leagues)) (byC[l.country] = byC[l.country] || []).push(l);
  const euro = ['CL', 'EL', 'ECL'];
  const pn = UI.sheet(`<h2 style="margin-bottom:12px">Turnuvalar</h2><div class="card flat list">${euro.map(k => `<button class="li" data-c="${k}">${ic('cup')}<span class="grow">${esc(S.cups[k].name)}</span></button>`).join('')}</div>
    ${Object.keys(byC).sort((a, b) => (b === 'Türkiye') - (a === 'Türkiye') || a.localeCompare(b, 'tr')).map(c => `<div class="sec" style="margin:14px 0 6px"><h3>${esc(c)}</h3></div><div class="card flat list">${byC[c].sort((a, b) => a.tier - b.tier).map(l => `<button class="li" data-c="${l.id}"><span class="grow">${esc(l.name)}</span><span class="mu xs">${l.clubs.length} takım</span></button>`).join('')}${S.cups['CUP_' + (byC[c].find(l => l.tier === 1) || {}).id] ? `<button class="li" data-c="CUP_${byC[c].find(l => l.tier === 1).id}">${ic('cup')}<span class="grow">${esc(S.cups['CUP_' + byC[c].find(l => l.tier === 1).id].name)}</span></button>` : ''}</div>`).join('')}`);
  pn.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { UI.tab.comp = b.dataset.c; UI.closeSheet(); UI.render(); });
});
function leagueView(lid) {
  const S = Game.S; const [t, cur] = UI.tabs('lgT', [['tb', 'Puan durumu'], ['fx', 'Fikstür'], ['sc', 'Gol ve asist'], ['clubs', 'Kulüpler']]);
  let h = t;
  if (cur === 'tb') {
    const [s, mode] = UI.seg('lgMode', [['s', 'Kısa'], ['d', 'Detaylı'], ['f', 'Form']], 's');
    const tb = Game.table(lid); const zones = Game.zones(lid);
    const zc = { cl: 'var(--info)', eu: '#4FB6A8', up: 'var(--win)', up2: '#A6D66B', down: 'var(--loss)' };
    const zOf = i => { const z = zones.find(z => i + 1 >= z.from && i + 1 <= z.to); return z ? zc[z.k] : 'transparent'; };
    h += `<div style="margin-bottom:10px">${s}</div><div class="card flat"><table class="tb"><tr><th>#</th><th class="t">Takım</th><th>O</th>${mode === 'd' ? '<th>G</th><th>B</th><th>M</th><th>AG</th><th>YG</th>' : ''}${mode === 'f' ? '<th>Son 5</th>' : ''}<th>Av</th><th>P</th></tr>
      ${tb.map((r, i) => `<tr class="${r.id === S.club ? 'me' : ''}"><td class="pos" style="--z:${zOf(i)}">${i + 1}</td><td class="t"><button class="row" data-cid="${r.id}" style="gap:8px;max-width:100%">${crest(r.id, 22)}<span class="ell">${esc(Game.C(r.id).name)}</span></button></td><td>${r.p}</td>${mode === 'd' ? `<td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}</td><td>${r.ga}</td>` : ''}${mode === 'f' ? `<td>${form(r.form.slice(-5))}</td>` : ''}<td>${r.gf - r.ga > 0 ? '+' : ''}${r.gf - r.ga}</td><td class="pts">${r.pts}</td></tr>`).join('')}</table></div>
      <div class="row wrap" style="gap:14px;margin-top:10px">${zones.map(z => `<span class="row xs mu" style="gap:6px"><i style="width:10px;height:10px;border-radius:3px;background:${zc[z.k]}"></i>${z.n}</span>`).join('')}</div>`;
  } else if (cur === 'fx') {
    const rounds = S.fixtures[lid] || []; let wk = UI.st['wk' + lid];
    if (wk == null) { wk = rounds.findIndex(r => r.some(m => m.hg == null)); if (wk < 0) wk = rounds.length - 1; }
    const r = rounds[wk] || [];
    h += `<div class="row" style="margin-bottom:10px"><button class="btn sm" data-act="wk" data-l="${lid}" data-v="${wk - 1}" ${wk <= 0 ? 'disabled' : ''}>${ic('back')}</button><div class="grow" style="text-align:center"><b>${wk + 1}. hafta</b><div class="mu xs">${r[0] ? UI.shortD(r[0].d) : ''}</div></div><button class="btn sm" data-act="wk" data-l="${lid}" data-v="${wk + 1}" ${wk >= rounds.length - 1 ? 'disabled' : ''} style="transform:scaleX(-1)">${ic('back')}</button></div>
      <div class="card flat list">${r.map(m => UI.fxRow(m)).join('')}</div>`;
  } else if (cur === 'sc') {
    const pl = []; for (const id of Game.L(lid).clubs) for (const p of Game.squad(id)) { const c = (p.cs || {})[lid]; if (c && (c.goals || c.ast)) pl.push([p, c]); }
    const g = pl.slice().sort((a, b) => b[1].goals - a[1].goals || a[1].apps - b[1].apps).slice(0, 20), a = pl.slice().sort((x, y) => y[1].ast - x[1].ast).slice(0, 10);
    h += `<div class="grid2"><div><div class="sec" style="margin-top:0"><h2>Gol krallığı</h2></div><div class="card flat list">${g.map(([p, c], i) => `<button class="li" data-pid="${p.id}"><b class="num" style="width:22px;color:var(--mu)">${i + 1}</b>${face(p, 32)}<span class="grow"><span class="ell" style="display:block">${esc(p.name)}</span><span class="mu xs">${esc(Game.C(p.club) ? Game.C(p.club).name : '')} · ${c.apps} maç</span></span><b class="num" style="font-size:20px">${c.goals}</b></button>`).join('') || '<div class="empty">Henüz gol yok.</div>'}</div></div>
      <div><div class="sec" style="margin-top:0"><h2>Asist</h2></div><div class="card flat list">${a.map(([p, c], i) => `<button class="li" data-pid="${p.id}"><b class="num" style="width:22px;color:var(--mu)">${i + 1}</b>${face(p, 32)}<span class="grow ell">${esc(p.name)}</span><b class="num" style="font-size:20px">${c.ast}</b></button>`).join('') || '<div class="empty">Henüz asist yok.</div>'}</div></div></div>`;
  } else {
    h += `<div class="card flat list">${Game.L(lid).clubs.map(id => Game.C(id)).sort((a, b) => b.rep - a.rep).map(c => { const m = Game.mgrOf(c.id); return `<button class="li" data-cid="${c.id}">${crest(c.id, 34)}<span class="grow"><b>${esc(c.name)}</b><div class="mu xs">${c.mgr === 'me' ? 'Siz' : m ? esc(m.name) + ' · ' + Game.STYLES[m.style].n : 'Teknik direktör yok'} · Başkan ${esc(c.chair.name)}</div></span><span class="num sm">${money(c.value)}</span></button>`; }).join('')}</div>`;
  }
  return h;
}
UI.act('wk', d => { UI.st['wk' + d.l] = +d.v; UI.render(); });
function cupView(id) {
  const S = Game.S, cup = S.cups[id];
  let h = `<div class="card" style="margin-bottom:12px"><div class="row"><span class="grow tx2 sm">Tek maç eleme. Beraberlikte 30 dakika uzatma, ardından penaltılar. Final tarafsız sahada.</span>${cup.winner ? `<span class="pill gold">${ic('cup')} ${esc(Game.C(cup.winner).name)}</span>` : ''}</div></div>`;
  const rounds = cup.rounds.slice().reverse();
  const nextD = cup.dates[cup.rounds.length];
  if (!cup.winner && nextD && cup.rounds.length) h += `<p class="mu sm">Sonraki tur kurası tur bitince çekilecek (${UI.shortD(nextD)}).</p>`;
  for (const r of rounds) {
    const ties = r.ties.filter(t => !t.bye); const byes = r.ties.filter(t => t.bye);
    h += `<div class="sec"><h2>${esc(r.n)}</h2><span class="mu sm">${UI.shortD(r.d)}</span></div><div class="card flat list">${ties.sort((a, b) => ((b.h === S.club || b.a === S.club) - (a.h === S.club || a.a === S.club))).map(t => UI.fxRow(t.m[0])).join('')}</div>${byes.length ? `<p class="mu xs">${byes.length} takım bu turu bay geçti.</p>` : ''}`;
  }
  return h;
}
function euroView(id) {
  const S = Game.S, cup = S.cups[id]; const [t, cur] = UI.tabs('euT', [['lp', 'Lig aşaması'], ['ko', 'Eleme turları'], ['fx', 'Maçlar']]);
  let h = t;
  if (cur === 'lp') {
    const tb = Game.euroTable(id);
    h += `<p class="mu sm" style="margin-top:0">İlk 8 doğrudan son 16'ya, 9–24 arası play-off'a kalır, 25–36 elenir. Lig aşamasında her galibiyet ${money(Game.EURO[cup.prizeK].prize.win)} prim.</p><div class="card flat"><table class="tb"><tr><th>#</th><th class="t">Takım</th><th>O</th><th>Av</th><th>P</th></tr>${tb.map((r, i) => `<tr class="${r.id === S.club ? 'me' : ''}"><td class="pos" style="--z:${i < 8 ? 'var(--win)' : i < 24 ? 'var(--warn)' : 'var(--loss)'}">${i + 1}</td><td class="t"><button class="row" data-cid="${r.id}" style="gap:8px">${crest(r.id, 22)}<span class="ell">${esc(Game.C(r.id).name)}</span></button></td><td>${r.p}</td><td>${r.gf - r.ga}</td><td class="pts">${r.pts}</td></tr>`).join('')}</table></div>`;
  } else if (cur === 'ko') {
    const ko = cup.rounds.slice(1).reverse();
    h += ko.map(r => `<div class="sec"><h2>${esc(r.n)}</h2></div><div class="card flat list">${r.ties.map(tt => tt.m.map(m => UI.fxRow(m)).join('') + (tt.w ? `<div class="mu xs" style="text-align:center;padding:0 0 8px">Tur atlayan: <b class="tx2">${esc(Game.C(tt.w).name)}</b></div>` : '')).join('')}</div>`).join('') || '<div class="empty">Eleme turları lig aşaması bitince başlayacak (Şubat).</div>';
    if (cup.winner) h = `<div class="card" style="text-align:center">${crest(cup.winner, 64)}<h2 style="margin-top:8px">${esc(Game.C(cup.winner).name)}</h2><div class="mu">${esc(cup.name)} şampiyonu</div></div>` + h;
  } else {
    const md = cup.rounds[0].md; let wk = UI.st['eu' + id]; if (wk == null) { wk = md.findIndex(r => r.some(m => m.hg == null)); if (wk < 0) wk = md.length - 1; }
    const r = md[wk] || [];
    h += `<div class="row" style="margin-bottom:10px"><button class="btn sm" data-act="euwk" data-l="${id}" data-v="${wk - 1}" ${wk <= 0 ? 'disabled' : ''}>${ic('back')}</button><div class="grow" style="text-align:center"><b>${wk + 1}. maç günü</b><div class="mu xs">${r[0] ? UI.shortD(r[0].d) : ''}</div></div><button class="btn sm" data-act="euwk" data-l="${id}" data-v="${wk + 1}" ${wk >= md.length - 1 ? 'disabled' : ''} style="transform:scaleX(-1)">${ic('back')}</button></div><div class="card flat list">${r.map(m => UI.fxRow(m)).join('')}</div>`;
  }
  return h;
}
UI.act('euwk', d => { UI.st['eu' + d.l] = +d.v; UI.render(); });

// ---------------- takvim ----------------
UI.screen('calendar', function () {
  const S = Game.S; const all = Game.allFixturesOf(S.club);
  const months = {}; all.forEach(m => (months[m.d.slice(0, 7)] = months[m.d.slice(0, 7)] || []).push(m));
  return UI.ph('Takvim', `${all.length} maç · ${all.filter(m => m.hg != null).length} oynandı`) + Object.entries(months).map(([k, l]) => `<div class="sec"><h2>${Game.fmtDate(k + '-01').split(' ').slice(1).join(' ')}</h2></div><div class="card flat list">${l.map(m => `<div>${UI.fxRow(m, { comp: true })}</div>`).join('')}</div>`).join('');
});

// ---------------- transfer ----------------
UI.screen('transfers', function () {
  const S = Game.S; if (!S.club) return UI.ph('Transfer', '', false) + '<div class="empty">Bir kulübünüz yok.</div>';
  const me = Game.myClub(); const wages = Game.squad(S.club).reduce((s, p) => s + p.wage, 0) + Game.staffWages();
  const active = S.offers.filter(o => o.out && ['pending', 'counter', 'contract', 'medical'].includes(o.stage));
  const inc = S.offers.filter(o => !o.out && o.stage === 'open');
  const [t, cur] = UI.tabs('trnT', [['rec', 'Önerilenler'], ['search', 'Oyuncu ara'], ['short', 'Takip listesi'], ['deals', `Görüşmeler${active.length ? ' (' + active.length + ')' : ''}`], ['inc', `Gelen teklifler${inc.length ? ' (' + inc.length + ')' : ''}`], ['rep', 'Gözlem raporları'], ['free', 'Serbest'], ['world', 'Dünyada transferler']]);
  let h = UI.ph('Transfer', Game.windowText(), false) + `<div class="kpis" style="margin-bottom:12px"><div class="kpi"><div class="l">Transfer bütçesi</div><div class="v">${money(me.budget)}</div></div><div class="kpi"><div class="l">Maaş bütçesi</div><div class="v">${money(me.wageBudget - wages)}</div><div class="mu xs">kalan / hafta</div></div></div>` + t;
  const pRow = (p, extra) => `<button class="li" data-pid="${p.id}">${posB(p.pos)}${face(p, 36)}<span class="grow" style="min-width:0"><span class="ell" style="display:block;font-weight:600">${esc(p.name)}</span><span class="mu xs ell" style="display:block">${Game.age(p)} yaş · ${p.club ? esc(Game.C(p.club).name) : 'Serbest'} · ${money(Game.marketValue(p))}${(p.contract || 0) <= Game.seasonYear() && p.club ? ' · Sözleşmesi bitiyor' : ''}</span></span><span class="dx dx-c">${p.club ? crest(p.club, 20) + '<span class="ell">' + esc(Game.C(p.club).name) + '</span>' : '<span class="mu">Serbest</span>'}</span><span class="dx dx-n ell">${esc(p.nat || '')}</span><span class="dx dx-v num">${Game.age(p)}</span><span class="dx dx-v num">${money(Game.marketValue(p))}</span><span class="dx dx-v num" style="color:${(p.contract || 0) <= Game.seasonYear() ? 'var(--loss)' : 'inherit'}">${p.loan ? 'Kiralık' : p.contract || '–'}</span>${extra || ''}${knOvr(p)}</button>`;
  const knOvr = p => { const r = Game.reportOf(p.id); if (r) return `<span class="grade g${r.grade}">${r.grade}</span>`; return Game.knowOf(p) >= 60 ? ovr(p) : '<span class="ovr unk">?</span>'; };
  if (cur === 'rec') {
    const fp = UI.st.recPos || ''; const R = Game.recommend({ pos: fp, limit: fp ? 40 : 30 });
    const GN = { GK: 'Kaleci', CB: 'Stoper', LB: 'Sol bek', RB: 'Sağ bek', DM: 'Ön libero', CM: 'Merkez orta saha', AM: 'Ofansif orta saha', LW: 'Sol kanat', RW: 'Sağ kanat', ST: 'Santrfor' };
    const st = n => n.short ? ['Eksik', 'loss'] : n.starter < R.avg - 6 ? ['Zayıf', 'warn'] : n.old ? ['Yaşlanıyor', 'warn'] : ['Yeterli', 'ok'];
    h += `<div class="rc-head"><div><h2 style="margin:0">Kulübün için öneriler</h2><div class="mu sm">İlk 11 ortalaman ${R.avg} güç. Bütçe ${money(R.budget)}, maaşta haftalık ${money(R.room)} boşluk var. Öneriler bu sınırlara ve kadrondaki ihtiyaca göre seçilir.</div></div></div>
      <div class="rc-needs">${Object.entries(R.needs).map(([g, n]) => { const [t, c] = st(n); return `<button class="rc-need ${c}${fp === g ? ' on' : ''}" data-act="recPos" data-v="${fp === g ? '' : g}"><span class="rn-g">${UI.POS_TR[g] || g}</span><span class="rn-n">${GN[g]}</span><span class="rn-s">${t} · ${n.n}</span></button>`; }).join('')}</div>
      ${R.list.length ? `<div class="card flat rc-list">${R.list.map(r => { const p = r.p; return `<button class="rc-row" data-pid="${p.id}">${posB(p.pos)}${face(p, 40)}<span class="rc-nm"><b class="ell">${esc(p.name)}</b><span class="mu xs ell">${Game.age(p)} yaş · ${p.club ? esc(Game.C(p.club).name) : 'Serbest'}</span></span>
        <span class="rc-why">${r.why.slice(0, 3).map(w => `<i>${esc(w)}</i>`).join('')}</span>
        <span class="rc-c"><span class="mu xs">Bonservis</span><b>${r.price ? money(r.price) : 'Yok'}</b></span><span class="rc-c"><span class="mu xs">Maaş</span><b>${money(r.wage)}<small>/hf</small></b></span>
        <span class="rc-c rc-int"><span class="mu xs">İlgi</span><span class="rc-bar"><i style="width:${Math.round(r.intr * 100)}%"></i></span></span>${knOvr(p)}</button>`; }).join('')}</div>`
      : `<div class="empty">Bu sınırlar içinde öneri bulunamadı. Bütçeni artırmak için oyuncu satabilir ya da serbest oyunculara bakabilirsin.</div>`}`;
  } else if (cur === 'search') {
    const f = UI.st.tf = UI.st.tf || { q: '', pos: '', ageMax: '', valMax: '', lg: '', sort: 'ca', expiring: false, reach: true };
    const res = Game.searchPlayers({ q: f.q, pos: f.pos, ageMax: +f.ageMax || 0, valMax: (+f.valMax || 0) * 1e6, lg: f.lg, sort: f.sort, expiring: f.expiring, reach: f.reach !== false && !f.q, limit: 60 });
    h += `<div class="card" style="margin-bottom:12px"><input class="inp" id="tq" placeholder="Oyuncu adı" value="${esc(f.q)}" style="margin-bottom:8px">
      <div class="fgrid"><select class="inp" id="tpos"><option value="">Tüm mevkiler</option>${Object.keys(UI.POS_LONG).map(k => `<option value="${k}" ${f.pos === k ? 'selected' : ''}>${UI.POS_LONG[k]}</option>`).join('')}</select>
      <select class="inp" id="tlg"><option value="">Tüm ligler</option>${Object.values(Game.W.leagues).map(l => `<option value="${l.id}" ${f.lg === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select>
      <input class="inp" id="tage" type="number" inputmode="numeric" placeholder="Yaş üst sınırı" value="${f.ageMax}"><input class="inp" id="tval" type="number" inputmode="decimal" placeholder="Değer üst sınırı (M€)" value="${f.valMax}">
      <select class="inp full" id="tsort">${[['ca', 'Güce göre'], ['pot', 'Potansiyele göre'], ['val', 'Değere göre'], ['age', 'Yaşa göre']].map(([k, n]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="row" style="margin-top:10px"><span class="grow sm">Sadece sözleşmesi bitenler (ön sözleşme)</span><button class="tog ${f.expiring ? 'on' : ''}" id="texp"></button></div>
      <div class="row" style="margin-top:8px"><span class="grow sm">Sadece ulaşılabilir oyuncular<span class="mu xs" style="display:block">Bütçene uyan ve kulübüne gelmeyi düşünebilecekler. İsimle aramada kapalıdır.</span></span><button class="tog ${f.reach !== false ? 'on' : ''}" id="treach"></button></div></div>
      <div class="card flat list">${res.map(p => pRow(p)).join('') || '<div class="empty">Sonuç yok. Filtreleri genişletin.</div>'}</div>`;
    UI.after = () => { const rd = () => { f.q = document.getElementById('tq').value; f.pos = document.getElementById('tpos').value; f.lg = document.getElementById('tlg').value; f.ageMax = document.getElementById('tage').value; f.valMax = document.getElementById('tval').value; f.sort = document.getElementById('tsort').value; UI.render(); };
      let tm; document.getElementById('tq').oninput = () => { clearTimeout(tm); tm = setTimeout(() => { rd(); const q = document.getElementById('tq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 350); };
      ['tpos', 'tlg', 'tage', 'tval', 'tsort'].forEach(id => document.getElementById(id).onchange = rd); document.getElementById('texp').onclick = () => { f.expiring = !f.expiring; UI.render(); }; document.getElementById('treach').onclick = () => { f.reach = f.reach === false; UI.render(); }; };
  } else if (cur === 'short') {
    const l = (S.shortlist || []).map(id => Game.P(id)).filter(Boolean);
    h += `<div class="card flat list">${l.map(p => pRow(p)).join('') || '<div class="empty">Takip listen boş. Oyuncu profilinde göz ikonuna dokun.</div>'}</div>`;
  } else if (cur === 'deals') {
    const stg = { pending: ['Kulüpten cevap bekleniyor', 'blue'], counter: ['Karşı teklif geldi', 'gold'], contract: ['Kişisel şartlar', 'gold'], medical: ['Sağlık kontrolü', 'green'] };
    h += `<div class="card flat list">${active.map(o => { const p = Game.P(o.pid); return `<div class="li">${face(p, 36)}<span class="grow"><b>${esc(p.name)}</b><div class="mu xs">${o.type === 'loan' ? 'Kiralık' : o.type === 'pre' ? 'Ön sözleşme' : o.type === 'free' ? 'Serbest' : money(o.fee)} · ${p.club ? esc(Game.C(p.club).name) : ''}</div></span><span class="pill ${stg[o.stage][1]}">${stg[o.stage][0]}</span>${o.stage === 'contract' ? `<button class="btn sm pri" data-act="nego" data-id="${o.id}">Görüş</button>` : o.stage === 'counter' ? `<button class="btn sm pri" data-act="cntAcc" data-id="${o.id}">Kabul</button>` : ''}</div>`; }).join('') || '<div class="empty">Süren görüşme yok.</div>'}</div>`;
    const done = S.offers.filter(o => o.out && ['done', 'agreed'].includes(o.stage)).slice(-10).reverse();
    if (done.length) h += `<div class="sec"><h2>Tamamlananlar</h2></div><div class="card flat list">${done.map(o => pRow(Game.P(o.pid), `<span class="pill green">${o.stage === 'agreed' ? 'Ön sözleşme' : o.type === 'loan' ? 'Kiralık' : money(o.fee)}</span>`)).join('')}</div>`;
  } else if (cur === 'inc') {
    h += `<div class="card flat list">${inc.map(o => { const p = Game.P(o.pid); return `<div class="li">${face(p, 36)}<span class="grow"><b>${esc(p.name)}</b><div class="mu xs">${esc(Game.C(o.from).name)} · ${o.type === 'loan' ? 'Kiralık' : money(o.fee)} · Değer ${money(Game.marketValue(p))}</div></span><button class="btn sm danger" data-act="offRej" data-id="${o.id}">Ret</button>${o.type !== 'loan' ? `<button class="btn sm" data-act="offCnt" data-id="${o.id}">Karşı</button>` : ''}<button class="btn sm pri" data-act="offAcc" data-id="${o.id}">Kabul</button></div>`; }).join('') || '<div class="empty">Bekleyen teklif yok. Oyuncularını transfer listesine koyarsan teklif gelme ihtimali artar.</div>'}</div>`;
  } else if (cur === 'rep') {
    h += `<div class="row" style="margin-bottom:10px"><span class="grow mu sm">${S.reports.length} rapor · ${(S.scoutJobs || []).length} aktif gözlem görevi</span><button class="btn sm" data-act="goScout">${ic('eye')} Gözlemcileri yönet</button></div><div class="card flat list">${S.reports.map(UI.repRow).join('') || '<div class="empty">Henüz rapor yok. Ekip ekranından gözlemcilerine görev ver.</div>'}</div>`;
  } else if (cur === 'free') {
    h += `<p class="mu sm" style="margin-top:0">Serbest oyunculara transfer dönemi dışında da imza attırabilirsin. Bonservis yoktur, ama imza parası ve menajer ücreti yüksektir.</p><div class="card flat list">${Game.freeAgents().slice(0, 60).map(p => pRow(p)).join('') || '<div class="empty">Serbest oyuncu yok.</div>'}</div>`;
  } else {
    h += `<div class="card flat list">${S.transfers.slice(0, 80).map(x => { const p = Game.P(x.pid); return `<div class="li" ${p ? `data-pid="${x.pid}"` : ''}><span class="grow"><b>${esc(x.name)}</b><div class="mu xs">${UI.shortD(x.date)} · ${x.from ? esc(Game.C(x.from).name) : 'Serbest'} → ${esc(Game.C(x.to).name)}</div></span><b class="num">${x.fee ? money(x.fee) : 'Bedelsiz'}</b></div>`; }).join('') || '<div class="empty">Henüz transfer yok.</div>'}</div>`;
  }
  return h;
});
UI.act('recPos', d => { UI.st.recPos = d.v || ''; UI.render(); });
UI.act('goScout', () => { UI.tab.staffT = 'scout'; UI.go('staff'); });
// teklif ekranı
UI.bidSheet = function (d) {
  const S = Game.S, p = Game.P(+d.id); UI.closeSheet();
  const pre = Game.canPreContract(p); const free = !p.club; const ask = p.club ? Game.askingPrice(p) : 0; const mv = Game.marketValue(p);
  const st = { type: free ? 'free' : d.loan ? 'loan' : pre && !Game.inWindow() ? 'pre' : 'perm', fee: Math.round(ask / 1e5) / 10, inst: 0, sellOn: 0, wagePct: 50 };
  const draw = () => {
    const me = Game.myClub(); const fee = st.fee * 1e6; const up = fee / (st.inst + 1);
    const pn = UI.sheet(`<div class="row" style="margin-bottom:12px">${face(p, 48)}<div class="grow"><h2>${esc(p.name)}</h2><div class="mu sm">${p.club ? esc(Game.C(p.club).name) : 'Serbest oyuncu'} · Değer ${money(mv)} · Sözleşme ${p.contract || '–'}</div></div></div>
      ${free ? '' : `<div class="seg" style="margin-bottom:14px">${[['perm', 'Bonservisli'], ['loan', 'Kiralık'], ...(pre ? [['pre', 'Ön sözleşme']] : [])].map(([k, n]) => `<button class="${st.type === k ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div>`}
      ${st.type === 'perm' ? `<div class="field"><label>Bonservis (milyon €)</label><div class="row"><input class="inp" id="bfee" type="number" step="0.1" min="0" value="${st.fee}"></div><div class="chips" style="margin-top:6px">${[0.7, 0.85, 1, 1.15, 1.3].map(k => `<button class="chip" data-q="${(ask * k / 1e6).toFixed(1)}">${money(ask * k)}</button>`).join('')}</div></div>
        <div class="field"><label>Ödeme</label><div class="seg">${[[0, 'Peşin'], [1, '2 taksit'], [2, '3 taksit'], [3, '4 taksit']].map(([k, n]) => `<button class="${st.inst === k ? 'on' : ''}" data-i="${k}">${n}</button>`).join('')}</div><div class="mu xs" style="margin-top:4px">Taksitler her yıl 1 Temmuz'da ödenir. Kulüpler peşini tercih eder.</div></div>
        <div class="field"><label>Sonraki satıştan pay</label><div class="seg">${[0, 10, 20, 30].map(k => `<button class="${st.sellOn === k ? 'on' : ''}" data-s="${k}">%${k}</button>`).join('')}</div></div>
        <div class="card" style="background:var(--s2)"><div class="row"><span class="grow sm">Şimdi ödenecek</span><b class="num">${money(up)}</b></div><div class="row"><span class="grow sm">Transfer bütçesi</span><b class="num" style="color:${up > me.budget ? 'var(--loss)' : 'inherit'}">${money(me.budget)}</b></div></div>`
      : st.type === 'loan' ? `<div class="field"><label>Maaşın ne kadarını ödersiniz?</label><div class="seg">${[25, 50, 75, 100].map(k => `<button class="${st.wagePct === k ? 'on' : ''}" data-w="${k}">%${k}</button>`).join('')}</div><div class="mu xs" style="margin-top:4px">Oyuncunun maaşı ${money(p.wage)}/hafta. Kulüpler ilk 11 oyuncularını kiralık vermez.</div></div>`
      : `<p class="tx2">${free ? 'Bonservis yok. Doğrudan oyuncuyla kişisel şartları görüşürsün.' : 'Sözleşmesi bitiyor. Kulübüne bonservis ödemeden, 1 Temmuz\'da katılması için ön sözleşme imzalatabilirsin.'}</p>`}
      <button class="btn pri wide" id="bgo" style="margin-top:8px">${st.type === 'perm' || st.type === 'loan' ? 'Teklifi gönder' : 'Görüşmeye başla'}</button>`);
    pn.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { st.type = b.dataset.t; draw(); });
    pn.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { rd(); st.inst = +b.dataset.i; draw(); });
    pn.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { rd(); st.sellOn = +b.dataset.s; draw(); });
    pn.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { st.wagePct = +b.dataset.w; draw(); });
    pn.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { st.fee = +b.dataset.q; draw(); });
    const rd = () => { const f = pn.querySelector('#bfee'); if (f) st.fee = parseFloat(f.value) || 0; };
    const fi = pn.querySelector('#bfee'); if (fi) fi.onchange = () => { rd(); draw(); };
    pn.querySelector('#bgo').onclick = () => { rd(); const r = Game.makeBid(p.id, { type: st.type, fee: st.fee * 1e6, inst: st.inst, sellOn: st.sellOn, wagePct: st.wagePct }); UI.toast(r.msg, 4500); if (r.ok) { UI.closeSheet(); if (r.contract) setTimeout(() => UI.negotiate(r.offer), 300); UI.render(); } };
  };
  draw();
};
UI.act('bid', d => UI.bidSheet(d));
// sözleşme pazarlığı
UI.negotiate = function (oid) {
  const S = Game.S, o = S.offers.find(x => x.id === oid); if (!o || o.stage !== 'contract') { UI.toast('Görüşme artık geçerli değil.'); return; }
  const p = Game.P(o.pid), d = o.terms; const loan = o.type === 'loan';
  const st = Object.assign({ wage: d.wage, years: d.years, status: d.status, bonus: d.bonus, agent: d.agent, clause: d.clause }, o.draft || {});
  const draw = (msg) => {
    const pn = UI.sheet(`<div class="row" style="margin-bottom:10px">${face(p, 48)}<div class="grow"><h2>${esc(p.name)}</h2><div class="mu sm">Menajeriyle görüşme · ${3 - d.rounds} hak kaldı</div></div></div>
      <div class="card" style="background:var(--s2);margin-bottom:12px"><div class="mu xs" style="margin-bottom:6px">Menajerin talepleri</div><div class="row wrap" style="gap:6px"><span class="pill">${money(d.wage)}/hafta</span>${loan ? '' : `<span class="pill">${d.years} yıl</span><span class="pill">İmza ${money(d.bonus)}</span><span class="pill">Menajer ${money(d.agent)}</span>${d.clause ? `<span class="pill gold">Madde ${money(d.clause)}</span>` : ''}`}<span class="pill">${statusN(d.status)}</span></div>
      <div class="mu xs" style="margin-top:8px">Gelme isteği: ${d.interest > 0.7 ? 'Çok istekli' : d.interest > 0.45 ? 'İlgili' : d.interest > 0.25 ? 'Kararsız' : 'İsteksiz'}</div></div>
      ${msg ? `<div class="card" style="border-color:var(--gold);margin-bottom:12px"><span class="sm">${esc(msg)}</span></div>` : ''}
      <div class="field"><label>Haftalık maaş (€)</label><input class="inp" id="nw" type="number" step="500" value="${st.wage}"></div>
      ${loan ? '' : `<div class="field"><label>Süre</label><div class="seg">${[1, 2, 3, 4, 5].map(y => `<button class="${st.years === y ? 'on' : ''}" data-y="${y}">${y} yıl</button>`).join('')}</div></div>
      <div class="row" style="gap:8px"><div class="field grow"><label>İmza parası (€)</label><input class="inp" id="nb" type="number" step="10000" value="${st.bonus}"></div><div class="field grow"><label>Menajer ücreti (€)</label><input class="inp" id="na" type="number" step="10000" value="${st.agent}"></div></div>
      <div class="field"><label>Serbest kalma maddesi (€, 0 = yok)</label><input class="inp" id="nc" type="number" step="100000" value="${st.clause || 0}"></div>`}
      <div class="field"><label>Takımdaki rolü</label><div class="chips">${Game.STATUS.map(s => `<button class="chip ${st.status === s.k ? 'on' : ''}" data-st="${s.k}">${s.n}</button>`).join('')}</div></div>
      <div class="row"><button class="btn grow" data-x="close">Sonra</button><button class="btn pri grow" id="ngo">Teklifi sun</button></div>`);
    const rd = () => { st.wage = +pn.querySelector('#nw').value || 0; if (!loan) { st.bonus = +pn.querySelector('#nb').value || 0; st.agent = +pn.querySelector('#na').value || 0; st.clause = +pn.querySelector('#nc').value || 0; } o.draft = Object.assign({}, st); };
    pn.querySelectorAll('[data-y]').forEach(b => b.onclick = () => { rd(); st.years = +b.dataset.y; draw(msg); });
    pn.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { rd(); st.status = b.dataset.st; draw(msg); });
    pn.querySelector('[data-x=close]').onclick = () => { rd(); UI.closeSheet(); };
    pn.querySelector('#ngo').onclick = () => { rd(); const r = Game.negotiate(o.id, st); if (r.done || o.stage !== 'contract') { UI.closeSheet(); UI.toast(r.msg, 5000); UI.render(); } else draw(r.msg); };
  };
  draw();
};
UI.act('nego', d => { UI.closeSheet(); setTimeout(() => UI.negotiate(+d.id), 50); });

// ---------------- kulüp ----------------
UI.screen('club', function () {
  const S = Game.S; if (!S.club) return UI.ph('Kulüp') + `<div class="empty">Şu an bir kulübü çalıştırmıyorsun. <button class="btn pri" style="margin-top:12px" data-go="jobs">İş merkezine git</button></div>`;
  const c = Game.myClub(); const [t, cur] = UI.tabs('clubT', [['gen', 'Genel'], ['fin', 'Finans'], ['fac', 'Tesisler'], ['hist', 'Tarihçe']]);
  let h = `<div class="pf-top ch" style="--pc:${c.color};--pc2:${c.color2 || '#fff'}">${crest(c.id, 72)}<div><h1>${esc(c.name)}</h1><div class="tx2 sm">${esc(c.full || c.name)} · ${esc(c.stad || '')} (${(c.seats || 0).toLocaleString('tr-TR')} kişi)</div><div class="mu sm">Başkan ${esc(c.chair.name)} · İtibar ${c.rep}</div></div></div>` + `<div style="height:12px"></div>` + t;
  if (cur === 'gen') {
    const tb = Game.table(c.lg); const pos = tb.findIndex(x => x.id === c.id) + 1;
    h += `<div class="grid2"><div class="card"><h3>Yönetimin beklentisi</h3><div class="row" style="margin:10px 0"><span class="pill gold">${S.board.exp.n}</span><span class="mu sm">Şu an ${pos}. sıradasınız</span></div>${bar(S.board.conf, S.board.conf >= 60 ? 'var(--win)' : S.board.conf >= 35 ? 'var(--warn)' : 'var(--loss)')}
      <p class="mu sm">Yönetim güveni ${S.board.conf}/100. Başkan ${esc(c.chair.name)} ${c.chair.pat >= 13 ? 'sabırlı bir yöneticidir' : c.chair.pat <= 7 ? 'sabırsızdır; kötü gidişata hızlı tepki verir' : 'makul ölçüde sabırlıdır'}.</p>
      <button class="btn sm" data-act="askfunds">Yönetimden ek bütçe iste</button></div>
      <div class="card"><h3>Taraftar ve soyunma odası</h3>${[['Taraftar', S.fans], ['Takım uyumu', S.harmony], ['Takım morali', Game.teamMorale()]].map(([n, v]) => `<div class="row" style="padding:6px 0"><span style="width:120px" class="sm">${n}</span><span class="grow">${bar(v, v >= 65 ? 'var(--win)' : v >= 40 ? 'var(--warn)' : 'var(--loss)')}</span><b class="num" style="width:34px;text-align:right">${Math.round(v)}</b></div>`).join('')}
      <h3 style="margin-top:14px">Hiyerarşi</h3>${Game.hierarchy().slice(0, 7).map(x => { const p = Game.P(x.id); return `<button class="row" data-pid="${p.id}" style="padding:5px 0;width:100%">${face(p, 28)}<span class="grow sm ell" style="text-align:left">${esc(p.name)}</span><span class="pill ${x.tier === 'Takım lideri' ? 'gold' : ''}">${x.tier}</span><i class="mood" style="background:${UI.moodCol(p.morale)}"></i></button>`; }).join('')}</div></div>`;
  } else if (cur === 'fin') {
    const wages = Game.squad(S.club).reduce((s, p) => s + p.wage, 0) + Game.staffWages();
    h += `<div class="kpis"><div class="kpi"><div class="l">Kasa</div><div class="v" style="color:${c.balance < 0 ? 'var(--loss)' : 'inherit'}">${money(c.balance)}</div></div><div class="kpi"><div class="l">Transfer bütçesi</div><div class="v">${money(c.budget)}</div></div><div class="kpi"><div class="l">Haftalık maaş</div><div class="v">${money(wages)}</div><div class="mu xs">Bütçe ${money(c.wageBudget)}</div></div><div class="kpi"><div class="l">Son iç saha geliri</div><div class="v">${money(S.lastGate || 0)}</div></div></div>
      <div class="card" style="margin-top:12px"><h3>Bütçe dağılımı</h3><p class="mu sm">Transfer ve maaş bütçesi arasında kaydırma yapabilirsin. Haftalık 1 € maaş, yıllık 52 € transfer bütçesine denk gelir.</p><div class="row wrap"><button class="btn sm" data-act="shiftb" data-v="1">Maaşa 1M€ aktar</button><button class="btn sm" data-act="shiftb" data-v="-1">Transfere 1M€ aktar</button></div></div>
      ${(S.debts || []).length ? `<div class="card"><h3>Taksit borçları</h3>${S.debts.map(d => `<div class="row sm" style="padding:4px 0"><span class="grow">${esc(d.name)} → ${esc(Game.C(d.to).name)}</span><span class="num">${d.left} × ${money(d.each)}</span></div>`).join('')}</div>` : ''}
      ${(S.credits || []).length ? `<div class="card"><h3>Taksit alacakları</h3>${S.credits.map(d => `<div class="row sm" style="padding:4px 0"><span class="grow">${esc(Game.C(d.from).name)}</span><span class="num">${d.left} × ${money(d.each)}</span></div>`).join('')}</div>` : ''}`;
  } else if (cur === 'fac') {
    const fac = [['trainFac', 'Antrenman tesisi', 'Oyuncu gelişimini ve takım uyumunun oturma hızını artırır, antrenman sakatlıklarını azaltır.'], ['youthFac', 'Altyapı tesisi', 'Altyapı oyuncularının gelişim hızını artırır.'], ['youthRec', 'Oyuncu bulma ağı', 'Her yıl gelen altyapı grubunun kalitesini ve cevher çıkma ihtimalini artırır.']];
    h += fac.map(([k, n, ds]) => `<div class="card"><div class="row"><div class="grow"><h3>${n}</h3><div class="mu sm">${ds}</div></div><b class="num" style="font-size:26px">${S[k]}<span class="mu sm">/20</span></b></div><div style="margin:10px 0">${bar(S[k] * 5, 'var(--gold)')}</div><button class="btn sm" data-act="upfac" data-k="${k}" ${S[k] >= 20 ? 'disabled' : ''}>Yönetimden yatırım iste (${money(Game.facilityCost(k))})</button></div>`).join('');
  } else {
    const tro = (S.trophies || []).filter(x => x.club === c.id);
    h += `<div class="card"><h3>Kupalar</h3>${tro.length ? tro.map(x => `<div class="row" style="padding:5px 0">${ic('cup')}<span class="grow">${esc(x.comp)}</span><span class="mu">${x.season}/${String(x.season + 1).slice(2)}</span></div>`).join('') : '<p class="mu sm">Senin döneminde henüz kupa yok.</p>'}</div>
      <div class="card"><h3>Sezonlar</h3>${S.hist.length ? S.hist.map(x => `<div class="row" style="padding:5px 0"><span class="grow">${x.season}/${String(x.season + 1).slice(2)} · ${esc(Game.L(x.lg) ? Game.L(x.lg).name : '')}</span><b class="num">${x.pos}.</b><span class="mu sm">${x.pts} puan</span></div>`).join('') : '<p class="mu sm">İlk sezonun devam ediyor.</p>'}</div>`;
  }
  return h;
});
UI.act('upfac', d => { const r = Game.upgradeFacility(d.k); UI.toast(r.msg, 4500); UI.render(); });
UI.act('shiftb', d => { const c = Game.myClub(); const v = +d.v; if (v > 0) { if (c.budget < 1e6) return UI.toast('Transfer bütçesi yetersiz.'); c.budget -= 1e6; c.wageBudget += Math.round(1e6 / 52); } else { const free = c.wageBudget - Game.squad(c.id).reduce((s, p) => s + p.wage, 0) - Game.staffWages(); if (free < 1e6 / 52) return UI.toast('Maaş bütçesinde boş alan yok.'); c.wageBudget -= Math.round(1e6 / 52); c.budget += 1e6; } UI.render(); });
UI.act('askfunds', () => { const S = Game.S, c = Game.myClub(); if (S.askedFunds && Game.addDays(S.askedFunds, 60) > S.date) return UI.toast('Yönetim yakın zamanda talebinizi değerlendirdi. Bir süre beklemelisiniz.'); S.askedFunds = S.date;
  if (S.board.conf >= 70 && c.balance > c.budget * 2) { const add = Math.round(c.balance * 0.08 / 1e5) * 1e5; c.budget += add; UI.toast(`Başkan ${esc(c.chair.name)} ek ${money(add)} transfer bütçesi onayladı.`, 4500); } else { S.board.conf = clamp(S.board.conf - 2, 0, 100); UI.toast(`Başkan ${esc(c.chair.name)}: "${S.board.conf < 70 ? 'Önce sonuçlarla güvenimizi kazanın.' : 'Kasamız buna müsait değil.'}"`, 4500); } UI.render(); });

// ---------------- rakip kulüp ----------------
UI.screen('clubView', function (a) {
  const c = Game.C(a.id); if (!c) return UI.ph('Kulüp') + '<div class="empty">Bulunamadı.</div>';
  const m = Game.mgrOf(c.id); const rep = Game.scoutReport(c.id);
  const sq = Game.squad(c.id).sort((x, y) => y.ca - x.ca);
  let h = `<div class="ph"><button class="back" data-act="back">${ic('back')}</button></div><div class="pf-top ch" style="--pc:${c.color};--pc2:${c.color2 || '#fff'}">${crest(c.id, 72)}<div><h1>${esc(c.name)}</h1><div class="tx2 sm">${esc(Game.L(c.lg).name)} · ${esc(c.stad || '')}</div><div class="mu sm">Başkan ${esc(c.chair.name)} · Kadro değeri ${money(c.value)}</div></div></div>`;
  h += `<div class="grid2" style="margin-top:12px"><div class="card"><h3>Teknik direktör</h3><div class="row" style="margin:8px 0"><b class="grow">${c.mgr === 'me' ? esc(Game.S.me.name) + ' (siz)' : m ? esc(m.name) : 'Koltuk boş'}</b>${m ? `<span class="pill">İtibar ${m.rep}</span>` : ''}</div>
    ${m ? `<div class="row wrap" style="gap:6px"><span class="pill gold">${rep.style.n}</span><span class="pill">${rep.form}</span>${form(rep.res)}</div><p class="mu sm">${rep.style.d}</p>` : `<p class="mu sm">Kulüp yeni teknik direktör arıyor.</p>${!Game.S.club || Game.S.club !== c.id ? `<button class="btn sm" data-act="apply" data-id="${c.id}">Başvur</button>` : ''}`}</div>
    <div class="card"><h3>Gözlem notu</h3><p class="tx2 sm" style="margin:6px 0 0">${esc(rep.tip)}</p>${rep.inj.length ? `<p class="mu xs">Eksikler: ${esc(rep.inj.join(', '))}</p>` : ''}</div></div>`;
  h += `<div class="sec"><h2>Kadro</h2><span class="mu sm">${sq.length} oyuncu</span></div><div class="card flat list">${sq.map(p => `<button class="li" data-pid="${p.id}">${posB(p.pos)}${face(p, 34)}<span class="grow"><span class="ell" style="display:block">${esc(p.name)}</span><span class="mu xs">${Game.age(p)} yaş · ${money(Game.marketValue(p))}</span></span>${ovr(p)}</button>`).join('')}</div>`;
  return h;
});
})();
