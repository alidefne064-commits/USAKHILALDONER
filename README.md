# Uşak Hilal Döner

Uşak Hilal Döner için mobil uyumlu menü, müşteri siparişi ve yönetici ekranı.

## Teknik yapı

- Ön yüz: statik HTML/CSS/JavaScript; Render Static Site üzerinde yayınlanır.
- Sipariş ve ortak menü kayıtları: Supabase `store_data` tablosunda tutulur.
- Sunucu bildirimleri: Supabase Edge Function `hilal-push` üzerinden OneSignal Web Push ile gönderilir.
- Müşteri profili ve adres defterinin bazı alanları müşterinin tarayıcısındaki `localStorage` alanında da tutulur.
- Yönetici erişimi Supabase Auth oturumundaki `app_metadata.role=admin` değerine göre kontrol edilir.

## Kişisel veri akışı

Sipariş sırasında müşteri adı-soyadı, telefon numarası, teslimat adresi, sipariş kalemleri, ödeme tercihi, not ve sipariş durumu Supabase'e gönderilir. Bildirim izni açılırsa OneSignal abonelik kimliği sipariş kaydına eklenebilir. Uygulama ayrıca Render, Supabase ve OneSignal hizmetlerinden yararlanır.

Müşteri sipariş formunda KVKK Aydınlatma Metni sipariş alanlarından önce gösterilir. Aydınlatma için zorunlu bir açık rıza/onay kutusu kullanılmaz. Sipariş kaydında gösterilen metnin sürümü ve formun gösterim zamanı tutulur. Bu kayıt, müşterinin metni okuduğunu veya herhangi bir açık rıza verdiğini kanıtladığı şeklinde yorumlanmamalıdır.

## Güvenlik ve yayına alma kontrolü

- Tarayıcıdaki Supabase publishable/anon anahtarı gizli anahtar değildir; güvenlik, Supabase tablo RLS politikalarına ve Edge Function kontrollerine bağlıdır.
- Supabase `store_data` tablosunun SELECT/INSERT/UPDATE/DELETE RLS politikaları ayrıca denetlenmeli; müşteri verilerinin yetkisiz kişilerce okunması engellenmelidir.
- OneSignal REST API anahtarı ve Supabase service-role anahtarı yalnızca sunucu secrets alanında tutulmalıdır; ön yüze eklenmemelidir.
- `hilal-push` fonksiyonunun herkese açık istekleri kötüye kullanıma ve sipariş verisi sızıntısına karşı ayrıca test edilmelidir.
- Supabase, OneSignal ve Render alt hizmet sağlayıcılarının erişim/işleme konumları ile yurt dışı veri aktarım mekanizması işletme tarafından doğrulanmalıdır.
- KVKK metninin kesinleştirilmesi için işletmenin yasal veri sorumlusu kimliği/unvanı, açık tebligat adresi, telefon/e-posta başvuru kanalı, gerçek saklama süreleri ve yurt dışı aktarım güvenceleri doğrulanmalıdır.
- Bu depo içindeki kod veya aydınlatma metni tek başına hukuki uygunluk ya da ceza muafiyeti garantisi vermez.

## Bildirim fonksiyonunun yayını

`.github/workflows/deploy-hilal-push.yml` dosyası, `supabase/functions/hilal-push/` değişikliklerinde Supabase Edge Function dağıtımını başlatır. Ön yüzdeki değişikliklerin Render'a otomatik dağıtılması Render servisinin GitHub bağlantı ve otomatik dağıtım ayarlarına bağlıdır.
