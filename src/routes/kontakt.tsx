import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/kontakt")({
  component: Page,
  head: () => ({
    meta: [
      { title: "Kontakt — Sahra Art" },
      { name: "description", content: "Skontaktuj się z Sahra Art. Doradzimy w wyborze dywanu lub wykonamy go specjalnie dla Ciebie." },
    ],
  }),
});

function Page() {
  return (
    <iframe
      src="/sahra-kontakt.html"
      title="SAHRA"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        border: "none",
      }}
    />
  );
}
