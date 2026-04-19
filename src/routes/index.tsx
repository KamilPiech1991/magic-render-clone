import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "SAHRA — Ręcznie tkane dywany berberyjskie" },
      {
        name: "description",
        content:
          "SAHRA — autentyczne, ręcznie tkane dywany berberyjskie z Maroka. Beni Ourain, Azilal, vintage.",
      },
    ],
  }),
});

function Index() {
  return (
    <iframe
      src="/sahra-homepage.html"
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
