İftar Vakti

Chrome'un Yeni Sekme sayfasını namaz vakitleri ve iftar/sahur geri sayımıyla değiştiren hafif bir Manifest V3 eklentisi. Ramazan'da iftara ve sahura, yılın geri kalanında bir sonraki namaz vaktine sayar. Diyanet yöntemi için önbellekli canlı veri, Süleymaniye takvimi için eklentiyle gelen yıllık veri seti ve manuel giriş kullanır. Harici kütüphane yoktur; vanilla JavaScript ve ES modules ile yazılmıştır.

İçindekiler

• Özellikler (#özellikler)
• Kurulum (#kurulum)
• Kullanım (#kullanım)
• Veri kaynakları (#veri-kaynakları)
• Önbellek davranışı (#önbellek-davranışı)
• Süleymaniye veri seti biçimi (#süleymaniye-veri-seti-biçimi)
• Süleymaniye veri setini güncelleme (#süleymaniye-veri-setini-güncelleme)
• Manuel giriş ve içe aktarma (#manuel-giriş-ve-içe-aktarma)
• Saat dilimi ve gün geçişi (#saat-dilimi-ve-gün-geçişi)
• Mimari (#mimari)
• Depolama anahtarları (#depolama-anahtarları)
• İzinler (#izinler)
• Gizlilik (#gizlilik)
• Test (#test)
• v1.0.0'dan geçiş (#v100dan-geçiş)
• Yol haritası (#yol-haritası)
• Katkı (#katkı)
• Lisans (#lisans)

Özellikler

• Yeni Sekme sayfasında büyük geri sayım
  • Ramazan'da: iftara kalan / sahura kalan
  • Süleymaniye seçiliyse ve Seher verisi varsa: sehere kalan, ardından imsaka kalan
  • Ramazan dışında: bir sonraki namaz vaktine kalan
• Günün namaz vakitleri tablosu; aktif vakit vurgulanır ve gün içinde otomatik güncellenir
• Vakit açıklamaları fareyle ve klavyeyle (odaklanınca) görüntülenebilir
• Takvim seçimi: Diyanet yöntemi veya Süleymaniye
• Türkiye'nin 81 ili için aranabilir şehir seçimi
• Seçimler chrome.storage.local ile hatırlanır
• Kaynak durum satırı: canlı veri, önbellek yaşı, çevrimdışı, paket, manuel
• Ayarlar paneli: veri kaynağı, şehir, manuel Süleymaniye girişi, JSON/CSV içe ve dışa aktarma, önbelleği yenileme ve temizleme, gizlilik açıklaması
• İnternet yokken önbellekten anında açılış
• Tüm hesaplamalar Europe/Istanbul saat dilimine sabit; yurt dışındaki kullanıcıda da Türkiye saati gösterilir
• Sayfa açıkken gece yarısı geçişi ve uyku modundan dönüş doğru işlenir
• Koyu lacivert tema (#0d1b2a)

Kurulum

Geliştirici modunda

1. Depoyu indir veya klonla.
2. Chrome'da chrome://extensions adresini aç.
3. Sağ üstten Geliştirici modu'nu aç.
4. Paketlenmemiş öğe yükle'ye tıkla ve Ramadan-Extension klasörünü seç.
5. Yeni bir sekme aç.

Chrome, Yeni Sekme sayfasının bir eklenti tarafından değiştirildiğini bildirirse Değişiklikleri koru seçilmelidir.

Kod değişikliğinden sonra chrome://extensions sayfasında eklentinin yenile simgesine bas ve yeni bir sekme aç.

Gereksinimler

• Chrome 116 veya üstü (needs verification: kullanılan en yeni API'ye göre en düşük sürüm teyit edilmeli)
• Derleme adımı yoktur; dosyalar doğrudan yüklenir.

Kullanım

1. İlk açılışta varsayılan şehir Adana, varsayılan takvim Diyanet yöntemidir.
2. Sağ üstteki şehir alanına yazarak şehri seç.
3. Takvim seçicisinden Diyanet yöntemi veya Süleymaniye'yi seç.
4. Süleymaniye ilk kez seçildiğinde veri kaynağıyla ilgili bir defalık açıklama çıkar; Anladım ile kapatılır ve bir daha gösterilmez.
5. Ayarlar düğmesinden manuel giriş, içe/dışa aktarma ve önbellek işlemlerine ulaşılır.

Kaynak durum satırı örnekleri

Etiket	Anlamı
Diyanet yöntemi · Canlı veri	Veri bu açılışta indirildi
Diyanet yöntemi · 8 saat önce güncellendi	Önbellekten gösteriliyor, 24 saatten yeni
Diyanet yöntemi · Çevrimdışı önbellek	API'ye ulaşılamadı, son geçerli önbellek kullanılıyor
Süleymaniye · Paket veri · 2027	Eklentiyle gelen veri seti
Süleymaniye · Manuel değer	Kullanıcının girdiği değer
Süleymaniye · Manuel değer (paket üzerine)	Paket veride de olan gün manuel değerle ezildi
Süleymaniye · Veri eksik	Bu şehir ve gün için hiçbir kaynakta veri yok

Veri kaynakları

Takvim	Kaynak	Bağlantı	Çevrimdışı
Diyanet yöntemi	AlAdhan API, method=13	Canlı, aylık indirme, 24 saatlik yenileme	Önbellek varsa çalışır
Süleymaniye	Eklentiyle gelen yıllık JSON veri seti	Canlı API yok	Her zaman çalışır
Süleymaniye (yedek)	Manuel giriş veya içe aktarılan dosya	Yok	Her zaman çalışır

Diyanet yöntemi

AlAdhan resmî bir Diyanet servisi değildir. method=13, Diyanet'in hesaplama yöntemini uygular; resmî Diyanet takviminden şehir ve tarihe göre birkaç dakika sapma olabilir. Bu nedenle arayüzde kaynak "Diyanet" değil "Diyanet yöntemi" olarak gösterilir.

İstek biçimi:

https://api.aladhan.com/v1/calendarByCity/{year}/{month}?city={city}&country=Turkey&method=13

Needs verification: Uç nokta yolu ve parametreleri AlAdhan'ın güncel belgeleriyle teyit edilmeli. method=13 sonuçları Adana, Tokat, İstanbul, Ankara ve Erzurum için resmî Diyanet vakitleriyle 30 günlük örnek üzerinde karşılaştırılmalı ve sonuç bu bölüme eklenmeli.

Süleymaniye

Süleymaniye takvimi için belgelenmiş, kalıcı bir canlı API bulunmuyor. Veri seti, kamuya açık takvim sayfalarından harici bir araçla derlenir, tools/convert-suleymaniye.js ile eklenti şemasına dönüştürülür ve data/suleymaniye/ altında eklentiyle birlikte dağıtılır. Yılda bir güncellenir.

Kullanıcıya gösterilen açıklama:

Süleymaniye vakitleri eklentiye paket hâlinde gömülü veri setinden gelir. Resmî canlı bir Süleymaniye API'si bulunmadığı için veri seti ayrıca hazırlanır ve yıl sonlarında güncellenir. Paket dışında kalan şehir veya tarihler için vakitleri manuel girebilir ya da bir dosyadan içe aktarabilirsiniz. Girdiğiniz bilgiler yalnızca bu cihazda saklanır.

Needs verification: Kaynak sitenin kullanım koşulları ve verinin yeniden dağıtım izni, veri seti yayımlanmadan önce kontrol edilmeli.

Aynı şehir ve gün için veri şu sırayla çözülür:

1. Manuel kayıt
2. Paketlenmiş veri
3. Veri eksik: sayaç durur, manuel giriş yönlendirmesi gösterilir

Eksik veri durumunda sunulan eylemler: Bugünün vakitlerini gir, Aylık takvim gir, JSON içe aktar, CSV içe aktar, Diyanet yöntemine geç.

Önbellek davranışı

Diyanet yöntemi

Ayar	Değer
Önbellek birimi	Şehir başına bir ay
Yenileme süresi	24 saat
Saklama süresi	400 gün
API zaman aşımı	8 saniye
Otomatik tekrar	En fazla 1 kez
Sonraki ayın ön indirmesi	Ayın son 7 gününde

Yeni Sekme açılışı ağ isteğini beklemez: önce önbellek çizilir, veri 24 saatten eskiyse arka planda yenilenir.

Durum	Davranış
API çalışıyor, önbellek yok	API verisi gösterilir ve saklanır
API çalışıyor, eski önbellek var	Önbellek hemen gösterilir, arka planda yenilenir
API çalışmıyor, önbellek var	Önbellek gösterilir, "Çevrimdışı önbellek" etiketi eklenir
API çalışmıyor, önbellek yok	Hata, Tekrar dene ve manuel giriş seçenekleri
API geçersiz veri döndürüyor	Veri saklanmaz, son geçerli önbellek korunur
Bugünün kaydı eksik	Sonraki güne atlanmaz, veri eksik hatası gösterilir

Süleymaniye

Paket dosyaları eklentinin içinden fetch(chrome.runtime.getURL(...)) ile okunur. Yalnızca seçili şehrin o yılki dosyası yüklenir ve doğrulanmış hâli chrome.storage.local içinde önbelleğe alınır. Ağ isteği yapılmaz.

Süleymaniye veri seti biçimi

Klasör düzeni

data/suleymaniye/
  index.json
  2027/
    adana.json
    tokat.json
    istanbul.json

index.json

{
  "schemaVersion": 1,
  "source": "suleymaniye-packaged",
  "generatedAt": "2027-01-15T12:00:00Z",
  "sourceUrl": "https://kaynak-sitesi.example/takvim",
  "notes": "Harici scrape ile üretilmiştir. Resmî API değildir.",
  "cities": [
    { "slug": "adana", "name": "Adana", "years": [2027], "missingDays": [] },
    { "slug": "tokat", "name": "Tokat", "years": [2027], "missingDays": [] }
  ]
}

Şehir dosyası (2027/adana.json)

{
  "schemaVersion": 1,
  "source": "suleymaniye-packaged",
  "city": "Adana",
  "citySlug": "adana",
  "year": 2027,
  "timezone": "Europe/Istanbul",
  "generatedAt": "2027-01-15T12:00:00Z",
  "sourceUrl": "https://kaynak-sitesi.example/adana/2027",
  "days": {
    "2027-01-01": {
      "Seher": "06:12",
      "Imsak": "06:57",
      "Gunes": "07:38",
      "Ogle": "12:35",
      "Ikindi": "15:05",
      "Aksam": "17:22",
      "Yatsi": "18:03",
      "YatsiSonu": "18:48"
    }
  }
}

Yukarıdaki saatler yalnızca biçim örneğidir, gerçek vakit değildir.

Alanlar

Anahtar	Zorunlu	Açıklama
Seher	Hayır	Sahura kalkış vakti; varsa Süleymaniye sayacı buna sayar
Imsak	Evet	Orucun başlangıcı
Gunes	Evet	Güneşin doğuşu
Ogle	Evet	Öğle
Ikindi	Evet	İkindi
Aksam	Evet	Akşam / iftar
Yatsi	Evet	Yatsı
YatsiSonu	Hayır	Süleymaniye takvimindeki yatsı sonu

Kurallar

• Saatler HH:mm, 24 saat biçiminde ve Türkiye yerel saatiyle yazılır.
• Tarih anahtarları YYYY-MM-DD biçimindedir ve geçerli bir takvim günüdür.
• Vakitler kronolojik sıradadır: Seher ≤ Imsak ≤ Gunes ≤ Ogle ≤ Ikindi ≤ Aksam ≤ Yatsi ≤ YatsiSonu.
• Her yıl dosyası o yılın 365 veya 366 gününü içerir; eksik günler index.json içinde missingDays alanında listelenir.
• Slug'lar küçük harf ve ASCII'dir: ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u. Örnek: Şanlıurfa → sanliurfa.
• Dosyalar UTF-8 kodlamalı ve \n satır sonludur.
• Her şehir dosyası tek başına yüklenebilir.

Beklenen boyut (tahmin): şehir başına yıllık 30–50 KB; 81 il için tek yıl 2,5–4 MB.

Doğrulama davranışı

Eklenti kurallara uymayan günleri atar, dosyanın geri kalanını kullanır ve atılan gün sayısını ayarlar panelinde gösterir. Dosyanın tamamı yalnızca JSON bozuksa veya schemaVersion desteklenmiyorsa reddedilir.

Süleymaniye veri setini güncelleme

Bu işlem eklenti geliştiricisi içindir; son kullanıcı yapmaz.

1. Yeni yılın ham takvim verisini harici scrape aracıyla topla.
2. Ham çıktıyı tools/convert-suleymaniye.js ile dönüştür:

node tools/convert-suleymaniye.js --input ./raw/2028 --year 2028 --out ./data/suleymaniye

3. Dönüştürücünün raporladığı eksik ve hatalı günleri kontrol et.
4. index.json içindeki years, generatedAt ve missingDays alanlarının güncellendiğini doğrula.
5. Eklentiyi yeniden yükle ve en az üç şehirde birkaç günü kaynak takvimle elle karşılaştır.
6. manifest.json içindeki version değerini artır ve yayımla.

Needs verification: Komut satırı parametreleri dönüştürücü yazıldığında son hâline göre güncellenmeli. tools/ klasörü eklenti paketine dahil edilmemeli.

Manuel giriş ve içe aktarma

Paket veride olmayan veya kullanıcının farklı değer kullanmak istediği günler için ayarlar panelinden veri girilir. Manuel değer her zaman paket verinin önüne geçer.

Günlük form

Alan	Zorunlu	Biçim
Tarih	Evet	YYYY-MM-DD
Şehir	Evet	Listeden seçim
Seher	Hayır	HH:mm
İmsak	Evet	HH:mm
Güneş	Evet	HH:mm
Öğle	Evet	HH:mm
İkindi	Evet	HH:mm
Akşam	Evet	HH:mm
Yatsı	Evet	HH:mm
Yatsı sonu	Hayır	HH:mm

Aylık tablo

Seçilen ay için tüm günler tablo hâlinde düzenlenir; paket veri varsa ön doldurulur, değiştirilen hücreler manuel değer olarak kaydedilir.

CSV

Başlık satırı zorunludur, sütun sırası sabittir:

date,city,seher,imsak,gunes,ogle,ikindi,aksam,yatsi,yatsiSonu
2027-02-08,Adana,06:03,06:48,07:29,12:54,15:54,18:18,18:59,19:44

• UTF-8 dosya kabul edilir.
• Hatalı satırlar satır numarasıyla gösterilir ve kaydedilmez.
• Geçerli satırlar ön izlemeden ve kullanıcı onayından sonra kaydedilir.
• Aynı şehir ve tarih için var olan kayıtlar varsa üzerine yazma özeti gösterilir.

JSON

Şehir dosyasıyla aynı şema kullanılır; yalnızca source alanı suleymaniye-manual olur. Dışa aktarılan dosya tekrar içe aktarılabilir.

Saat dilimi ve gün geçişi

• Tüm vakit hesapları Europe/Istanbul saat diliminde yapılır; tarayıcının yerel saat dilimi kullanılmaz.
• Sayaç her döngüde güncel zamanı yeniden alır; başlangıç anındaki tarih nesnesine bağlı kalmaz.
• Gece yarısı geçildiğinde bugünün ve yarının verisi yeniden yüklenir.
• Aktif vakit, vakit değişiminde tabloda yeniden işaretlenir.
• Sekme görünmezken sayaç duraklar, görünür olunca zaman yeniden hesaplanır (visibilitychange). Bu, uyku modundan dönüşte kaymayı önler.
• Ramazan günleri Hicri takvime göre belirlenir.

Needs verification: Ramazan başlangıç ve bitişinin hangi kaynaktan alındığı (API'nin Hicri tarih alanı veya yerel tablo) uygulamaya göre bu bölümde netleştirilmeli; Diyanet'in ilan ettiği tarihle bir gün fark olabilir.

Mimari

Dosya yapısı

Ramadan-Extension/
  manifest.json
  index.html
  styles.css
  README.md
  src/
    main.js
    state.js
    date-time.js
    countdown.js
    prayer-renderer.js
    storage.js
    validation.js
    cities.js
    providers/
      diyanet-provider.js
      suleymaniye-provider.js
    settings/
      settings-controller.js
      manual-entry-controller.js
      import-controller.js
  data/
    legacy-2026.json
    suleymaniye/
      index.json
      2027/
  tools/
    convert-suleymaniye.js
  tests/
    date-time.test.html
    validation.test.html
    cache.test.html

Sorumluluklar

Dosya	Sorumluluk
src/main.js	Başlatma, olay bağlama, üst düzey akış
src/state.js	Seçili şehir, takvim ve yüklü veri; diğer modüller vakitlere yalnızca buradan erişir
src/date-time.js	Europe/Istanbul saat dilimi, tarih anahtarları, gece yarısı algılama
src/countdown.js	Sonraki hedef vakti bulma ve sayaç döngüsü
src/prayer-renderer.js	Vakit tablosu, aktif vakit, kaynak durum satırı
src/storage.js	Tercihler, önbellek ve manuel veri için chrome.storage.local katmanı
src/validation.js	API, JSON, CSV ve saat doğrulaması
src/cities.js	81 il listesi ve slug dönüşümü
src/providers/diyanet-provider.js	API isteği, normalizasyon, önbellek ve yenileme
src/providers/suleymaniye-provider.js	Manuel → paket çözüm sırası ve paket dosyası yükleme
src/settings/settings-controller.js	Ayarlar paneli
src/settings/manual-entry-controller.js	Günlük form ve aylık tablo
src/settings/import-controller.js	JSON/CSV ön izleme, içe ve dışa aktarma
data/legacy-2026.json	v1.0.0 gömülü verisinin yedeği (Şubat–Mart 2026)
tools/convert-suleymaniye.js	Scrape çıktısını paket şemasına çevirir; eklentiye dahil edilmez

Sağlayıcı arayüzü

Her iki sağlayıcı aynı biçimde veri döndürür, böylece sayaç ve arayüz hangi takvimin seçili olduğunu bilmek zorunda kalmaz:

{
  "date": "2027-02-08",
  "city": "Adana",
  "timings": {
    "Seher": "06:03",
    "Imsak": "06:48",
    "Gunes": "07:29",
    "Ogle": "12:54",
    "Ikindi": "15:54",
    "Aksam": "18:18",
    "Yatsi": "18:59",
    "YatsiSonu": "19:44"
  },
  "status": {
    "source": "suleymaniye-packaged",
    "label": "Süleymaniye · Paket veri · 2027",
    "fetchedAt": null,
    "offline": false
  }
}

Diyanet yöntemi sağlayıcısı Seher ve YatsiSonu alanlarını döndürmez.

Depolama anahtarları

Tümü chrome.storage.local içindedir. chrome.storage.sync kullanılmaz; aylık takvim verisi senkronizasyon kotasını aşabilir.

Anahtar	İçerik
preferences	{ city, calendar, clockFormat, timezone }
notices:suleymaniyeIntroSeen	Süleymaniye açıklamasının görülüp görülmediği
prayer-cache:diyanet-method:TR:{city}:{YYYY-MM}	Diyanet yöntemi aylık önbelleği
packaged-cache:suleymaniye:{slug}:{YYYY}	Doğrulanmış paket yıl verisi
manual:suleymaniye:{slug}:{YYYY-MM}	Kullanıcının girdiği günler

Diyanet önbellek kaydı alanları: schemaVersion, provider, method, city, country, timezone, fetchedAt, expiresAt, days.

İzinler

{
  "permissions": ["storage"],
  "host_permissions": ["https://api.aladhan.com/*"]
}

İzin	Neden
storage	Tercihler, önbellek ve manuel veri
https://api.aladhan.com/*	Diyanet yöntemi vakitlerini indirmek

Paket Süleymaniye dosyaları eklentinin kendi içinden okunduğu için ek izin gerekmez. Konum, bildirim ve alarm izni istenmez. Kullanılmayan izin eklenmez.

Gizlilik

İftar Vakti, seçtiğiniz şehir bilgisini namaz vakitlerini almak için veri sağlayıcısına (AlAdhan) gönderir. Kesin konumunuz ve girdiğiniz manuel Süleymaniye vakitleri sunucuya gönderilmez. Manuel veriler ve önbellek yalnızca tarayıcınızda (chrome.storage.local) saklanır. Önbelleği ve manuel verileri istediğiniz zaman ayarlardan silebilirsiniz.

Süleymaniye takvimi seçiliyken hiçbir ağ isteği yapılmaz.

Eklenti analitik, reklam veya izleme kodu içermez.

Test

Otomatik testler

tests/ altındaki HTML dosyaları ek araç gerektirmez. Eklenti yüklüyken şu adresle açılır:

chrome-extension://{eklenti-id}/tests/date-time.test.html

Dosya	Kapsam
date-time.test.html	Saat dilimi, tarih anahtarı, gün/ay/yıl geçişi
validation.test.html	Saat biçimi, kronolojik sıra, CSV satır hataları, şema sürümü
cache.test.html	Önbellek süresi, bozuk API cevabı, çevrimdışı davranış

Elle kontrol listesi

Senaryo	Beklenen sonuç
İlk açılış, internet var	Aylık veri indirilir, sayaç açılır
İkinci açılış, internet yok	Önbellekten anında açılır, "Çevrimdışı önbellek" etiketi görünür
Önbellek 24 saatten eski	Önce önbellek gösterilir, arka planda yenilenir
API bozuk JSON döndürüyor	Son geçerli önbellek korunur
Süleymaniye, paket veri var	Sayaç paket veriyle çalışır, ağ isteği yapılmaz
Süleymaniye, manuel değer var	Manuel değer paket verinin önüne geçer
Süleymaniye, veri yok	Manuel giriş yönlendirmesi gösterilir
Hatalı CSV saati	Satır numarasıyla hata gösterilir
Geçerli CSV	Ön izleme ve onaydan sonra kaydedilir
Manuel kayıt dışa aktarılır	Tekrar içe alınabilen JSON üretilir
Sistem saat dilimi Berlin	Adana vakitleri Türkiye saatine göre hesaplanır
Sayfa 23:59:59'da açık	00:00'da tarih ve vakitler yenilenir
İmsak / akşamdan 1 sn önce ve sonra	Hedef doğru değişir
Yatsıdan sonra	Ertesi günün ilk vaktine sayılır
Ay ve yıl geçişi	Sonraki ayın / yılın verisi kullanılır
Uyku modundan dönüş	Sayaç doğru zamanı gösterir
Ramazan dışı bir gün	Bir sonraki namaz vaktine sayılır
Şehir değiştirilir	Yeni şehrin önbelleği veya paket dosyası yüklenir

Saat dilimi testi için: Chrome DevTools → More tools → Sensors → Location → Timezone ID alanı.

v1.0.0'dan geçiş

• v1.0.0 seçimleri localStorage içinde tutuyordu. v2.0.0 ilk açılışta bu değerleri bir kez chrome.storage.local içindeki preferences anahtarına taşır ve eski anahtarları siler.
• script.js içindeki gömülü Şubat–Mart 2026 verisi data/legacy-2026.json dosyasına taşındı ve yalnızca yedek olarak okunur.
• saatler ham veri dosyası eklentiden çıkarıldı; içeriği legacy-2026.json içinde yer alır.
• Kaynak adı "Diyanet" yerine "Diyanet yöntemi" olarak gösterilir.

Yol haritası

Sürüm	Kapsam	Ek izin
v2.0.0 (bu sürüm)	Veri katmanı, Diyanet yöntemi önbelleği, Süleymaniye paket veri + manuel giriş, 81 il, Ramazan dışı kullanım, saat dilimi düzeltmesi	storage, api.aladhan.com
v2.1.0	İftar ve sahur öncesi bildirimler (service-worker.js, chrome.alarms), uykudan dönüşte geçmiş alarmı tekrar çalmama	alarms, notifications
v2.2.0	Süleymaniye veri seti için uzak güncelleme (statik JSON, aynı şema)	Güncelleme sunucusu için host_permissions
v2.3.0	Tema, 12/24 saat, yazı boyutu, dil	Yok
v2.4.0	Günün ayeti/duası, dini gün ve geceler, imsakiye görünümü	Yok
v3.0.0	Oruç ve namaz takibi, kaza sayacı, hedefler	Yok

Katkı

1. Yeni özellikler veri sağlayıcısına bağımlı olmamalı; vakitlere yalnızca state.js üzerinden erişilmeli.
2. Harici kütüphane eklenmemeli; vanilla JavaScript ve ES modules kullanılmalı.
3. Yeni Sekme açılışında ağ isteği beklenmemeli; önce önbellek gösterilmeli.
4. Yeni izin gerekiyorsa gerekçesi İzinler (#izinler) bölümüne eklenmeli.
5. Kullanıcıdan gelen veya ağdan alınan metin DOM'a innerHTML ile değil textContent ile yazılmalı.
6. Süleymaniye veri güncellemeleri tools/convert-suleymaniye.js ile üretilmeli, elle düzenlenmemeli.
7. Yeni kod satırlarına yorum satırı eklenmemeli.

Lisans

Henüz belirlenmedi. Yayımlamadan önce bir lisans seçilmeli (örn. MIT) ve LICENSE dosyası eklenmeli. Süleymaniye veri setinin lisansı kaynak sitenin koşullarına bağlıdır ve kod lisansından ayrı belirtilmelidir.
