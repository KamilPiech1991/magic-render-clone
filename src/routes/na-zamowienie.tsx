import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/na-zamowienie")({
  component: Page,
  head: () => ({
    meta: [
      { title: "Dywan na zamówienie — Sahra Art" },
      {
        name: "description",
        content:
          "Ręcznie tkany dywan tworzony specjalnie dla Ciebie. Wybierasz rozmiar, kolory i wzór. Współpraca z tkaczkami z gór Atlas.",
      },
      { property: "og:title", content: "Dywan na zamówienie — Sahra Art" },
      {
        property: "og:description",
        content:
          "Dywan tkany specjalnie dla Ciebie z podwójnej ilości naturalnej wełny. Realizacja 6–15 tygodni.",
      },
      { property: "og:image", content: "/custom-rug.jpg" },
    ],
  }),
});

function Page() {
  return (
    <iframe
      src="/sahra-na-zamowienie.html"
      title="SAHRA — Dywan na zamówienie"
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", border: "none" }}
    />
  );
}