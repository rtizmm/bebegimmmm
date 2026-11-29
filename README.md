# bebegimmmm ♡

Emir ve Nazlı için 2. ay sayfası ve animasyon koleksiyonu. GitHub Pages üzerinde çalışan, derleme veya paket kurulumu gerektirmeyen statik site.

## Dosyalar

- `index.html`: 2. ay ana sayfası, hikâye bölümü, galeri ve mektup.
- `home.css`: ana sayfanın masaüstü ve telefon tasarımı.
- `home.js`: dört parçacık şekli, renkler, galeri filtreleri ve küçük notlar.
- `yazilardan-kalp.html`: önceki ana sayfadaki 25 dilde kalp.
- `zambak.html` & `ascii-lilies.js`: 2. ay sürprizi — ASCII karakterlerinden büyüyüp açan pembe zambak buketi.
- Diğer HTML dosyaları: mevcut sürprizlerin bağımsız sayfaları.
- `navigation.css`: animasyon sayfalarının ortak menü stili.

## Düzenlemek

Ana sayfa metinleri doğrudan `index.html` içinde; dönüşümlü notlar `home.js` dosyasının başındaki `notes` dizisinde. Kesin başlangıç tarihi verilmediği için tarih veya gün sayacı uydurulmadı; 2. ay bir anı olarak sabit tutuluyor.

Yeni bir animasyon eklerken galerideki `scene-card` bağlantısını ve animasyon sayfalarındaki ortak menü bağlantılarını güncelle. Tüm bağlantılar GitHub Pages alt diziniyle uyumlu göreli adreslerdir.

Animasyonlar tek bir çizim döngüsünü paylaşır; ekran dışında, sekme gizliyken veya mektup açıkken dururlar. Hareket azaltma tercihi varsayılan olarak sabit çizim gösterir. Mobilde parçacık sayısı ve piksel yoğunluğu sınırlıdır. Galeri önizlemeleri hareketsiz SVG'dir; tam animasyonlar yalnızca kendi sayfasında çalışır.

Yerel önizleme: proje klasöründe `python3 -m http.server 8000` çalıştırıp `http://localhost:8000` adresini aç.
