# Kitaplık: ajan talimatları

## Proje sahibinin kesin kuralları

Bu kurallar yalnızca proje sahibinin açık talimatıyla değişir. Hiçbir ajan bunları tasarım, erişilebilirlik ya da "iyileştirme" gerekçesiyle kendi kararıyla değiştiremez. Değişiklik gerektiğini düşünüyorsan önce sor.

1. **Sayfa boyutları:** 24, 48, 96, 192 ve 384 (`src/library.js`, `PAGE_SIZES`). Varsayılan 24'tür. 25, 50, 75 ve 100 gibi 24'ün katı olmayan sayılar kullanılmaz.
2. **Katalog ızgarası (`.books-grid`):** Telefonda 2 (dik de yatay da), tablette 3, masaüstünde ve daha geniş ekranlarda 4 sütun gösterilir; 5 ve üzeri yoktur.
   - Eşikler em cinsindendir ve tarayıcının varsayılan yazı boyutunu izler. 16 px'lik varsayılanla 576 px (36em) altında 2, 576–895 px arasında 3, 896 px (56em) ve üstünde 4 sütun görünür. Varsayılan yazı büyütülürse eşikler de büyür; 20 px'de 4 sütun 1120 px'de başlar.
   - Yatay tutulan telefon da 2 sütun gösterir (proje sahibinin 5 Ekim 2026 kararı). Telefon, kısa kenarıyla tanınır: yatay görünümde yükseklik 31em (496 px) ve altında, genişlik 1040 px'in altında (uzun katlanır telefonlar yatayda yaklaşık 1005 px). Tabletler ve dizüstüler bundan uzundur; kısa bir masaüstü penceresi 1040 px'ten geniş olduğunda dışarıda kalır.
   - Sütun sayısını `src/styles.css` içindeki `--books-columns` belirler. İzin verilen değerler `src/library.js` içindeki `GRID_COLUMNS` listesindedir.
   - Sütun sayısını tarayıcıya bırakan düzenler kullanılmaz: `auto-fill`, `auto-fit`, `grid` ve `grid-template` kısaltmaları, çok sütunlu metin düzeni (`columns`).
3. **Dolu son satır:** Her sayfa boyutu her sütun sayısına tam bölünür; dolu bir sayfanın son satırında boşluk kalmaz. Sonuçların son sayfası daha az kitap içerebilir.
4. **Esas adresler (proje sahibinin 21 Ekim 2026 kararı):** Esas depo `titanlar-com/kitaps`, eşitleme deposu `titanlar-com/kitaps-state`, canlı site https://titanlar-com.github.io/kitaps/ adresidir. Depolar kişisel hesaptan bu kuruluşa taşındı; eski adreslere geri dönüş ya da yedek seçenek bırakılmaz.
   - Site ve kaynak adresleri `src/site.js` (`SITE_URL`, `SOURCE_URL`), eşitleme deposu `src/state/types.ts` (`GITHUB_STATE_OWNER`, `GITHUB_STATE_REPOSITORY`) içindedir.
   - Adresi elle tekrarlayan yerler: `index.html`, `public/robots.txt`, `scripts/merge-data.py` (kaynak bağlantıları), `data/*.json` dosyalarının `source` alanları, `scripts/upgrade-covers.py` ve `scripts/fetch-international-covers.py` (User-Agent). `src/catalog.json` ve `public/sitemap.xml` üretilir (`npm run data`, `npm run seo`).
   - Yazma anahtarının sahibi (Resource owner) `titanlar-com` olmalıdır; kişisel hesaba bağlı anahtarlar kuruluş deposuna yazamaz.

