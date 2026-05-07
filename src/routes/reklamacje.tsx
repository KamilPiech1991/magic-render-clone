import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/reklamacje")({
  component: Page,
  head: () => ({
    meta: [
      { title: "Reklamacje — Sahra Art" },
      { name: "description", content: "Reklamacje i formularz reklamacji — Sahra Art." },
    ],
  }),
});

function Page() {
  return (
    <iframe
      src="/sahra-reklamacje.html"
      title="SAHRA"
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", border: "none" }}
    />
  );
}
