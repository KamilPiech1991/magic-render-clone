import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/regulamin")({
  component: Page,
  head: () => ({
    meta: [
      { title: "Regulamin — Sahra Art" },
      { name: "description", content: "Regulamin sklepu Sahra Art." },
    ],
  }),
});

function Page() {
  return (
    <iframe
      src="/sahra-regulamin.html"
      title="SAHRA"
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", border: "none" }}
    />
  );
}
