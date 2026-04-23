import { Link } from "@tanstack/react-router";
import { ShoppingBag, User, Search } from "lucide-react";
import { useCart } from "@/lib/cart-store";
import { useEffect, useState } from "react";

export function SahraHeader() {
  const items = useCart((s) => s.items);
  const [count, setCount] = useState(0);

  // Avoid SSR hydration mismatch — items come from localStorage
  useEffect(() => {
    setCount(items.reduce((s, i) => s + i.quantity, 0));
  }, [items]);

  return (
    <>
      <div className="sahra-topbar">
        <style>{`
          .sahra-topbar{
            background:#1a1a1a;color:#f5ede1;font-size:11px;
            letter-spacing:.2em;text-transform:uppercase;padding:10px 0;
            text-align:center;font-family:Manrope,sans-serif;overflow:hidden;
            white-space:nowrap;
          }
          .sahra-topbar .diamond{color:#c8533c;margin:0 12px}
          .sahra-topbar-static{display:inline-block;white-space:nowrap}
          .sahra-topbar-marquee{display:none}
          @media (max-width:768px){
            .sahra-topbar-static{display:none}
            .sahra-topbar-marquee{
              display:flex;width:100%;overflow:hidden;white-space:nowrap;
              -webkit-mask-image:linear-gradient(90deg,transparent 0,#000 6%,#000 94%,transparent 100%);
                      mask-image:linear-gradient(90deg,transparent 0,#000 6%,#000 94%,transparent 100%);
            }
            .sahra-topbar-track{
              flex-shrink:0;width:max-content;white-space:nowrap;
              animation:sahra-marquee 22s linear infinite;
            }
            .sahra-topbar-track > span.item{display:inline-block;padding:0 22px;white-space:nowrap}
            @keyframes sahra-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
          }
        `}</style>
        <span className="sahra-topbar-static">
          Darmowa dostawa InPost od 500 zł <span className="diamond">◆</span>
          Ręcznie tkane w Maroku <span className="diamond">◆</span>
          Dywan na zamówienie 6–15 tygodni
        </span>
        <div className="sahra-topbar-marquee" aria-hidden="true">
          <div className="sahra-topbar-track">
            {[0, 1].map((k) => (
              <span key={k} style={{ display: "contents" }}>
                <span className="item">Darmowa dostawa InPost od 500 zł <span className="diamond">◆</span></span>
                <span className="item">Ręcznie tkane w Maroku <span className="diamond">◆</span></span>
                <span className="item">Dywan na zamówienie 6–15 tygodni <span className="diamond">◆</span></span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <header
        style={{
          background: "#fbf6ec",
          borderBottom: "1px solid #e5dccc",
          fontFamily: "Manrope, sans-serif",
          position: "sticky",
          top: 0,
          zIndex: 100,
          maxWidth: "1440px",
          margin: "0 auto",
          padding: "6px 48px",
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          gap: "40px",
          height: "68px",
        }}
      >
        <nav style={{ display: "flex", gap: "36px", alignItems: "center" }}>
          <Link
            to="/sklep"
            style={navLinkStyle}
            activeProps={{ style: { ...navLinkStyle, color: "#c8533c" } }}
          >
            SKLEP
          </Link>
          <a href="/sklep" style={navLinkStyle}>
            KOLEKCJE
          </a>
          <a href="/sklep" style={navLinkStyle}>
            NA ZAMÓWIENIE
          </a>
          <Link
            to="/o-nas"
            style={navLinkStyle}
            activeProps={{ style: { ...navLinkStyle, color: "#c8533c" } }}
          >
            O MARCE
          </Link>
        </nav>
        <Link to="/" style={{ textDecoration: "none" }}>
          <div
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: "28px",
              letterSpacing: "0.32em",
              color: "#1a1a1a",
              fontWeight: 400,
            }}
          >
            SAH<span style={{ color: "#c8533c" }}>◆</span>RA
          </div>
        </Link>
        <div style={{ display: "flex", gap: "20px", justifyContent: "flex-end", alignItems: "center" }}>
          <Link
            to="/kontakt"
            style={navLinkStyle}
            activeProps={{ style: { ...navLinkStyle, color: "#c8533c" } }}
          >
            KONTAKT
          </Link>
          <button style={iconBtnStyle} aria-label="Szukaj">
            <Search size={18} />
          </button>
          <button style={iconBtnStyle} aria-label="Konto">
            <User size={18} />
          </button>
          <Link to="/koszyk" style={{ ...iconBtnStyle, position: "relative" }} aria-label="Koszyk">
            <ShoppingBag size={18} />
            {count > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: "-6px",
                  right: "-6px",
                  background: "#c8533c",
                  color: "#fff",
                  fontSize: "10px",
                  width: "18px",
                  height: "18px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 600,
                }}
              >
                {count}
              </span>
            )}
          </Link>
        </div>
      </header>
    </>
  );
}

const navLinkStyle: React.CSSProperties = {
  fontSize: "12px",
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  color: "#1a1a1a",
  textDecoration: "none",
  fontWeight: 500,
  background: "none",
  border: "none",
  cursor: "pointer",
  fontFamily: "Manrope, sans-serif",
};

const iconBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  cursor: "pointer",
  color: "#1a1a1a",
  display: "flex",
  alignItems: "center",
  padding: 0,
  textDecoration: "none",
};