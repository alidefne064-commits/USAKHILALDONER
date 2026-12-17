# Roadmap — Hilal Döner demo

Done: database + seed menu/order/notification, server data layer (src/lib/store.server.ts, store.functions.ts, api.ts), rule tests, photos, icons, manifest, header, footer (QR, version, manager link, demo note), storefront page.

Open (paused: workspace out of credits):
- /sepet: cart + checkout (uses api.placeOrder)
- /giris: phone + demo OTP login
- /hesap: profile, addresses, orders, favorites, notifications, support, logout
- /siparis/$orderId: order tracking (poll every 5s)
- /yukle: install instructions (Android/iPhone), PWA vs store note
- /yonetim: manager login + dashboard (orders, notifications, demo order, menu/category CRUD, settings)
- README: Cloudflare deployment checklist + env vars (MANAGER_USERNAME, MANAGER_PASSWORD)
- Browser test of customer and manager flows