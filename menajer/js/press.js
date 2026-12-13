// Bağlama duyarlı basın toplantıları: derbi, form, puan durumu, sakatlıklar, transferler, rakip, maç sonu olayları
(function (G) {
'use strict';
const Game = G.Game;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const pick = (arr, r) => arr[Math.floor((r == null ? Math.random() : r) * arr.length) % arr.length];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------------- derbiler ----------------
const DERBY = [
  ['Galatasaray', 'Fenerbahçe', 'Kıtalararası derbi'], ['Galatasaray', 'Beşiktaş', 'İstanbul derbisi'], ['Fenerbahçe', 'Beşiktaş', 'İstanbul derbisi'],
  ['Trabzonspor', 'Fenerbahçe', 'Karadeniz-İstanbul rekabeti'], ['Trabzonspor', 'Galatasaray', 'büyük rekabet'], ['Trabzonspor', 'Beşiktaş', 'büyük rekabet'],
  ['Göztepe', 'Karşıyaka', 'İzmir derbisi'], ['Kocaelispor', 'Sakaryaspor', 'Marmara derbisi'], ['Başakşehir', 'Galatasaray', 'İstanbul maçı'], ['Kasımpaşa', 'Beşiktaş', 'İstanbul maçı'],
  ['Real Madrid', 'Barcelona', 'El Clásico'], ['Real Madrid', 'Atlético Madrid', 'Madrid derbisi'], ['Barcelona', 'Espanyol', 'Barselona derbisi'], ['Sevilla', 'Real Betis', 'Sevilla derbisi'], ['Athletic Bilbao', 'Real Sociedad', 'Bask derbisi'],
  ['Manchester United', 'Manchester City', 'Manchester derbisi'], ['Liverpool', 'Everton', 'Merseyside derbisi'], ['Liverpool', 'Manchester United', 'Kuzeybatı rekabeti'], ['Arsenal', 'Tottenham', 'Kuzey Londra derbisi'], ['Chelsea', 'Tottenham', 'Londra derbisi'], ['Arsenal', 'Chelsea', 'Londra derbisi'], ['Newcastle United', 'Sunderland', 'Tyne-Wear derbisi'], ['Aston Villa', 'Birmingham City', 'İkinci Şehir derbisi'],
  ['Inter', 'Milan', 'Derby della Madonnina'], ['Roma', 'Lazio', 'Roma derbisi'], ['Juventus', 'Torino', 'Torino derbisi'], ['Juventus', 'Inter', "Derby d'Italia"], ['Genoa', 'Sampdoria', 'Ceneviz derbisi'], ['Napoli', 'Roma', 'Güney derbisi'],
  ['Borussia Dortmund', 'Schalke 04', 'Revier derbisi'], ['Bayern Münih', 'Borussia Dortmund', 'Der Klassiker'], ['Hamburger SV', 'St. Pauli', 'Hamburg derbisi'], ['Köln', 'Borussia Mönchengladbach', 'Ren derbisi'],
  ['Paris Saint-Germain', 'Olympique Marseille', 'Le Classique'], ['Lyon', 'Saint-Étienne', 'Rhône derbisi'], ['OGC Nice', 'AS Monaco', 'Riviera derbisi'], ['RC Lens', 'Lille', 'Kuzey derbisi'], ['Paris FC', 'Paris Saint-Germain', 'Paris derbisi'],
  ['Ajax', 'Feyenoord', 'De Klassieker'], ['Ajax', 'PSV Eindhoven', 'Hollanda zirvesi'], ['PSV Eindhoven', 'Feyenoord', 'Hollanda zirvesi'],
  ['Benfica', 'Porto', 'O Clássico'], ['Benfica', 'Sporting CP', 'Lizbon derbisi'], ['Porto', 'Sporting CP', 'Portekiz zirvesi'],
  ['Celtic', 'Rangers', 'Old Firm'], ['Olympiakos', 'Panathinaikos', 'Ezeli rekabet'], ['Club Brugge', 'Anderlecht', 'Belçika klasiği'], ['Anderlecht', 'Standard Liège', 'Belçika klasiği'], ['Anderlecht', 'Union Saint-Gilloise', 'Brüksel derbisi']
];
Game.derbyOf = function (a, b) {
  const A = Game.C(a), B = Game.C(b); if (!A || !B) return null;
  for (const [x, y, n] of DERBY) if ((A.name === x && B.name === y) || (A.name === y && B.name === x)) return n;
  return null;
};

// ---------------- gazeteciler (kurgusal) ----------------
const OUTLETS = ['Tribün Gazetesi', 'Gol Hattı TV', 'Futbol Ekspres', 'Orta Saha Dergisi', 'Kale Arkası Radyo', 'Spor Masası', 'Taç Çizgisi', 'Saha İçi Podcast', 'Ofsayt Haber', 'Son Düdük'];
const FIRST = ['Ayşe', 'Mehmet', 'Deniz', 'Cem', 'Elif', 'Burak', 'Selin', 'Hakan', 'Zeynep', 'Kaan', 'Ebru', 'Tamer', 'Gizem', 'Volkan', 'Nazlı', 'Oğuz', 'Seda', 'Erkan'];
const LAST = ['Yalçın', 'Demirtaş', 'Akın', 'Özkan', 'Sevim', 'Karaca', 'Tunç', 'Bilgin', 'Uysal', 'Erten', 'Kalkan', 'Önal', 'Duman', 'Çetin', 'Sezer', 'Gök'];
function reporter() { return { who: pick(FIRST) + ' ' + pick(LAST), outlet: pick(OUTLETS) }; }

// ---------------- bağlam ----------------
function streak(form) { if (!form.length) return { k: null, n: 0 }; const last = form[form.length - 1]; let n = 0; for (let i = form.length - 1; i >= 0 && form[i] === last; i--) n++; return { k: last, n }; }
function unbeaten(form) { let n = 0; for (let i = form.length - 1; i >= 0 && form[i] !== 'M'; i--) n++; return n; }
function winless(form) { let n = 0; for (let i = form.length - 1; i >= 0 && form[i] !== 'G'; i--) n++; return n; }
function context(fx) {
  const S = Game.S, me = Game.myClub(), oppId = fx.h === S.club ? fx.a : fx.h, opp = Game.C(oppId), home = fx.h === S.club;
  const lg = Game.L(me.lg), isLeague = fx.comp === me.lg;
  const tb = Game.table(me.lg), n = tb.length; const myPos = tb.findIndex(x => x.id === me.id) + 1, oppPos = tb.findIndex(x => x.id === oppId) + 1;
  const played = tb.find(x => x.id === me.id) || { p: 0, pts: 0 };
  const leader = tb[0] || { pts: 0 }, second = tb[1] || { pts: 0 };
  const zones = Game.zones(me.lg); const down = zones.find(z => z.k === 'down');
  const safePts = down ? (tb[down.from - 2] || { pts: 0 }).pts : 0;
  const sq = Game.squad(S.club);
  const key = sq.slice().sort((a, b) => b.ca - a.ca).slice(0, 14);
  const injured = key.filter(p => p.inj > 0).sort((a, b) => b.ca - a.ca);
  const banned = key.filter(p => p.ban > 0);
  const form = S.form || [];
  const oppSq = Game.squad(oppId);
  const oppStar = oppSq.filter(p => p.st && p.st.goals >= 3).sort((a, b) => b.st.goals - a.st.goals)[0] || oppSq.slice().sort((a, b) => b.ca - a.ca)[0];
  const myStar = sq.filter(p => p.st && p.st.apps >= 3).sort((a, b) => (b.formAvg || 0) - (a.formAvg || 0))[0];
  const unhappy = sq.filter(p => p.morale < 40).sort((a, b) => Game.influence(b) - Game.influence(a))[0];
  const signing = (S.transfers || []).find(t => t.to === S.club && Game.addDays(t.date, 40) >= S.date);
  const sold = (S.transfers || []).find(t => t.from === S.club && Game.addDays(t.date, 30) >= S.date && t.fee > 0);
  const om = Game.mgrOf ? Game.mgrOf(oppId) : null;
  // ilk devre maçı
  let h2h = null;
  if (isLeague) for (const r of S.fixtures[me.lg] || []) for (const m of r) if (m.hg != null && ((m.h === S.club && m.a === oppId) || (m.a === S.club && m.h === oppId))) h2h = { my: m.h === S.club ? m.hg : m.ag, op: m.h === S.club ? m.ag : m.hg };
  const lastFx = Game.lastUserResult ? Game.lastUserResult() : null;
  return { S, me, opp, oppId, home, lg, isLeague, tb, n, myPos, oppPos, played, leader, second, safePts, down, injured, banned, form, oppStar, myStar, unhappy, signing, sold, om, h2h,
    derby: Game.derbyOf(S.club, oppId), cup: !isLeague, cupName: Game.compName ? Game.compName(fx.comp) : '', round: fx.rn || '', final: /final/i.test(fx.rn || '') && !/yarı|çeyrek/i.test(fx.rn || ''),
    stk: streak(form), unb: unbeaten(form), wl: winless(form), conf: S.board.conf, fans: S.fans, first: form.length === 0, gap: Math.max(0, myPos > 1 ? leader.pts - played.pts : played.pts - second.pts),
    big: oppPos && oppPos <= 3 && myPos <= 4 && played.p >= 4, fav: (me.rep - opp.rep) + (home ? 4 : -4), stadium: Game.C(fx.h) };
}

// ---------------- konu kütüphanesi (maç öncesi) ----------------
// her konu: when(c) → ağırlık (0 = yok), make(c) → soru
const T = 'tone';
const PRE = {
  derby: { w: c => c.derby ? 100 : 0, make: c => ({ q: pick([`Yarın ${c.derby}. Bu maçın sizin için anlamı nedir?`, `${c.opp.name} derbisine saatler kaldı. Şehir bu maçı konuşuyor; sizin mesajınız ne?`, `${c.derby} öncesi soyunma odasında hava nasıl? Oyunculara derbinin ne demek olduğunu anlattınız mı?`]),
    a: [{ t: 'Bu maç üç puandan fazlası. Taraftarımız için oynayacağız ve kazanmak zorundayız.', [T]: 'Tutkulu', e: { fans: 5, team: 3, risk: 1 } },
      { t: 'Derbiler duyguyla değil akılla kazanılır. Sakin kalan kazanır.', [T]: 'Sakin', e: { team: 2, board: 2 } },
      { t: `${c.opp.name} büyük bir rakip ama sahada on bire on bir oynanıyor.`, [T]: 'Saygılı', e: { team: 1, board: 1 } },
      { t: 'Bizim için diğer maçlardan farkı yok, aynı üç puan.', [T]: 'Kaçamak', e: { fans: -4, team: -1 } }] }) },
  derbyRef: { w: c => c.derby ? 40 : 0, make: c => ({ q: pick(['Derbilerde hakem kararları hep tartışılıyor. Yarınki hakem hakkında söylemek istediğiniz bir şey var mı?', 'Rakip taraf hakem atamasından memnun değil gibi. Siz ne düşünüyorsunuz?']),
    a: [{ t: 'Hakemler hakkında maçtan önce konuşmam. Biz futbolumuza bakarız.', [T]: 'Profesyonel', e: { board: 2 } },
      { t: 'Herkes adil bir yönetim bekliyor, biz de öyle. Fazlasını istemiyoruz.', [T]: 'Dengeli', e: { fans: 1 } },
      { t: 'Geçmişte bu maçlarda haksızlığa uğradık, bunu unutmadık.', [T]: 'Sert', e: { fans: 4, board: -3, risk: 1 } }] }) },
  first: { w: c => c.first ? 90 : 0, make: c => ({ q: pick([`${c.me.name} teknik direktörü olarak ilk resmi maçınız. Taraftarlar sizden ne görecek?`, 'Göreve geldiğinizden beri ilk kez sahaya çıkıyorsunuz. Takımın sizin felsefenize alışması ne kadar sürer?']),
    a: [{ t: 'Cesur, önde basan ve her topa mücadele eden bir takım göreceksiniz.', [T]: 'İddialı', e: { fans: 4, team: 2, risk: 1 } },
      { t: 'Bir süreç bu. Sabır isteyeceğim ama ilk günden kazanmak için oynayacağız.', [T]: 'Gerçekçi', e: { board: 3, team: 1 } },
      { t: 'Sözlerden çok sahaya bakın. Yorumu maçtan sonra yapalım.', [T]: 'Kısa', e: {} }] }) },
  winRun: { w: c => c.stk.k === 'G' && c.stk.n >= 3 ? 55 + c.stk.n * 4 : 0, make: c => ({ q: pick([`Üst üste ${c.stk.n} galibiyet aldınız. Bu serinin sırrı ne?`, `${c.stk.n} maçtır kazanıyorsunuz. Takımda rehavet riski görüyor musunuz?`, `Seriniz ${c.stk.n} maça çıktı. Bu takım şampiyonluğa oynar mı artık?`]),
    a: [{ t: 'Oyuncularım çok çalışıyor. Bu seri onların emeği.', [T]: 'Destekleyici', e: { team: 3 } },
      { t: 'Seriler bir gün biter. Biz sadece bir sonraki maça bakıyoruz.', [T]: 'Temkinli', e: { board: 2, team: 1 } },
      { t: 'Bu takımın sınırı yok. Herkes bizden korksun.', [T]: 'İddialı', e: { fans: 4, team: 2, risk: 2 } }] }) },
  lossRun: { w: c => (c.stk.k === 'M' && c.stk.n >= 2) || c.wl >= 4 ? 60 + c.wl * 5 : 0, make: c => ({ q: c.wl >= 4 ? pick([`${c.wl} maçtır kazanamıyorsunuz. Neyi yanlış yapıyorsunuz?`, `Son ${c.wl} maçta galibiyet yok. Oyuncular size hâlâ inanıyor mu?`]) : pick([`Üst üste ${c.stk.n} yenilgi aldınız. Takımın moral durumu nasıl?`, 'Son iki maçta gelen yenilgiler sonrası soyunma odasında sert sözler söylendiği konuşuluyor. Doğru mu?']),
    a: [{ t: 'Sorumluluk bende. Bu durumdan birlikte çıkacağız.', [T]: 'Sorumluluk alan', e: { team: 3, board: 2 } },
      { t: 'Bazı oyuncular formanın hakkını vermiyor, değişiklik yapacağım.', [T]: 'Eleştirel', e: { team: -3, harmony: -3, board: 1, fans: 2 } },
      { t: 'Kötü günler geçti sayılır, iyi oynadık ama şanssızdık.', [T]: 'İyimser', e: { fans: -2, team: 1 } },
      { t: 'Soyunma odasında konuşulanlar orada kalır.', [T]: 'Kaçamak', e: { harmony: 1 } }] }) },
  unbeaten: { w: c => c.unb >= 6 && c.stk.k !== 'G' ? 45 : 0, make: c => ({ q: `${c.unb} maçtır yenilmiyorsunuz. Bu istikrarı neye bağlıyorsunuz?`,
    a: [{ t: 'Savunma organizasyonumuz ve takım ruhumuz.', [T]: 'Analitik', e: { team: 2 } }, { t: 'Yenilmemek yetmez, daha fazla kazanmamız lazım.', [T]: 'Hırslı', e: { board: 2, team: 1 } }, { t: 'İstatistiklerle ilgilenmiyorum.', [T]: 'Kısa', e: {} }] }) },
  pressure: { w: c => c.conf < 35 ? 70 + (35 - c.conf) : 0, make: c => ({ q: pick(['Yönetimin sabrının tükendiği konuşuluyor. Bu maç sizin için son şans mı?', 'Başkanın sizinle ilgili bir değerlendirme toplantısı yaptığı iddia ediliyor. Koltuğunuz sallanıyor mu?', 'Taraftarlar istifa çağrısında bulunuyor. Ne cevap verirsiniz?']),
    a: [{ t: 'Ben görevimin başındayım ve bu takımı ayağa kaldıracağım.', [T]: 'Kararlı', e: { team: 2, board: 1 } },
      { t: 'Yönetimle her gün konuşuyoruz, tam destek var.', [T]: 'Diplomatik', e: { board: -1, fans: -1 } },
      { t: 'Bu soruları sonuçlar cevaplayacak.', [T]: 'Kısa', e: { team: 1 } },
      { t: 'Bana verilen kadroyla daha fazlası zor. Yönetim de bunu biliyor.', [T]: 'Suçlayıcı', e: { board: -6, fans: 2, team: -2 } }] }) },
  fans: { w: c => c.fans < 35 ? 45 : 0, make: c => ({ q: 'Son iç saha maçında tribünlerden ıslıklar yükseldi. Taraftarın tepkisini nasıl karşılıyorsunuz?',
    a: [{ t: 'Taraftar haklı. Onları yeniden gururlandırmak bizim işimiz.', [T]: 'Anlayışlı', e: { fans: 5 } }, { t: 'Zor anlarda desteklerine her zamankinden çok ihtiyacımız var.', [T]: 'Çağrı', e: { fans: 2, team: 1 } }, { t: 'Islıklar oyuncularımı etkiliyor, bu kimseye yaramaz.', [T]: 'Eleştirel', e: { fans: -5, team: 2 } }] }) },
  title: { w: c => c.isLeague && c.played.p >= 6 && c.myPos <= 2 && c.gap <= 4 ? 55 : 0, make: c => ({ q: c.myPos === 1 ? pick([`Liderlik koltuğundasınız, ikinciyle fark ${c.gap} puan. Şampiyonluk kelimesini kullanmaya hazır mısınız?`, 'Zirvedesiniz. Baskıyı hissediyor musunuz?']) : `Liderle aranızda ${c.gap} puan var. Şampiyonluk yarışında kendinizi favori görüyor musunuz?`,
    a: [{ t: 'Evet, bu takım şampiyon olmak için kuruldu.', [T]: 'İddialı', e: { fans: 4, team: 2, board: 1, risk: 1 } }, { t: 'Sezonun yarısı bile bitmedi. Şampiyonluk mayısta konuşulur.', [T]: 'Temkinli', e: { board: 2 } }, { t: 'Baskı rakiplerimizde. Biz keyif alıyoruz.', [T]: 'Rahat', e: { team: 3, opp: 1 } }] }) },
  relegation: { w: c => c.isLeague && c.down && c.played.p >= 5 && c.myPos >= c.down.from - 1 ? 60 : 0, make: c => ({ q: pick([`Düşme hattındasınız ve güvenli bölgeyle fark ${Math.max(0, c.safePts - c.played.pts)} puan. Ligde kalacağınıza inanıyor musunuz?`, 'Küme düşme korkusu oyuncuların ayağını titretiyor mu?']),
    a: [{ t: 'Kesinlikle. Bu kadro ligde kalacak kaliteye sahip.', [T]: 'İnançlı', e: { team: 3, fans: 2 } }, { t: 'Her maç final. Bunu herkes anladı.', [T]: 'Ciddi', e: { team: 2, board: 2 } }, { t: 'Devre arasında takviye şart.', [T]: 'Talepkar', e: { board: -3, fans: 2 } }] }) },
  bigMatch: { w: c => c.big && !c.derby ? 50 : 0, make: c => ({ q: `${c.oppPos}. sıradaki ${c.opp.name} ile oynuyorsunuz. Zirve yarışında bu maç kırılma noktası olabilir mi?`,
    a: [{ t: 'Kazanırsak rakibe güçlü bir mesaj vermiş oluruz.', [T]: 'Hırslı', e: { team: 3, risk: 1 } }, { t: 'Önemli ama belirleyici değil. Sezon uzun.', [T]: 'Sakin', e: { board: 2 } }, { t: `${c.opp.name} ligin en iyi takımlarından, onlara saygı duyuyoruz.`, [T]: 'Saygılı', e: { team: 1 } }] }) },
  underdog: { w: c => c.fav < -18 && !c.derby ? 40 : 0, make: c => ({ q: pick([`Kâğıt üzerinde ${c.opp.name} çok daha güçlü. Sürpriz yapabilir misiniz?`, `Kimse sizden ${c.opp.name} karşısında puan beklemiyor. Bu rahatlatıcı mı?`]),
    a: [{ t: 'Futbol kâğıt üzerinde oynanmıyor. Onları zorlayacağız.', [T]: 'Cesur', e: { team: 4, risk: 1 } }, { t: 'Kaybedecek bir şeyimiz yok. Rahat oynayacağız.', [T]: 'Rahat', e: { team: 2 } }, { t: 'Gerçekçi olmak lazım; bir puan bile bizim için başarı.', [T]: 'Gerçekçi', e: { team: -2, board: 1, fans: -2 } }] }) },
  favourite: { w: c => c.fav > 18 && !c.derby ? 30 : 0, make: c => ({ q: `${c.opp.name} karşısında net favori sizsiniz. Rehavete kapılma riski var mı?`,
    a: [{ t: 'Hiçbir maçı kazanılmış saymıyoruz. Rakibe saygımız tam.', [T]: 'Saygılı', e: { team: 2, board: 1 } }, { t: 'Favoriysek bunu sahada göstermeliyiz. Farklı kazanmak istiyoruz.', [T]: 'İddialı', e: { fans: 3, team: 1, opp: 1, risk: 1 } }, { t: 'Rotasyon yapacağım, gençlere şans vereceğim.', [T]: 'Planlı', e: { harmony: 1, fans: -1 } }] }) },
  injuries: { w: c => c.injured.length >= 2 ? 45 + c.injured.length * 6 : c.injured.length === 1 && c.injured[0].ca >= (c.me && Game.squad(c.S.club).reduce((s, p) => Math.max(s, p.ca), 0) - 15) ? 40 : 0, make: c => { const p = c.injured[0]; return { q: c.injured.length >= 2 ? `${c.injured.slice(0, 3).map(x => x.name).join(', ')} sakat. Bu kadar eksikle nasıl bir plan yapıyorsunuz?` : `${p.name} sakatlığı sizi ne kadar etkiliyor? Ne zaman dönmesini bekliyorsunuz?`,
    a: [{ t: 'Kadromuz geniş, yerlerini dolduracak oyuncularımız var.', [T]: 'Güvenli', e: { team: 2 } }, { t: 'Ağır bir kayıp, saklamayacağım. Ama mazeret değil.', [T]: 'Dürüst', e: { board: 1, team: 1 } }, { t: 'Sağlık ekibimizin çalışma yöntemlerini gözden geçireceğiz.', [T]: 'Eleştirel', e: { harmony: -1, board: 1 } }] }; } },
  star: { w: c => c.myStar && (c.myStar.formAvg || 0) >= 7.2 ? 35 : 0, make: c => { const p = c.myStar; return { q: pick([`${p.name} son haftalarda harika oynuyor. Onu bu kadar etkili yapan ne?`, `${p.name} için büyük kulüplerin ilgilendiği söyleniyor. Satılık mı?`]),
    a: [{ t: 'Çok çalışkan, takım için oynuyor. Onunla gurur duyuyorum.', [T]: 'Övgü', e: { pl: [p.id, 6] } }, { t: 'İyi ama daha da iyi olabilir. Ondan daha fazlasını bekliyorum.', [T]: 'Talepkar', e: { pl: [p.id, p.ps && p.ps.amb >= 13 ? 4 : -4] } }, { t: 'Hiçbir oyuncu satılık değil, ama bireyler hakkında konuşmam.', [T]: 'Kaçamak', e: {} }] }; } },
  unhappy: { w: c => c.unhappy ? 45 : 0, make: c => { const p = c.unhappy; return { q: pick([`${p.name} hakkında huzursuzluk haberleri var. Aranızda bir sorun mu var?`, `${p.name} forma şansı bulamadığı için kulüpten ayrılmak istiyormuş. Doğru mu?`]),
    a: [{ t: 'Onunla konuştum. Takımın önemli bir parçası ve şansı gelecek.', [T]: 'Destekleyici', e: { pl: [p.id, 7], harmony: 2 } }, { t: 'Kimse kulüpten büyük değildir. Kim mutsuzsa kapı açık.', [T]: 'Sert', e: { pl: [p.id, -10], harmony: -3, board: 2 } }, { t: 'Soyunma odası konuları içeride kalır.', [T]: 'Kaçamak', e: { harmony: 1 } }] }; } },
  signing: { w: c => c.signing ? 50 : 0, make: c => { const p = Game.P(c.signing.pid); if (!p) return null; return { q: pick([`${p.name} kadroya katıldı. Yarın ilk 11'de görecek miyiz?`, `${p.name} transferi için ödediğiniz bonservis çok konuşuluyor. Bu parayı hak ediyor mu?`, `${p.name} takıma ne katacak?`]),
    a: [{ t: 'Uyum süreci bitti sayılır, hazır. Ondan çok şey bekliyoruz.', [T]: 'Güvenli', e: { pl: [p.id, 5], fans: 2 } }, { t: 'Acele etmeyeceğiz. Doğru zamanda formayı giyecek.', [T]: 'Temkinli', e: { pl: [p.id, -2], board: 1 } }, { t: 'Transferin değerini sezon sonunda konuşuruz.', [T]: 'Kaçamak', e: {} }] }; } },
  sold: { w: c => c.sold ? 35 : 0, make: c => ({ q: `${c.sold.name} satışından sonra taraftarlar tepkili. Kadro zayıfladı mı?`,
    a: [{ t: 'Kulübün geleceği için doğru bir karardı. Yerine plan hazır.', [T]: 'Kararlı', e: { board: 3, fans: -2 } }, { t: 'Gitmesini istemezdim ama oyuncunun isteğine saygı duyduk.', [T]: 'Diplomatik', e: { fans: 2, board: -1 } }] }) },
  oppStar: { w: c => c.oppStar && c.oppStar.st && c.oppStar.st.goals >= 4 ? 35 : 0, make: c => { const p = c.oppStar; return { q: `${p.name} bu sezon ${p.st.goals} gol attı. Onu durdurmak için özel bir plan var mı?`,
    a: [{ t: 'Tek bir oyuncuya odaklanmıyoruz, takım olarak savunacağız.', [T]: 'Sistemci', e: { team: 2 } }, { t: 'Evet, ona özel bir adam markajı hazırladık.', [T]: 'Açık sözlü', e: { opp: 1, risk: 1 } }, { t: `Bizim oyuncularımız da en az ${p.name} kadar iyi.`, [T]: 'Güvenli', e: { team: 3 } }] }; } },
  oppCoach: { w: c => c.om && c.om.name ? 22 : 0, make: c => ({ q: pick([`${c.om.name} yönetimindeki ${c.opp.name} hakkında ne düşünüyorsunuz?`, `${c.om.name} ile kenarda karşılaşacaksınız. Onun oyun anlayışını nasıl tarif edersiniz?`]),
    a: [{ t: 'Çok saygı duyduğum bir meslektaşım. Takımı iyi organize.', [T]: 'Saygılı', e: { board: 1 } }, { t: 'Onların zaaflarını iyi analiz ettik, yarın göreceksiniz.', [T]: 'İddialı', e: { team: 2, opp: 1, risk: 1 } }, { t: 'Rakip hocayla değil, kendi takımımla ilgileniyorum.', [T]: 'Kısa', e: {} }] }) },
  h2h: { w: c => c.h2h ? 38 : 0, make: c => { const r = c.h2h, d = r.my - r.op; return { q: d > 0 ? `İlk yarıda ${c.opp.name} karşısında ${r.my}-${r.op} kazanmıştınız. Rakip rövanş istiyor, hazır mısınız?` : d < 0 ? `İlk yarıda ${c.opp.name} karşısında ${r.my}-${r.op} kaybetmiştiniz. Rövanş zamanı mı?` : `İlk karşılaşma ${r.my}-${r.op} bitmişti. Bu kez farklı ne olacak?`,
    a: [{ t: d < 0 ? 'O maçı unutmadık. Oyuncularım hesabı sormak istiyor.' : 'Aynı açlıkla oynayacağız.', [T]: 'Hırslı', e: { team: 3, risk: d < 0 ? 1 : 0 } }, { t: 'Geçmiş maçlar bugünü değiştirmez. Her maç ayrı.', [T]: 'Sakin', e: { team: 1, board: 1 } }] }; } },
  cup: { w: c => c.cup ? (c.final ? 95 : 48) : 0, make: c => ({ q: c.final ? pick([`${c.cupName} finali. Kariyerinizin en önemli maçı mı?`, 'Kupaya bir adım kaldı. Oyunculara ne söyleyeceksiniz?']) : pick([`${c.cupName} ${c.round}. Kupaya ne kadar önem veriyorsunuz?`, `Ligin yoğunluğunda ${c.cupName} maçı. Rotasyon yapacak mısınız?`]),
    a: c.final ? [{ t: 'Bu kupayı taraftarlarımız için kaldırmak istiyoruz.', [T]: 'Tutkulu', e: { fans: 5, team: 3 } }, { t: 'Finaller oynanmaz, kazanılır. Hazırız.', [T]: 'Kararlı', e: { team: 3, board: 2 } }, { t: 'Baskıyı hissetmeyin dedim. Keyfini çıkaracağız.', [T]: 'Rahat', e: { team: 2 } }]
      : [{ t: 'Kupa bizim için bir hedef. En güçlü kadroyla çıkacağız.', [T]: 'İddialı', e: { fans: 3, board: 2 } }, { t: 'Rotasyon yapacağım; bazı oyuncular dinlenecek.', [T]: 'Planlı', e: { fans: -2, board: -1, harmony: 1 } }, { t: 'Her maç kazanmak için oynanır.', [T]: 'Klasik', e: { team: 1 } }] }) },
  stadium: { w: c => !c.home && c.stadium.seats >= 40000 ? 25 : 0, make: c => ({ q: `${c.stadium.stad || 'Rakip stat'} dolu olacak, ${Math.round(c.stadium.seats / 1000)} bin kişi karşınızda. Gençlerinizin bu atmosferde etkilenmesinden korkuyor musunuz?`,
    a: [{ t: 'Böyle atmosferler bizi daha da motive eder.', [T]: 'Cesur', e: { team: 3 } }, { t: 'İlk 15 dakika çok önemli. Sessiz bir başlangıç yapacağız.', [T]: 'Taktiksel', e: { team: 1, board: 1 } }] }) },
  table: { w: c => c.isLeague && c.played.p >= 3 ? 18 : 0, make: c => ({ q: `Ligde ${c.myPos}. sıradasınız. Sezon başında koyduğunuz hedefe göre neredesiniz?`,
    a: [{ t: 'Hedefin gerisindeyiz, daha fazlasını yapmalıyız.', [T]: 'Öz eleştiri', e: { board: 2, team: -1 } }, { t: 'Plana uygun ilerliyoruz.', [T]: 'Sakin', e: { board: 1 } }, { t: 'Hedefimiz şampiyonluk, bunu saklamıyoruz.', [T]: 'İddialı', e: { fans: 3, board: c.myPos <= 3 ? 2 : -3, risk: 1 } }] }) },
  general: { w: () => 12, make: c => ({ q: pick([`${c.opp.name} maçında kadroda sürpriz var mı?`, `${c.opp.name} son haftalarda nasıl bir takım? Analizlerinizde ne gördünüz?`, 'Antrenmanlarda en çok neye çalıştınız?']),
    a: [{ t: 'Kadroyu maç saatinde göreceksiniz.', [T]: 'Kısa', e: {} }, { t: 'Rakibin geçiş oyununu iyi analiz ettik. Bizim için önemli olan topa sahip olmak.', [T]: 'Analitik', e: { team: 1, board: 1 } }, { t: 'Oyuncularım hazır. Tek düşüncemiz kazanmak.', [T]: 'Motive', e: { team: 2 } }] }) }
};

// ---------------- maç sonu ----------------
function postCtx(fx, sum) {
  const c = context(fx); Object.assign(c, sum); c.diff = sum.my - sum.op; c.res = c.diff > 0 ? 'G' : c.diff < 0 ? 'M' : 'B';
  return c;
}
const POST = {
  result: { w: () => 100, make: c => { const big = Math.abs(c.diff) >= 3;
    if (c.res === 'G') return { q: big ? pick([`${c.my}-${c.op}'lik farklı bir galibiyet. Beklediğiniz bir skor muydu?`, `${c.opp.name} karşısında gol yağmuru. Takımınızın oyunundan en çok neyi beğendiniz?`]) : pick(['Zor bir maçtı, kazanmayı bildiniz. Maçı nasıl değerlendiriyorsunuz?', 'Üç puan geldi. Oyundan memnun musunuz?']),
      a: [{ t: 'Oyuncularımla gurur duyuyorum. Planı harfiyen uyguladılar.', [T]: 'Gururlu', e: { team: 4 } }, { t: 'Kazandık ama oyunda düzeltmemiz gereken çok şey var.', [T]: 'Mükemmeliyetçi', e: { board: 2, team: 1 } }, { t: 'Taraftarımıza armağan olsun.', [T]: 'Taraftar dostu', e: { fans: 4 } }] };
    if (c.res === 'B') return { q: pick(['Bir puanla ayrıldınız. Kazanılmış iki puan mı, kaybedilmiş iki puan mı?', 'Beraberliği nasıl yorumluyorsunuz?']),
      a: [{ t: 'Bu sahadan bir puan çıkarmak kötü değil.', [T]: 'Gerçekçi', e: { team: 1, fans: c.home ? -2 : 1 } }, { t: 'Kazanmamız gereken bir maçtı. Memnun değilim.', [T]: 'Hırslı', e: { board: 2, team: -1 } }, { t: 'Pozisyonları değerlendirsek farklı olurdu.', [T]: 'Analitik', e: {} }] };
    return { q: big ? pick([`${c.op}-${c.my}'lik ağır bir yenilgi. Taraftarlarınızdan özür dileyecek misiniz?`, 'Bu skoru nasıl açıklarsınız? Takım sahada yok gibiydi.']) : pick(['Yenilginin nedeni sizce neydi?', `${c.opp.name} karşısında puan kaybı. Ne eksikti?`]),
      a: [{ t: 'Sorumluluk tamamen bende. Özür dilerim.', [T]: 'Sorumluluk alan', e: { fans: 3, team: 2, board: -1 } }, { t: 'Bazı oyuncular bugün sahada değildi. Gereken konuşmayı yapacağım.', [T]: 'Eleştirel', e: { team: -4, harmony: -3, fans: 2 } }, { t: 'Oyun olarak kötü değildik, sonuç yansıtmıyor.', [T]: 'İnkâr', e: { fans: -3, board: -1 } }, { t: 'Hakem kararları maçı etkiledi.', [T]: 'Suçlayıcı', e: { fans: 3, board: -3 } }] }; } },
  derby: { w: c => c.derby ? 90 : 0, make: c => ({ q: c.res === 'G' ? `${c.opp.name} derbisini kazandınız. Bu galibiyeti kime armağan ediyorsunuz?` : c.res === 'M' ? `${c.opp.name} derbisini kaybettiniz. Taraftarın tepkisi sert. Ne söyleyeceksiniz?` : `${c.derby} beraberlikle bitti. Kazanan yok mu?`,
    a: c.res === 'G' ? [{ t: 'Bu galibiyet bu formayı seven herkesin.', [T]: 'Tutkulu', e: { fans: 6 } }, { t: 'Derbi bitti, önümüzdeki maça bakıyoruz.', [T]: 'Profesyonel', e: { board: 2 } }, { t: `${c.opp.name} bugün bizim seviyemizde değildi.`, [T]: 'Kışkırtıcı', e: { fans: 5, board: -2, risk: 1 } }]
      : c.res === 'M' ? [{ t: 'Taraftarımızın acısını paylaşıyoruz. Rövanşta hesabını soracağız.', [T]: 'Söz veren', e: { fans: 4, team: 2 } }, { t: 'Rakip daha iyiydi, kabul etmek lazım.', [T]: 'Dürüst', e: { fans: -3, board: 1 } }, { t: 'Bu yenilginin faturası birilerine kesilecek.', [T]: 'Sert', e: { team: -4, harmony: -3, fans: 2 } }]
      : [{ t: 'Derbide puan almak her zaman değerlidir.', [T]: 'Gerçekçi', e: { team: 1 } }, { t: 'Kazanmak için geldik, iki puan kaybettik.', [T]: 'Hırslı', e: { fans: 2, board: 1 } }] }) },
  late: { w: c => c.late ? 70 : 0, make: c => ({ q: c.late.side === 'my' ? `${c.late.min}. dakikada gelen golle güldünüz. O an ne hissettiniz?` : `${c.late.min}. dakikada yediğiniz golle puan kaybettiniz. Konsantrasyon sorunu mu?`,
    a: c.late.side === 'my' ? [{ t: 'Bu takım asla pes etmiyor. Karakter galibiyeti.', [T]: 'Gururlu', e: { team: 4 } }, { t: 'Bu golü hak ettik, son ana kadar bastık.', [T]: 'Analitik', e: { team: 2, fans: 2 } }]
      : [{ t: 'Son dakikalarda oyunu yönetemedik. Bunu çalışacağız.', [T]: 'Öz eleştiri', e: { board: 2 } }, { t: 'Futbol bazen acımasız. Oyuncularımı suçlamıyorum.', [T]: 'Koruyucu', e: { team: 3 } }, { t: 'Bireysel bir hata maçı bize kaybettirdi.', [T]: 'Eleştirel', e: { team: -3, harmony: -2 } }] }) },
  red: { w: c => c.red ? 60 : 0, make: c => { const p = Game.P(c.red.pid); return { q: `${c.red.name || 'Oyuncunuz'} kırmızı kart gördü. Kart doğru muydu, takımı zor durumda bıraktı mı?`,
    a: [{ t: 'Kart doğruydu, bunu kendisiyle konuşacağım.', [T]: 'Disiplinli', e: p ? { pl: [p.id, -5], board: 2 } : { board: 2 } }, { t: 'Hakem çok sert karar verdi, sarı yeterdi.', [T]: 'Koruyucu', e: p ? { pl: [p.id, 4], board: -2, fans: 2 } : { fans: 2 } }, { t: 'On kişiyle verdiğimiz mücadele takdire değer.', [T]: 'Gururlu', e: { team: 3 } }] }; } },
  hero: { w: c => c.hero ? 55 : 0, make: c => { const p = Game.P(c.hero.pid); if (!p) return null; return { q: c.hero.goals >= 3 ? `${p.name} hat-trick yaptı. Ona bir mesajınız var mı?` : c.hero.goals === 2 ? `${p.name} iki golle yıldızlaştı. Bu performansı bekliyor muydunuz?` : `${p.name} maçın adamıydı. Onu nasıl değerlendiriyorsunuz?`,
    a: [{ t: 'Bunu hak ediyor, antrenmanlarda da aynı şekilde çalışıyor.', [T]: 'Övgü', e: { pl: [p.id, 7] } }, { t: 'İyi oynadı ama takım olarak kazandık.', [T]: 'Takımcı', e: { team: 2, pl: [p.id, p.ps && p.ps.amb >= 14 ? -2 : 1] } }, { t: 'Ondan her hafta bunu bekliyorum.', [T]: 'Talepkar', e: { pl: [p.id, p.ps && p.ps.prof >= 14 ? 3 : -3] } }] }; } },
  comeback: { w: c => c.comeback ? 65 : 0, make: c => ({ q: 'Geriye düştüğünüz maçı çevirdiniz. Devre arasında soyunma odasında ne konuştunuz?',
    a: [{ t: 'Sadece kendilerine inanmalarını istedim.', [T]: 'Motive', e: { team: 4 } }, { t: 'Taktik değişiklik maçı çevirdi; oyuncular çok iyi uyguladı.', [T]: 'Taktiksel', e: { team: 2, board: 2 } }, { t: 'O konuşma bizim aramızda kalsın.', [T]: 'Gizemli', e: { harmony: 2 } }] }) },
  cleanSheet: { w: c => c.op === 0 && c.res === 'G' ? 30 : 0, make: c => ({ q: 'Kalenizi gole kapattınız. Savunmanın bu maçtaki performansı hakkında ne söylersiniz?',
    a: [{ t: 'Savunma önde başlar. Forvetlerimiz de çok çalıştı.', [T]: 'Takımcı', e: { team: 3 } }, { t: 'Kalecimiz bugün takımı taşıdı.', [T]: 'Övgü', e: { team: 1 } }] }) },
  injury: { w: c => c.injP ? 40 : 0, make: c => { const p = Game.P(c.injP); if (!p) return null; return { q: `${p.name} sakatlanarak oyundan çıktı. İlk bilgiler ne yönde?`,
    a: [{ t: 'Sağlık ekibimiz yarın detaylı bilgi verecek. Ciddi olmamasını umuyoruz.', [T]: 'Temkinli', e: {} }, { t: 'Yoğun fikstür oyuncuları yıpratıyor. Federasyon bunu görmeli.', [T]: 'Eleştirel', e: { fans: 2, board: -1 } }] }; } },
  table: { w: c => c.isLeague && c.played.p >= 5 && (c.myPos <= 2 || (c.down && c.myPos >= c.down.from)) ? 35 : 0, make: c => ({ q: c.myPos === 1 ? 'Bu sonuçla zirvedesiniz. Liderliği bırakmamak için ne gerekiyor?' : c.myPos <= 2 ? 'Zirve yarışında kritik bir hafta geride kaldı. Şampiyonluk umudu büyüdü mü?' : 'Düşme hattından çıkmak için kalan maçlara nasıl bakıyorsunuz?',
    a: [{ t: 'Her maç final gibi. Kafamızı kaldırmayacağız.', [T]: 'Odaklı', e: { team: 2, board: 1 } }, { t: 'Puan tablosuna bakmıyorum.', [T]: 'Kısa', e: {} }, { t: 'Bu takım her şeyi başarabilir.', [T]: 'İnançlı', e: { fans: 3, team: 2, risk: 1 } }] }) },
  boo: { w: c => c.home && c.res === 'M' && c.fans < 45 ? 55 : 0, make: c => ({ q: 'Maç sonunda tribünler takımı ıslıkladı, sizin adınıza tezahürat yapıldı. Bu tepkiyi nasıl okuyorsunuz?',
    a: [{ t: 'Taraftar ne isterse onu hak ediyoruz. Kendimizi affettireceğiz.', [T]: 'Anlayışlı', e: { fans: 4 } }, { t: 'Zor günlerde takımın yanında olmalarını isterdim.', [T]: 'Sitemkâr', e: { fans: -4, team: 2 } }] }) }
};

// ---------------- seçim ----------------
function build(lib, c, ctxKey, count) {
  const S = Game.S; S.press = S.press || {}; const hist = S.press.hist || [];
  const recent = new Set(hist.slice(-3).flatMap(h => h.topics));
  const cand = [];
  for (const k in lib) { let w = lib[k].w(c); if (!w) continue; if (recent.has(ctxKey + ':' + k) && w < 85) w *= 0.25; cand.push([k, w * (0.75 + Math.random() * 0.5)]); }
  cand.sort((a, b) => b[1] - a[1]);
  const out = [], used = [];
  for (const [k] of cand) { if (out.length >= count) break; const q = lib[k].make(c); if (!q) continue; Object.assign(q, reporter()); q.topic = k; q.a = shuffle(q.a.slice()); out.push(q); used.push(ctxKey + ':' + k); }
  hist.push({ d: S.date, topics: used }); S.press.hist = hist.slice(-8);
  return out;
}
Game.makePress = function (ctx, fx, sum) {
  if (ctx === 'post') { const c = postCtx(fx, sum || { my: 0, op: 0 }); const qs = build(POST, c, 'post', c.derby ? 3 : 2 + (Math.random() < 0.5 ? 1 : 0)); return { ctx, fx: { h: fx.h, a: fx.a, d: fx.d }, qs, i: 0, mood: c.res }; }
  const c = context(fx); const qs = build(PRE, c, 'pre', c.derby || c.final ? 4 : 3);
  return { ctx, fx: { h: fx.h, a: fx.a, d: fx.d }, qs, i: 0, derby: c.derby, mood: c.derby ? 'derby' : c.conf < 35 ? 'pressure' : c.stk.k === 'G' && c.stk.n >= 3 ? 'high' : 'n' };
};
// maç sonu özetinden bağlam
Game.pressSummary = function (fx, m, side) {
  const my = m.teams[side].st.goals, op = m.teams[1 - side].st.goals;
  const goals = m.events.filter(e => e.type === 'goal');
  const s = { my, op };
  const lastG = goals[goals.length - 1];
  if (lastG && lastG.min >= 85) { const d = my - op; if ((lastG.side === side && d >= 0 && d <= 1) || (lastG.side !== side && d <= 0 && d >= -1)) s.late = { side: lastG.side === side ? 'my' : 'op', min: lastG.min }; }
  let a = 0, b = 0, trailed = false; for (const g of goals) { if (g.side === side) a++; else b++; if (b > a) trailed = true; } s.comeback = trailed && my > op;
  const red = m.events.find(e => e.type === 'card' && (e.card === 'red' || e.card === 'red2') && e.side === side); if (red) s.red = { pid: red.pid, name: red.name };
  const sc = {}; for (const g of goals) if (g.side === side) sc[g.pid] = (sc[g.pid] || 0) + 1;
  const top = Object.entries(sc).sort((x, y) => y[1] - x[1])[0]; if (top && top[1] >= 2) s.hero = { pid: +top[0], goals: top[1] };
  const inj = m.events.find(e => e.type === 'injury' && e.side === side); if (inj) s.injP = inj.pid;
  return s;
};
})(typeof window !== 'undefined' ? window : globalThis);
