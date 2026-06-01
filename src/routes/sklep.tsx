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
      src="/sahra-sklep.html?v=filters-order-2026-06-01"
      title="SAHRA"
      onLoad={(event) => {
        const doc = event.currentTarget.contentDocument;
        const colorBlock = doc?.querySelector("#fTypeList")?.closest(".filter-block");
        const collectionBlock = doc?.querySelector("#fCollectionList")?.closest(".filter-block");

        if (colorBlock && collectionBlock && colorBlock.compareDocumentPosition(collectionBlock) & Node.DOCUMENT_POSITION_PRECEDING) {
          collectionBlock.parentElement?.insertBefore(colorBlock, collectionBlock);
        }
      }}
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