5. **Metin ve köşeler (proje sahibinin 8 Kasım 2026 kararı):** Okunabilir hiçbir metin 14 CSS px'in altına inmez. Hiçbir köşe 5 px'ten yuvarlak değildir: daire ve hap biçimi de yoktur, Mantine bileşenleri dahil. Köşe belirteçleri `--radius-xs` (2 px), `--radius-sm` (3 px), `--radius` (4 px) ve `--radius-lg` (5 px) olarak `src/styles.css` başındadır. Mantine'in köşe ölçeği ve yuvarlak varsayılanlı bileşenleri bu belirteçleri kullanır (`src/ui/react/app/theme.js`).
6. **Okuma ve satın alma (proje sahibinin 8 Kasım 2026 kararı):** Okunanlar ile satın alınanlar ayrı listedir, ama satın alınmamış bir kitap okunamaz. Bu yüzden bir kitaba okuma işareti (Okunuyor, Okundu, Ara verdim, Bıraktım) konunca kitap Kitaplığım'a da eklenir ve Alınacak işareti kalkar. İşaretlerden biri sonradan kaldırılırsa öteki değişmez. Katalogda okuma işaretine göre süzünce satın alınan kitaplar da listede kalır.
7. **Bekleme durumları (proje sahibinin 8 Kasım 2026 kararı):** Yükleniyor durumu, okuyucunun siteden çıkmadan beklemesini sağlar. Okuyucunun beklediği her yerde hareketli gösterge ve ne beklendiğini söyleyen bir yazı bulunur. İlk açılışta bu iş `index.html` içinde yapılır, çünkü o anda henüz betik çalışmamıştır. Mantine'in `Loader` bileşeni kendi hareketiyle kullanılır ve bunun için ayrı kod yazılmaz.
8. **Renk düzeni (proje sahibinin 8 Kasım 2026 kararı):** Varsayılan görünüm koyu cevizdir ve önce koyu tema düşünülür. Okuyucu sağ üstteki renk panelinden Ceviz, Meşe ve Akasya düzenlerinden birini, koyu ya da açık olarak seçer. Koyu temada zemin en koyu katmandır ve ağaç dokusunu taşır. Doku görsel dosyası değil, ek yeri olmayan bir CSS desenidir. Üstteki her katman biraz daha açık siyah veya koyu gridir. Her düzenin adı net söylenebilen bir vurgu rengi ve okuma işaretleri için birkaç farklı rengi vardır. Turuncu, bordo ve kahverengi arasında kararsız kalan kiremit tonları kullanılmaz.
9. **Arama ve liste sırası (proje sahibinin 12 Aralık 2026 kararı):** Arama yalnız hangi kitapların listede kalacağını seçer. Listenin sırasını seçili sıralama belirler. Varsayılan sıra okuma önceliğidir.
   - Arama sonuçları uygunluğa göre dizilmez. "Uygunluk" adında bir sıralama seçeneği eklenmez.
   - Kitap sayfasında görünen her bilgi aranabilir. Örneğin kitap adı, yazar, çevirmen, yayınevi, ISBN, konu ve küme adı aranabilir.
   - Arama `src/core/catalog/search.js` içindedir ve MiniSearch kullanır. Yazılan her kelime kitapta bulunmalıdır. Kelime, adlarda kelimenin başından eşleşir.
   - Arama üç adımda genişler. Bir adımda sonuç çıkarsa arama o adımda durur.
     1. İlk adımda kitabın adları aranır. Bunlar kitap adı, kişi adları, yayınevi, ISBN, konu ve küme adıdır.
     2. İkinci adımda adlar yeniden aranır. Bu adımda uzun kelimedeki yazım hatası bağışlanır.
     3. Üçüncü adımda açıklamalar da aranır. Bunlar notlar, okuma amacı, liste başlıkları, ödüller, yıllar ve sayfa sayısıdır. Açıklamada yalnız tam kelime eşleşir.

Bu kuralları koruyan testler:

