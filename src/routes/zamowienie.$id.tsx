import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { SahraHeader } from "@/components/SahraHeader";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart-store";
import { supabase } from "@/integrations/supabase/client";

type Search = { session_id?: string };

export const Route = createFileRoute("/zamowienie/$id")({
  component: OrderPage,
  validateSearch: (search: Record<string, unknown>): Search => ({
    session_id: typeof search.session_id === "string" ? search.session_id : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Dziękujemy — SAHRA" },
      { name: "description", content: "Twoje zamówienie zostało przyjęte." },
    ],
  }),
});

function OrderPage() {
  const { id } = Route.useParams();
  const search = useSearch({ from: "/zamowienie/$id" }) as Search;
  const clearCart = useCart((s) => s.clear);
  const [status, setStatus] = useState<"loading" | "paid" | "pending" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;

    async function poll() {
      try {
        const { data, error } = await supabase.functions.invoke("get-order-status", {
          body: { order_id: id, session_id: search.session_id },
        });
        if (cancelled) return;
        if (error) throw error;
        if (data?.status === "paid") {
          setStatus("paid");
          clearCart();
          return;
        }
        attempts++;
        if (attempts < 10) {
          setTimeout(poll, 1500);
        } else {
          setStatus("pending");
        }
      } catch {
        if (!cancelled) setStatus("error");
      }
    }

    poll();
    return () => {
      cancelled = true;
    };
  }, [id, search.session_id, clearCart]);

  return (
    <div style={{ minHeight: "100vh", background: "#fbf6ec", fontFamily: "Manrope, sans-serif" }}>
      <link
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,400&family=Manrope:wght@300;400;500;600;700&display=swap"
        rel="stylesheet"
      />
      <SahraHeader />
      <div style={{ maxWidth: "720px", margin: "0 auto", padding: "100px 48px", textAlign: "center" }}>
        {status === "loading" && (
          <>
            <div
              style={{
                fontSize: "11px",
                letterSpacing: "0.25em",
                textTransform: "uppercase",
                color: "#9b8e7a",
                marginBottom: "16px",
              }}
            >
              Sprawdzamy płatność…
            </div>
            <h1
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontSize: "48px",
                fontWeight: 300,
                color: "#1a1a1a",
              }}
            >
              <em style={{ color: "#9b8e7a" }}>Moment…</em>
            </h1>
          </>
        )}
        {status === "paid" && (
          <>
            <div style={{ fontSize: "60px", color: "#c8533c", marginBottom: "24px" }}>◆</div>
            <div
              style={{
                fontSize: "11px",
                letterSpacing: "0.25em",
                textTransform: "uppercase",
                color: "#c8533c",
                marginBottom: "16px",
              }}
            >
              Płatność potwierdzona
            </div>
            <h1
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontSize: "56px",
                fontWeight: 300,
                color: "#1a1a1a",
                marginBottom: "24px",
                letterSpacing: "-0.015em",
              }}
            >
              Dziękujemy
            </h1>
            <p
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontStyle: "italic",
                fontSize: "20px",
                color: "#5a4f3f",
                lineHeight: 1.7,
                marginBottom: "32px",
              }}
            >
              Twoje zamówienie zostało przyjęte. Wyślemy potwierdzenie na e-mail.
              <br />
              Numer zamówienia: <strong>{id.slice(0, 8).toUpperCase()}</strong>
            </p>
            <Link
              to="/sklep"
              style={{
                display: "inline-block",
                background: "#1a1a1a",
                color: "#f5ede1",
                padding: "16px 32px",
                fontSize: "11px",
                letterSpacing: "0.25em",
                textTransform: "uppercase",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Wróć do sklepu
            </Link>
          </>
        )}
        {status === "pending" && (
          <>
            <h1
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontSize: "48px",
                fontWeight: 300,
                color: "#1a1a1a",
                marginBottom: "16px",
              }}
            >
              Czekamy na <em style={{ color: "#9b8e7a" }}>potwierdzenie</em>
            </h1>
            <p style={{ color: "#5a4f3f", lineHeight: 1.7 }}>
              Płatność jest przetwarzana. Otrzymasz e-mail gdy zostanie potwierdzona.
              <br />
              Numer zamówienia: <strong>{id.slice(0, 8).toUpperCase()}</strong>
            </p>
          </>
        )}
        {status === "error" && (
          <>
            <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "48px", color: "#c8533c" }}>
              Coś poszło nie tak
            </h1>
            <p style={{ color: "#5a4f3f", marginTop: "16px" }}>
              Skontaktuj się z nami: hello@sahra.art
            </p>
          </>
        )}
      </div>
    </div>
  );
}