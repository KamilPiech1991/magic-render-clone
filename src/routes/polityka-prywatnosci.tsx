import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/polityka-prywatnosci")({
  component: Page,
  head: () => ({
    meta: [
      { title: "Polityka prywatności — Sahra Art" },
      { name: "description", content: "Polityka prywatności i przetwarzania danych — Sahra Art." },
    ],
  }),
});

function Page() {
  return (
    <iframe
      src="/sahra-polityka-prywatnosci.html"
      title="SAHRA"
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", border: "none" }}
    />
  );
}
