# İftar Vakti

Chrome Yeni Sekme eklentisi. Ramazan'da iftar ve sahura, dışında bir sonraki vakte geri sayar. İki kaynak: **Süleymaniye** (paket veri, 81 il × 6 yıl Ramazan ayları) ve **Diyanet yöntemi** (AlAdhan API, önbellekli).

## Chrome'a yükleme

1. `chrome://extensions` aç.
2. Sağ üst **Geliştirici modu**'nu aç.
3. **Paketlenmemiş öğe yükle** → `C:\dev\Ramadan-Extension` klasörünü seç.
4. Yeni sekme aç.

Kod değişikliğinden sonra `chrome://extensions` sayfasındaki yenile simgesine bas, sonra yeni sekme aç.

## Chrome'da elle test listesi

- Yeni sekme açılınca büyük geri sayım ve altında 7–8 vakit tablosu görünür.
- Sağ üstten **Takvim** = Süleymaniye seç → ilk sefer açıklama modalı çıkar, "Anladım" ile kapanır.
- Süleymaniye + Adana + bugün Ramazan ayı dışıysa durum satırında "Ramazan dışı · Diyanet yöntemi" yazar; sayaç yine de çalışır.
- Süleymaniye + Adana + 2027-02 arası → sayaç paket veriyle çalışır, ağ isteği yok (DevTools → Network sekmesinde boş).
- Diyanet seçiliyken ilk açılış `api.aladhan.com`'a bir istek yapar; ikinci açılışta önbellek kullanılır.
- **Ayarlar** butonu → şehri değiştir, kapat, sayaç yeni şehirle yeniden kurulur.
- Ayarlar → Önbelleği Temizle → yeni sekme → Diyanet seçiliyken yeniden fetch yapılır.

## Veri boru hattı (yalnız bakım)

Yeni yıl geldiğinde veya veriyi tazelemek gerektiğinde:

```bash
cd tools
python bulk_scrape.py --output-dir raw
node convert-suleymaniye.js --input raw --out ..\data\suleymaniye
```

`tools/` klasörü eklenti paketine dahil edilmez; yalnız geliştirici içindir.

## Testler

`tests/*.test.html` headless Edge ile koşulur. 27/27 PASS. Değiştireceğin modüle göre eş test dosyasını güncelle, yeşil kalsın.

## İzinler

| İzin | Neden |
|---|---|
| `storage` | Tercihler + Diyanet önbelleği + manuel veriler |
| `https://api.aladhan.com/*` | Diyanet yöntemi aylık veri |

Süleymaniye verisi paket içinde; internet veya ek izin gerektirmez.

## Gizlilik

Tercihler, önbellek ve manuel girdiler yalnızca `chrome.storage.local` içinde tutulur. Kişisel veri dış sunucuya gönderilmez.
