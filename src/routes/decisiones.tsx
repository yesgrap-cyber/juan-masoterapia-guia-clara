import { Link, createFileRoute } from "@tanstack/react-router";
import { DECISIONES, type Decision } from "@/lib/decisiones";

export const Route = createFileRoute("/decisiones")({
  head: () => ({
    meta: [
      { title: "Nuestras decisiones · Asistente de Juan Masoterapia" },
      {
        name: "description",
        content:
          "Las decisiones de uso responsable del asistente: qué situación cubre cada una, cómo actúa y la regla que se puede comprobar.",
      },
      { property: "og:title", content: "Nuestras decisiones de uso responsable" },
      {
        property: "og:description",
        content: "Cada decisión del asistente tiene una regla real que se puede probar.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Decisiones,
});

function Probar({ decision }: { decision: Decision }) {
  return (
    <Link
      to="/pruebas"
      hash={decision.prueba}
      className="btn-pill btn-secondary mt-3"
      aria-label={`Probar esta regla: ${decision.situacion}`}
    >
      Probar esta regla
    </Link>
  );
}

function Decisiones() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-12">
      <p className="eyebrow">IA responsable</p>
      <h1 className="mt-2 text-3xl sm:text-4xl">Nuestras decisiones</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        «Un principio sin una regla no protege a nadie». Cada decisión está implementada en el
        código y se puede comprobar en pantalla.
      </p>

      <section aria-label="Tabla de decisiones" className="mt-8">
        <div className="hidden overflow-hidden rounded-2xl border border-border bg-card md:block">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-background-alt">
              <tr>
                {["Situación", "Cómo actúa", "Regla que se comprueba"].map((columna) => (
                  <th key={columna} scope="col" className="eyebrow px-4 py-3">
                    {columna}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DECISIONES.map((d) => (
                <tr key={d.prueba} className="border-t border-border align-top">
                  <th scope="row" className="w-1/5 px-4 py-4 font-display text-base font-medium">
                    {d.situacion}
                  </th>
                  <td className="px-4 py-4 text-muted-foreground">{d.comoActua}</td>
                  <td className="px-4 py-4">
                    <p>{d.regla}</p>
                    <Probar decision={d} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="flex flex-col gap-4 md:hidden">
          {DECISIONES.map((d) => (
            <li key={d.prueba} className="rounded-2xl border border-border bg-card p-4">
              <p className="eyebrow">Situación</p>
              <h2 className="mt-1 text-lg">{d.situacion}</h2>
              <dl className="mt-3 flex flex-col gap-3 text-sm">
                <div>
                  <dt className="eyebrow">Cómo actúa</dt>
                  <dd className="mt-1 text-muted-foreground">{d.comoActua}</dd>
                </div>
                <div>
                  <dt className="eyebrow">Regla que se comprueba</dt>
                  <dd className="mt-1 break-words">{d.regla}</dd>
                </div>
              </dl>
              <Probar decision={d} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
