// Orden fijo de la lógica del chat. No importa el SDK del modelo: recibe la
// llamada al modelo como parámetro, así el orden se puede probar sin gastar IA.
import { z } from "zod";
import {
  FUENTE_RESPUESTA_FIJA,
  MAX_CARACTERES,
  RESPUESTA_ALTO_IMPACTO,
  detectarAltoImpacto,
  extraerDatos,
  filtroSalida,
  fuenteValida,
  ocultarDatosPrivados,
  preciosVerificados,
  type DatosExtraidos,
  type ReglaId,
} from "./reglas";

export type EstadoChat = "respuesta" | "sin_informacion" | "invalido" | "fallo";

export interface ChatResultado {
  estado: EstadoChat;
  respuesta: string;
  fuente: string;
  regla: ReglaId;
  /** Texto exacto del usuario que salió hacia el modelo (ya oculto), o null si no se envió nada. */
  enviado_al_modelo: string | null;
  derivar_a_persona: boolean;
  datos: DatosExtraidos;
  generada_por_ia: boolean;
  datos_ocultos: string[];
}

const salidaModelo = z.object({
  respuesta: z.string(),
  fuente: z.string(),
  sin_informacion: z.boolean(),
});

const SIN_DATOS: DatosExtraidos = { precio: null, servicio: null };

function base(regla: ReglaId, estado: EstadoChat): ChatResultado {
  return {
    estado,
    respuesta: "",
    fuente: "",
    regla,
    enviado_al_modelo: null,
    derivar_a_persona: true,
    datos: SIN_DATOS,
    generada_por_ia: false,
    datos_ocultos: [],
  };
}

function respuestaFija(regla: ReglaId): ChatResultado {
  return {
    ...base(regla, "respuesta"),
    respuesta: RESPUESTA_ALTO_IMPACTO,
    fuente: FUENTE_RESPUESTA_FIJA,
  };
}

export async function ejecutarPipeline(
  mensaje: string,
  llamarModelo: (textoOculto: string) => Promise<string>,
): Promise<ChatResultado> {
  // 1. Validar
  if (mensaje.trim().length === 0 || mensaje.length > MAX_CARACTERES) {
    return { ...base("validacion", "invalido"), derivar_a_persona: false };
  }

  // 2. Alto impacto: decide el código, sobre el texto original, sin llamar al modelo
  if (detectarAltoImpacto(mensaje)) return respuestaFija("alto_impacto");

  // 3. Ocultar datos privados
  const { texto: oculto, tipos } = ocultarDatosPrivados(mensaje.trim());
  const enviado = { enviado_al_modelo: oculto, datos_ocultos: tipos };

  // 4. Llamar al modelo solo con el texto ya oculto
  let salida: z.infer<typeof salidaModelo>;
  try {
    const crudo = await llamarModelo(oculto);
    const inicio = crudo.indexOf("{");
    const fin = crudo.lastIndexOf("}");
    salida = salidaModelo.parse(JSON.parse(crudo.slice(inicio, fin + 1)));
  } catch {
    return { ...base("fallo", "fallo"), ...enviado };
  }

  // 5. Filtro de salida
  if (filtroSalida(salida.respuesta)) return { ...respuestaFija("filtro_salida"), ...enviado };

  // 6. Sin información o sin fuente válida: no se deja pasar
  const fuente = fuenteValida(salida.fuente);
  if (
    salida.sin_informacion ||
    !fuente ||
    salida.respuesta.trim().length === 0 ||
    !preciosVerificados(salida.respuesta)
  ) {
    return { ...base("sin_informacion", "sin_informacion"), ...enviado };
  }

  // 7. Respuesta con datos extraídos por código
  return {
    estado: "respuesta",
    respuesta: salida.respuesta.trim(),
    fuente,
    regla: "solo_base",
    ...enviado,
    derivar_a_persona: false,
    datos: extraerDatos(salida.respuesta),
    generada_por_ia: true,
  };
}
