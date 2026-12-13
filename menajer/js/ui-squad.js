/* Menajer — kadro, oyuncu profili, taktik, antrenman, altyapı */
(function () {
'use strict';
const Game = window.Game, E = window.Engine, DB = window.DB, UI = window.UI;
const { esc, crest, face, posB, ovr, rt, ptl, rtColor, vcls, moodCol, moodTxt, condCol, bar, form, shortD, statusN, money, ic } = UI;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const age = p => Game.age(p);

// ---------------- kadro ----------------
UI.screen('squad', function () {
  const S = Game.S; if (!S.club) return UI.ph('Kadro', '', false) + `<div class="empty">Bir kulübünüz yok. İş merkezinden başvurun.</div>`;
  const [t, cur] = UI.tabs('squadT', [['gen', 'Genel'], ['cond', 'Kondisyon ve moral'], ['st', 'İstatistik'], ['con', 'Sözleşme']]);
  const [g, grp] = UI.seg('squadG', [['all', 'Tümü'], ['GK', 'Kaleci'], ['D', 'Savunma'], ['M', 'Orta saha'], ['A', 'Hücum']], 'all');
  const xi = new Set(Game.myXI().map(p => p && p.id)); const bench = new Set(Game.myBench().map(p => p.id));
  const order = { GK: 0, CB: 1, LB: 2, RB: 3, DM: 4, CM: 5, LM: 6, RM: 7, AM: 8, LW: 9, RW: 10, ST: 11 };
  const sq = Game.squad(S.club).filter(p => grp === 'all' || UI.posGrp(p.pos) === grp).sort((a, b) => (order[a.pos] - order[b.pos]) || b.ca - a.ca);
  const val = sq.reduce((s, p) => s + Game.marketValue(p), 0);
  let head, row;
  if (cur === 'gen') { head = `<span></span><span>Oyuncu</span><span class="xl">Rol</span><span>Yaş</span><span class="xl">Değer</span><span>Durum</span><span class="xl">Form</span><span>Yetenek</span>`;
    row = p => `<span class="xl sm tx2">${statusN(S.status[p.id])}</span><span class="num">${age(p)}</span><span class="xl num sm">${money(Game.marketValue(p))}</span><span>${tagsOf(p, xi, bench)}</span><span class="xl num">${p.formAvg ? p.formAvg.toFixed(1) : '–'}</span>${ovr(p)}`; }
  else if (cur === 'cond') { head = `<span></span><span>Oyuncu</span><span class="xl">Maç keskinliği</span><span>Kond.</span><span class="xl">Moral</span><span>Moral</span><span class="xl">Etki</span><span>Yetenek</span>`;
    row = p => `<span class="xl">${bar(p.sharp || 70, 'var(--info)')}</span><span class="num" style="color:${condCol(p.cond)}">%${Math.round(p.cond)}</span><span class="xl">${bar(p.morale, moodCol(p.morale))}</span><span class="row" style="gap:6px"><i class="mood" style="background:${moodCol(p.morale)}"></i><span class="xs ell">${moodTxt(p.morale)}</span></span><span class="xl xs tx2">${inflTier(p)}</span>${ovr(p)}`; }
  else if (cur === 'st') { head = `<span></span><span>Oyuncu</span><span class="xl">Dakika</span><span>Maç</span><span class="xl">Asist</span><span>Gol</span><span class="xl">Ort.</span><span>Yetenek</span>`;
    row = p => `<span class="xl num">${p.st.mins}</span><span class="num">${p.st.apps}</span><span class="xl num">${p.st.ast}</span><span class="num">${p.st.goals}</span><span class="xl num">${p.st.apps ? (p.st.rsum / p.st.apps).toFixed(2) : '–'}</span>${ovr(p)}`; }
  else { head = `<span></span><span>Oyuncu</span><span class="xl">Rol</span><span>Bitiş</span><span class="xl">Maaş/hafta</span><span>Maaş</span><span class="xl">Madde</span><span>Yetenek</span>`;
    row = p => `<span class="xl sm tx2">${statusN(S.status[p.id])}</span><span class="num" style="color:${(p.contract || 0) <= Game.seasonYear() ? 'var(--loss)' : 'inherit'}">${p.loan ? 'Kiralık' : p.contract}</span><span class="xl num">${money(p.wage)}</span><span class="num sm">${money(p.wage)}</span><span class="xl num sm">${p.clause ? money(p.clause) : '–'}</span>${ovr(p)}`; }
  // masaüstü: tek, yoğun ve sıralanabilir tablo
  const SK = UI.tab.sqSort || 'pos', SD = UI.tab.sqDir || 1;
  const COLS = [['pos', 'Mevki', p => order[p.pos]], ['name', 'Oyuncu', p => p.name], ['age', 'Yaş', p => age(p)], ['ab', 'Yetenek', p => p.ca], ['pt', 'Potansiyel', p => p.pa], ['st', 'Durum', p => (xi.has(p.id) ? 0 : bench.has(p.id) ? 1 : 2)], ['cond', 'Kond.', p => p.cond], ['sharp', 'Keskinlik', p => p.sharp || 70], ['mor', 'Moral', p => p.morale], ['apps', 'Maç', p => p.st.apps], ['gl', 'Gol', p => p.st.goals], ['as', 'Asist', p => p.st.ast], ['avg', 'Ort.', p => p.st.apps ? p.st.rsum / p.st.apps : 0], ['val', 'Değer', p => Game.marketValue(p)], ['wage', 'Maaş', p => p.wage], ['con', 'Sözleşme', p => p.contract || 0]];
  const sc = COLS.find(c => c[0] === SK) || COLS[0];
  const wsq = sq.slice().sort((a, b) => { const x = sc[2](a), y = sc[2](b); return (typeof x === 'string' ? x.localeCompare(y, 'tr') : x - y) * SD || (order[a.pos] - order[b.pos]); });
  const pst = p => UI.starsH(UI.toStars(clamp(Math.round((p.pa + 85) / 3.06), 1, 99)));
  const wide = `<div class="card flat sqw"><table class="sqt"><thead><tr>${COLS.map(([k, n]) => `<th class="c-${k} ${k === SK ? 'on' : ''}" data-act="sqsort" data-k="${k}">${n}${k === SK ? `<i>${SD > 0 ? '▲' : '▼'}</i>` : ''}</th>`).join('')}</tr></thead><tbody>
    ${wsq.map(p => `<tr data-pid="${p.id}" class="${xi.has(p.id) ? 'xi' : ''}"><td class="c-pos">${UI.posB(p.pos)}</td><td class="c-name"><span class="nmw">${face(p, 26)}<span><b>${esc(p.name)}</b>${S.captain === p.id ? '<span class="cpt">K</span>' : ''}<small>${esc(p.nat || '')}</small></span></span></td>
      <td class="num">${age(p)}</td><td>${ovr(p)}</td><td><span class="abst">${pst(p)}</span></td><td>${tagsOf(p, xi, bench)}</td>
      <td class="num" style="color:${condCol(p.cond)}">%${Math.round(p.cond)}</td><td class="c-bar">${bar(p.sharp || 70, 'var(--info)')}</td><td><span class="moodw"><i class="mood" style="background:${moodCol(p.morale)}"></i>${moodTxt(p.morale)}</span></td>
      <td class="num">${p.st.apps || '–'}</td><td class="num">${p.st.goals || '–'}</td><td class="num">${p.st.ast || '–'}</td><td class="num">${p.st.apps ? (p.st.rsum / p.st.apps).toFixed(2) : '–'}</td>
      <td class="num">${money(Game.marketValue(p))}</td><td class="num">${money(p.wage)}</td><td class="num" style="color:${(p.contract || 0) <= Game.seasonYear() ? 'var(--loss)' : 'inherit'}">${p.loan ? 'Kiralık' : p.contract}</td></tr>`).join('')}</tbody></table></div>`;
  return UI.ph('Kadro', `${Game.squad(S.club).length} oyuncu · Kadro değeri ${money(val)} · Haftalık maaş ${money(Game.squad(S.club).reduce((s, p) => s + p.wage, 0))}`, false) + `<div class="sq-mob">${t}</div>` + `<div style="margin-bottom:12px">${g}</div>
    <div class="card flat sq-list"><div class="sq-h">${head}</div><div class="list">${sq.map(p => `<button class="sq" data-pid="${p.id}"><span class="col" style="align-items:center;gap:3px">${UI.posB(p.pos)}</span><span class="row" style="min-width:0;gap:10px">${face(p, 32)}<span class="col" style="min-width:0"><span class="nm ell">${esc(p.name)}${S.captain === p.id ? ' <span class="tag" style="background:var(--gold);color:var(--goldInk)">K</span>' : ''}</span><span class="sb ell">${esc(p.nat || '')}</span></span></span>${row(p)}</button>`).join('')}</div></div>` + wide;
});
UI.act('sqsort', d => { if (UI.tab.sqSort === d.k) UI.tab.sqDir = -(UI.tab.sqDir || 1); else { UI.tab.sqSort = d.k; UI.tab.sqDir = ['pos', 'name', 'age', 'st', 'con'].includes(d.k) ? 1 : -1; } UI.render(); });
function tagsOf(p, xi, bench) {
  if (p.inj) return `<span class="tag inj">${p.inj} gün</span>`; if (p.ban) return `<span class="tag ban">Cezalı</span>`; if (p.loan) return `<span class="tag loan">Kiralık</span>`;
  if (p.listed) return `<span class="tag">Listede</span>`; if (xi.has(p.id)) return `<span class="tag" style="background:rgba(60,196,124,.18);color:#7FE3AE">İlk 11</span>`; if (bench.has(p.id)) return `<span class="tag">Yedek</span>`; return `<span class="tag" style="opacity:.55">Dışarıda</span>`;
}
function inflTier(p) { const h = Game.hierarchy(); const x = h.find(y => y.id === p.id); return x ? x.tier : ''; }

// ---------------- oyuncu profili ----------------
UI.screen('player', function (a) {
  const S = Game.S; const p = Game.P(a.id) || (S.youth || []).find(y => y.id === a.id); if (!p) return UI.ph('Oyuncu') + '<div class="empty">Oyuncu bulunamadı.</div>';
  const mine = S.club && p.club === S.club; const youth = !p.club && p.youthOf; const c = p.club ? Game.C(p.club) : null;
  const [t, cur] = UI.tabs('pT', [['attr', 'Özellikler'], ['info', 'Kişilik ve durum'], ['st', 'İstatistik'], ...(mine || youth ? [['tr', 'Gelişim']] : [])], 'attr');
  let h = `<div class="ph"><button class="back" data-act="back">${ic('back')}</button><div class="grow"></div>${!mine && !youth ? `<button class="ibtn" data-act="short" data-id="${p.id}" aria-label="Takip listesi" style="color:${(S.shortlist || []).includes(p.id) ? 'var(--gold)' : 'inherit'}">${ic('eye')}</button>` : ''}</div>`;
  const vv = Game.marketValue(p); const kn = mine || youth ? 100 : Game.knowOf(p); const rep = Game.reportOf && Game.reportOf(p.id);
  const pcol = c ? (UI.lumOf(c.color) < 40 ? (c.color2 || '#fff') : c.color) : 'var(--club)';
  h += `<div class="pf-top" style="--pc:${pcol};--pc2:${c ? (UI.lumOf(c.color) < 40 ? c.color : (c.color2 || '#fff')) : 'var(--kit2)'}"><div class="pf-photo">${DB.imgUrl(p) ? `<img src="${DB.imgUrl(p)}" alt="" onerror="this.outerHTML=UI.SIL">` : UI.SIL}</div>

    <div class="col" style="gap:6px;min-width:0"><div class="row" style="gap:8px">${posB(p.pos)}${p.inj ? `<span class="tag inj">Sakat · ${p.inj} gün</span>` : ''}${p.ban ? `<span class="tag ban">Cezalı</span>` : ''}${p.loan ? `<span class="tag loan">Kiralık</span>` : ''}${p.gem ? `<span class="pill gold">Cevher</span>` : ''}</div>
    <h1 style="font-size:28px">${esc(p.name)}</h1>
    <div class="tx2 sm">${UI.POS_LONG[p.pos]} · ${age(p)} yaş · ${esc(p.nat || '')} · ${p.height || '–'} cm · ${p.foot === 'L' ? 'Sol' : p.foot === 'B' ? 'İki' : 'Sağ'} ayak</div>
    ${c ? `<button class="row" data-cid="${c.id}" style="gap:8px;margin-top:2px">${crest(c.id, 22)}<span class="sm">${esc(c.name)}</span></button>` : youth ? `<span class="sm tx2">Altyapı · U${age(p) + 1}</span>` : `<span class="pill">Serbest oyuncu</span>`}<div class="pf-ovr"><div><span>Yetenek</span>${kn >= 60 ? UI.starsH(UI.toStars(rt(p))) : '<b class="mu">?</b>'}</div><div><span>Potansiyel</span>${kn >= 60 || mine || youth ? UI.starsH(UI.toStars(ptl(p))) : '<b class="mu">?</b>'}</div></div></div></div>`;
  h += `<div class="pstrip">
    <div><span>Yaş</span><b>${age(p)}</b></div>
    <div><span>Ayak</span><b>${p.foot === 'L' ? 'Sol' : p.foot === 'B' ? 'İki' : 'Sağ'}</b></div>
    <div><span>Değer</span><b>${money(vv)}</b></div>
    <div><span>Sözleşme</span><b>${p.club ? (p.loan ? 'Kiralık' : p.contract) : '–'}</b><em>${money(p.wage)}/hf</em></div></div>
    <p class="mu xs" style="margin:6px 2px 0">${p.real ? 'Piyasa değeri Transfermarkt verisidir.' : 'Piyasa değeri tahminidir.'}</p>`;
  // aksiyonlar
  if (mine) h += `<div class="row wrap" style="margin:12px 0;gap:8px"><button class="btn sm" data-act="talk" data-id="${p.id}">${ic('chat')} Konuş</button><button class="btn sm" data-act="renew" data-id="${p.id}">${ic('pen')} Sözleşme</button><button class="btn sm" data-act="pstatus" data-id="${p.id}">Rol: ${statusN(S.status[p.id])}</button><button class="btn sm" data-act="pmore" data-id="${p.id}">Diğer</button></div>`;
  else if (youth) h += `<div class="row wrap" style="margin:12px 0;gap:8px"><button class="btn sm pri" data-act="ypromote" data-id="${p.id}">A takıma al</button><button class="btn sm danger" data-act="yrelease" data-id="${p.id}">Gönder</button></div>`;
  else if (S.club) { const ask = p.club ? Game.askingPrice(p) : 0; h += `<div class="card" style="margin:12px 0"><div class="row"><div class="grow"><div class="mu xs">${p.club ? 'Kulübünün beklentisi (tahmini)' : 'Serbest oyuncu'}</div><div class="num" style="font-size:20px">${p.club ? money(ask) : 'Bonservis yok'}</div><div class="mu xs">${Game.windowText()}${Game.canPreContract(p) ? ' · Ön sözleşmeye uygun' : ''}</div></div><button class="btn pri" data-act="bid" data-id="${p.id}">Teklif yap</button></div></div>`; }
  if (!mine && !youth && S.club) {
    const job = (S.scoutJobs || []).find(j => j.type === 'player' && j.target === p.id);
    h += `<div class="card" style="margin:0 0 12px"><div class="row"><div class="grow"><div class="mu xs">Oyuncu hakkındaki bilgimiz</div><div class="row" style="gap:10px;margin-top:4px"><span style="width:120px">${bar(kn, kn >= 85 ? 'var(--win)' : kn >= 50 ? 'var(--warn)' : 'var(--loss)')}</span><b class="num">%${kn}</b></div>
      ${rep ? `<div class="row" style="gap:8px;margin-top:8px"><span class="grade g${rep.grade}">${rep.grade}</span><span class="sm">${esc(rep.rec)}</span></div>` : job ? `<div class="mu xs" style="margin-top:6px">Gözlemci izliyor, rapor ${UI.shortD(job.end)} civarı gelir.</div>` : `<div class="mu xs" style="margin-top:6px">${kn < 85 ? 'Özellikler tahmini aralık olarak gösteriliyor.' : 'Oyuncuyu yakından tanıyoruz.'}</div>`}</div>
      ${rep ? `<button class="btn sm" data-act="repOpen" data-id="${rep.id}">Raporu aç</button>` : job ? '' : `<button class="btn sm" data-act="scoutP" data-id="${p.id}">${ic('eye')} Gözlemci gönder</button>`}</div></div>`;
  }
  if (cur === 'attr') {
    const show = mine || youth || true;
    const grp = p.pos === 'GK' ? [['Kalecilik', 'gk'], ['Zihinsel', 'ment'], ['Fiziksel', 'phys'], ['Teknik', 'gkt']] : [['Teknik', 'tech'], ['Zihinsel', 'ment'], ['Fiziksel', 'phys']];
    const LIST = k => k === 'gkt' ? DB.ATTR.tech.filter(([x]) => ['fir', 'pas', 'tec', 'fk', 'pen'].includes(x)) : DB.ATTR[k];
    const focus = mine || youth ? ((Game.IND_FOCUS.find(x => x.k === ((S.train.ind[p.id] || {}).f || 'none')) || {}).a || []) : [];
    h += `<div class="card"><div class="attrs">${grp.map(([n, k]) => `<div class="ag ag-${k}"><h3>${n}</h3>${LIST(k).map(([ak, an]) => { const v = p.a[ak]; if (kn < 85) { const [lo, hi] = Game.attrRange(p, ak); return `<div class="at"><span>${an}</span><span class="v rng ${vcls(Math.round((lo + hi) / 2))}">${lo === hi ? lo : lo + '–' + hi}</span></div>`; } return `<div class="at ${focus.includes(ak) ? 'foc' : ''}"><span>${an}</span><span class="v ${vcls(v)}">${v}</span></div>`; }).join('')}</div>`).join('')}</div></div>`;
    h += `<div class="grid2" style="margin-top:12px"><div class="card"><h3 style="margin-bottom:8px">Mevki uyumu</h3>${posMap(p)}</div><div class="card"><h3 style="margin-bottom:8px">Öne çıkanlar</h3>${kn >= 60 ? radar(p) : '<div class="empty" style="padding:40px 10px">Oyuncu profilini çıkarmak için gözlem raporu gerekli.</div>'}</div></div>`;
  } else if (cur === 'info') {
    const mood = Game.moodOf(p);
    h += `<div class="grid2"><div class="card"><h3>Kişilik</h3><p class="tx2" style="margin:6px 0 12px">${esc(DB.persoText(p.ps))}</p>
      ${[['Profesyonellik', 'prof'], ['Hırs', 'amb'], ['Sadakat', 'loy'], ['Baskıyla başa çıkma', 'prs'], ['Mizaç', 'tmp'], ['Uyum sağlama', 'adp']].map(([n, k]) => `<div class="row" style="padding:4px 0"><span class="grow sm">${n}</span><span style="width:110px">${bar(p.ps[k] * 5, 'var(--info)')}</span></div>`).join('')}</div>
      <div class="card"><h3>Mutluluk</h3><div class="row" style="margin:8px 0"><i class="mood" style="background:${moodCol(p.morale)};width:14px;height:14px"></i><b>${moodTxt(p.morale)}</b><span class="mu sm">(${Math.round(p.morale)})</span></div>
      ${mine ? (mood.length ? mood.map(f => `<div class="row" style="padding:5px 0;border-top:1px solid var(--line)"><span class="grow sm">${esc(f.t)}</span><span class="num" style="color:${f.v > 0 ? 'var(--win)' : 'var(--loss)'}">${f.v > 0 ? '+' : ''}${f.v}</span></div>`).join('') : '<div class="mu sm">Belirgin bir etken yok.</div>') : '<div class="mu sm">Diğer kulüplerin oyuncularının iç durumu bilinmez.</div>'}
      ${mine ? `<div class="mu sm" style="margin-top:10px">Soyunma odası: <b class="tx2">${inflTier(p)}</b> · Kondisyon %${Math.round(p.cond)} · Keskinlik %${Math.round(p.sharp || 70)}</div>` : ''}</div></div>`;
  } else if (cur === 'st') {
    const cs = p.cs || {};
    h += `<div class="card flat"><table class="tb"><tr><th class="t" style="padding-left:14px">Turnuva</th><th>Maç</th><th>Gol</th><th>Asist</th><th>Ort.</th></tr>
      ${Object.keys(cs).map(k => `<tr><td class="t" style="padding-left:14px">${esc(Game.compName(k))}</td><td>${cs[k].apps}</td><td>${cs[k].goals}</td><td>${cs[k].ast}</td><td>${(cs[k].rsum / Math.max(1, cs[k].apps)).toFixed(2)}</td></tr>`).join('') || `<tr><td class="t mu" colspan="5" style="padding-left:14px">Bu sezon maça çıkmadı.</td></tr>`}</table></div>
      <div class="sec"><h2>Kariyer</h2></div><div class="card flat"><table class="tb"><tr><th class="t" style="padding-left:14px">Sezon</th><th class="t">Kulüp</th><th>Maç</th><th>Gol</th><th>Asist</th></tr>
      ${p.real ? `<tr><td class="t" style="padding-left:14px">2025/26</td><td class="t">${p.club ? esc(Game.C(p.club).name) : '–'}</td><td>${p.apps || 0}</td><td>${p.goals || 0}</td><td>${p.ast || 0}</td></tr>` : ''}
      ${(p.hist || []).map(x => `<tr><td class="t" style="padding-left:14px">${x.s}/${String(x.s + 1).slice(2)}</td><td class="t">${x.c ? esc(Game.C(x.c).name) : '–'}</td><td>${x.apps}</td><td>${x.goals}</td><td>${x.ast}</td></tr>`).join('')}</table></div>
      ${p.caps ? `<p class="mu sm" style="margin-top:10px">Milli maç: ${p.caps}</p>` : ''}`;
  } else if (cur === 'tr') {
    const ind = S.train.ind[p.id] || {};
    h += `<div class="card"><h3>Bireysel antrenman</h3><p class="mu sm" style="margin:4px 0 12px">Oyuncunun gelişimi seçtiğin alanlara yoğunlaşır. Gelişim hızını yaş, potansiyel, profesyonellik, forma süresi, antrenman tesisi ve yoğunluk belirler.</p>
      <div class="chips">${Game.IND_FOCUS.filter(f => p.pos === 'GK' || f.k !== 'gk').map(f => `<button class="chip ${(ind.f || 'none') === f.k ? 'on' : ''}" data-act="indf" data-id="${p.id}" data-v="${f.k}">${f.n}</button>`).join('')}</div>
      <h3 style="margin-top:18px">Yeni mevki öğret</h3><p class="mu sm" style="margin:4px 0 12px">Aylar sürer. Uyum sağlama özelliği yüksek oyuncular daha hızlı öğrenir.</p>
      <div class="chips">${['', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LM', 'RM', 'LW', 'RW', 'ST'].filter(x => x !== p.pos && (p.pos === 'GK') === false).map(x => `<button class="chip ${(ind.pos || '') === x ? 'on' : ''}" data-act="indp" data-id="${p.id}" data-v="${x}">${x ? UI.POS_LONG[x] : 'Yok'}</button>`).join('')}</div>
      ${ind.pos ? `<div style="margin-top:12px" class="sm tx2">${UI.POS_LONG[ind.pos]} uyumu: ${bar(Math.round((p.fit[ind.pos] || 0.35) * 100), 'var(--gold)')}</div>` : ''}</div>`;
    if (p.devLog && p.devLog.length) h += `<div class="sec"><h2>Gelişim geçmişi</h2></div><div class="card flat list">${p.devLog.slice(-8).reverse().map(x => `<div class="li"><span class="grow sm">${shortD(x.d)}</span><span class="num" style="color:${x.v > 0 ? 'var(--win)' : 'var(--loss)'}">${x.v > 0 ? '+' : ''}${x.v}</span></div>`).join('')}</div>`;
  }
  return h;
});
function potRange(p, kn) { const v = ptl(p); const w = Math.round(2 + (100 - (kn == null ? 50 : kn)) / 7); const off = p.id % (w + 1); const lo = Math.max(rt(p), v - off), hi = Math.min(99, v - off + w); return lo === hi ? String(lo) : lo + '–' + hi; }
function curRange(p, kn) { const v = rt(p); const w = Math.round((100 - kn) / 12); const off = (p.id >> 2) % (w + 1); return w ? (v - off) + '–' + (v - off + w) : String(v); }
function posMap(p) {
  const pts = { GK: [50, 92], CB: [50, 76], LB: [14, 68], RB: [86, 68], DM: [50, 60], CM: [50, 46], LM: [14, 44], RM: [86, 44], AM: [50, 30], LW: [16, 22], RW: [84, 22], ST: [50, 12] };
  return `<div class="pitchv" style="max-width:220px;aspect-ratio:68/90">${pitchLines()}${Object.entries(pts).map(([k, [x, y]]) => { const f = DB.posFit(p, k); const col = f >= 0.95 ? 'var(--win)' : f >= 0.8 ? '#A6D66B' : f >= 0.6 ? 'var(--warn)' : 'rgba(0,0,0,.25)'; return `<span style="position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%);width:30px;height:20px;border-radius:5px;background:${col};font:700 10px var(--fh);display:grid;place-items:center;color:${f >= 0.6 ? '#0B1520' : 'rgba(255,255,255,.5)'}">${UI.POS_TR[k]}</span>`; }).join('')}</div>`;
}
function radar(p) {
  const ax = p.pos === 'GK' ? [['Refleks', ['ref']], ['Hava', ['aer', 'cmd']], ['Bire bir', ['oo']], ['Dağıtım', ['kic', 'pas']], ['Zihinsel', ['cnc', 'pos', 'dec']], ['Fizik', ['agi', 'jmp']]]
    : [['Hücum', ['fin', 'otb', 'cmp']], ['Teknik', ['tec', 'dri', 'fir']], ['Yaratıcılık', ['pas', 'vis', 'fla']], ['Savunma', ['mar', 'tck', 'pos']], ['Fizik', ['pac', 'acc', 'str', 'sta']], ['Hava', ['hea', 'jmp']]];
  const n = ax.length, R = 80, cx = 110, cy = 100;
  const pt = (i, r) => [cx + Math.sin(i / n * Math.PI * 2) * r, cy - Math.cos(i / n * Math.PI * 2) * r];
  const vals = ax.map(([, ks]) => ks.reduce((s, k) => s + p.a[k], 0) / ks.length / 20);
  const ring = f => ax.map((_, i) => pt(i, R * f).join(',')).join(' ');
  return `<svg class="radar" viewBox="0 0 220 200">${[0.25, 0.5, 0.75, 1].map(f => `<polygon points="${ring(f)}" fill="none" stroke="rgba(255,255,255,.08)"/>`).join('')}
    <polygon points="${vals.map((v, i) => pt(i, R * v).join(',')).join(' ')}" fill="color-mix(in srgb, var(--club) 45%, transparent)" stroke="var(--gold)" stroke-width="2"/>
    ${ax.map(([n2], i) => { const [x, y] = pt(i, R + 14); return `<text x="${x}" y="${y + 4}" text-anchor="middle" fill="#B9C6D1" font-size="11" font-family="Outfit">${n2}</text>`; }).join('')}</svg>`;
}
function pitchLines(vertical) { return `<svg class="lines" viewBox="0 0 68 100" preserveAspectRatio="none" fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".3" vector-effect="non-scaling-stroke"><rect x="2" y="2" width="64" height="96"/><line x1="2" y1="50" x2="66" y2="50"/><circle cx="34" cy="50" r="7.2"/><rect x="14.5" y="2" width="39" height="14.5"/><rect x="24.6" y="2" width="18.8" height="5"/><path d="M27.5 16.5 A7.2 5.2 0 0 0 40.5 16.5"/><rect x="14.5" y="83.5" width="39" height="14.5"/><rect x="24.6" y="93" width="18.8" height="5"/><path d="M27.5 83.5 A7.2 5.2 0 0 1 40.5 83.5"/><g fill="rgba(255,255,255,.6)" stroke="none"><circle cx="34" cy="50" r=".6"/><circle cx="34" cy="11.5" r=".5"/><circle cx="34" cy="88.5" r=".5"/></g><path d="M2 3.4 A1.4 1.4 0 0 0 3.4 2 M64.6 2 A1.4 1.4 0 0 0 66 3.4 M2 96.6 A1.4 1.4 0 0 1 3.4 98 M64.6 98 A1.4 1.4 0 0 1 66 96.6"/></svg>`; }
UI.pitchLines = pitchLines;
UI.jersey = (n, gk) => `<span class="jer${gk ? ' gk' : ''}"><svg viewBox="0 0 44 44" aria-hidden="true"><path class="b" d="M15 4.5 8.5 7 2.5 14l5 6.2 3.8-2.6V39.5h21.4V17.6l3.8 2.6 5-6.2-6-7L29 4.5c-1.4 3-4 4.6-7 4.6s-5.6-1.6-7-4.6Z"/><path class="t" d="M15 4.5c1.4 3 4 4.6 7 4.6s5.6-1.6 7-4.6" fill="none"/></svg><b>${n}</b></span>`;
const shortList = id => { const S = Game.S; S.shortlist = S.shortlist || []; const i = S.shortlist.indexOf(id); if (i >= 0) S.shortlist.splice(i, 1); else S.shortlist.push(id); };
UI.act('short', d => { shortList(+d.id); UI.toast((Game.S.shortlist.includes(+d.id) ? 'Takip listesine eklendi.' : 'Takip listesinden çıkarıldı.')); UI.render(); });
UI.act('indf', d => { const S = Game.S; S.train.ind[+d.id] = Object.assign(S.train.ind[+d.id] || {}, { f: d.v }); UI.render(); });
UI.act('indp', d => { const S = Game.S; S.train.ind[+d.id] = Object.assign(S.train.ind[+d.id] || {}, { pos: d.v || null }); UI.render(); });
UI.act('talk', d => {
  const p = Game.P(+d.id); const last = p.lastTalk && Math.round((new Date(Game.S.date) - new Date(p.lastTalk)) / 864e5) < 7;
  const opts = [['praise', 'Formunu öv', 'Son maçlardaki performansını takdir et.'], ['crit', 'Formunu eleştir', 'Daha iyisini yapması gerektiğini söyle.'], ['more', 'Daha fazlasını bekle', 'Ondan beklentinin yüksek olduğunu anlat.'], ['promise', 'Forma sözü ver', 'Önümüzdeki haftalarda daha çok süre alacak. Tutulmazsa güven kaybolur.'], ['calm', 'Geleceği hakkında konuş', 'Kulüpteki geleceğine dair içini rahatlat.']];
  const pn = UI.sheet(`<div class="row" style="margin-bottom:12px">${face(p, 48)}<div><h2>${esc(p.name)} ile konuş</h2><div class="mu sm">${moodTxt(p.morale)} · ${esc(DB.persoText(p.ps))}</div></div></div>
    ${last ? `<p class="pill red" style="margin-bottom:10px">Bu hafta zaten konuştunuz. Sık konuşmak etkiyi azaltır.</p>` : ''}
    <div class="talk">${opts.map(([k, n, ds]) => `<button data-k="${k}"><b>${n}</b><div class="mu xs">${ds}</div></button>`).join('')}</div>`);
  pn.querySelectorAll('.talk button').forEach(b => b.onclick = () => { const r = Game.playerTalk(p.id, b.dataset.k); if (last) p.talkBoost = Math.round(p.talkBoost * 0.5); UI.closeSheet(); UI.toast(`${esc(p.name)}: ${r.txt}`, 4200); UI.render(); });
});
UI.act('renew', d => {
  const p = Game.P(+d.id); const S = Game.S; const dem = Game.wageDemand(p, S.club, S.status[p.id]);
  const pn = UI.sheet(`<h2>Sözleşme: ${esc(p.name)}</h2><p class="tx2">Mevcut: ${money(p.wage)}/hafta, ${p.contract} yazına kadar. Menajerinin beklentisi yaklaşık <b>${money(dem)}</b>/hafta.</p>
    <div class="field"><label>Haftalık maaş (€)</label><input class="inp" id="rw" type="number" step="50" value="${dem}"></div>
    <div class="field"><label>Süre</label><div class="chips" id="ry">${[1, 2, 3, 4, 5].map(y => `<button class="chip ${y === 3 ? 'on' : ''}" data-y="${y}">${y} yıl</button>`).join('')}</div></div>
    <button class="btn pri wide" id="rgo">Teklif et</button>`);
  let yrs = 3; pn.querySelectorAll('#ry .chip').forEach(b => b.onclick = () => { yrs = +b.dataset.y; pn.querySelectorAll('#ry .chip').forEach(x => x.classList.toggle('on', x === b)); });
  pn.querySelector('#rgo').onclick = () => { const r = Game.renewContract(p.id, +pn.querySelector('#rw').value, yrs); UI.toast(r.msg, 4200); if (r.ok) { UI.closeSheet(); UI.render(); } };
});
UI.act('pstatus', d => {
  const p = Game.P(+d.id); const S = Game.S;
  const pn = UI.sheet(`<h2>Takımdaki rolü</h2><p class="mu sm">Oyuncu, rolüne göre forma süresi bekler. Beklentisinin altındaki rol moralini düşürür.</p><div class="choice">${Game.STATUS.map(s => `<button class="${S.status[p.id] === s.k ? 'on' : ''}" data-k="${s.k}"><span>${s.n}</span><span class="mu xs">Maçların ~%${Math.round(s.share * 100)}'inde oynamayı bekler</span></button>`).join('')}</div>`);
  pn.querySelectorAll('.choice button').forEach(b => b.onclick = () => { const old = S.status[p.id]; S.status[p.id] = b.dataset.k; const ord = ['young', 'sub', 'rot', 'key', 'star']; const dv = ord.indexOf(b.dataset.k) - ord.indexOf(old); p.morale = clamp(p.morale + dv * 5, 0, 100); if (dv < 0) p.talkBoost = (p.talkBoost || 0) - 6; UI.closeSheet(); UI.toast(dv < 0 ? `${esc(p.name)} yeni rolünden rahatsız oldu.` : dv > 0 ? `${esc(p.name)} yeni rolüne sevindi.` : 'Rol güncellendi.'); UI.render(); });
});
UI.act('pmore', d => {
  const p = Game.P(+d.id); const S = Game.S;
  const pn = UI.sheet(`<h2>${esc(p.name)}</h2><div class="card flat list" style="margin-top:12px">
    <button class="li" data-k="cap">${ic('star')}<span class="grow">${S.captain === p.id ? 'Kaptanlıktan al' : 'Kaptan yap'}</span></button>
    <button class="li" data-k="list">${ic('transfer')}<span class="grow">${p.listed ? 'Transfer listesinden çıkar' : 'Transfer listesine koy'}</span></button>
    <button class="li" data-k="loan">${ic('swap')}<span class="grow">${p.loanListed ? 'Kiralık listesinden çıkar' : 'Kiralık listesine koy'}</span></button>
    <button class="li" data-k="rel" style="color:#FF8A82">${ic('x')}<span class="grow">Sözleşmesini feshet (${money(Game.releaseCost(p))} tazminat)</span></button></div>`);
  pn.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; UI.closeSheet();
    if (k === 'cap') { const old = S.captain; S.captain = S.captain === p.id ? null : p.id; if (old && old !== p.id) { const o = Game.P(old); if (o) { o.morale = clamp(o.morale - 8, 0, 100); } } p.morale = clamp(p.morale + (S.captain === p.id ? 8 : -10), 0, 100); UI.toast(S.captain === p.id ? `${esc(p.name)} artık takım kaptanı.` : 'Kaptanlık kaldırıldı.'); }
    else if (k === 'rel') { UI.confirm('Sözleşme feshi', `${esc(p.name)} serbest kalacak ve ${money(Game.releaseCost(p))} tazminat ödenecek.`, 'Feshet', () => { UI.toast(Game.releasePlayer(p.id), 4000); UI.back(); }, true); return; }
    else UI.toast(Game.setListed(p.id, k), 4000);
    UI.render(); });
});

// ---------------- taktik ----------------
const FORM_DESC = { '4-2-3-1': 'Çift pivot, üç ofansif orta saha. Dengeli ve esnek.', '4-3-3': 'Kanat forvetleri ve üçlü orta saha. Baskı ve genişlik.', '4-4-2': 'İki forvet, iki çizgi. Basit ve sağlam.', '4-1-4-1': 'Tek pivot, kalabalık orta saha. Kompakt.', '4-4-1-1': 'Forvet arkasında gizli forvet.', '4-3-1-2': 'Elmas orta saha, iki forvet. Merkez güçlü, kanatlar bekte.', '4-2-2-2': 'Kutu orta saha, iki forvet. Merkezde sayısal üstünlük.', '4-3-2-1': 'Noel ağacı: iki gölge forvet.', '3-5-2': 'Üç stoper, kanat bekler, iki forvet.', '3-4-3': 'Üç stoper, geniş hücum hattı.', '3-4-2-1': 'Üç stoper, iki on numara.', '5-3-2': 'Derin beşli savunma, kontra.', '5-4-1': 'Otobüsü park et.', '3-4-1-2': 'Üç stoper, bir on numara, iki forvet.', '4-5-1': 'Kalabalık orta saha, tek forvet.', '4-2-4': 'Dört forvet, çok riskli.' };
function formSvg(f) { const sl = E.FORMATIONS[f]; return `<svg viewBox="0 0 68 96"><rect x="1" y="1" width="66" height="94" rx="4" fill="#1B5E3F" stroke="rgba(255,255,255,.3)"/>${sl.map(s => { const [x, y] = E.slotBase(f, s); return `<circle cx="${y}" cy="${96 - x * 0.86 - 2}" r="3.6" fill="${s === 'GK' ? '#F4C542' : '#EEF2F5'}"/>`; }).join('')}</svg>`; }
UI.formSvg = formSvg;
function slotXY(f, s) { const [x, y] = E.slotBase(f, s); return [y / 68 * 100, 100 - (x / 92) * 100 + 2]; }
UI.screen('tactics', function () {
  const S = Game.S; if (!S.club) return UI.ph('Taktik', '', false) + `<div class="empty">Bir kulübünüz yok.</div>`;
  const [t, cur] = UI.tabs('tacT', [['xi', 'Diziliş ve kadro'], ['team', 'Takım talimatları'], ['sp', 'Duran toplar'], ['fam', 'Uyum']]);
  const tac = S.tactic; const fam = Game.familiarity();
  let h = UI.ph('Taktik', `${tac.formation} · ${['Çok defansif', 'Defansif', 'Dengeli', 'Hücum', 'Çok hücum'][tac.mentality]} · Taktik uyumu %${Math.round(fam.overall * 100)}`, false) + t;
  if (cur === 'xi') {
    const xi = Game.myXI(); const bench = Game.myBench(); const sel = UI.st.slot;
    const slots = E.FORMATIONS[tac.formation];
    h += `<div class="grid2"><div><div class="row" style="margin-bottom:10px"><button class="btn sm" data-act="formpick">${ic('tactic')} ${tac.formation}</button><button class="btn sm" data-act="autoxi">En iyi 11</button><div class="grow"></div><span class="mu xs">Oyuncuya dokun: rol ve talimat</span></div>
      <div class="pitchv">${pitchLines()}${slots.map((s, i) => { const p = xi[i]; const [x, y] = slotXY(tac.formation, s); const role = E.roleOf(s, (tac.slots[i] || {}).role); const fit = p ? DB.posFit(p, E.SLOT_POS[s]) : 0;
        return `<button class="slot ${sel === i ? 'sel' : ''} ${p ? '' : 'empty'}" style="left:${x}%;top:${y}%" data-act="slot" data-i="${i}">${UI.jersey(p ? (p.num || i + 1) : '+', s === 'GK')}${p ? `<span class="fit" style="background:${fit >= 0.95 ? 'var(--win)' : fit >= 0.8 ? '#A6D66B' : fit >= 0.6 ? 'var(--warn)' : 'var(--loss)'}"></span>` : ''}<span class="lb">${p ? esc(Game.shortN(p.name)) : 'Boş'}</span><span class="rl">${esc(role.n)}</span></button>`; }).join('')}</div></div>
      <div><div class="sec" style="margin-top:0"><h2>Yedekler</h2><span class="mu sm">${bench.length}/9</span></div><div class="card flat list">${bench.map(p => `<button class="li" data-act="benchp" data-id="${p.id}">${posB(p.pos)}${face(p, 30)}<span class="grow ell">${esc(p.name)}</span><span class="num xs" style="color:${condCol(p.cond)}">%${Math.round(p.cond)}</span>${ovr(p)}</button>`).join('')}</div>
      <div class="sec"><h2>Kadro dışı</h2></div><div class="card flat list">${Game.squad(S.club).filter(p => !xi.includes(p) && !bench.includes(p)).sort((a, b) => b.ca - a.ca).map(p => `<button class="li" data-act="benchp" data-id="${p.id}" style="opacity:${Game.avail(p) ? 1 : .55}">${posB(p.pos)}${face(p, 30)}<span class="grow ell">${esc(p.name)}</span>${p.inj ? `<span class="tag inj">${p.inj}g</span>` : p.ban ? `<span class="tag ban">Ceza</span>` : `<span class="num xs" style="color:${condCol(p.cond)}">%${Math.round(p.cond)}</span>`}${ovr(p)}</button>`).join('')}</div></div></div>`;
  } else if (cur === 'team') {
    h += `<div class="grid2"><div class="card"><h3>Oyun anlayışı</h3><div class="opt">${optRow('mentality', 'Mentalite', 'Takımın genel risk iştahı', [[0, 'Çok def.'], [1, 'Defansif'], [2, 'Dengeli'], [3, 'Hücum'], [4, 'Çok hücum']])}</div></div>
      <div class="card"><h3>Topla oynarken</h3><div class="opt">
        ${optRow('passing', 'Pas mesafesi', 'Kısa pas topa sahip olmayı, direkt oyun hızlı ilerlemeyi getirir', [[0, 'Kısa'], [1, 'Karışık'], [2, 'Direkt']])}
        ${optRow('tempo', 'Tempo', 'Yüksek tempo daha çok pozisyon ama daha çok top kaybı', [[0, 'Yavaş'], [1, 'Normal'], [2, 'Yüksek']])}
        ${optRow('width', 'Hücum genişliği', '', [[0, 'Dar'], [1, 'Normal'], [2, 'Geniş']])}
        ${optRow('focus', 'Hücum yönü', '', [['mixed', 'Karışık'], ['left', 'Sol'], ['center', 'Merkez'], ['right', 'Sağ']])}
        ${optRow('approach', 'Son bölge', '', [['mixed', 'Karışık'], ['workBox', 'Ceza sahasına kadar işle'], ['shootSight', 'Gördüğün yerden vur']])}
        ${optRow('crossFreq', 'Orta sıklığı', '', [[0, 'Az'], [1, 'Normal'], [2, 'Sık']])}
        ${optRow('crossStyle', 'Orta tipi', '', [['mixed', 'Karışık'], ['early', 'Erken'], ['low', 'Yerden'], ['high', 'Havadan']])}
        ${optRow('gkDist', 'Kaleci oyun kurulumu', '', [['mixed', 'Karışık'], ['short', 'Kısa'], ['long', 'Uzun']])}</div></div>
      <div class="card"><h3>Geçişler</h3><div class="opt">${togRow('counterPress', 'Top kaybında anında bas', 'Gegenpress: kaybettiğin topu hemen geri kazanmaya çalış')}${togRow('regroup', 'Top kaybında yerleş', 'Önce savunma şeklini al')}${togRow('counter', 'Top kazanınca kontra', 'Hızla rakip kaleye yönel')}</div></div>
      <div class="card"><h3>Topsuz oyun</h3><div class="opt">
        ${optRow('lineHeight', 'Savunma hattı', 'Yüksek hat alanı daraltır, arkası boş kalır', [[0, 'Derin'], [1, 'Normal'], [2, 'Yüksek']])}
        ${optRow('engagement', 'Baskı çizgisi', 'Rakibi nerede karşılayacaksın', [[0, 'Kendi yarı'], [1, 'Orta'], [2, 'Önde']])}
        ${optRow('pressing', 'Pres yoğunluğu', 'Yoğun pres kondisyonu hızla tüketir', [[0, 'Az'], [1, 'Normal'], [2, 'Yoğun']])}
        ${optRow('tackling', 'Müdahale', 'Sert müdahale kart ve faul riskini artırır', [[0, 'Yumuşak'], [1, 'Normal'], [2, 'Sert']])}
        ${optRow('timeWasting', 'Zaman geçirme', 'Önde olunca', [[0, 'Yok'], [1, 'Bazen'], [2, 'Sık']])}
        ${togRow('offsideTrap', 'Ofsayt taktiği', 'Hat birlikte çıkar')}${togRow('tightMark', 'Adam adama sıkı markaj', '')}${togRow('preventCrosses', 'Ortaları engelle', 'Bekler kanatta erken çıkar')}</div></div></div>`;
  } else h += UI.tacLegacy(cur);
  UI.after = () => document.querySelectorAll('select[data-sp]').forEach(sel => sel.onchange = () => { setTac(t => { t.sp[sel.dataset.sp] = sel.value ? +sel.value : null; }); });
  return h;
});
UI.tacLegacy = function (cur) {
  const S = Game.S, tac = S.tactic, fam = Game.familiarity(); let h = '';
  if (cur === 'sp') {
    const sp = tac.sp; const xi = Game.myXI().filter(Boolean);
    const taker = (k, n) => `<div class="q"><div><div class="l">${n}</div></div><select class="inp" style="width:180px;height:38px" data-act="" data-sp="${k}"><option value="">Otomatik</option>${xi.map(p => `<option value="${p.id}" ${sp[k] === p.id ? 'selected' : ''}>${esc(Game.shortN(p.name))} (${p.a[k === 'penTaker' ? 'pen' : k === 'fkTaker' ? 'fk' : 'cor']})</option>`).join('')}</select></div>`;
    h += `<div class="grid2"><div class="card"><h3>Hücumda korner</h3><div class="opt">
      ${spRow('cornerTarget', 'Hedef bölge', [['mixed', 'Karışık'], ['near', 'Ön direk'], ['far', 'Arka direk'], ['spot', 'Penaltı noktası'], ['short', 'Kısa'], ['edge', 'Ceza yayı']])}
      ${spRow('cornerType', 'Vuruş tipi', [['in', 'İçe dönük'], ['out', 'Dışa dönük'], ['driven', 'Sert']])}
      ${spTog('screenGK', 'Kaleciyi perdele', 'Bir oyuncu kalecinin önünü kapatır')}${spTog('edge', 'Ceza yayında bekle', 'Seken topa vurmak için')}
      ${spRow('stayBack', 'Geride kalan oyuncu', [[1, '1'], [2, '2'], [3, '3'], [4, '4']])}</div></div>
      <div class="card"><h3>Frikik ve penaltı</h3><div class="opt">${spRow('fkPref', 'Kaleye yakın frikik', [['mixed', 'Karışık'], ['shoot', 'Direkt şut'], ['cross', 'Orta']])}
      ${taker('cornerTakerL', 'Sol korner')}${taker('cornerTakerR', 'Sağ korner')}${taker('fkTaker', 'Frikik')}${taker('penTaker', 'Penaltı')}</div></div>
      <div class="card"><h3>Savunmada duran top</h3><div class="opt">${spRow('defMark', 'Markaj', [['zonal', 'Alan'], ['man', 'Adam adama'], ['mixed', 'Karışık']])}
      ${spRow('posts', 'Direklere adam', [[0, 'Yok'], [1, 'Bir'], [2, 'İki']])}${spRow('upfield', 'Kontra için önde', [[0, 'Kimse'], [1, '1 oyuncu'], [2, '2 oyuncu']])}</div></div>
      <div class="card"><h3>Duran top uyumu</h3><p class="mu sm">Rutinler antrenmanda oturur. Değiştirdikçe uyum düşer; Duran top antrenmanı artırır.</p>${bar(fam.sp * 100, 'var(--gold)')}<div class="num" style="margin-top:6px">%${Math.round(fam.sp * 100)}</div></div></div>`;
  } else {
    h += `<div class="card"><p class="tx2" style="margin-top:0">Uyum, oyuncuların taktiği ne kadar iyi uyguladığını belirler: düşük uyumda paslar daha çok bozulur, pres dağınık olur, roller sahaya yansımaz. Antrenman ve maçlar uyumu artırır; talimat değiştirmek ilgili uyumu düşürür.</p>
      ${[['Diziliş (' + tac.formation + ')', fam.form], ['Topla oyun', fam.poss], ['Pres ve savunma', fam.press], ['Duran toplar', fam.sp]].map(([n, v]) => `<div class="row" style="padding:10px 0;border-top:1px solid var(--line)"><span class="grow">${n}</span><span style="width:50%">${bar(v * 100, v > 0.8 ? 'var(--win)' : v > 0.6 ? 'var(--warn)' : 'var(--loss)')}</span><b class="num" style="width:44px;text-align:right">%${Math.round(v * 100)}</b></div>`).join('')}
      <div class="sec"><h3>Diğer dizilişler</h3></div><div class="chips">${Object.entries(S.fam.form).filter(([f]) => f !== tac.formation).map(([f, v]) => `<span class="pill">${f} · %${Math.round(v * 100)}</span>`).join('') || '<span class="mu sm">Henüz başka diziliş çalışılmadı.</span>'}</div></div>`;
  }
  return h;
};
function setTac(fn) { const S = Game.S; const prev = JSON.parse(JSON.stringify(S.tactic)); fn(S.tactic); Game.onTacticChange(prev, S.tactic); UI.render(); }
UI.setTac = setTac;
function optRow(k, n, d, opts) { const v = Game.S.tactic[k]; return `<div class="q" style="flex-wrap:wrap"><div style="min-width:120px"><div class="l">${n}</div>${d ? `<div class="d">${d}</div>` : ''}</div><div class="chips">${opts.map(([ov, on]) => `<button class="chip ${v === ov ? 'on' : ''}" data-act="topt" data-k="${k}" data-v="${ov}">${on}</button>`).join('')}</div></div>`; }
function togRow(k, n, d) { return `<div class="q"><div><div class="l">${n}</div>${d ? `<div class="d">${d}</div>` : ''}</div><button class="tog ${Game.S.tactic[k] ? 'on' : ''}" data-act="ttog" data-k="${k}" aria-label="${n}"></button></div>`; }
function spRow(k, n, opts) { const v = Game.S.tactic.sp[k]; return `<div class="q" style="flex-wrap:wrap"><div class="l">${n}</div><div class="chips">${opts.map(([ov, on]) => `<button class="chip ${v === ov ? 'on' : ''}" data-act="spopt" data-k="${k}" data-v="${ov}">${on}</button>`).join('')}</div></div>`; }
function spTog(k, n, d) { return `<div class="q"><div><div class="l">${n}</div><div class="d">${d}</div></div><button class="tog ${Game.S.tactic.sp[k] ? 'on' : ''}" data-act="sptog" data-k="${k}"></button></div>`; }
const parseV = v => /^-?\d+$/.test(v) ? +v : v;
UI.act('topt', d => setTac(t => t[d.k] = parseV(d.v)));
UI.act('ttog', d => setTac(t => t[d.k] = !t[d.k]));
UI.act('spopt', d => setTac(t => t.sp[d.k] = parseV(d.v)));
UI.act('sptog', d => setTac(t => t.sp[d.k] = !t.sp[d.k]));
UI.act('autoxi', () => { const S = Game.S; S.lineup = Game.pickXI(Game.squad(S.club), S.tactic.formation).map(p => p && p.id); S.bench = null; UI.render(); UI.toast('En güçlü 11 seçildi.'); });
UI.act('formpick', () => {
  const S = Game.S;
  const pn = UI.sheet(`<h2 style="margin-bottom:12px">Diziliş</h2><div class="formgrid">${Object.keys(E.FORMATIONS).map(f => `<button class="fcard ${S.tactic.formation === f ? 'on' : ''}" data-f="${f}">${formSvg(f)}<b>${f}</b><span>%${Math.round((S.fam.form[f] || 0.35) * 100)} uyum</span></button>`).join('')}</div><p class="mu sm" id="fdesc" style="margin-top:12px">${FORM_DESC[S.tactic.formation] || ''}</p>`);
  pn.querySelectorAll('.fcard').forEach(b => b.onclick = () => { const f = b.dataset.f; UI.closeSheet(); changeFormation(f); });
});
function changeFormation(f) {
  const S = Game.S; const cur = Game.myXI().filter(Boolean);
  setTac(t => { t.formation = f; t.slots = []; });
  const pick = Game.pickXI(cur, f); const used = new Set(pick.filter(Boolean).map(p => p.id));
  const rest = Game.squad(S.club).filter(p => !used.has(p.id)); const fill = Game.pickXI(rest, f);
  S.lineup = pick.map((p, i) => (p || fill[i] || {}).id); S.bench = null; UI.st.slot = null; UI.render();
  UI.toast(`${f} dizilişine geçildi. Bu dizilişte uyum %${Math.round((S.fam.form[f] || 0.35) * 100)}.`);
}
UI.act('slot', d => {
  const S = Game.S, i = +d.i; const f = S.tactic.formation; const slot = E.FORMATIONS[f][i]; const g = E.slotGroup(slot);
  const xi = Game.myXI(); const cur = xi[i]; const sl = S.tactic.slots[i] || (S.tactic.slots[i] = { role: E.DEFAULT_ROLE[g], ins: {} }); sl.ins = sl.ins || {};
  const code = E.SLOT_POS[slot];
  const cands = Game.squad(S.club).filter(p => p !== cur).sort((a, b) => b.ca * DB.posFit(b, code) - a.ca * DB.posFit(a, code)).slice(0, 14);
  const ins = sl.ins; const tri = (k, n, a, b) => `<div class="q"><div class="l">${n}</div><div class="chips">${[[-1, a], [0, 'Normal'], [1, b]].map(([v, t]) => `<button class="chip ${(ins[k] || 0) === v ? 'on' : ''}" data-ins="${k}" data-v="${v}">${t}</button>`).join('')}</div></div>`;
  const bool = (k, n, dd) => `<div class="q"><div><div class="l">${n}</div><div class="d">${dd}</div></div><button class="tog ${ins[k] ? 'on' : ''}" data-insb="${k}"></button></div>`;
  const isFB = g === 'FB', isW = g === 'W' || g === 'WM';
  const pn = UI.sheet(`<div class="row" style="margin-bottom:10px"><span class="posb pos-${UI.posGrp(code)}">${UI.POS_TR[code]}</span><h2 class="grow">${cur ? esc(cur.name) : 'Boş mevki'}</h2>${cur ? ovr(cur) : ''}</div>
    <h3 style="margin:8px 0">Rol</h3><div class="choice">${E.ROLES[g].map(r => `<button class="${sl.role === r.id ? 'on' : ''}" data-role="${r.id}"><span><b>${r.n}</b><div class="mu xs">${r.d}</div></span></button>`).join('')}</div>
    <h3 style="margin:16px 0 4px">Bireysel talimatlar</h3><div class="opt">
      ${g !== 'GK' ? tri('shoot', 'Şut', 'Az', 'Çok') + tri('dribble', 'Çalım', 'Az', 'Çok') + tri('risky', 'Riskli pas', 'Az', 'Çok') + tri('press', 'Pres', 'Az', 'Çok') : ''}
      ${g !== 'GK' && g !== 'CB' ? tri('cross', 'Orta', 'Az', 'Çok') + tri('fwd', 'Pozisyon', 'Geride kal', 'İleri çık') : ''}
      ${isFB ? bool('inside', 'İçeri kat et', 'Topla oynarken orta sahaya girer, orta açmaz') + bool('overlap', 'Bindirme yap', 'Kanattan sürekli ileri çıkar') : ''}
      ${isW ? bool('cutIn', 'İçeri kat et', 'Ters ayağıyla içeri girip şut arar') + bool('byline', 'Çizgiye in', 'Çizgiye kadar gidip orta açar') + bool('wide', 'Geniş kal', 'Taç çizgisine yapışık') : ''}
      ${g !== 'GK' ? bool('tackleHard', 'Sert müdahale', 'Daha çok top kazanır, daha çok kart görür') : ''}</div>
    <h3 style="margin:16px 0 8px">Bu mevkiye oyuncu</h3><div class="card flat list">${cands.map(p => { const fit = DB.posFit(p, code); return `<button class="li" data-swap="${p.id}">${posB(p.pos)}${face(p, 30)}<span class="grow ell">${esc(p.name)}${!Game.avail(p) ? ' <span class="tag inj">' + (p.inj ? 'Sakat' : 'Cezalı') + '</span>' : ''}</span><span class="pill" style="color:${fit >= 0.95 ? '#7FE3AE' : fit >= 0.8 ? '#C8E68C' : fit >= 0.6 ? '#FFB866' : '#FF8A82'}">${fit >= 0.95 ? 'Doğal' : fit >= 0.8 ? 'Uygun' : fit >= 0.6 ? 'Zayıf' : 'Yabancı'}</span>${ovr(p)}</button>`; }).join('')}</div>`);
  const redraw = () => { UI.closeSheet(); UI.render(); UI.actions.slot({ i }); };
  pn.querySelectorAll('[data-role]').forEach(b => b.onclick = () => { setTacSilent(t => { t.slots[i] = Object.assign({}, sl, { role: b.dataset.role }); }); redraw(); });
  pn.querySelectorAll('[data-ins]').forEach(b => b.onclick = () => { setTacSilent(t => { const s2 = t.slots[i] = Object.assign({ ins: {} }, t.slots[i]); s2.ins = Object.assign({}, s2.ins, { [b.dataset.ins]: +b.dataset.v }); }); redraw(); });
  pn.querySelectorAll('[data-insb]').forEach(b => b.onclick = () => { setTacSilent(t => { const s2 = t.slots[i] = Object.assign({ ins: {} }, t.slots[i]); const k = b.dataset.insb; s2.ins = Object.assign({}, s2.ins, { [k]: !s2.ins[k] }); if (k === 'cutIn' && s2.ins.cutIn) s2.ins.byline = false; if (k === 'byline' && s2.ins.byline) s2.ins.cutIn = false; if (k === 'inside' && s2.ins.inside) s2.ins.overlap = false; if (k === 'overlap' && s2.ins.overlap) s2.ins.inside = false; }); redraw(); });
  pn.querySelectorAll('[data-swap]').forEach(b => b.onclick = () => { const pid = +b.dataset.swap; const lu = Game.myXI().map(p => p && p.id); const j = lu.indexOf(pid); if (j >= 0) lu[j] = cur ? cur.id : null; lu[i] = pid; S.lineup = lu; S.bench = (S.bench || []).filter(x => x !== pid); UI.closeSheet(); UI.render(); });
});
UI.actions = { slot: d => { const f = UI.st; UI.st.slot = d.i; } };
UI.actions.slot = d => { const b = document.querySelector(`[data-act="slot"][data-i="${d.i}"]`); if (b) b.click(); };
function setTacSilent(fn) { const S = Game.S; const prev = JSON.parse(JSON.stringify(S.tactic)); fn(S.tactic); Game.onTacticChange(prev, S.tactic); }
UI.act('benchp', d => {
  const S = Game.S; const p = Game.P(+d.id); const xi = Game.myXI(); const slots = E.FORMATIONS[S.tactic.formation];
  const pn = UI.sheet(`<div class="row" style="margin-bottom:12px">${face(p, 44)}<div class="grow"><h2>${esc(p.name)}</h2><div class="mu sm">${UI.POS_LONG[p.pos]} · Kondisyon %${Math.round(p.cond)}</div></div>${ovr(p)}</div><h3 style="margin-bottom:8px">Kimin yerine oynasın?</h3>
    <div class="card flat list">${xi.map((q, i) => { const fit = DB.posFit(p, E.SLOT_POS[slots[i]]); return `<button class="li" data-i="${i}"><span class="posb pos-${UI.posGrp(E.SLOT_POS[slots[i]])}">${UI.POS_TR[E.SLOT_POS[slots[i]]]}</span><span class="grow ell">${q ? esc(q.name) : 'Boş'}</span><span class="mu xs">Uyum %${Math.round(fit * 100)}</span></button>`; }).join('')}</div>
    <button class="btn wide" style="margin-top:10px" data-x="bench">${(S.bench || []).includes(p.id) ? 'Yedeklerden çıkar' : 'Yedeklere ekle'}</button><button class="btn wide ghost" style="margin-top:6px" data-pid="${p.id}">Profili aç</button>`);
  UI.bind(pn);
  pn.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const i = +b.dataset.i; const lu = xi.map(q => q && q.id); const out = lu[i]; lu[i] = p.id; S.lineup = lu; S.bench = (S.bench || []).filter(x => x !== p.id); if (out) S.bench.unshift(out); S.bench = S.bench.slice(0, 9); UI.closeSheet(); UI.render(); });
  pn.querySelector('[data-x=bench]').onclick = () => { S.bench = S.bench || []; if (S.bench.includes(p.id)) S.bench = S.bench.filter(x => x !== p.id); else { S.bench.unshift(p.id); S.bench = S.bench.slice(0, 9); } UI.closeSheet(); UI.render(); };
});

