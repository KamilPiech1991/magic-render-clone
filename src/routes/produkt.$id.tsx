import { createFileRoute } from "@tanstack/react-router";

const productStoryVideos: Record<string, { src: string; title: string; text: string }> = {
  "berber-colour-01": {
    src: "/produkt/video/berber-colour-01.mp4",
    title: "Zobacz Berber Colour 01 w ruchu",
    text:
      "Ręcznie tkany dywan w ciepłej, głębokiej tonacji. Na krótkim filmie najlepiej widać jego fakturę, pracę włókna i naturalne przejścia koloru w świetle. To, czego nie widać na zdjęciu — głębia faktury, miękkie cienie pomiędzy supełkami i sposób, w jaki wełna oddycha pod światłem dziennym. Każdy ruch kamery odsłania inny detal ręcznej pracy. Taki film najlepiej ogląda się powoli — daje wyobrażenie, jak dywan zachowa się u Ciebie w domu: jak zareaguje na poranne słońce, ciepłe światło lampy wieczorem i bose stopy w niedzielny poranek.",
  },
};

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
  const version = "story-video-2026-05-30";

  function patchStoryVideo(frame: HTMLIFrameElement) {
    const story = productStoryVideos[id];
    if (!story) return;

    const doc = frame.contentDocument;
    if (!doc || doc.querySelector(".story-section")) return;

    const style = doc.createElement("style");
    style.textContent = `
      .story-section{padding:86px 34px;background:#f7f2ea;color:#201b16}
      .story-inner{max-width:1180px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,420px);gap:54px;align-items:center}
      .story-copy small{display:block;font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#8a7867;margin-bottom:18px}
      .story-copy h2{font-family:Georgia,serif;font-weight:400;font-size:clamp(34px,4vw,58px);line-height:1.02;margin:0 0 22px}
      .story-copy p{font-size:18px;line-height:1.7;color:#5f5247;max-width:560px;margin:0}
      .story-video{aspect-ratio:9/16;border-radius:0;overflow:hidden;background:#1b1713;box-shadow:0 24px 70px rgba(55,38,22,.18)}
      .story-video video{width:100%;height:100%;object-fit:cover;display:block}
      .story-cta{display:inline-block;margin-top:28px;padding:14px 32px;background:#1a1a1a;color:#fff;text-decoration:none;font-size:12px;letter-spacing:.18em;text-transform:uppercase}
      @media(max-width:820px){.story-section{padding:64px 24px}.story-inner{grid-template-columns:1fr;gap:34px}.story-video{max-width:360px;width:100%;margin:0 auto}}
    `;
    doc.head.appendChild(style);

    const section = doc.createElement("section");
    section.className = "story-section";
    section.innerHTML = `
      <div class="story-inner">
        <div class="story-copy">
          <small>Zobacz w ruchu</small>
          <h2>${story.title}</h2>
          <p>${story.text}</p>
        </div>
        <a href="/o-nas" class="story-cta">Poznaj markę</a>
        </div>
        <div class="story-video">
          <video src="${story.src}?v=${version}" autoplay muted loop playsinline preload="metadata"></video>
        </div>
      </div>
    `;

    const careSection = doc.querySelector("#pielegnacja") ?? doc.querySelector(".care-section");
    doc.body.insertBefore(section, careSection ?? doc.querySelector("footer") ?? null);
  }

  return (
    <iframe
      src={`/produkt/${id}.html?v=${version}`}
      onLoad={(event) => patchStoryVideo(event.currentTarget)}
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
