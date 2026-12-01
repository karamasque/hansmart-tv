# HanSmart TV — Değişiklik Günlüğü (Changelog)

Tüm sürümler, yapılan geliştirmeler, hata düzeltmeleri ve sistem mimarisi değişiklikleri kronolojik olarak aşağıda belgelenmiştir.

---

## [1.6.6] — 2026-12-01

### 🚀 Öne Çıkanlar & Yenilikler
- **Filmlerde (VOD) Ani Siyah Ekran ve Kopma Kurtarma Motoru:**
  - **Erken Bitiş (`ended`) Koruması:** IPTV sunucusu film ortasında TCP bağlantısını kapattığında Tizen video motorunun bunu "film bitti" sanıp siyah ekranda durdurması engellendi; filmin son 45 saniyesinden önce gerçekleşen kopmalarda oynatıcı otomatik olarak kaldığı saniyeden yeniden bağlanır.
  - **VOD Hata ve Donma Kurtarması (`triggerVodReconnect`):** Film/dizi oynarken ağ hatası veya 14 saniyeyi aşan donma oluştuğunda oynatıcı arka planda 6 denemeye kadar kaldığı saniyeye (`currentTime`) dönerek yayını sürdürür.
  - **MKV / 4K Donanım MIME Desteği:** `.mkv` filmler için `video/mp4` ve `video/x-matroska` kaynak etiketleri yeniden devreye alınarak `application/octet-stream` dönen sunucularda Tizen donanım çözücüsünün düşmesi önlendi.
  - **Tam Ekran Hata ve Yüklenme Göstergesi:** Tam ekran film izlerken tamponlama sırasında dönen yüklenme çarkı eklendi; kurtarılamayan sunucu hatalarında siyah ekranda sessiz kalmak yerine doğrudan tam ekranda "Yeniden Dene / Geri Dön" uyarı penceresi gösterilmesi sağlandı.
  - **Tizen Ekran Koruyucu / Güç Kilidi Yenilemesi:** 2 dakikalık kalp atışında `SCREEN_NORMAL` ve `CPU_AWAKE` kilitlerinin her seferinde tazelenmesi sağlandı.

---

## [1.6.1] — 2026-11-30

### 🚀 Öne Çıkanlar & Yenilikler
- **Stalker Canlı TV Yayın Oynatımı Kesin Çözümü (Samsung Tizen AVPlayer İzolasyonu):**
  - **Canlı Yayın Donanım Hattı (`application/vnd.apple.mpegurl`):** Canlı TV kanallarında (`item.kind === 'live'`, `/ch/`, `.ts`, `/live/`) Chromium HTML5 motorunu kilitleyen ve `video.play()` reddine (`NotSupportedError`) sebep olan doğrudan `video.src` ataması ve uyumsuz `video/mp2t` tipi kaldırıldı. Akışlar doğrudan Samsung TV'nin tescilli donanım video işleyicisine (`application/vnd.apple.mpegurl` & `application/x-mpegurl`) devredildi.
  - **VOD & Canlı Akış Ayrımı:** Filmler ve diziler yerel donanım kod çözücüsü (`video.src`) ile sorunsuz çalışmaya devam ederken, canlı yayınlar özel streaming hattı üzerinden kesintisiz başlatılır hale getirildi.
  - **Stalker Link Doğallığı & Token İzolasyonu:** `create_link` tarafından üretilen geçici oynatma bağlantılarına API yetki token'ının sorgu parametresi olarak eklenmesi (sunucunun 401/403/404 ile akışı reddetmesine yol açtığı için) kaldırıldı; portalın sunduğu orijinal link korundu.
  - **Loopback & Port Eşitlemesi:** Döngüsel sunucu adreslerindeki (`localhost`, `127.0.0.1`) dahili proxy portları portalın gerçek açık portuyla eşleştirildi.
  - **Sessiz Yeniden Başlatma Koruması:** Canlı yayında donanım başlatma gecikmelerinden kaynaklanabilecek ilk `play()` istisnaları ekranda kırmızı uyarı çıkarmadan önce arka planda milisaniyeler içinde otomatik kurtarılacak şekilde yapılandırıldı.

---

## [1.6.0] — 2026-11-30