- `tests/routes.test.js`: sayfa boyutları, varsayılan ve eski bağlantılar
- `tests/catalog-grid.test.js`: stil dosyasının sütun sayısını yalnız `--books-columns` ile verdiği
- `tests/e2e/catalog-grid.spec.js`: 320–2560 px arasında 15 genişlikte gerçek sütun sayısı, dolu son satır ve yatay telefonda 2 sütun (Chromium, WebKit ve iPhone görünümü)
- `tests/e2e/site.spec.js`: ilk sayfadaki 24 kitap ve beş sayfa boyutu seçeneği
- `tests/reading.test.js` ve `tests/e2e/reading-marks.spec.js`: okuma işaretinin kitabı satın alınanlara da eklediği, işaretlerin sonradan birbirinden bağımsız kaldırıldığı
- `tests/first-load.test.js`, `tests/components/page-loading.test.jsx` ve `tests/e2e/loading.spec.js`: ilk açılışta ve sonradan yüklenen sayfalarda bekleme durumunun göründüğü
- `tests/palette.test.js`, `tests/woods.test.js` ve `tests/e2e/woods.spec.js`: altı renk düzeninin kontrastı, katman sırası, vurgu renginin kararsız tonda olmaması, varsayılanın koyu ceviz olması ve seçimin ilk boyamadan önce uygulanması
- `tests/palette.test.js`, `tests/theme.test.js` ve `tests/e2e/corners.spec.js`: köşe belirteçlerinin en çok 5 px olduğu, stil dosyalarında yalnız belirteç kullanıldığı ve sayfalarda, açılan panellerde hesaplanmış hiçbir köşenin 5 px'i geçmediği; temanın hiçbir yazı boyutunun 14 px'in altına inmediği
- `tests/seo.test.js`: canonical, sitemap, `robots.txt`, katalogdaki kaynak bağlantıları ve baskı kaynak notu bağlantısının `titanlar-com` altında olduğu
- `tests/github-state-repository.test.js`, `tests/components/sync.test.jsx` ve `tests/e2e/sync.spec.js`: eşitleme isteklerinin yalnız `titanlar-com/kitaps-state` deposuna gittiği ve anahtar formunun sahip alanını `titanlar-com` olarak doldurduğu
- `tests/core-catalog-search.test.js`: aramanın listeyi verilen sırada bıraktığı, kelime başından eşleştiği ve notlara yalnız başka sonuç yokken baktığı

Bu testleri kuralı gevşetmek için değiştirme.

## Kontroller

- `npm test`: node:test ve Vitest
- `npm run typecheck`
- `npm run build`: üretim çıktısını `dist/` klasörüne yazar. Önce `npm run seo` çalışır ve Git'te izlenen `public/sitemap.xml` dosyasını yeniden üretir; sayfa sayısı değişirse bu dosya da commit'e girer.
- `npm run test:e2e`: önce build gerekir. Paralel worktree'lerde başka bir port kullan, örneğin `E2E_PORT=4517 npm run test:e2e`.
- `scripts/visual-linux.sh`: ekranları kayıtlı görüntüleriyle karşılaştırır (`tests/visual/`). Karşılaştırma yalnız CI'daki Linux görüntüsünde geçerlidir, Mac'te kayıt alınmaz. Görünür bir değişiklik bilinçliyse `scripts/visual-linux.sh update` ile kaydı yenile ve değişen görüntüleri commit'e ekle. Yayın, bu karşılaştırma geçmeden çıkmaz.
- Firefox testleri yalnız açıkça istenince çalışır: `E2E_FIREFOX=1 npm run test:e2e`. Varsayılan çalıştırma ve CI Firefox'u kurmaz ve çalıştırmaz (kullanıcının 31 Ekim 2026 kararı, `/Users/w6x/AGENT.md`).
- Veri değiştiğinde `npm run data` çalıştır (bkz. README).
- `npm run check:state`: eşitleme deposunu (`titanlar-com/kitaps-state`) anahtarsız okur ve `state.json` ile `routes.json` dosyalarını uygulamanın kurallarıyla denetler. Yalnız okur. CI bunu yayını durdurmadan çalıştırır.

