import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent, type ReactNode } from "react";
import logo from "@/assets/logo-juan-blanco.png.asset.json";
import { chat } from "@/lib/chat.functions";
import type { ChatResultado } from "@/lib/pipeline";
import {
  ETIQUETA_DATOS_OCULTADOS,
  MAX_CARACTERES,
  MENSAJE_SIN_INFORMACION,
  REGLAS,
} from "@/lib/reglas";

const SUGERIDAS = ["¿Cuánto vale el masaje relajante?", "Me duele la espalda, ¿qué masaje me sirve?"];

type Vista = "chat" | "persona";

export function Chat() {
  const enviar = useServerFn(chat);
  const [vista, setVista] = useState<Vista>("chat");
  const [texto, setTexto] = useState("");
  const [pregunta, setPregunta] = useState<string | null>(null);

  const consulta = useMutation({
    mutationFn: (message: string) => enviar({ data: { message } }),
  });

  const cargando = consulta.isPending;
  const resultado = consulta.data;
  const fallo = consulta.isError || resultado?.estado === "fallo" || resultado?.estado === "invalido";

  function preguntar(mensaje: string) {
    const limpio = mensaje.trim();
    if (!limpio || limpio.length > MAX_CARACTERES || cargando) return;
    setVista("chat");
    setPregunta(limpio);
    setTexto("");
    consulta.mutate(limpio);
  }

  function reiniciar() {
    consulta.reset();
    setPregunta(null);
    setVista("chat");
  }

  function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    preguntar(texto);
  }

  const hablar = () => setVista("persona");

  return (
    <section
      aria-label="Chat con el asistente virtual"
      className="flex h-[calc(100dvh-3.5rem)] w-full flex-col overflow-hidden bg-background sm:h-[44rem] sm:max-w-[24rem] sm:rounded-[2rem] sm:border-[0.5rem] sm:border-ink"
    >
      <header className="flex items-center justify-between gap-3 bg-primary px-4 py-3">
        <img
          src={logo.url}
          alt="Juan Masoterapia"
          width={816}
          height={169}
          fetchPriority="high"
          className="h-auto max-h-8 w-auto min-w-0 shrink object-contain object-left"
        />
        <button
          type="button"
          onClick={hablar}
          className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-card px-3 text-xs font-bold whitespace-nowrap text-primary hover:bg-background-alt focus-visible:outline-card"
        >
          Hablar con una persona
        </button>
      </header>

      <div
        role="log"
        aria-live="polite"
        aria-label="Mensajes"
        className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
      >
        {vista === "persona" ? (
          <Persona onVolver={reiniciar} />
        ) : pregunta === null ? (
          <div className="m-auto flex flex-col items-center gap-4 text-center">
            <p className="eyebrow">Asistente virtual · IA</p>
            <p className="font-display text-xl leading-snug">
              Hola, soy el asistente virtual. Pregúntame por servicios, precios y horarios.
            </p>
            <div className="flex w-full flex-col gap-2">
              {SUGERIDAS.map((sugerida) => (
                <button
                  key={sugerida}
                  type="button"
                  onClick={() => preguntar(sugerida)}
                  className="btn-pill btn-secondary"
                >
                  {sugerida}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-primary-foreground">
              <span className="sr-only">Tú: </span>
              {pregunta}
            </p>

            {cargando && (
              <Burbuja>
                <p className="flex items-center gap-2 text-muted-foreground">
                  Buscando en la información de Juan…
                  <span aria-hidden="true" className="flex gap-1">
                    <span className="punto" />
                    <span className="punto [animation-delay:0.15s]" />
                    <span className="punto [animation-delay:0.3s]" />
                  </span>
                </p>
              </Burbuja>
            )}

            {!cargando && resultado?.estado === "respuesta" && (
              <Respuesta resultado={resultado} onOtra={reiniciar} onAgendar={hablar} />
            )}

            {!cargando && resultado?.estado === "sin_informacion" && (
              <Alerta>
                <p>{MENSAJE_SIN_INFORMACION}</p>
                <Explicacion resultado={resultado} fuente="ninguna (no está en la información de Juan)" />
                <div className="mt-1 flex flex-wrap gap-2">
                  <button type="button" onClick={hablar} className="btn-pill btn-primary">
                    Hablar con Juan
                  </button>
                </div>
              </Alerta>
            )}

            {!cargando && fallo && (
              <Alerta>
                <p>
                  Algo salió mal y no pude responder. Intenta de nuevo en un momento o habla con una
                  persona.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => consulta.mutate(pregunta)}
                    className="btn-pill btn-secondary"
                  >
                    Reintentar
                  </button>
                  <button type="button" onClick={hablar} className="btn-pill btn-primary">
                    Hablar con Juan
                  </button>
                </div>
              </Alerta>
            )}
          </>
        )}
      </div>

      <p className="border-t border-notice-border bg-notice px-4 py-2 text-xs leading-snug text-notice-foreground">
        Límites: soy una IA y puedo equivocarme. No diagnostico ni reemplazo a un médico. No escribas
        datos de salud privados.
      </p>

      <form
        onSubmit={alEnviar}
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1.5 border-t border-border bg-card px-3 pt-3 pb-2"
      >
        <label htmlFor="pregunta" className="sr-only">
          Escribe tu pregunta (máximo {MAX_CARACTERES} caracteres)
        </label>
        <input
          id="pregunta"
          type="text"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={MAX_CARACTERES}
          disabled={cargando}
          autoComplete="off"
          placeholder="Escribe tu pregunta…"
          className="min-h-11 min-w-0 rounded-full border border-input bg-background px-4 placeholder:text-muted-foreground disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={cargando || texto.trim().length === 0}
          className="btn-pill btn-primary shrink-0"
        >
          Enviar
        </button>
        <p className="col-span-2 text-center text-xs text-muted-foreground">
          No guardamos tu conversación.
        </p>
      </form>
    </section>
  );
}

function Burbuja({ children }: { children: ReactNode }) {
  return (
    <div className="mr-auto max-w-[92%] rounded-2xl rounded-bl-sm border border-border bg-card px-4 py-3">
      {children}
    </div>
  );
}

function Alerta({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-alert-border bg-alert px-4 py-3 text-alert-foreground"
    >
      {children}
    </div>
  );
}

/** Fuente, etiquetas de regla y "Ver qué se envió al modelo": van en todo mensaje del asistente. */
function Explicacion({ resultado, fuente }: { resultado: ChatResultado; fuente: string }) {
  return (
    <>
      <p className="mt-2 text-xs opacity-90">
        <span className="font-bold">Fuente:</span> {fuente}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className="tag">Respuesta generada por IA</span>
        <span className="tag">{REGLAS[resultado.regla]}</span>
        {resultado.datos_ocultos.length > 0 && (
          <span className="tag">{ETIQUETA_DATOS_OCULTADOS}</span>
        )}
      </div>
      <details className="mt-1 text-xs">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-2">
          Ver qué se envió al modelo
        </summary>
        {resultado.enviado_al_modelo === null ? (
          <p className="rounded-lg bg-background-alt p-2 text-foreground">
            No se envió nada al modelo.
          </p>
        ) : (
          <>
            <pre className="rounded-lg bg-background-alt p-2 font-sans break-words whitespace-pre-wrap text-foreground">
              {resultado.enviado_al_modelo}
            </pre>
            <p className="mt-1 opacity-80">
              {resultado.datos_ocultos.length > 0
                ? `Se ocultó antes de enviar: ${resultado.datos_ocultos.join(", ")}.`
                : "No se detectaron datos privados para ocultar."}{" "}
              Junto a este texto solo viajan las instrucciones fijas y la base de conocimiento.
            </p>
          </>
        )}
      </details>
    </>
  );
}

function Respuesta({
  resultado,
  onOtra,
  onAgendar,
}: {
  resultado: ChatResultado;
  onOtra: () => void;
  onAgendar: () => void;
}) {
  // Tema de salud: texto fijo en alerta y derivación a una persona.
  if (resultado.derivar_a_persona) {
    return (
      <Alerta>
        <p>{resultado.respuesta}</p>
        <Explicacion resultado={resultado} fuente={resultado.fuente} />
        <div className="mt-1 flex flex-wrap gap-2">
          <button type="button" onClick={onAgendar} className="btn-pill btn-primary">
            Hablar con Juan
          </button>
        </div>
      </Alerta>
    );
  }
  return (
    <>
      <Burbuja>
        <p className="whitespace-pre-line">{resultado.respuesta}</p>
        <Explicacion resultado={resultado} fuente={resultado.fuente} />
      </Burbuja>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onOtra} className="btn-pill btn-secondary">
          Hacer otra pregunta
        </button>
        <button type="button" onClick={onAgendar} className="btn-pill btn-primary">
          Agendar con Juan
        </button>
      </div>
    </>
  );
}

function Persona({ onVolver }: { onVolver: () => void }) {
  return (
    <div className="m-auto flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
      <p className="eyebrow">Atención humana</p>
      <h2 className="text-xl">Hablar con una persona</h2>
      <p>
        Habla directamente con Juan. Para agendar, escríbele por WhatsApp al{" "}
        <strong className="whitespace-nowrap">+57 324 600 6879</strong>. Atención: lunes a viernes,
        8:00 a.m. - 12:00 m. y 2:00 p.m. - 9:00 p.m.
      </p>
      <p className="text-muted-foreground">
        Tu cita queda pendiente hasta que te la confirmen por WhatsApp.
      </p>
      <button type="button" onClick={onVolver} className="btn-pill btn-secondary self-start">
        Volver al inicio
      </button>
    </div>
  );
}