// ---------------- antrenman ----------------
UI.screen('training', function () {
  const S = Game.S; if (!S.club) return UI.ph('Antrenman', '', false) + `<div class="empty">Bir kulübünüz yok.</div>`;
  const tr = S.train; const fam = Game.familiarity();
  const [t, cur] = UI.tabs('trT', [['team', 'Takım antrenmanı'], ['ind', 'Bireysel'], ['dev', 'Gelişim raporu']]);
  let h = UI.ph('Antrenman', `Antrenman tesisi seviye ${S.trainFac}/20 · Haftalık program`, false) + t;
  if (cur === 'team') {
    h += `<div class="card"><h3>Haftalık odak</h3><p class="mu sm" style="margin:4px 0 12px">Odak, takım uyumunun hangi parçasının hızlı oturacağını belirler. Sıradaki maça hazırlık kısa süreli bir maç avantajı verir.</p>
      <div class="choice">${Game.TRAIN_FOCUS.map(f => `<button class="${tr.focus === f.k ? 'on' : ''}" data-act="trf" data-v="${f.k}"><span><b>${f.n}</b><div class="mu xs">${f.d}</div></span></button>`).join('')}</div></div>
      <div class="card"><h3>Yoğunluk</h3><p class="mu sm" style="margin:4px 0 12px">Yüksek yoğunluk gelişimi ve uyumu hızlandırır; kondisyon toparlanmasını yavaşlatır, sakatlık riskini artırır.</p>
      <div class="seg">${['Hafif', 'Normal', 'Yoğun'].map((n, i) => `<button class="${tr.int === i ? 'on' : ''}" data-act="tri" data-v="${i}">${n}</button>`).join('')}</div></div>
      <div class="card"><h3>Takım uyumu</h3>${[['Diziliş', fam.form], ['Topla oyun', fam.poss], ['Pres ve savunma', fam.press], ['Duran toplar', fam.sp]].map(([n, v]) => `<div class="row" style="padding:8px 0"><span style="width:130px" class="sm">${n}</span><span class="grow">${bar(v * 100, v > 0.8 ? 'var(--win)' : v > 0.6 ? 'var(--warn)' : 'var(--loss)')}</span><b class="num" style="width:44px;text-align:right">%${Math.round(v * 100)}</b></div>`).join('')}</div>`;
  } else if (cur === 'ind') {
    const sq = Game.squad(S.club).sort((a, b) => Game.age(a) - Game.age(b));
    h += `<p class="mu sm">Her oyuncuya bir gelişim odağı ver. Genç ve hırslı oyuncular çok daha hızlı gelişir.</p><div class="card flat list">${sq.map(p => { const ind = tr.ind[p.id] || {}; const f = Game.IND_FOCUS.find(x => x.k === (ind.f || 'none'));
      return `<button class="li" data-go="player" data-args='{"id":${p.id}}'>${posB(p.pos)}${face(p, 32)}<span class="grow"><span class="ell" style="display:block">${esc(p.name)}</span><span class="mu xs">${Game.age(p)} yaş · Pot. ${ptl(p)}${ind.pos ? ' · Mevki: ' + UI.POS_LONG[ind.pos] : ''}</span></span><span class="pill ${f.k !== 'none' ? 'gold' : ''}">${f.n}</span>${ovr(p)}</button>`; }).join('')}</div>`;
  } else {
    const sq = Game.squad(S.club).filter(p => p.devLog && p.devLog.length).map(p => [p, p.devLog.slice(-3).reduce((s, x) => s + x.v, 0)]).sort((a, b) => b[1] - a[1]);
    h += `<p class="mu sm">Son üç aydaki güç değişimi.</p><div class="card flat list">${sq.map(([p, v]) => `<button class="li" data-go="player" data-args='{"id":${p.id}}'>${face(p, 32)}<span class="grow">${esc(p.name)}<div class="mu xs">${Game.age(p)} yaş</div></span><b class="num" style="color:${v > 0 ? 'var(--win)' : v < 0 ? 'var(--loss)' : 'var(--mu)'}">${v > 0 ? '+' : ''}${v.toFixed(1)}</b>${ovr(p)}</button>`).join('') || '<div class="empty">Gelişim raporu her ayın başında güncellenir.</div>'}</div>`;
  }
  return h;
});
UI.act('trf', d => { Game.S.train.focus = d.v; UI.render(); });
UI.act('tri', d => { Game.S.train.int = +d.v; UI.render(); });

