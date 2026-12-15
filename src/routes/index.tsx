import { createFileRoute } from "@tanstack/react-router";
import { Chat } from "@/components/Chat";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Asistente de Juan Masoterapia" },
      {
        name: "description",
        content:
          "Pregúntale al asistente virtual de Juan Masoterapia (Medellín) por servicios, precios y horarios. Es una IA con reglas de uso responsable.",
      },
      { property: "og:title", content: "Asistente de Juan Masoterapia" },
      {
        property: "og:description",
        content: "Chat con IA responsable sobre servicios, precios y horarios de Juan Masoterapia.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="flex flex-1 flex-col items-center sm:gap-6 sm:px-4 sm:py-10">
      <div className="sr-only text-center sm:not-sr-only">
        <p className="eyebrow">Centro de Bienestar · Medellín</p>
        <h1 className="mt-2 text-3xl">Asistente de Juan Masoterapia</h1>
      </div>
      <Chat />
    </div>
  );
}
