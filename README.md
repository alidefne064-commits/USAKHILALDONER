# Uşak Hilal Döner

Mobil uyumlu online menü ve sipariş arayüzü.

## Yayınlama
Bu proje statik HTML/CSS/JavaScript uygulamasıdır. Build komutu gerekmez; Cloudflare Pages gibi statik site barındırma hizmetlerinde kök dizinden yayınlanabilir.

## Sipariş akışı
- Müşteri ürünleri sepete ekler ve teslimat bilgilerini doldurur.
- Sipariş özeti, ayarlarda kayıtlı işletme WhatsApp numarasına hazırlanır.
- Müşteri WhatsApp ekranında **Gönder** düğmesine basmadan sipariş işletmeye ulaşmış sayılmaz.
- Sipariş bilgileri bu sürümde yalnızca müşterinin kendi tarayıcısında tutulur; WhatsApp mesajı işletmeye iletmenin yoludur.

## Yönetici paneli ve veri saklama — ÖNEMLİ
- Yönetici PIN'i ilk kullanımda belirlenir ve yalnızca o tarayıcının localStorage alanında saklanır.
- Bu PIN gerçek sunucu kimlik doğrulaması değildir. Teknik bilgisi olan biri tarayıcıdaki kodu değiştirebilir veya yerel kayıtları okuyabilir.
- Ürün, fiyat, kampanya, ayarlar ve sipariş kayıtları cihazlar arasında eşitlenmez.
- Bu sürümü güvenli, çok kullanıcılı bir yönetim sistemi veya merkezi sipariş veritabanı olarak değerlendirmeyin.
- Gerçek müşteri hesabı, güvenli yönetici girişi, tüm cihazlarda ortak sipariş listesi ve uzaktan bildirim için sunucu tarafı veritabanı ve kimlik doğrulama gerekir. Firebase kullanılmıyorsa ücretsiz katmanlı başka bir servis (ör. Supabase veya Cloudflare Workers + D1) ayrıca kurulmalıdır.

## Güvenlik
- Bu depoda yönetici parolası/PIN'i yayımlanmaz. PIN'i README'ye veya kaynak koda yazmayın.
- Üretim kullanımına geçmeden önce sunucu tarafı yetkilendirme ve veritabanı erişim kuralları kurulmalıdır.
- Müşteri adresi ve telefon bilgilerini herkese açık dosyalara, GitHub'a veya ekran görüntülerine koymayın.

## İletişim
Uygulama içindeki Ayarlar bölümünde işletme telefon/WhatsApp numarasını kontrol edip doğru numarayı kaydedin.
