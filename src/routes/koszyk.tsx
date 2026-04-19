import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Trash2, Minus, Plus, ArrowRight } from "lucide-react";
import { SahraHeader } from "@/components/SahraHeader";
import { useCart, formatPLN } from "@/lib/cart-store";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/koszyk")({
  component: CartPage,
  head: () => ({
    meta: [
      { title: "Koszyk — SAHRA" },
      { name: "description", content: "Twój koszyk z ręcznie tkanymi dywanami berberyjskimi." },
    ],
  }),
});

function CartPage() {
  const navigate = useNavigate();
  const items = useCart((s) => s.items);
  const updateQuantity = useCart((s) => s.updateQuantity);
  const removeItem = useCart((s) => s.removeItem);
  const subtotalCents = useCart((s) => s.subtotalCents());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => setHydrated(true), []);

  const shippingCents = subtotalCents >= 50000 ? 0 : 1500;
  const totalCents = subtotalCents + shippingCents;

  return (
    <div style={{ minHeight: "100vh", background: "#fbf6ec", fontFamily: "Manrope, sans-serif" }}>
      <link
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,400&family=Manrope:wght@300;400;500;600;700&display=swap"
        rel="stylesheet"
      />
      <SahraHeader />

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "60px 48px" }}>
        <div
          style={{
            fontSize: "11px",
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: "#9b8e7a",
            marginBottom: "16px",
          }}
        >
          <Link to="/" style={{ color: "#9b8e7a", textDecoration: "none" }}>
            HOME
          </Link>{" "}
          · KOSZYK
        </div>
        <h1
          style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: "clamp(40px, 4vw, 56px)",
            fontWeight: 300,
            color: "#1a1a1a",
            marginBottom: "48px",
            letterSpacing: "-0.015em",
          }}
        >
          Twój <em style={{ color: "#9b8e7a" }}>koszyk</em>
        </h1>

        {!hydrated ? (
          <div style={{ color: "#9b8e7a" }}>Ładowanie…</div>
        ) : items.length === 0 ? (
          <div style={{ padding: "60px 0", textAlign: "center" }}>
            <p
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontStyle: "italic",
                fontSize: "20px",
                color: "#5a4f3f",
                marginBottom: "24px",
              }}
            >
              Koszyk jest pusty.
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
              Przejdź do sklepu
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: "48px" }}>
            <div>
              {items.map((item) => (
                <div
                  key={item.productId}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "120px 1fr auto",
                    gap: "24px",
                    alignItems: "center",
                    padding: "24px 0",
                    borderBottom: "1px solid #e5dccc",
                  }}
                >
                  <div
                    style={{
                      aspectRatio: "1/1",
                      background: "#ede2d0",
                      overflow: "hidden",
                    }}
                  >
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    )}
                  </div>
                  <div>
                    <Link
                      to="/produkt/$id"
                      params={{ id: item.slug }}
                      style={{
                        fontFamily: "'Cormorant Garamond', serif",
                        fontSize: "22px",
                        color: "#1a1a1a",
                        textDecoration: "none",
                        fontWeight: 400,
                      }}
                    >
                      {item.name}
                    </Link>
                    {item.dimensions && (
                      <div
                        style={{
                          fontSize: "11px",
                          letterSpacing: "0.12em",
                          textTransform: "uppercase",
                          color: "#9b8e7a",
                          marginTop: "4px",
                        }}
                      >
                        {item.dimensions}
                      </div>
                    )}
                    <div
                      style={{
                        fontFamily: "'Cormorant Garamond', serif",
                        fontSize: "20px",
                        color: "#1a1a1a",
                        marginTop: "12px",
                      }}
                    >
                      {formatPLN(item.priceCents)}
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "12px" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        border: "1px solid #e5dccc",
                        background: "#fff",
                      }}
                    >
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        style={qtyBtn}
                        aria-label="Zmniejsz"
                      >
                        <Minus size={14} />
                      </button>
                      <span style={{ width: "40px", textAlign: "center", fontSize: "14px" }}>
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        style={qtyBtn}
                        aria-label="Zwiększ"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(item.productId)}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "#9b8e7a",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "11px",
                        letterSpacing: "0.12em",
                        textTransform: "uppercase",
                      }}
                    >
                      <Trash2 size={14} /> Usuń
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <aside
              style={{
                background: "#fff",
                padding: "32px",
                border: "1px solid #e5dccc",
                height: "fit-content",
                position: "sticky",
                top: "120px",
              }}
            >
              <h2
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontSize: "26px",
                  fontWeight: 300,
                  marginBottom: "24px",
                  color: "#1a1a1a",
                }}
              >
                Podsumowanie
              </h2>
              <div style={summaryRow}>
                <span>Suma częściowa</span>
                <span>{formatPLN(subtotalCents)}</span>
              </div>
              <div style={summaryRow}>
                <span>Dostawa InPost</span>
                <span>{shippingCents === 0 ? "Gratis" : formatPLN(shippingCents)}</span>
              </div>
              {shippingCents > 0 && (
                <div
                  style={{
                    fontSize: "11px",
                    color: "#9b8e7a",
                    marginTop: "8px",
                    fontStyle: "italic",
                  }}
                >
                  Darmowa dostawa od 500 zł — brakuje{" "}
                  {formatPLN(50000 - subtotalCents)}.
                </div>
              )}
              <div
                style={{
                  ...summaryRow,
                  borderTop: "1px solid #e5dccc",
                  marginTop: "16px",
                  paddingTop: "16px",
                  fontSize: "16px",
                  fontWeight: 600,
                }}
              >
                <span>Razem</span>
                <span style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "24px", fontWeight: 400 }}>
                  {formatPLN(totalCents)}
                </span>
              </div>
              <button
                onClick={() => navigate({ to: "/checkout" })}
                style={{
                  width: "100%",
                  marginTop: "24px",
                  background: "#1a1a1a",
                  color: "#f5ede1",
                  padding: "18px 24px",
                  fontSize: "11px",
                  letterSpacing: "0.25em",
                  textTransform: "uppercase",
                  fontWeight: 600,
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                }}
              >
                Do kasy <ArrowRight size={14} />
              </button>
              <Link
                to="/sklep"
                style={{
                  display: "block",
                  textAlign: "center",
                  marginTop: "16px",
                  fontSize: "11px",
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: "#9b8e7a",
                  textDecoration: "none",
                }}
              >
                ← Kontynuuj zakupy
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

const qtyBtn: React.CSSProperties = {
  width: "36px",
  height: "36px",
  background: "none",
  border: "none",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: "#1a1a1a",
};

const summaryRow: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "10px 0",
  fontSize: "14px",
  color: "#1a1a1a",
};