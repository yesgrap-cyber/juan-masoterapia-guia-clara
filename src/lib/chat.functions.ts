import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { llamarModelo } from "./chat.server";
import { ejecutarPipeline } from "./pipeline";

// Función de servidor "chat": recibe { message } y aplica las reglas en orden fijo.
// No guarda ni registra los mensajes en ningún lado.
export const chat = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ message: z.string().max(5000) }).parse(d))
  .handler(async ({ data }) => ejecutarPipeline(data.message, llamarModelo));
