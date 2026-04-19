import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/sklep")({
  component: Page,
  head: () => ({
    meta: [
      { title: "Sklep — Ręcznie tkane dywany | SAHRA" },
      { name: "description", content: "Katalog ręcznie tkanych dywanów berberyjskich Beni Mrirt z gór Atlas. Wełniane, unikatowe." },
    ],
  }),
});

function Page() {
  return (
    <iframe
      src="/sahra-sklep.html"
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
