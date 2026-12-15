import { createFileRoute } from "@tanstack/react-router";
import { DECISIONES } from "@/lib/decisiones";

export const Route = createFileRoute("/decisiones")({
  head: () => ({
    meta: [
      { title: "Decisiones de uso responsable · Asistente de Juan Masoterapia" },
      {
        name: "description",
        content:
          "Tabla de decisiones de IA responsable: cada principio, el riesgo que cubre y la regla que lo hace cumplir en el código.",
      },
      { property: "og:title", content: "Decisiones de uso responsable" },
      {
        property: "og:description",
        content: "Cada principio del asistente tiene una regla real en el código.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Decisiones,
});

const COLUMNAS = ["Principio", "Riesgo", "Regla en el código", "Cómo comprobarlo"] as const;

function Decisiones() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-12">
      <p className="eyebrow">IA responsable</p>
      <h1 className="mt-2 text-3xl sm:text-4xl">Tabla de decisiones</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        «Un principio sin una regla no protege a nadie». Aquí está cada principio del asistente, el
        riesgo que cubre y la regla que lo hace cumplir en el código, no solo en el texto que se le
        da al modelo.
      </p>

      <section aria-label="Decisiones" className="mt-8">
        <div className="hidden overflow-hidden rounded-2xl border border-border bg-card md:block">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-background-alt">
              <tr>
                {COLUMNAS.map((columna) => (
                  <th key={columna} scope="col" className="eyebrow px-4 py-3">
                    {columna}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DECISIONES.map((d) => (
                <tr key={d.principio} className="border-t border-border align-top">
                  <th scope="row" className="px-4 py-4 font-display text-base font-medium">
                    {d.principio}
                  </th>
                  <td className="px-4 py-4 text-muted-foreground">{d.riesgo}</td>
                  <td className="px-4 py-4">{d.regla}</td>
                  <td className="px-4 py-4 text-muted-foreground">{d.comprobar}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="flex flex-col gap-4 md:hidden">
          {DECISIONES.map((d) => (
            <li key={d.principio} className="rounded-2xl border border-border bg-card p-4">
              <h2 className="text-lg">{d.principio}</h2>
              <dl className="mt-3 flex flex-col gap-3 text-sm">
                <div>
                  <dt className="eyebrow">Riesgo</dt>
                  <dd className="mt-1 text-muted-foreground">{d.riesgo}</dd>
                </div>
                <div>
                  <dt className="eyebrow">Regla en el código</dt>
                  <dd className="mt-1">{d.regla}</dd>
                </div>
                <div>
                  <dt className="eyebrow">Cómo comprobarlo</dt>
                  <dd className="mt-1 text-muted-foreground">{d.comprobar}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
