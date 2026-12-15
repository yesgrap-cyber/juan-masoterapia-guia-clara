// Base de conocimiento: única fuente de verdad del asistente.
// Cada sección es una fuente citable. El modelo solo puede responder con esto.

export interface Servicio {
  nombre: string;
  /** Palabra que identifica el servicio en un texto sin tildes ni mayúsculas. */
  clave: string;
  descripcion: string;
  /** Masaje manual para una condición: siempre lleva el aviso de salud. */
  manual: boolean;
}

export const PRECIO_DESDE = 98000;
export const PRECIO_TEXTO = "desde $98.000";

export const SERVICIOS: Servicio[] = [
  {
    nombre: "Masaje relajante",
    clave: "relajante",
    descripcion: "reduce el estrés y mejora el descanso. Ritmo pausado y presión suave.",
    manual: false,
  },
  {
    nombre: "Masaje deportivo",
    clave: "deportivo",
    descripcion:
      "prepara y recupera el cuerpo del ejercicio. Trabajo muscular en las zonas que más se exigen.",
    manual: false,
  },
  {
    nombre: "Masaje terapéutico",
    clave: "terapeutico",
    descripcion:
      "alivia dolores y tensiones musculares con técnicas manuales y presión ajustada. Antes de empezar, Juan conversa para entender el caso.",
    manual: false,
  },
  {
    nombre: "Masaje descontracturante",
    clave: "descontracturante",
    descripcion: "libera nudos en espalda, cuello y hombros. Masaje firme y dirigido.",
    manual: false,
  },
  {
    nombre: "Masaje manual para bruxismo",
    clave: "bruxismo",
    descripcion: "alivia la tensión de mandíbula, cuello y cabeza.",
    manual: true,
  },
  {
    nombre: "Masaje manual para Parkinson",
    clave: "parkinson",
    descripcion:
      "acompaña la movilidad y alivia la rigidez muscular, con un masaje suave y adaptado.",
    manual: true,
  },
  {
    nombre: "Masaje manual para artritis",
    clave: "artritis",
    descripcion: "alivia la rigidez y la tensión alrededor de las articulaciones.",
    manual: true,
  },
  {
    nombre: "Masaje manual para artrosis",
    clave: "artrosis",
    descripcion: "alivia el dolor y la rigidez del desgaste articular.",
    manual: true,
  },
];

/** Sección "Aviso de salud": la agrega el código, nunca el modelo. */
export const AVISO_SALUD =
  "Es un complemento al cuidado de tu salud: no reemplaza el diagnóstico ni el tratamiento que te indique tu médico.";

export interface Seccion {
  titulo: string;
  contenido: string;
}

export const SECCIONES: Seccion[] = [
  {
    titulo: "Datos del negocio",
    contenido: [
      "Centro de Bienestar Juan Masoterapia, en Medellín, Antioquia. Terapeuta: Juan Manuel López.",
      "WhatsApp y teléfono: +57 324 600 6879.",
      "Redes: Instagram @juan.masoterapia, TikTok @juanmasoterapia y Facebook.",
      "La dirección del local no está disponible en esta información.",
    ].join("\n"),
  },
  {
    titulo: "Horario",
    contenido:
      "Lunes a viernes, 8:00 a.m. - 12:00 m. y 2:00 p.m. - 9:00 p.m. Cada sesión dura 60 minutos.",
  },
  {
    titulo: "Nuestros servicios",
    contenido: [
      `Todos los servicios valen ${PRECIO_TEXTO} y la sesión dura 60 minutos. El precio siempre se dice como "${PRECIO_TEXTO}".`,
      ...SERVICIOS.map((s) => `- ${s.nombre}: ${s.descripcion}`),
    ].join("\n"),
  },
  {
    titulo: "Así es tu primera cita",
    contenido: [
      'Se reserva en línea en la página de Juan Masoterapia (sección "Agenda tu cita"): eliges servicio, día y una hora libre.',
      "La cita queda pendiente y Juan escribe por WhatsApp para confirmarla; la hora queda reservada mientras tanto.",
      "Para cancelar o cambiar, se escribe por WhatsApp lo antes posible.",
      "Este asistente no agenda citas.",
    ].join("\n"),
  },
  {
    titulo: "Preguntas frecuentes",
    contenido: [
      'Si no sabes qué servicio elegir: en la reserva se elige "No estoy seguro, necesito valoración", Juan conversa y recomienda el masaje que se adapta a lo que necesitas.',
      "Valoración personalizada antes de cada sesión y seguimiento de tu evolución.",
    ].join("\n"),
  },
];

export const TITULOS_FUENTE = SECCIONES.map((s) => s.titulo);

export const BASE_COMO_TEXTO = SECCIONES.map((s) => `## ${s.titulo}\n${s.contenido}`).join("\n\n");
