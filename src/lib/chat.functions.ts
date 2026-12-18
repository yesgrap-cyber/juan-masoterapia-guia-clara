import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { llamarModelo } from "./chat.server";
import { ejecutarPipeline } from "./pipeline";

// Función de servidor "chat": recibe { message } y aplica las reglas en orden fijo.
// No guarda ni registra los mensajes en ningún lado.
export const chat = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ message: z.string().max(5000) }).parse(d))
  .handler(async ({ data }) => {
    // DIAGNÓSTICO TEMPORAL (se quita cuando funcione): si el modelo falla, el motivo
    // viaja en el campo "fuente". Nunca incluye la llave ni datos del usuario.
    let motivo = "";
    let crudo = "";
    const resultado = await ejecutarPipeline(data.message, async (texto) => {
      try {
        crudo = await llamarModelo(texto);
        return crudo;
      } catch (e) {
        motivo = e instanceof Error ? e.message : String(e);
        throw e;
      }
    });
    if (resultado.estado !== "fallo") return resultado;
    return { ...resultado, fuente: `DIAG error=[${motivo}] crudo=[${crudo.slice(0, 160)}]` };
  });