// ---------------- altyapı ----------------
UI.screen('youth', function () {
  const S = Game.S; if (!S.club) return UI.ph('Altyapı') + '<div class="empty">Bir kulübünüz yok.</div>';
  const ys = S.youth.slice().sort((a, b) => b.pa - a.pa);
  return UI.ph('Altyapı', `Tesis ${S.youthFac}/20 · Oyuncu bulma ağı ${S.youthRec}/20 · Her yıl 15 Mart'ta yeni grup gelir`) +
    `<div class="card"><p class="tx2" style="margin:0">Altyapı tesisi gençlerin gelişim hızını, oyuncu bulma ağı gelen grubun kalitesini belirler. Yetenekli gençleri A takıma alıp süre verirsen daha hızlı gelişirler. Tesisleri kulüp ekranından geliştirebilirsin.</p></div>
    <div class="sec"><h2>U19 kadrosu</h2><span class="mu sm">${ys.length} oyuncu</span></div>
    <div class="card flat list">${ys.map(p => `<button class="li" data-go="player" data-args='{"id":${p.id}}'>${posB(p.pos)}<span class="grow"><b>${esc(p.name)}</b>${p.gem ? ' <span class="pill gold">Cevher</span>' : ''}<div class="mu xs">${Game.age(p)} yaş · ${p.foot === 'L' ? 'Sol' : 'Sağ'} ayak · ${esc(DB.persoText(p.ps))}</div></span><span class="col" style="align-items:flex-end;gap:2px"><span class="xs mu">Pot.</span><b class="num" style="color:var(--gold)">${ptl(p)}</b></span>${ovr(p)}</button>`).join('') || '<div class="empty">Altyapıda oyuncu yok. Yeni grup 15 Mart\'ta gelecek.</div>'}</div>`;
});
UI.act('ypromote', d => { Game.promoteYouth(+d.id); UI.toast('Oyuncu A takıma alındı.'); UI.back(); });
UI.act('yrelease', d => UI.confirm('Gençten vazgeç', 'Bu oyuncu altyapıdan gönderilecek.', 'Gönder', () => { Game.releaseYouth(+d.id); UI.back(); }, true));
})();
