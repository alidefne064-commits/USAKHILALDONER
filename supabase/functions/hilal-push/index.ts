// Supabase Edge Function: hilal-push
// Required Supabase secrets: ONESIGNAL_APP_ID, ONESIGNAL_REST_API_KEY
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  try {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
    if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

    const appId = Deno.env.get("ONESIGNAL_APP_ID");
    const apiKey = Deno.env.get("ONESIGNAL_REST_API_KEY");
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    if (!appId || !apiKey || !url || !anon) return reply({ error: "Sunucu bildirim ayarları eksik." }, 500);

    const authHeader = req.headers.get("Authorization") || "";
    const supabase = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await supabase.auth.getUser();
    let body: any;
    try { body = await req.json(); } catch { return reply({ error: "Geçersiz JSON" }, 400); }

    const kind = body?.kind;
    let payload: Record<string, unknown>;
    if (kind === "customer_order_status") {
      const orderId = String(body.orderId || "").trim();
      const phone = String(body.phone || "").replace(/\\D/g, "").slice(-10);
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      if (!orderId || !phone || phone.length !== 10) return reply({ error: "Sipariş doğrulama bilgisi eksik." }, 400);
      if (!serviceKey) return reply({ error: "Sipariş doğrulama sunucu anahtarı ayarlanmamış." }, 500);
      const secureClient = createClient(url, serviceKey);
      const { data: row, error: readError } = await secureClient
        .from("store_data").select("data").eq("id", "order-" + orderId).maybeSingle();
      if (readError) return reply({ error: "Sipariş kaydı okunamadı." }, 500);
      if (!row?.data) return reply({ error: "Sipariş bulunamadı." }, 404);
      const savedPhone = String(row.data.phone || "").replace(/\\D/g, "").slice(-10);
      if (savedPhone !== phone) return reply({ error: "Sipariş bilgileri eşleşmedi." }, 403);
      return reply({ success: true, order: {
        id: String(row.data.id || orderId),
        status: String(row.data.status || "Hazırlanıyor"),
        createdAt: row.data.createdAt || null,
        total: typeof row.data.total === "number" ? row.data.total : null
      }});
    } else if (kind === "new_order") {
      const o = body.order;
      if (!o || !o.id || !o.name) return reply({ error: "Sipariş bilgisi eksik." }, 400);
      payload = {
        app_id: appId,
        target_channel: "push",
        headings: { tr: "Yeni sipariş 🔔" },
        contents: { tr: `${o.id} numaralı yeni sipariş geldi.` },
        filters: [{ field: "tag", key: "hilal_role", relation: "=", value: "admin" }],
        data: { kind: "new_order", order_id: String(o.id) },
      };
    } else if (kind === "order_status") {
      if (!user || user.app_metadata?.role !== "admin") return reply({ error: "Yönetici yetkisi gerekli." }, 403);
      const orderId = String(body.orderId || "");
      const status = String(body.status || "");
      const subscriptionId = String(body.subscriptionId || "");
      if (!orderId || !status || !subscriptionId) return reply({ error: "Sipariş veya müşteri bildirim kaydı eksik." }, 400);
      payload = {
        app_id: appId,
        target_channel: "push",
        include_subscription_ids: [subscriptionId],
        headings: { tr: "Sipariş durumunuz güncellendi" },
        contents: { tr: `${orderId} numaralı siparişiniz: ${status}` },
        data: { kind: "order_status", order_id: orderId, status },
      };
    } else if (kind === "admin_broadcast") {
      if (!user || user.app_metadata?.role !== "admin") return reply({ error: "Yönetici yetkisi gerekli." }, 403);
      const title = String(body.title || "").slice(0, 80);
      const message = String(body.message || "").slice(0, 180);
      if (!title || !message) return reply({ error: "Başlık ve mesaj gerekli." }, 400);
      payload = {
        app_id: appId,
        target_channel: "push",
        headings: { tr: title },
        contents: { tr: message },
        filters: [{ field: "tag", key: "hilal_role", relation: "=", value: "customer" }],
      };
    } else {
      return reply({ error: "Bilinmeyen bildirim türü." }, 400);
    }

    const sent = await fetch("https://api.onesignal.com/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Key ${apiKey}` },
      body: JSON.stringify(payload),
    });
    const result = await sent.json().catch(() => ({}));
    if (!sent.ok) {
      console.error("OneSignal HTTP error:", sent.status, JSON.stringify(result));
      return reply({ error: "OneSignal gönderim hatası", details: result }, 502);
    }
    console.log("OneSignal push accepted:", JSON.stringify({id: result.id, recipients: result.recipients, kind}));
    return reply({ success: true, result });

  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("hilal-push runtime error:", message, error instanceof Error ? error.stack : "");
    return reply({ error: "Bildirim fonksiyonu çalışma hatası.", details: message }, 500);
  }
});
