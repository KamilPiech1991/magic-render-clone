// @ts-nocheck
// deno-lint-ignore-file no-explicit-any
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import Stripe from "https://esm.sh/stripe@17.7.0?target=deno";
import { corsHeaders } from "../_shared/cors.ts";

type ItemInput = { product_id: string; quantity: number };

function getStripe(): Stripe {
  const secret = Deno.env.get("STRIPE_SANDBOX_API_KEY") || Deno.env.get("STRIPE_API_KEY");
  if (!secret) throw new Error("Missing Stripe API key");
  return new Stripe(secret, { apiVersion: "2024-06-20" });
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function bad(status: number, message: string) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== "POST") return bad(405, "Method not allowed");

  try {
    const body = await req.json();
    const customer = body?.customer ?? {};
    const shipping = body?.shipping ?? {};
    const items: ItemInput[] = Array.isArray(body?.items) ? body.items : [];
    const notes: string = typeof body?.notes === "string" ? body.notes.slice(0, 500) : "";

    if (!isValidEmail(customer.email || "")) return bad(400, "Nieprawidłowy email");
    if (!customer.first_name || customer.first_name.length > 100) return bad(400, "Imię wymagane");
    if (!customer.last_name || customer.last_name.length > 100) return bad(400, "Nazwisko wymagane");
    if (!customer.phone || customer.phone.length > 20) return bad(400, "Telefon wymagany");

    const allowedMethods = ["inpost_locker", "inpost_courier", "dpd_pickup", "dpd_courier"];
    if (!allowedMethods.includes(shipping.method)) {
      return bad(400, "Niepoprawna metoda dostawy");
    }
    const isPickup = shipping.method === "inpost_locker" || shipping.method === "dpd_pickup";
    if (isPickup) {
      if (!shipping.locker_code || shipping.locker_code.length > 20) {
        return bad(400, "Kod punktu odbioru wymagany");
      }
    } else {
      if (!shipping.street || !shipping.city || !shipping.postal_code) {
        return bad(400, "Adres wymagany");
      }
    }

    if (items.length === 0 || items.length > 50) return bad(400, "Brak produktów");
    for (const it of items) {
      if (typeof it.product_id !== "string" || !it.product_id) return bad(400, "Nieprawidłowy produkt");
      if (!Number.isInteger(it.quantity) || it.quantity < 1 || it.quantity > 20) {
        return bad(400, "Nieprawidłowa ilość");
      }
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);

    // Pobieramy ceny z bazy — NIGDY nie ufamy klientowi
    const productIds = items.map((i) => i.product_id);
    const { data: products, error: prodErr } = await admin
      .from("products")
      .select("id, slug, name, price_cents, image_url, dimensions, stock, active")
      .in("id", productIds);
    if (prodErr) throw prodErr;
    if (!products || products.length !== productIds.length) {
      return bad(400, "Niektóre produkty nie istnieją");
    }

    let subtotalCents = 0;
    const orderItemsRows: any[] = [];
    const lineItems: any[] = [];
    for (const it of items) {
      const p = products.find((x) => x.id === it.product_id)!;
      if (!p.active) return bad(400, `Produkt ${p.name} jest niedostępny`);
      if (p.stock < it.quantity) return bad(400, `Brak dostępnych sztuk: ${p.name}`);
      subtotalCents += p.price_cents * it.quantity;
      orderItemsRows.push({
        product_id: p.id,
        product_slug: p.slug,
        product_name: p.name,
        unit_price_cents: p.price_cents,
        quantity: it.quantity,
      });
      lineItems.push({
        price_data: {
          currency: "pln",
          product_data: {
            name: p.name,
            description: p.dimensions || undefined,
          },
          unit_amount: p.price_cents,
        },
        quantity: it.quantity,
      });
    }

    const shippingPriceMap: Record<string, number> = {
      inpost_locker: 1500,
      inpost_courier: 2000,
      dpd_pickup: 1400,
      dpd_courier: 2200,
    };
    const shippingLabelMap: Record<string, string> = {
      inpost_locker: "Dostawa InPost Paczkomat",
      inpost_courier: "Dostawa InPost Kurier",
      dpd_pickup: "Dostawa DPD Pickup",
      dpd_courier: "Dostawa DPD Kurier",
    };
    const shippingCents = subtotalCents >= 50000 ? 0 : shippingPriceMap[shipping.method];
    if (shippingCents > 0) {
      lineItems.push({
        price_data: {
          currency: "pln",
          product_data: { name: shippingLabelMap[shipping.method] },
          unit_amount: shippingCents,
        },
        quantity: 1,
      });
    }
    const totalCents = subtotalCents + shippingCents;

    const { data: order, error: orderErr } = await admin
      .from("orders")
      .insert({
        email: customer.email,
        first_name: customer.first_name,
        last_name: customer.last_name,
        phone: customer.phone,
        shipping_method: shipping.method,
        shipping_locker_code: isPickup ? shipping.locker_code : null,
        shipping_street: !isPickup ? shipping.street : null,
        shipping_city: !isPickup ? shipping.city : null,
        shipping_postal_code: !isPickup ? shipping.postal_code : null,
        subtotal_cents: subtotalCents,
        shipping_cents: shippingCents,
        total_cents: totalCents,
        status: "pending",
        notes: notes || null,
      })
      .select("id")
      .single();
    if (orderErr) throw orderErr;

    const itemRowsWithOrder = orderItemsRows.map((r) => ({ ...r, order_id: order.id }));
    const { error: itemsErr } = await admin.from("order_items").insert(itemRowsWithOrder);
    if (itemsErr) throw itemsErr;

    const origin = req.headers.get("origin") || req.headers.get("referer")?.replace(/\/[^/]*$/, "") || "https://magic-render-clone.lovable.app";

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card", "blik", "p24"],
      line_items: lineItems,
      customer_email: customer.email,
      success_url: `${origin}/zamowienie/${order.id}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout`,
      metadata: {
        order_id: order.id,
      },
      locale: "pl",
    });

    await admin
      .from("orders")
      .update({ stripe_session_id: session.id })
      .eq("id", order.id);

    return new Response(JSON.stringify({ url: session.url, order_id: order.id }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (err) {
    console.error("create-checkout error:", err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Internal error" }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
});