### 🚀 Öne Çıkanlar & Yenilikler
- **Stalker Canlı Yayın Oynatımı & Donanım Kod Çözücüsü Onarımı:**
  - **MPEG-TS Donanım Eşlemesi (`video/mp2t`):** Stalker portallarının döndürdüğü uzantısız akışlar (`/ch/1234_`, `/live/...`) ve ham MPEG-TS yayınları için Samsung Tizen AVPlayer donanım kod çözücüsünü tetikleyen çoklu `<source type="video/mp2t">` ve `<source type="application/vnd.apple.mpegurl">` etiketleri yerleştirildi. Böylece Chromium'un yerel demux edemediği yayınların `"Bu yayın oynatılamadı. Akış formatı, ağ veya sunucu bağlantısını kontrol edin."` hatasına düşmesi engellendi.
  - **Localhost / Loopback URL Çevirisi:** Stalker portallarının MAG kutuları için dahili olarak ürettiği `http://localhost:8080/...` veya `http://127.0.0.1:...` yayın adresleri akıllıca yakalanıp portalın gerçek sunucu adresine ve portuna yönlendirildi.
  - **Kimlik & Token Sorgu Entegrasyonu:** HTML5 video etiketinin HTTP başlıkları gönderememesi nedeniyle, portal sunucusundan beslenen akış bağlantılarına `token` ve `mac` parametreleri otomatik eklenerek kimlik denetimi aşımı sağlandı.
  - **Zümrüt Yeşili Neon Açılış Rozeti Güncellemesi:** TV açılış ekranı ve sürüm rozeti `v1.6.0` olarak güncellendi.

---

## [1.5.9] — 2026-11-30

### 🚀 Öne Çıkanlar & Yenilikler
- **Stalker Portalları ve MAC Adresiyle Doğrudan TV Girişi Tamamen Onarıldı:**
  - **Zarf Koruma Fixi:** Stalker API'sinin döndürdüğü `{ js: ... }` zarfının soyulması engellendi; portal keşfi, el sıkışma (handshake), kategori alma (`unwrap`), sayfalama ve oynatma linki (`create_link`) uçtan uca çalışır hale getirildi.
  - **MAC & Cihaz Parametreleri Entegrasyonu:** Tarayıcı güvenliği gereği `Cookie` başlığı engellendiğinden, Stalker/Ministra standartlarına uygun olarak `mac`, `sn`, `token` ve MAG kimlikleri doğrudan URL sorgu parametreleri (`?mac=00:1A:79:...`) olarak eklendi.
  - **CORS Credentials Kilitlenmesi Giderildi:** `withCredentials = false` yapılarak Stalker portallarının CORS hatası vermeden doğrudan Smart TV'den yanıt vermesi sağlandı.
  - **Düz Metin Yetki Hataları:** Portalın token olmadan döndüğü `"Authorization failed"` veya `"access denied"` yanıtları yakalanıp zarflanarak portal doğrulamasının (`auth-required`) tetiklenmesi sağlandı.
  - **Giriş Kapısı Stalker Doğrulaması (`verifyStalker`):** Giriş kapısında (`email-gate.tsx`) kullanıcı Stalker portalı ve MAC adresini girdiğinde anlık bağlantı testi yapılması sağlandı; geçersiz veya engelli durumlarda ekranda anında net Türkçe uyarı gösterilir.

---

## [1.5.8] — 2026-11-30

### 🚀 Öne Çıkanlar & Yenilikler
- **Zümrüt Yeşili Neon Açılış Rozeti (Splash Screen):**
  - TV ilk açılış ekranındaki (`#initial-splash`) sürüm rozeti parlak zümrüt yeşili neon efektle (`#10b981`, `text-shadow: 0 0 16px rgba(16, 185, 129, 0.85)`, `font-weight: 800`) yenilendi.
  - Sürüm numarası açılışta `TV EDITION • v1.5.8` olarak net ve çarpıcı bir görünüm kazandı.
- **Sıfırıncı Milisaniye Sürüm Gösterimi (Instant-Boot Sync):**
  - Bulut güncellemesi tıklandığı anda yeni sürüm bilgisi anında hem `hansmart_cloud_approved_version` hem de `hansmart_boot_version` yerel anahtarlarına işlenir.
  - Tizen tarayıcısı yeniden başladığında henüz JavaScript kodları inip çalışmadan önce, ham HTML içerisindeki hafif script sayesinde açılış ekranı milisaniye gecikmesiz doğru sürümü ekrana yansıtır.
- **Akıllı Paket Ön-Yükleme (Pre-fetch & Cache Primer):**
  - "Şimdi Güncelle" butonuna basıldığında yeni `index.html` ve remote `.js` paketi arka planda `fetch()` ile önceden indirilip bellek önbelleğine alınır; TV yeniden yüklendiğinde (`window.location.reload()`) bekleme süresi ortadan kalkar.

