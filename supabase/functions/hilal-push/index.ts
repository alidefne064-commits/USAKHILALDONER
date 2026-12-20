// Supabase Edge Function: hilal-push
// Supabase secrets required: ONESIGNAL_APP_ID, ONESIGNAL_REST_API_KEY.
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are Supabase runtime secrets.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type JsonObject = Record<string, unknown>;

function reply(body: JsonObject, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function cleanPhone(value: unknown): string {
  return String(value ?? "").replace(/\D/g, "").slice(-10);
}

function textValue(value: unknown, maxLength: number): string {
  return String(value ?? "").trim().slice(0, maxLength);
}

async function getAdminUser(req: Request, url: string, anonKey: string) {
  const authorization = req.headers.get("Authorization");
  if (!authorization) return null;
  const client = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser();
  if (error || !data.user || data.user.app_metadata?.role !== "admin") return null;
  return data.user;
}

async function sendOneSignal(appId: string, apiKey: string, payload: JsonObject) {
  const response = await fetch("https://api.onesignal.com/notifications", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Key ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json().catch(() => ({} as JsonObject));
  if (!response.ok) {
    console.error("OneSignal API error:", response.status, JSON.stringify(result));
    return { ok: false as const, status: 502, result };
  }

  const recipients = typeof result.recipients === "number" ? result.recipients : null;
  console.log("OneSignal accepted:", JSON.stringify({
    id: result.id ?? null,
    recipients,
  }));
  return { ok: true as const, status: 200, result, recipients };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Yalnızca POST isteği kabul edilir." }, 405);

  try {
    const appId = Deno.env.get("ONESIGNAL_APP_ID");
    const oneSignalKey = Deno.env.get("ONESIGNAL_REST_API_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!appId || !oneSignalKey || !supabaseUrl || !anonKey) {
      console.error("Missing required environment variables.");
      return reply({ error: "Sunucu ayarları eksik. OneSignal ve Supabase secrets kontrol edilmeli." }, 500);
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      return reply({ error: "İstek gövdesi geçerli JSON değil." }, 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return reply({ error: "Geçersiz istek." }, 400);
    }

    const kind = textValue(body.kind, 40);

    // Customer reads only their own order status. The service-role key stays on the server.
    if (kind === "customer_order_status") {
      const orderId = textValue(body.orderId, 100);
      const phone = cleanPhone(body.phone);
      if (!orderId || phone.length !== 10) {
        return reply({ error: "Sipariş numarası veya telefon bilgisi eksik." }, 400);
      }

      const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      if (!serviceRoleKey) {
        console.error("SUPABASE_SERVICE_ROLE_KEY is missing.");
        return reply({ error: "Sunucuda sipariş okuma anahtarı eksik." }, 500);
      }

      const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: row, error } = await serviceClient
        .from("store_data")
        .select("data")
        .eq("id", "order-" + orderId)
        .maybeSingle();

      if (error) {
        console.error("Order lookup failed:", error.message);
        return reply({ error: "Sipariş kaydı sunucudan okunamadı." }, 500);
      }
      if (!row?.data) return reply({ error: "Sipariş bulunamadı." }, 404);

      const savedPhone = cleanPhone(row.data.phone);
      if (!savedPhone || savedPhone !== phone) {
        return reply({ error: "Sipariş ve telefon bilgileri eşleşmedi." }, 403);
      }

      return reply({
        success: true,
        order: {
          id: String(row.data.id ?? orderId),
          status: String(row.data.status ?? "Hazırlanıyor"),
          createdAt: row.data.createdAt ?? null,
          total: typeof row.data.total === "number" ? row.data.total : null,
        },
      });
    }

    let payload: JsonObject;
    if (kind === "new_order") {
      const order = body.order;
      if (!order || typeof order !== "object" || !order.id || !order.name) {
        return reply({ error: "Yeni sipariş bilgileri eksik." }, 400);
      }
      payload = {
        app_id: appId,
        target_channel: "push",
        headings: { en: "Yeni sipariş 🔔", tr: "Yeni sipariş 🔔" },
        contents: {
          en: `${textValue(order.id, 100)} numaralı yeni sipariş geldi.`,
          tr: `${textValue(order.id, 100)} numaralı yeni sipariş geldi.`,
        },
        filters: [{ field: "tag", key: "hilal_role", relation: "=", value: "admin" }],
        data: { kind: "new_order", order_id: textValue(order.id, 100) },
      };
    } else if (kind === "order_status") {
      const admin = await getAdminUser(req, supabaseUrl, anonKey);
      if (!admin) return reply({ error: "Yönetici oturumu doğrulanamadı. Yeniden giriş yapın." }, 403);

      const orderId = textValue(body.orderId, 100);
      const status = textValue(body.status, 40);
      const subscriptionId = textValue(body.subscriptionId, 200);
      const allowedStatuses = ["Yeni Sipariş", "Onaylandı", "Hazırlanıyor", "Yolda", "Teslim Edildi", "İptal"];
      if (!orderId || !allowedStatuses.includes(status) || !subscriptionId) {
        return reply({ error: "Sipariş, geçerli durum veya müşteri abonelik bilgisi eksik." }, 400);
      }

      payload = {
        app_id: appId,
        target_channel: "push",
        include_subscription_ids: [subscriptionId],
        headings: { en: "Sipariş durumunuz güncellendi", tr: "Sipariş durumunuz güncellendi" },
        contents: {
          en: `${orderId} numaralı siparişiniz: ${status}`,
          tr: `${orderId} numaralı siparişiniz: ${status}`,
        },
        data: { kind: "order_status", order_id: orderId, status },
      };
    } else if (kind === "admin_broadcast") {
      const admin = await getAdminUser(req, supabaseUrl, anonKey);
      if (!admin) return reply({ error: "Yönetici oturumu doğrulanamadı. Yeniden giriş yapın." }, 403);

      const title = textValue(body.title, 80);
      const message = textValue(body.message, 180);
      if (title.length < 2 || message.length < 2) {
        return reply({ error: "Başlık ve mesaj en az 2 karakter olmalı." }, 400);
      }
      payload = {
        app_id: appId,
        target_channel: "push",
        headings: { en: title, tr: title },
        contents: { en: message, tr: message },
        filters: [{ field: "tag", key: "hilal_role", relation: "=", value: "customer" }],
      };
    } else {
      return reply({ error: "Bilinmeyen bildirim türü." }, 400);
    }

    const sent = await sendOneSignal(appId, oneSignalKey, payload);
    if (!sent.ok) {
      return reply({ error: "OneSignal bildirimi kabul etmedi.", details: sent.result }, sent.status);
    }

    return reply({
      success: true,
      notificationId: sent.result.id ?? null,
      recipients: sent.recipients,
      message: sent.recipients === 0
        ? "Bildirim isteği kabul edildi ancak eşleşen aktif cihaz bulunamadı."
        : "Bildirim isteği OneSignal'a iletildi.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("hilal-push runtime error:", message);
    return reply({ error: "Bildirim fonksiyonu beklenmeyen bir hatayla karşılaştı.", details: message }, 500);
  }
});