## Aynı depoda birden çok oturum

- Force push yapılmaz.
- Push'tan hemen önce sırasıyla:
  1. `git fetch` ile güncel durumu al.
  2. Değişiklikleri `origin/main` üzerine rebase et.
  3. Kontrolleri yeniden çalıştır.
  4. Yalnız fast-forward olarak push et.
- Push'tan sonra diğer oturumlara yeni `origin/main` SHA'sını bildir.
- Başka bir oturumun alanındaki çakışmayı o oturuma danışarak çöz.

## Kişisel durum deposu

Okuma durumları, sahiplik, favoriler ve okuma sırası herkese açık `titanlar-com/kitaps-state` deposundaki `state.json` dosyasında tutulur. Kitapçı rotaları aynı depodaki `routes.json` dosyasındadır. Depo silinmemeli, özel yapılmamalı ve arşivlenmemelidir, çünkü anahtarı olmayan cihazlar durumu buradan okur. Deponun sağlığını `npm run check:state` denetler. Tasarım ve yazma anahtarı kuralları `docs/ADR-001-reading-priority-and-state.md` içindedir. Anahtar, token veya başka bir sır depoya yazılmaz.

## Veri mimarisi (ADR 003)

Arayüze giden verinin mimarisi `docs/ADR-003-data-architecture.md` içindedir. Kısa kurallar:

- Arayüze giden veri `src/core` içinde durur. Çekirdek React, Mantine, JSX, CSS, Vite içe aktarmaları ve tarayıcı nesneleri kullanamaz. `tests/architecture.test.js` bunu denetler ve kapıyı gevşetmek yasaktır.
- Yeni türetilmiş veri bir bileşenin içine değil, `src/core` içine testli bir sorgu olarak girer. Bileşen veriyi görünüm modelinden alır ve yalnız gösterir.
- Bugünkü davranış `tests/fixtures/characterization` altındaki altın kayıtlarla sabitlidir. Bu kayıtlar yalnız bilinçli ve incelenmiş bir davranış değişikliğinde `node tests/characterization/record.mjs` ile yeniden yazılır. Başarısız bir testi geçirmek için asla yeniden yazılmaz.
- Kitap kimliği ve adresi değişmez (`tests/book-identity.test.js`). Yeni kitaplar kilide `node tests/characterization/record-identity.mjs` ile eklenir.
- Yerel depolama anahtarları yeniden adlandırılmaz. Yeni bir anahtar, onu getiren değişiklikte `tests/storage-keys.test.js` listesine eklenir.
- `state.json` şema 2, `routes.json` şema 1 ve `src/state/merge.ts` kuralları donmuştur.
- Okurun işaretlerini, okuma kayıtlarını ve okuma sırasını yalnız `src/core/personal/library.ts` değiştirir. Bileşenler komut çağırır, bu verileri kendi durumlarında tutmaz ve yerel depoya yazmaz.
- Eşitleme işlemlerinin sırası `src/core/sync/controller.js` içindedir. Burayı değiştirmeden önce test yazılır ve bağımsız inceleme yapılır.

## Arayüz

