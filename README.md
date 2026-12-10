# Scout Dosyası

Kişisel futbol scout defteri — maç notları, taktik formları, takip edilen takım/oyuncular.
Veriler API-Sports (API-Football) üzerinden gelir; notlar ve ayarlar Firebase (Firestore) ile cihazlar arası senkronlanır.

Notlarım sekmesinde üçüncü bir alt sekme olarak **🎓 Gelişimim** var: teknik
direktörlüğe giden lisans basamaklarını (Temel Eğitim → UEFA C → B → A → Pro)
durumlarıyla (Henüz başlamadım / Planlıyorum / Devam ediyor / Tamamladım) ve
isteğe bağlı bir notla takip ediyor, altında da serbest "Hedef & Taktik
Notlarım" tiklenebilir listesi var. Güncel başvuru şartları/ücretleri
tff.org'dan kontrol edilmeli, oradan bir bağlantı da sekmenin içinde var.

Yeni bir üst-seviye **📖 Sözlük** sekmesi eklendi: half space, gegenpress gibi
90+ taktik terimi kategorilere ayırıp (hücum, savunma, pres & geçiş, yapı &
diziliş, duran top, genel & analitik) arama kutusu ve kategori filtreleriyle
anlatıyor.

Maç içi oyuncu notu alırken artık uzun pozisyona-özel soru seti yok — sadece
mevki seçimi, 1-10 puan ve serbest not kalıyor (daha hızlı not almak için
basitleştirildi). Oyuncu scout formundaki (TECH/MENTAL/PHYSICAL) 42 maddelik
eski "FM tarzı" 1-20 sayısal puanlama da kaldırıldı; yerine 4 kademeli kelime
seviyesi (Zayıf / Orta / İyi / Çok İyi) geldi — eski sayısal kayıtlar açıldığında
otomatik olarak en yakın seviyeye çevriliyor.

Maç detay ekranı artık masaüstünde tam ekran açılıyor (eskiden dar bir panel
olarak sağda açılıp etrafı boş kalıyordu); henüz başlamamış maçlarda varsayılan
sekme her zaman **Kadrolar** (ilk 11) oluyor. Bir takımın kendi maç geçmişi
listesinde (ve diğer tüm maç listelerinde) artık her satırda küçük bir lig/kupa
rozeti var, böylece hangi turnuvada oynandığı ay başlıklarının altında karışmadan
görülebiliyor. Oyuncu detay kartının tasarımı yenilendi: gradyanlı başlık,
fotoğraf etrafında altın halka, renkli ikonlu istatistik kutuları ve kulüp
rozetli kariyer tablosu.

Keşfet sekmesindeki eski 3 ayrı arama kutusu ("Lig/Ülke Ara", "Takım Ara",
"Oyuncu Ara") tek bir arama kutusunda birleşti: yazılan isim lig, takım,
oyuncu ve **teknik direktör**'de aynı anda aranıp sonuçlar gruplar halinde
gösteriliyor. Teknik direktör arama sonucuna tıklayınca kariyer geçmişi ve
kupaları gösteren bir detay kartı açılıyor.

## Takip dosyası ve yeni tasarım (Aralık 2026)

Alt menü artık beş sekme: Maçlar, Takımlar, **Takip**, Ligler, Notlar. Sözlük sağ üstteki kitap
düğmesinde, oyuncu istatistikleri Takip sekmesinin ikinci alt sekmesinde.

**Takip dosyası**, izlediğin her oyuncu için ayrıntılı bir scout defteri:
durum (İzleniyor / Kısa liste / Öneriliyor / Elendi), maç maç gözlem (tarih, maç, süre, 1–10 puan, not),
puan gelişimi grafiği, şu anki seviye ve potansiyel, güçlü yönler ve gelişmesi gerekenler,
genel değerlendirme ve tarihli hatırlatma ("derbide tekrar izle"). API'de olmayan amatör ve altyapı
oyuncuları da elle eklenebilir; oyuncu sayfasındaki "Takip dosyası" düğmesi API oyuncusunu doğrudan ekler.
Veriler `dossiers` anahtarında tutulur ve hesapla giriş yapıldıysa cihazlar arası senkronlanır.

Görünüm Spor Defteri ile aynı aileye geçti: Outfit yazı tipi, sakin yüzeyler, hap biçimli gün şeridi
ve yüzen alt menü.

- Canlı adres: GitHub Pages (Settings → Pages → main / root)
- Telefona kurulum: adresi Safari'de aç → Paylaş → **Ana Ekrana Ekle**
- API anahtarı koda gömülü değildir; uygulamada Ayarlar'dan girilir (giriş yapınca buluttan gelir).
- `firestore.rules` içeriği Firebase Console → Firestore → Rules sekmesine yapıştırılmalıdır.
