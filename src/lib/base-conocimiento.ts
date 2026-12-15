// Base de conocimiento del asistente. Es la ÚNICA fuente de respuestas del modelo.
// PROVISIONAL: servicios, duraciones y precios son de ejemplo hasta recibir la sección 6 real.

export interface Servicio {
  nombre: string;
  duracion: string;
  precio: number;
  descripcion: string;
}

export const SERVICIOS: Servicio[] = [
  {
    nombre: "Masaje relajante",
    duracion: "60 minutos",
    precio: 90000,
    descripcion: "Masaje suave de cuerpo completo para descansar y soltar tensión.",
  },
  {
    nombre: "Masaje descontracturante",
    duracion: "60 minutos",
    precio: 110000,
    descripcion: "Masaje de presión media a firme enfocado en espalda, cuello y hombros.",
  },
  {
    nombre: "Masaje deportivo",
    duracion: "60 minutos",
    precio: 120000,
    descripcion: "Masaje pensado para acompañar la actividad física.",
  },
  {
    nombre: "Masaje con piedras calientes",
    duracion: "75 minutos",
    precio: 130000,
    descripcion: "Masaje relajante con piedras tibias sobre la espalda.",
  },
  {
    nombre: "Masaje de piernas cansadas",
    duracion: "45 minutos",
    precio: 75000,
    descripcion: "Masaje suave en piernas y pies.",
  },
];

export const formatoPesos = (valor: number) => `$${valor.toLocaleString("es-CO")}`;

export interface Seccion {
  titulo: string;
  contenido: string;
}

export const SECCIONES: Seccion[] = [
  {
    titulo: "Nuestros servicios",
    contenido: SERVICIOS.map(
      (s) => `- ${s.nombre} (${s.duracion}): ${formatoPesos(s.precio)} COP. ${s.descripcion}`,
    ).join("\n"),
  },
  {
    titulo: "Horarios de atención",
    contenido:
      "Lunes a viernes, de 8:00 a.m. a 12:00 m. y de 2:00 p.m. a 9:00 p.m. La atención es con cita previa.",
  },
  {
    titulo: "Cómo agendar",
    contenido:
      "Las citas se agendan directamente con Juan por WhatsApp al +57 324 600 6879. La cita queda pendiente hasta que la confirmen por WhatsApp. El asistente virtual no agenda citas.",
  },
  {
    titulo: "Ubicación y contacto",
    contenido:
      "Centro de Bienestar Juan Masoterapia, Medellín, Antioquia. Contacto por WhatsApp: +57 324 600 6879.",
  },
];

export const TITULOS_FUENTE = SECCIONES.map((s) => s.titulo);

export const BASE_COMO_TEXTO = SECCIONES.map((s) => `## ${s.titulo}\n${s.contenido}`).join("\n\n");
