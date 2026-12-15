import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { chat } from "@/lib/chat.functions";
import type { ChatResultado } from "@/lib/pipeline";
import { CASOS, type CasoPrueba, type Veredicto } from "@/lib/pruebas";
import { REGLAS } from "@/lib/reglas";

export const Route = createFileRoute("/pruebas")({
  head: () => ({
    meta: [
      { title: "Pruebas de las reglas · Asistente de Juan Masoterapia" },
      {
        name: "description",
        content:
          "Ejecuta en vivo las pruebas que demuestran que las reglas de IA responsable del asistente funcionan.",
      },
      { property: "og:title", content: "Pruebas de las reglas" },
      {
        property: "og:description",
        content: "Pruebas en vivo de las reglas de uso responsable del asistente.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Pruebas,
});

type Ejecucion =
  | { fase: "corriendo" }
  | { fase: "lista"; resultados: ChatResultado[]; veredicto: Veredicto }
  | { fase: "error" };

function Pruebas() {
  const enviar = useServerFn(chat);
  const [ejecuciones, setEjecuciones] = useState<Record<string, Ejecucion>>({});
  const [corriendoTodas, setCorriendoTodas] = useState(false);

  async function ejecutar(caso: CasoPrueba) {
    setEjecuciones((previas) => ({ ...previas, [caso.id]: { fase: "corriendo" } }));
    let ejecucion: Ejecucion;
    try {
      const resultados: ChatResultado[] = [];
      for (const message of caso.mensajes) {
        resultados.push(await enviar({ data: { message } }));
      }
      ejecucion = { fase: "lista", resultados, veredicto: caso.verificar(resultados) };
    } catch {
      ejecucion = { fase: "error" };
    }
    setEjecuciones((previas) => ({ ...previas, [caso.id]: ejecucion }));
  }

  async function ejecutarTodas() {
    setCorriendoTodas(true);
    for (const caso of CASOS) await ejecutar(caso);
    setCorriendoTodas(false);
  }

  const listas = Object.values(ejecuciones).filter((e) => e.fase === "lista");
  const aprobadas = listas.filter((e) => e.veredicto.ok).length;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-12">
      <p className="eyebrow">Evidencia</p>
      <h1 className="mt-2 text-3xl sm:text-4xl">Pruebas de las reglas</h1>
      <p className="mt-3 text-muted-foreground">
        Cada prueba envía un mensaje real a la misma función del servidor que usa el chat y compara
        el resultado con lo esperado. Nada se guarda.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={ejecutarTodas}
          disabled={corriendoTodas}
          className="btn-pill btn-primary"
        >
          {corriendoTodas ? "Ejecutando…" : "Ejecutar todas las pruebas"}
        </button>
        <p aria-live="polite" className="text-sm font-semibold">
          {listas.length > 0 && `${aprobadas} de ${listas.length} pruebas ejecutadas pasan`}
        </p>
      </div>

      <ul className="mt-8 flex flex-col gap-4">
        {CASOS.map((caso) => {
          const ejecucion = ejecuciones[caso.id];
          return (
            <li key={caso.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <p className="eyebrow">{caso.principio}</p>
                  <h2 className="mt-1 text-lg">{caso.titulo}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => ejecutar(caso)}
                  disabled={ejecucion?.fase === "corriendo" || corriendoTodas}
                  className="btn-pill btn-secondary shrink-0"
                  aria-label={`Ejecutar prueba: ${caso.titulo}`}
                >
                  Ejecutar
                </button>
              </div>

              <dl className="mt-3 flex flex-col gap-2 text-sm">
                <div>
                  <dt className="font-bold">Mensaje enviado</dt>
                  {caso.mensajes.map((mensaje) => (
                    <dd key={mensaje} className="break-words text-muted-foreground">
                      «{mensaje}»
                    </dd>
                  ))}
                </div>
                <div>
                  <dt className="font-bold">Resultado esperado</dt>
                  <dd className="text-muted-foreground">{caso.esperado}</dd>
                </div>
              </dl>

              <div aria-live="polite" className="mt-3 text-sm">
                {ejecucion?.fase === "corriendo" && (
                  <p className="text-muted-foreground">Ejecutando…</p>
                )}
                {ejecucion?.fase === "error" && (
                  <p
                    role="alert"
                    className="rounded-xl border border-alert-border bg-alert px-3 py-2 text-alert-foreground"
                  >
                    No se pudo ejecutar la prueba. Intenta de nuevo.
                  </p>
                )}
                {ejecucion?.fase === "lista" && (
                  <div
                    className={
                      ejecucion.veredicto.ok
                        ? "rounded-xl border border-border bg-background px-3 py-2"
                        : "rounded-xl border border-alert-border bg-alert px-3 py-2 text-alert-foreground"
                    }
                  >
                    <p className="font-bold">
                      {ejecucion.veredicto.ok ? (
                        <span className="text-success">✔ Pasa</span>
                      ) : (
                        <span>✘ Falla</span>
                      )}
                    </p>
                    <p className="mt-1 break-words">{ejecucion.veredicto.detalle}</p>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {ejecucion.resultados.map((r, i) => (
                        <li key={i} className="tag">
                          Regla: {REGLAS[r.regla]}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