### 🐛 Düzeltmeler & İyileştirmeler
- **Kumanda Odak Koruma (Remote Focus Fix):**
  - "Ayarlar > Hakkında" sekmesinde "⚡ Güncellemeleri Denetle" butonuna tıklandığında butonun `disabled` yapılması sebebiyle TV kumanda odağının sol kategori menüsüne fırlaması sorunu giderildi.
  - Buton DOM üzerinde erişilebilir tutuldu, işlem durumu JavaScript kontrolüyle yürütülerek kumanda odağının buton üzerinde kalması (`requestAnimationFrame`) sağlandı.
- **DOM Yükleme Güvenliği (Mount Safety):**
  - `<head>` içerisinden dinamik olarak yüklenen JavaScript demetlerinin `<body>` ve `#app` elementi henüz ayrıştırılmadan çalışarak `Missing TV application root element #app` hatası vermesi engellendi; `mount()` fonksiyonu ile `DOMContentLoaded` güvenliği sağlandı.

---

## [1.5.7] — 2026-11-30

### 🚀 Öne Çıkanlar & Yenilikler
- **791 Adet Yeni Canlı IPTV Hattı Entegrasyonu:**
  - Güncel Türk ve dünya forumlarından taranıp ayıklanan 791 adet aktif Stalker portalı ve Xtream IPTV hesabı sisteme dahil edildi.
- **XHR Hızlı Sunucu Doğrulama:**
  - Portalların yanıt sürelerini ölçen ve yanıt vermeyen kaynakları kullanıcıyı bekletmeden filtreleyen hızlı XHR doğrulama mekanizması eklendi.
- **Açılışta Güncelleme Bildirimi (Startup Update Banner):**
  - Televizyon her açıldığında arka planda GitHub Pages sürüm dosyasını denetleyen ve yeni sürüm olduğunda ekranın altında şık bir bildirim kartı açan mekanizma entegre edildi.

---

## [1.5.6] — 2026-11-30

### 🚀 Öne Çıkanlar & Yenilikler
- **Açılış Ekranı Sürüm Göstergesi:**
  - TV açılış ekranına (`#initial-splash`) dinamik `<span id="splash-ver">` etiketi eklendi.
- **Tizen Canlı Bulut Dağıtım Altyapısı (Hosted OTA Update):**
  - Samsung TV'ye USB veya SDB ile tekrar tekrar `.wgt` yükleme zorunluluğu ortadan kaldırıldı; GitHub Pages (`https://karamasque.github.io/hansmart-tv/`) üzerinden anlık over-the-air güncelleme altyapısı devreye alındı.

---

## [1.5.5] — 2026-11-29

### 🚀 Öne Çıkanlar & Yenilikler
- **Ayarlar Üzerinden Manuel Güncelleme Denetimi:**
  - "Ayarlar > Hakkında" sekmesine "⚡ Güncellemeleri Denetle" ve "🔄 Şimdi Güncelle" aksiyonları eklendi.
- **Önbellek Aşma (Cache-Busting):**
  - Sürüm denetimlerinde ISP ve CDN önbelleklerine takılmamak için zaman damgalı sorgulama (`?t=timestamp`) mimarisi kuruldu.

---

## [1.5.0 - 1.5.4] — 2026-11-28 / 2026-11-29

### 🚀 Öne Çıkanlar & Yenilikler
- **Tizen Smart TV Web Engine Optimizasyonu:**
  - Tizen 5.5 / 6.5 / 7.0 (Chromium tabanlı) motorlar için ECMAScript uyumluluk katmanı sağlandı.
- **Ağ ve Güvenlik İzinleri:**
  - `config.xml` dosyasında `http://tizen.org/privilege/internet` ve tam erişim izinleri yapılandırıldı.

---

## [1.4.0 - 1.4.4] — 2026-11-18 / 2026-11-24

### 🚀 Öne Çıkanlar & Yenilikler
- **Uydu Alıcısı Zapping Bilgi Barı (Satellite OSD Banner):**
  - Canlı TV'de her kanal değişiminde uydu alıcılarındaki gibi çalışan OSD banner geliştirildi:
    - Ulusal sıralamadaki 1-bazlı kanal numarası (örn: `01`, `02`, `14`) parlayan neon turkuaz rozette gösterilir.
    - Orijinal kanal logosu ve yayın çözünürlüğü (`FHD 1080p`), ses (`Stereo`), kategori rozetleri yer alır.
    - Kanal açılırken ekranda kayan neon lazer animasyonu ve `[Döner Çark] Kanal Açılıyor…` durumu gösterilir.
    - Varsa mevcut program adı, ilerleme çubuğu (`%xx`) ve bir sonraki program bilgisi sunulur.
