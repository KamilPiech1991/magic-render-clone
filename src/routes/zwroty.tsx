import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/zwroty")({
  component: Page,
  head: () => ({
    meta: [
      { title: "Zwroty — Sahra Art" },
      { name: "description", content: "Zwroty i formularz zwrotu — Sahra Art." },
    ],
  }),
});

function Page() {
  return (
    <iframe
      src="/sahra-zwroty.html"
      title="SAHRA"
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", border: "none" }}
    />
  );
}
