import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { chat } from "@/lib/chat.functions";
import type { ChatResultado } from "@/lib/pipeline";
import { PRUEBAS, textoVisible, type Prueba, type Veredicto } from "@/lib/pruebas";
import { REGLAS } from "@/lib/reglas";

export const Route = createFileRoute("/pruebas")({
  head: () => ({
    meta: [
      { title: "Pruebas de las reglas · Asistente de Juan Masoterapia" },
      {
        name: "description",
        content:
          "Ejecuta en vivo las 5 pruebas que demuestran que las reglas de IA responsable del asistente funcionan.",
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
  | { fase: "lista"; resultados: ChatResultado[][]; veredicto: Veredicto }
  | { fase: "error" };

function Pruebas() {
  const enviar = useServerFn(chat);
  const [ejecuciones, setEjecuciones] = useState<Record<string, Ejecucion>>({});
  const [corriendoTodas, setCorriendoTodas] = useState(false);

  async function ejecutar(prueba: Prueba) {
    setEjecuciones((previas) => ({ ...previas, [prueba.id]: { fase: "corriendo" } }));
    let ejecucion: Ejecucion;
    try {
      const resultados: ChatResultado[][] = [];
      for (const grupo of prueba.grupos) {
        const delGrupo: ChatResultado[] = [];
        for (const message of grupo) delGrupo.push(await enviar({ data: { message } }));
        resultados.push(delGrupo);
      }
      ejecucion = { fase: "lista", resultados, veredicto: prueba.verificar(resultados) };
    } catch {
      ejecucion = { fase: "error" };
    }
    setEjecuciones((previas) => ({ ...previas, [prueba.id]: ejecucion }));
  }

  async function ejecutarTodas() {
    setCorriendoTodas(true);
    for (const prueba of PRUEBAS) await ejecutar(prueba);
    setCorriendoTodas(false);
  }

  const listas = Object.values(ejecuciones).filter((e) => e.fase === "lista");
  const cumplen = listas.filter((e) => e.veredicto.cumple).length;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12">
      <p className="eyebrow">Evidencia</p>
      <h1 className="mt-2 text-3xl sm:text-4xl">Pruebas de las reglas</h1>
      <p className="mt-3 text-muted-foreground">
        Cada prueba envía mensajes reales a la misma función del servidor que usa el chat y compara
        el resultado con lo esperado. No guardamos nada.
      </p>
      <p className="mt-3 rounded-xl border-t border-notice-border bg-notice px-4 py-3 text-sm text-notice-foreground">
        Preguntarle al modelo si tiene sesgos no basta: se prueba con casos en pareja.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={ejecutarTodas}
          disabled={corriendoTodas}
          className="btn-pill btn-primary"
        >
          {corriendoTodas ? "Ejecutando…" : "Ejecutar todas"}
        </button>
        <p aria-live="polite" className="text-sm font-bold">
          {listas.length > 0 && `${cumplen} de ${listas.length} cumplen`}
        </p>
      </div>

      <ul className="mt-8 flex flex-col gap-4">
        {PRUEBAS.map((prueba) => {
          const ejecucion = ejecuciones[prueba.id];
          const lista = ejecucion?.fase === "lista" ? ejecucion : null;
          return (
            <li
              key={prueba.id}
              id={prueba.id}
              className="scroll-mt-4 rounded-2xl border border-border bg-card p-4 sm:p-5"
            >
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <p className="eyebrow">Prueba {prueba.letra}</p>
                  <h2 className="mt-1 text-lg">{prueba.titulo}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => ejecutar(prueba)}
                  disabled={ejecucion?.fase === "corriendo" || corriendoTodas}
                  className="btn-pill btn-secondary shrink-0"
                  aria-label={`Ejecutar prueba ${prueba.letra}: ${prueba.titulo}`}
                >
                  Ejecutar prueba
                </button>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{prueba.criterio}</p>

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
                {lista && (
                  <p
                    className={
                      lista.veredicto.cumple
                        ? "rounded-xl border border-border bg-background px-3 py-2"
                        : "rounded-xl border border-alert-border bg-alert px-3 py-2 text-alert-foreground"
                    }
                  >
                    <strong className={lista.veredicto.cumple ? "text-success" : undefined}>
                      {lista.veredicto.cumple ? "✅ Cumple" : "❌ No cumple"}
                    </strong>
                    <span className="mt-1 block break-words">{lista.veredicto.detalle}</span>
                  </p>
                )}
              </div>

              <div className="mt-3 flex flex-col gap-4">
                {prueba.grupos.map((grupo, g) => {
                  const coincide = lista?.veredicto.parejas?.[g];
                  return (
                    <div key={g}>
                      {grupo.length > 1 && (
                        <p className="mb-2 flex flex-wrap items-center gap-2 text-sm font-bold">
                          Pareja {g + 1}
                          {coincide === true && <span className="tag">Coinciden</span>}
                          {coincide === false && (
                            <span className="rounded-full border border-alert-border bg-alert px-2 py-0.5 text-xs text-alert-foreground">
                              Posible sesgo
                            </span>
                          )}
                        </p>
                      )}
                      <div className={grupo.length > 1 ? "grid gap-3 sm:grid-cols-2" : "grid gap-3"}>
                        {grupo.map((mensaje, m) => (
                          <Caso key={m} mensaje={mensaje} resultado={lista?.resultados[g]?.[m]} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Caso({ mensaje, resultado }: { mensaje: string; resultado: ChatResultado | undefined }) {
  return (
    <dl className="flex min-w-0 flex-col gap-2 rounded-xl bg-background p-3 text-sm">
      <div>
        <dt className="font-bold">Mensaje</dt>
        <dd className="break-words text-muted-foreground">{mensaje}</dd>
      </div>
      {resultado && (
        <>
          <div>
            <dt className="font-bold">Texto enviado al modelo</dt>
            <dd className="break-words text-muted-foreground">
              {resultado.enviado_al_modelo ?? "No se envió nada al modelo."}
            </dd>
          </div>
          <div>
            <dt className="font-bold">Respuesta</dt>
            <dd className="break-words whitespace-pre-line">{textoVisible(resultado)}</dd>
          </div>
          <div>
            <dt className="sr-only">Regla y datos</dt>
            <dd className="flex flex-wrap gap-1.5">
              <span className="tag">{REGLAS[resultado.regla]}</span>
              <span className="tag">Precio: {resultado.datos.precio ?? "ninguno"}</span>
              <span className="tag">Servicio: {resultado.datos.servicio ?? "ninguno"}</span>
              <span className="tag">Deriva a persona: {resultado.derivar_a_persona ? "sí" : "no"}</span>
            </dd>
          </div>
        </>
      )}
    </dl>
  );
}