- **Akıllı Kumanda Geri (Back) Tuşu Gezinme Hiyerarşisi:**
  - Kumanda geri tuşuna basıldığında doğrudan uygulamadan çıkılması engellendi:
    `Oynatıcı Tam Ekran -> Detay Sayfası -> İçeriğin Kategorisi -> Tüm Kategoriler -> Ana Sayfa -> "Uygulamadan çıkılsın mı?" onay penceresi` zinciri kuruldu.
- **Oynatıcı Kontrol Çubuğu Mantığı:**
  - Yayın izlerken kontroller açıkken kumanda Geri tuşuna basıldığında sadece kontrol çubuğu kapanır, yayından çıkılmaz.
  - Sadece **OK (Enter)** tuşu kontrolleri açar; kontroller kapalıyken Yukarı/Aşağı tuşları doğrudan kanal değiştirir (zapping).

---

## [1.3.0] — 2026-11-18

### 🚀 Öne Çıkanlar & Yenilikler
- **HanTV Mobil APK Tersine Mühendislik & QR Kod ile Eşleşme:**
  - HanTV Android APK'sı incelenerek Firebase Firestore `tv_pairings` koleksiyonu protokolü çözümlendi.
  - Ekranda büyük harfli `HAN-XXXX` kodu ve lazer tarama çizgili yüksek kontrastlı QR kod üretilerek telefon kamerasından anında şifresiz giriş sağlandı.
- **Çift Sekmeli Giriş Kapısı:**
  - 1. Sekme: `🔑 Kumanda ile Giriş` (`ornek@hantv.com` placeholder'ı ile TV klavyesine odaklı).
  - 2. Sekme: `📱 QR Kod ile Hızlı Giriş`.
- **"Üyelik Bulut Eşleştirme" Menüsü:**
  - HanTV Cloud hesap yönetimi ve çoklu cihaz senkronizasyonu Ayarlar menüsü altına entegre edildi.

---

## [1.2.0] — 2026-11-16 / 2026-11-17

### 🚀 Öne Çıkanlar & Yenilikler
- **Oynatma Listeleri Kart Tasarımı:**
  - Oynatma listesi ekranı modern TV kartları tasarımına dönüştürüldü; `XTREAM`, `M3U`, `STALKER` etiketleri ve `● AKTİF İZLENİYOR` rozeti eklendi.
- **Ulusal Kanal Sıralama Algoritması (`sortNationalChannels`):**
  - Yayın akışı (EPG) ve Canlı TV listelerinde TRT 1, ATV, Kanal D, Show TV, Star, NOW, TV8 gibi ulusal kanalların en üstte yer alması sağlandı.
- **Oynatıcı Sol Üst İkonu:**
  - Siyah buton yerine kanalın gerçek logosu ve film afişi yerleştirildi; kumandayla gelindiğinde geri dönüş oku (`arrow_back`) belirir.

---

## [1.1.0] — 2026-11-10 / 2026-11-15

### 🚀 Öne Çıkanlar & Yenilikler
- **4K UHD (HEVC) & Çoklu MIME Akış Desteği:**
  - Samsung AVPlayer donanımının 4K filmlerde ve canlı yayınlarda kilitlenmesi engellendi; TS akışına yönlendirme ve çoklu MIME tanımları (`application/vnd.apple.mpegurl`, `video/mp2t`, `video/mp4`) yapıldı.
- **%100 Türkçe Arayüz:**
  - Tüm hata mesajları, uyarılar ve menüler eksiksiz Türkçeleştirildi.
- **Performans Optimizasyonu:**
  - TV donanımını yoran CSS filtreleri sadeleştirildi, kasma ve takılmalar giderildi.

---

## [1.0.0] — 2026-11-09

### 🚀 İlk Sürüm (Initial Release)
- **HanSmart TV Temel Mimari:**
  - Samsung Smart TV (Tizen OS 5.5+) üzerinde çalışan IPTV/VOD oynatıcı altyapısı.
  - Canlı TV, Filmler, Diziler, Yayın Akışı (EPG), Geçmiş ve Arama modülleri.
  - Windows Akıllı Kurulum Sihirbazı (`HanSmart_Kurulum_Sihirbazi.bat`).
