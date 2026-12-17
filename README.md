# Uşak Hilal Döner — Lovable kaynak aktarımı

Bu dal, daha önce oluşturulmuş **Hilal Döner Sipariş** Lovable projesinin metin tabanlı kaynak dosyalarını içerir.

## Durum

- Kaynak kod ve Supabase veritabanı migration dosyası aktarılmıştır.
- Gizli değerler içeren `.env` dosyası bilerek aktarılmamıştır. Gerekli değişken adları `.env.example` içindedir.
- Lovable projesindeki görsel/binary dosyalar bu aktarım kanalından alınamadığı için henüz aktarılmamıştır: `public/menu/*`, `public/icons/*`, `public/favicon.svg`.
- `/sepet`, `/giris`, `/hesap` ve `/yonetim` rotaları kaynak projede hâlâ `ComingSoon` yer tutucusudur. Bu nedenle uygulama tamamlanmış değildir.
- Bu dal Cloudflare Pages ana yayınına bağlanmamıştır. Mevcut `main` dalı korunmaktadır.

## Geliştirme

Node.js ve npm/Bun gerektirir.

```bash
npm install
npm run dev
npm run build
npm test
```

## Dağıtım öncesi zorunlu işler

1. Eksik görsel varlıkları ekleyin.
2. Müşteri girişi, sepet/ödeme akışı, hesap ve yönetici paneli ekranlarını tamamlayıp test edin.
3. Supabase bağlantı değişkenlerini güvenli ortam değişkeni olarak tanımlayın; servis anahtarını asla istemci tarafına koymayın.
4. Cloudflare için TanStack Start sunucu çalışma zamanı ve Supabase ortam ayarlarını yapılandırıp üretim derlemesini doğrulayın.
5. Testler ve gerçek cihaz sipariş denemeleri başarılı olmadan `main` dalına birleştirmeyin.

## Güvenlik

Gerçek müşteri bilgileri, yönetici parolaları, API anahtarları ve veritabanı sırları Git'e eklenmemelidir.
