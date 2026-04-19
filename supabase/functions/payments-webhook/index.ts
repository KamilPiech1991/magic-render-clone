// @ts-nocheck
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import Stripe from "https://esm.sh/stripe@17.7.0?target=deno";

function getStripe(env: string): Stripe {
  const key =
    env === "live"
      ? Deno.env.get("STRIPE_API_KEY")
      : Deno.env.get("STRIPE_SANDBOX_API_KEY") || Deno.env.get("STRIPE_API_KEY");
  if (!key) throw new Error("Missing Stripe key");
  return new Stripe(key, { apiVersion: "2024-06-20" });
}

function getWebhookSecret(env: string): string {
  const secret =
    env === "live"
      ? Deno.env.get("PAYMENTS_WEBHOOK_SECRET")
      : Deno.env.get("PAYMENTS_SANDBOX_WEBHOOK_SECRET");
  if (!secret) throw new Error("Missing webhook secret");
  return secret;
}

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const url = new URL(req.url);
  const env = url.searchParams.get("env") === "live" ? "live" : "sandbox";

  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    const stripe = getStripe(env);
    event = await stripe.webhooks.constructEventAsync(body, signature, getWebhookSecret(env));
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return new Response(`Bad signature: ${err instanceof Error ? err.message : "?"}`, { status: 400 });
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  try {
    if (event.type === "checkout.session.completed" || event.type === "transaction.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.order_id;
      if (orderId) {
        const { data: order } = await admin
          .from("orders")
          .select("id, status")
          .eq("id", orderId)
          .maybeSingle();
        if (order && order.status !== "paid") {
          await admin
            .from("orders")
            .update({
              status: "paid",
              stripe_payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : null,
              paid_at: new Date().toISOString(),
            })
            .eq("id", orderId);

          // Decrement stock
          const { data: items } = await admin
            .from("order_items")
            .select("product_id, quantity")
            .eq("order_id", orderId);
          if (items) {
            for (const it of items) {
              const { data: prod } = await admin
                .from("products")
                .select("stock")
                .eq("id", it.product_id)
                .maybeSingle();
              if (prod) {
                const newStock = Math.max(0, prod.stock - it.quantity);
                await admin.from("products").update({ stock: newStock }).eq("id", it.product_id);
              }
            }
          }
        }
      }
    } else if (event.type === "checkout.session.expired" || event.type === "transaction.payment_failed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.order_id;
      if (orderId) {
        await admin
          .from("orders")
          .update({ status: "failed" })
          .eq("id", orderId)
          .eq("status", "pending");
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Webhook handler error:", err);
    return new Response(`Handler error: ${err instanceof Error ? err.message : "?"}`, {
      status: 500,
    });
  }
});