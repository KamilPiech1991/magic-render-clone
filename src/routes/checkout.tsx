import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SahraHeader } from "@/components/SahraHeader";
import { useCart, formatPLN } from "@/lib/cart-store";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/checkout")({
  component: CheckoutPage,
  head: () => ({
    meta: [
      { title: "Zamówienie — SAHRA" },
      { name: "description", content: "Finalizacja zamówienia." },
    ],
  }),
});

type Form = {
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  shipping_method: "inpost_locker" | "inpost_courier" | "dpd_pickup" | "dpd_courier";
  locker_code: string;
  street: string;
  city: string;
  postal_code: string;
  notes: string;
};

function CheckoutPage() {
  const navigate = useNavigate();
  const items = useCart((s) => s.items);
  const subtotalCents = useCart((s) => s.subtotalCents());
  const [hydrated, setHydrated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<Form>({
    email: "",
    first_name: "",
    last_name: "",
    phone: "",
    shipping_method: "inpost_locker",
    locker_code: "",
    street: "",
    city: "",
    postal_code: "",
    notes: "",
  });

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated && items.length === 0) {
      navigate({ to: "/koszyk" });
    }
  }, [hydrated, items.length, navigate]);

  const shippingCents =
    subtotalCents >= 50000
      ? 0
      : form.shipping_method === "inpost_courier"
      ? 2000
      : form.shipping_method === "dpd_courier"
      ? 2200
      : form.shipping_method === "dpd_pickup"
      ? 1400
      : 1500;
  const totalCents = subtotalCents + shippingCents;

  function update<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke("create-checkout", {
        body: {
          customer: {
            email: form.email,
            first_name: form.first_name,
            last_name: form.last_name,
            phone: form.phone,
          },
          shipping: {
            method: form.shipping_method,
              locker_code:
                form.shipping_method === "inpost_locker" || form.shipping_method === "dpd_pickup"
                  ? form.locker_code
                  : null,
              street:
                form.shipping_method === "inpost_courier" || form.shipping_method === "dpd_courier"
                  ? form.street
                  : null,
              city:
                form.shipping_method === "inpost_courier" || form.shipping_method === "dpd_courier"
                  ? form.city
                  : null,
              postal_code:
                form.shipping_method === "inpost_courier" || form.shipping_method === "dpd_courier"
                  ? form.postal_code
                  : null,
          },
          notes: form.notes,
          items: items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
        },
      });
      if (fnError) throw fnError;
      if (!data?.url) throw new Error("Brak URL płatności");
      window.location.href = data.url;
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Wystąpił błąd. Spróbuj ponownie.");
      setSubmitting(false);
    }
  }

  if (!hydrated || items.length === 0) {
    return (
      <div style={{ minHeight: "100vh", background: "#fbf6ec" }}>
        <SahraHeader />
      </div>
    );
  }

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
          <Link to="/koszyk" style={{ color: "#9b8e7a", textDecoration: "none" }}>
            KOSZYK
          </Link>{" "}
          · ZAMÓWIENIE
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
          Dane <em style={{ color: "#9b8e7a" }}>do wysyłki</em>
        </h1>

        <form onSubmit={handleSubmit} style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "48px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "32px" }}>
            <Section title="Kontakt">
              <Field label="Email" required>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  required
                  maxLength={255}
                  style={inputStyle}
                />
              </Field>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <Field label="Imię" required>
                  <input
                    value={form.first_name}
                    onChange={(e) => update("first_name", e.target.value)}
                    required
                    maxLength={100}
                    style={inputStyle}
                  />
                </Field>
                <Field label="Nazwisko" required>
                  <input
                    value={form.last_name}
                    onChange={(e) => update("last_name", e.target.value)}
                    required
                    maxLength={100}
                    style={inputStyle}
                  />
                </Field>
              </div>
              <Field label="Telefon" required>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  required
                  maxLength={20}
                  style={inputStyle}
                />
              </Field>
            </Section>

            <Section title="Dostawa">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "24px" }}>
                <ShippingOption
                  selected={form.shipping_method === "inpost_locker"}
                  onClick={() => update("shipping_method", "inpost_locker")}
                  title="InPost Paczkomat"
                  price={subtotalCents >= 50000 ? "Gratis" : "15 zł"}
                />
                <ShippingOption
                  selected={form.shipping_method === "inpost_courier"}
                  onClick={() => update("shipping_method", "inpost_courier")}
                  title="InPost Kurier"
                  price={subtotalCents >= 50000 ? "Gratis" : "20 zł"}
                />
                <ShippingOption
                  selected={form.shipping_method === "dpd_pickup"}
                  onClick={() => update("shipping_method", "dpd_pickup")}
                  title="DPD Pickup"
                  price={subtotalCents >= 50000 ? "Gratis" : "14 zł"}
                />
                <ShippingOption
                  selected={form.shipping_method === "dpd_courier"}
                  onClick={() => update("shipping_method", "dpd_courier")}
                  title="DPD Kurier"
                  price={subtotalCents >= 50000 ? "Gratis" : "22 zł"}
                />
              </div>
              {form.shipping_method === "inpost_locker" ? (
                <Field label="Numer paczkomatu" required>
                  <input
                    value={form.locker_code}
                    onChange={(e) => update("locker_code", e.target.value.toUpperCase())}
                    required
                    maxLength={20}
                    placeholder="np. WAW01M"
                    style={inputStyle}
                  />
                </Field>
              ) : form.shipping_method === "dpd_pickup" ? (
                <Field label="Kod punktu DPD Pickup" required>
                  <input
                    value={form.locker_code}
                    onChange={(e) => update("locker_code", e.target.value.toUpperCase())}
                    required
                    maxLength={20}
                    placeholder="np. PL12345"
                    style={inputStyle}
                  />
                </Field>
              ) : (
                <>
                  <Field label="Ulica i numer" required>
                    <input
                      value={form.street}
                      onChange={(e) => update("street", e.target.value)}
                      required
                      maxLength={200}
                      style={inputStyle}
                    />
                  </Field>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <Field label="Kod pocztowy" required>
                      <input
                        value={form.postal_code}
                        onChange={(e) => update("postal_code", e.target.value)}
                        required
                        maxLength={10}
                        placeholder="00-000"
                        style={inputStyle}
                      />
                    </Field>
                    <Field label="Miasto" required>
                      <input
                        value={form.city}
                        onChange={(e) => update("city", e.target.value)}
                        required
                        maxLength={100}
                        style={inputStyle}
                      />
                    </Field>
                  </div>
                </>
              )}
            </Section>

            <Section title="Uwagi (opcjonalnie)">
              <textarea
                value={form.notes}
                onChange={(e) => update("notes", e.target.value)}
                maxLength={500}
                rows={3}
                style={{ ...inputStyle, resize: "vertical" }}
              />
            </Section>

            {error && (
              <div style={{ color: "#c8533c", padding: "12px", border: "1px solid #c8533c", background: "#fff" }}>
                {error}
              </div>
            )}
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
                marginBottom: "20px",
                color: "#1a1a1a",
              }}
            >
              Twoje zamówienie
            </h2>
            {items.map((i) => (
              <div
                key={i.productId}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "13px",
                  padding: "8px 0",
                  borderBottom: "1px solid #f0e8d8",
                }}
              >
                <span style={{ color: "#1a1a1a" }}>
                  {i.name} <span style={{ color: "#9b8e7a" }}>× {i.quantity}</span>
                </span>
                <span>{formatPLN(i.priceCents * i.quantity)}</span>
              </div>
            ))}
            <div style={{ ...sumRow, marginTop: "16px" }}>
              <span>Suma częściowa</span>
              <span>{formatPLN(subtotalCents)}</span>
            </div>
            <div style={sumRow}>
              <span>Dostawa</span>
              <span>{shippingCents === 0 ? "Gratis" : formatPLN(shippingCents)}</span>
            </div>
            <div
              style={{
                ...sumRow,
                borderTop: "1px solid #e5dccc",
                marginTop: "12px",
                paddingTop: "16px",
                fontWeight: 600,
              }}
            >
              <span>Razem</span>
              <span
                style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "24px", fontWeight: 400 }}
              >
                {formatPLN(totalCents)}
              </span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              style={{
                width: "100%",
                marginTop: "24px",
                background: submitting ? "#9b8e7a" : "#1a1a1a",
                color: "#f5ede1",
                padding: "18px 24px",
                fontSize: "11px",
                letterSpacing: "0.25em",
                textTransform: "uppercase",
                fontWeight: 600,
                border: "none",
                cursor: submitting ? "wait" : "pointer",
              }}
            >
              {submitting ? "Przekierowywanie…" : "Zapłać"}
            </button>
            <p
              style={{
                fontSize: "11px",
                color: "#9b8e7a",
                marginTop: "12px",
                textAlign: "center",
                lineHeight: 1.6,
              }}
            >
              Płatność realizowana bezpiecznie przez Stripe.
              <br />
              Karta · BLIK · Przelewy24 · Apple/Google Pay
            </p>
          </aside>
        </form>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2
        style={{
          fontSize: "11px",
          letterSpacing: "0.25em",
          textTransform: "uppercase",
          color: "#1a1a1a",
          fontWeight: 600,
          marginBottom: "20px",
          paddingBottom: "12px",
          borderBottom: "1px solid #e5dccc",
        }}
      >
        {title}
      </h2>
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>{children}</div>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      <span style={{ fontSize: "11px", letterSpacing: "0.12em", textTransform: "uppercase", color: "#5a4f3f" }}>
        {label} {required && <span style={{ color: "#c8533c" }}>*</span>}
      </span>
      {children}
    </label>
  );
}

function ShippingOption({
  selected,
  onClick,
  title,
  price,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  price: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: selected ? "#1a1a1a" : "#fff",
        color: selected ? "#f5ede1" : "#1a1a1a",
        border: `1px solid ${selected ? "#1a1a1a" : "#e5dccc"}`,
        padding: "16px",
        textAlign: "left",
        cursor: "pointer",
        fontFamily: "Manrope, sans-serif",
      }}
    >
      <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>{title}</div>
      <div
        style={{
          fontSize: "11px",
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: selected ? "#e5dccc" : "#9b8e7a",
        }}
      >
        {price}
      </div>
    </button>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  fontSize: "14px",
  border: "1px solid #e5dccc",
  background: "#fff",
  fontFamily: "Manrope, sans-serif",
  color: "#1a1a1a",
  outline: "none",
  borderRadius: 0,
};

const sumRow: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "8px 0",
  fontSize: "14px",
  color: "#1a1a1a",
};