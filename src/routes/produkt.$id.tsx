import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/produkt/$id")({
  component: ProductPage,
  head: ({ params }) => ({
    meta: [
      { title: `Produkt ${params.id} — SAHRA` },
      { name: "description", content: "Ręcznie tkany dywan berberyjski Beni Mrirt z gór Atlas." },
    ],
  }),
});

function ProductPage() {
  const { id } = Route.useParams();
  return (
    <iframe
      src={`/produkt/${id}.html`}
      title={`SAHRA — ${id}`}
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
