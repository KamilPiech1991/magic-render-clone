// @ts-nocheck
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import Stripe from "https://esm.sh/stripe@17.7.0?target=deno";
import { corsHeaders } from "../_shared/cors.ts";

function uuidV4(s: unknown): s is string {
  return typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const orderId = body?.order_id;
    const sessionId = typeof body?.session_id === "string" ? body.session_id : null;

    if (!uuidV4(orderId)) {
      return new Response(JSON.stringify({ error: "Invalid order id" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    let { data: order } = await admin
      .from("orders")
      .select("id, status, stripe_session_id")
      .eq("id", orderId)
      .maybeSingle();

    // Fallback: zapytaj Stripe bezpośrednio jeśli webhook się jeszcze nie zdarzył
    if (order && order.status === "pending" && sessionId && order.stripe_session_id === sessionId) {
      const stripeKey = Deno.env.get("STRIPE_SANDBOX_API_KEY") || Deno.env.get("STRIPE_API_KEY");
      if (stripeKey) {
        try {
          const stripe = new Stripe(stripeKey, { apiVersion: "2024-06-20" });
          const session = await stripe.checkout.sessions.retrieve(sessionId);
          if (session.payment_status === "paid") {
            await admin
              .from("orders")
              .update({
                status: "paid",
                stripe_payment_intent_id:
                  typeof session.payment_intent === "string" ? session.payment_intent : null,
                paid_at: new Date().toISOString(),
              })
              .eq("id", orderId);
            order = { ...order, status: "paid" };
          }
        } catch (e) {
          console.error("Stripe retrieve failed:", e);
        }
      }
    }

    return new Response(JSON.stringify({ status: order?.status ?? "not_found" }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Internal error" }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
});