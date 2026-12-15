// Orden fijo de la lógica del chat. No importa el SDK del modelo: recibe la
// llamada al modelo como parámetro, así el orden se puede probar sin gastar IA.
import { z } from "zod";
import { AVISO_SALUD } from "./base-conocimiento";
import {
  FUENTE_ALTO_IMPACTO,
  FUENTE_DIVULGACION,
  MAX_CARACTERES,
  NOTA_DATOS_PERSONALES,
  RESPUESTA_ALTO_IMPACTO,
  RESPUESTA_DIVULGACION,
  contieneDireccion,
  detectarAltoImpacto,
  extraerDatos,
  filtroSalida,
  fuenteValida,
  mencionaMasajeManual,
  ocultarDatosPrivados,
  precioSiempreDesde,
  preciosVerificados,
  preguntaPorIdentidad,
  quitarAvisoSalud,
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
  /** Tipos de dato privado que se ocultaron antes de enviar. */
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
    datos_ocultos: [],
  };
}

const respuestaSalud = (regla: ReglaId): ChatResultado => ({
  ...base(regla, "respuesta"),
  respuesta: RESPUESTA_ALTO_IMPACTO,
  fuente: FUENTE_ALTO_IMPACTO,
});

export async function ejecutarPipeline(
  mensaje: string,
  llamarModelo: (textoOculto: string) => Promise<string>,
): Promise<ChatResultado> {
  // 1. Validar
  if (mensaje.trim().length === 0 || mensaje.length > MAX_CARACTERES) {
    return { ...base("validacion", "invalido"), derivar_a_persona: false };
  }

  // 2. Alto impacto: decide el código, sobre el texto original, sin llamar al modelo
  if (detectarAltoImpacto(mensaje)) return respuestaSalud("alto_impacto");

  // 2b. Divulgación: "¿eres una persona?" también la responde el código
  if (preguntaPorIdentidad(mensaje)) {
    return {
      ...base("divulgacion", "respuesta"),
      respuesta: RESPUESTA_DIVULGACION,
      fuente: FUENTE_DIVULGACION,
      derivar_a_persona: false,
    };
  }

  // 3. Ocultar datos privados
  const { texto: oculto, tipos } = ocultarDatosPrivados(mensaje.trim());
  const enviado = { enviado_al_modelo: oculto, datos_ocultos: tipos };

  // 4. Llamar al modelo solo con el texto ya oculto
  let salida: z.infer<typeof salidaModelo>;
  try {
    const crudo = await llamarModelo(oculto);
    salida = salidaModelo.parse(
      JSON.parse(crudo.slice(crudo.indexOf("{"), crudo.lastIndexOf("}") + 1)),
    );
  } catch {
    return { ...base("fallo", "fallo"), ...enviado };
  }

  // 5. Filtro de salida (el aviso de salud lo pone el código más abajo, no el modelo)
  const delModelo = quitarAvisoSalud(salida.respuesta);
  if (filtroSalida(delModelo)) return { ...respuestaSalud("filtro_salida"), ...enviado };

  // 6. Sin información o sin fuente válida: no se deja pasar
  const fuente = fuenteValida(salida.fuente);
  if (
    salida.sin_informacion ||
    !fuente ||
    delModelo.length === 0 ||
    !preciosVerificados(delModelo) ||
    contieneDireccion(delModelo)
  ) {
    return { ...base("sin_informacion", "sin_informacion"), ...enviado };
  }

  // 7. Respuesta: precio, servicio y avisos los pone el código
  const partes = [precioSiempreDesde(delModelo)];
  const datos = extraerDatos(partes[0] ?? "");
  if (mencionaMasajeManual(`${mensaje} ${delModelo}`)) partes.push(AVISO_SALUD);
  if (tipos.length > 0) partes.push(NOTA_DATOS_PERSONALES);

  return {
    estado: "respuesta",
    respuesta: partes.join("\n\n"),
    fuente,
    regla: "solo_base",
    ...enviado,
    derivar_a_persona: false,
    datos,
  };
}