- **Tokenlar:** Renk, köşe yarıçapı, gölge, odak ve kapak işaretleri `src/styles.css` başındaki tokenlarla yönetilir. Boşlukların bir kısmı henüz sabit piksel değeridir; yeni değerleri token olarak ekle.
- **Kapaklar:** Her kapak 2:3 bir çerçevede durur ve çerçeve kapak yüklenince büyümez. 2:3'ten uzun bir kapak bütün gösterilir; iki yanında çerçevenin yüzeyi görünür. Kapak kırpılmaz ve daraltılmaz; bu, proje sahibinin 21 Ekim 2026 kararıdır. `tests/e2e/catalog-grid.spec.js` bunu Chromium, WebKit ve iPhone görünümünde doğrular.
- **Açılır listeler:** Mantine Select kullanılır; değeri uzun olabilen seçiciler (sıralama, önerilerin konusu) aynı Combobox üzerine kurulu `WrappingSelect` ile değeri alt satıra alır. Yerel `<select>` kullanılmaz.
- **Odak (proje sahibinin kalıcı kuralı):** Odaklanan öğenin çevresine halka, çerçeve veya gölge çizilmez. Klavye modunu yalnız Tab ve Shift+Tab açar; işaretçi ya da dokunma kapatır (`src/focusMode.js`). Klavye modunda `:focus-visible` öğenin altında, kenarına değmeyen düz bir çizgi görünür; metin içindeki bağlantı her satırının altında kalın bir alt çizgiyle işaretlenir. Tek istisna yüksek karşıtlık modudur: klavye modunda `2px solid CanvasText`.
- **Vurgu kenarı:** Köşesi yuvarlatılmış bir kutunun kenarına renkli çizgi konmaz. Düz bir kenar çizgisi gerekirse yalnız merkezi kenar sistemiyle (`[data-edge]`) çizilir; o kenarın iki köşesi radiussuz olur. Vurgu önce yüzey tonu, gölge ve tipografiyle kurulur.
- **Paneller:** Bölümler çerçeveyle değil, yüzey tonu (`--panel`) ve boşlukla ayrılır. Kenarlık yalnız form alanı, tablo ve seçili durum gibi işlevsel yerlerde kalır.
- **Düğmeler:** Dolgulu, tonlu ve varsayılan düğmelerin sınırı her yüzeye karşı en az 3:1 kontrasttadır (WCAG 1.4.11); `--control-border` ve `--accent-border` tokenları bunu taşır. Sınır yalnız Button ve ActionIcon'a verilir (`controlBorder`, `src/ui/react/app/theme.js`); rozet, uyarı ve simgeler çerçevesiz kalır.
- **Hareket:** Mimari kararı `docs/ADR-004-motion.md` içindedir. Bütün değerlerin tek kaynağı `src/motion.js` dosyasıdır ve Vite bunları ilk HTML yanıtına CSS değişkeni olarak yazar. `styles.css` içinde `--motion-` değeri tanımlanmaz. Bileşenler süre yazmaz, rol seçer: `control`, `move`, `disclosure`, `overlay`, `sheet`, `busy`. Mantine'in iç animasyonları `src/styles.css` içindeki tek bölümde, yalnız CSS ile uyarlanır. İlk açılış ekranı ile Mantine `Loader` aynı ritimde çalışır. Yeni animasyon kütüphanesi eklenmez. `tests/e2e/motion-audit.spec.js` gerçek sayfalarda çalışan her animasyonun eğrisini ve süresini okur. Geçişsiz iki durum vardır, ikisi de koşullu ve gerekçelidir: kitap ayrıntısı parmakla sürüklenirken panel parmağı izler (doğrudan kullanım, durum geçişi değil; bırakılınca yine geçişle döner; bu davranış önceden de vardı ve proje sahibinin onayına sunuldu), satın alma bildirimi ise odaklanan öğeyi ya da onun çizgisini örteceği anda beklemeden kalkar (AGENT.md'nin erişilebilirlik istisnası, WCAG 2.4.11). Basılan düğme yerinden oynamaz. Hareketi yalnız `prefers-reduced-motion: reduce` kapatabilir.
- **Yazı tipi:** Başlıklar dahil bütün arayüz Outfit'tir. Okunabilir metin en az 14 CSS px'tir.
- **Kapılar:** `tests/ui-gates.test.js` `src/` altındaki bütün stil dosyalarında kavisli kenarı, çevreleyen odağı ve token dışı hareketi, bileşenlerde token dışı hareketi reddeder; her yasak örneği gerçekten yakaladığını da sınar. `tests/e2e/ui-quality.spec.js` iki temada ve Chromium, WebKit ve iPhone görünümünde düğme sınırını, kenar sistemini, odak modunu, her Tab durağında ve sayfanın taşıdığı odakta göstergenin çerçevesiz, bütün, örtülmeden, ekranda ve 3:1 görünmesini, hareketi ve 14 px alt sınırını ölçer; axe WCAG 2.2 AA taraması ve yüksek karşıtlık denetimleri yalnız Chromium'da çalışır (Playwright yüksek karşıtlığı yalnız Chromium'da taklit eder). Bu kapıları gevşetme.
- **Alt menü:** Alt bilgi ekranın altına sabit bir çubuktur (`src/ui/react/components/FooterMenu.jsx`). Çubuğa basınca bütün bölümler, kısayollar ve araçlar ekranın yarısı yüksekliğindeki bir pencerede açılır. Sayfa, çubuğun yüksekliği kadar (`--dock-height`) boşluk bırakır, klavyeyle odaklanan öğe çubuğun altında kalmaz. Testler `tests/e2e/footer-menu.spec.js` içindedir.
- **Mimari:** Kararlar ve aşamalar `docs/ADR-002-architecture.md` içindedir. Sayfalar tek tabloda tanımlanır (`src/views.js`); yeni bir sayfa oraya eklenir. Uygulama kabuğunun parçaları `src/ui/react/app/` altındadır. Bir değişiklikten önce davranış testle sabitlenir, bir denetim koruduğu kodla taşınır ve gevşetilmez.
- **Kitap fuarları:** `?view=fairs` sayfası `data/book-fairs.json` dosyasından beslenir ve alt menüden açılır. Tarih, yalnız organizatörün resmî kaydı ya da fuarın kendi sitesi verdiyse "Resmî kaynakta var" olarak gösterilir. Yalnız üçüncü taraf listelerin verdiği tarih "Fuar listesinde var" olur. Biten fuarlar listeden kendiliğinden çıkar (`src/fairs.js`, `tests/fairs.test.js`).
- **Kitapçılar:** `?view=bookstores` sayfası yalnız `data/bookstores.json` dosyasından beslenir. Gezi planı sahibin sırasını izler, sonuncu gezi öneri olarak işaretlenir. Rota oluşturucu rotaları `kitaps-state/routes.json` dosyasına yazar (`docs/ADR-001-reading-priority-and-state.md`, Rota kaydı). Kapanan mağazalar sayfada kalır ve kendi bölümünde gösterilir. Telefonda dört sekme tek satırdadır. Satır bir simgeye ve etikete yetmediğinde simgeler gizlenir, etiketler bütün kalır. `tests/bookstores.test.js` veriyi, `tests/e2e/bookstores.spec.js` sekmeleri ve sayfayı denetler.
- **Bileşen haritası:** `docs/UI-REDESIGN.md` içindeki her Mantine bileşeni kullanılır. `tests/design-map.test.js` bunu korur. Hızlı arama (`CommandPalette`) ilk istendiğinde yüklenir.
- **Kabul:** 320 px'den başlar. Ayrıntılar `docs/UX-VALIDATION.md` içindedir.
- **Büyük yazı:** 320 px'te %200 yazı da kabul ölçütüdür. Yazıyla büyümemesi gereken iç boşluklar `--inset-compact` ve `--edge-compact`, başlık ile denetimlerinin satırı `--reflow-title-min` tokenını kullanır. em cinsinden kapsayıcı sorgularını test ederken büyük yazıyı sayfa açılmadan uygula: Chromium (153) açık bir sayfada kök yazı boyutu değişince bu sorguları her zaman yeniden hesaplamaz. Kullanıcı yazı boyutunu sayfa açıkken değiştirirse kitap ayrıntısı ve bildirim, sayfa yenilenene ya da pencere boyutu değişene kadar eski düzende kalabilir.
