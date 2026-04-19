import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/o-nas")({
  component: Page,
  head: () => ({
    meta: [
      { title: "O nas — Sahra Art" },
      { name: "description", content: "Historia Sahra Art — wspieramy kobiety-tkaczki z gór Atlas." },
    ],
  }),
});

function Page() {
  return (
    <iframe
      src="/sahra-o-nas.html"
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
