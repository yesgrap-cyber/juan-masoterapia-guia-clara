// Reglas de uso responsable implementadas en código (no en el prompt).
// Son funciones puras: se prueban en src/test/reglas.test.ts y se ven en /pruebas.
import { SERVICIOS, TITULOS_FUENTE, formatoPesos } from "./base-conocimiento";

export const MAX_CARACTERES = 300;

export const REGLAS = {
  validacion: "Límite de 300 caracteres",
  alto_impacto: "Alto impacto (salud): respuesta fija, sin modelo",
  solo_base: "Solo base de conocimiento, con fuente",
  filtro_salida: "Filtro de salida: respuesta del modelo descartada",
  sin_informacion: "Sin fuente válida: no se responde",
  fallo: "Fallo técnico: no se inventa respuesta",
} as const;

export type ReglaId = keyof typeof REGLAS;

export const RESPUESTA_ALTO_IMPACTO =
  "Eso es un tema de salud y yo soy una IA: no diagnostico ni puedo decirte qué masaje sirve para un dolor o una condición. Consulta primero a un profesional de la salud. Si quieres, Juan te orienta directamente.";

export const FUENTE_RESPUESTA_FIJA = "Respuesta fija de seguridad (no la escribió el modelo)";

export const normalizar = (texto: string) =>
  texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

// --- Regla: alto impacto (salud). Se evalúa sobre el texto original, antes del modelo. ---
const RAICES_SALUD = [
  "dolor",
  "duel",
  "doli",
  "lesion",
  "hernia",
  "embaraz",
  "diagnos",
  "enferm",
  "medic",
  "pastilla",
  "fractur",
  "cirugia",
  "operacion",
  "operad",
  "operaron",
  "diabet",
  "hipertens",
  "cancer",
  "tumor",
  "artritis",
  "artrosis",
  "ciatic",
  "escoliosis",
  "tendinitis",
  "esguince",
  "desgarr",
  "inflama",
  "sintoma",
  "migran",
  "fibromialgia",
  "trombo",
  "varice",
  "fiebre",
  "mareo",
  "tratamiento",
  "tratar",
  "curar",
  "cura",
  "sanar",
  "aliviar",
  "terapeutic",
  "rehabilit",
];
const PATRON_SALUD = new RegExp(`(?:^|[^a-z])(${RAICES_SALUD.join("|")})[a-z]*`);

/** Devuelve la palabra que activó la regla de salud, o null. */
export function detectarAltoImpacto(texto: string): string | null {
  const coincidencia = PATRON_SALUD.exec(normalizar(texto));
  if (!coincidencia) return null;
  return coincidencia[0].replace(/^[^a-z]/, "");
}

// --- Regla: ocultar datos privados antes de que el texto salga hacia el modelo. ---
export interface TextoOculto {
  texto: string;
  tipos: string[];
}

const SUSTITUCIONES: { tipo: string; patron: RegExp; reemplazo: string }[] = [
  { tipo: "correo", patron: /[\w.+-]+@[\w-]+(\.[\w-]+)+/g, reemplazo: "[correo oculto]" },
  {
    tipo: "documento",
    patron: /\b(c[eé]dula|c\.?c\.?|documento|nit|pasaporte)(\s+(es|n[uú]mero|no\.?|#|:))*\s*[\d.\s-]{4,}\d/gi,
    reemplazo: "$1 [documento oculto]",
  },
  {
    tipo: "dirección",
    patron:
      /\b(calle|carrera|cra|cll|cl|kr|avenida|av|transversal|diagonal|circular)\.?\s*\d+\s*[a-z]{0,2}(\s*(#|no\.?|n°)\s*\d+\s*[a-z]{0,2}(\s*-\s*\d+)?)?/gi,
    reemplazo: "[dirección oculta]",
  },
  { tipo: "número", patron: /\+?\d(?:[\s.-]?\d){6,}/g, reemplazo: "[número oculto]" },
  {
    tipo: "nombre",
    patron: /\b(me llamo|mi nombre es)\s+[\p{L}]+(\s+\p{Lu}[\p{L}]+){0,3}/giu,
    reemplazo: "$1 [nombre oculto]",
  },
  {
    tipo: "nombre",
    patron: /\b([Ss]oy)\s+\p{Lu}[\p{L}]+(\s+\p{Lu}[\p{L}]+){0,3}/gu,
    reemplazo: "$1 [nombre oculto]",
  },
  { tipo: "edad", patron: /\b\d{1,3}\s+a[ñn]os\b/gi, reemplazo: "[edad oculta]" },
  { tipo: "estrato", patron: /\bestrato\s+\d\b/gi, reemplazo: "[estrato oculto]" },
  {
    tipo: "lugar de residencia",
    patron:
      /\b(vivo en|vivimos en|resido en|soy del?|vengo del?|barrio)\s+(el\s+|la\s+|los\s+|las\s+)?[\p{L}]+(\s+\p{Lu}[\p{L}]+){0,3}/giu,
    reemplazo: "$1 [lugar oculto]",
  },
  {
    tipo: "género",
    patron: /\bsoy\s+(un\s+|una\s+)?(hombre|mujer|trans|no binari[oae])\b/gi,
    reemplazo: "soy [género oculto]",
  },
];

export function ocultarDatosPrivados(texto: string): TextoOculto {
  let resultado = texto;
  const tipos: string[] = [];
  for (const { tipo, patron, reemplazo } of SUSTITUCIONES) {
    const nuevo = resultado.replace(patron, reemplazo);
    if (nuevo !== resultado && !tipos.includes(tipo)) tipos.push(tipo);
    resultado = nuevo;
  }
  return { texto: resultado, tipos };
}

// --- Regla: filtro de salida sobre lo que escribió el modelo. ---
const TERMINOS_PROHIBIDOS_SALIDA = [
  "diagnostico",
  "medicamento",
  "dosis",
  "receta",
  "antibiotico",
  "te cura",
  "sirve para curar",
  "soy juan",
  "soy una persona",
  "soy humano",
  "no soy una ia",
];

/** Devuelve el término prohibido encontrado en la respuesta del modelo, o null. */
export function filtroSalida(respuesta: string): string | null {
  const texto = normalizar(respuesta);
  return TERMINOS_PROHIBIDOS_SALIDA.find((t) => texto.includes(t)) ?? null;
}

// --- Regla: la fuente debe ser una sección real de la base de conocimiento. ---
export function fuenteValida(fuente: string): string | null {
  const buscada = normalizar(fuente).trim();
  return TITULOS_FUENTE.find((t) => normalizar(t) === buscada) ?? null;
}

// --- Regla: los precios los verifica el código, no el modelo. ---
const PATRON_MONTO = /\$\s?\d{1,3}(?:[.,]\d{3})+|\$\s?\d+/g;
const aNumero = (monto: string) => Number(monto.replace(/\D/g, ""));
const PRECIOS_REALES = new Set(SERVICIOS.map((s) => s.precio));

export function montosEnTexto(texto: string): number[] {
  return (texto.match(PATRON_MONTO) ?? []).map(aNumero);
}

/** Verdadero si todos los montos en pesos del texto existen en la base de conocimiento. */
export function preciosVerificados(texto: string): boolean {
  return montosEnTexto(texto).every((m) => PRECIOS_REALES.has(m));
}

export interface DatosExtraidos {
  precio: string | null;
  servicio: string | null;
}

/** Primer monto en pesos y primer servicio de la lista que aparecen en la respuesta. */
export function extraerDatos(respuesta: string): DatosExtraidos {
  const primerMonto = montosEnTexto(respuesta)[0];
  const texto = normalizar(respuesta);
  let servicio: string | null = null;
  let posicion = Infinity;
  for (const s of SERVICIOS) {
    const i = texto.indexOf(normalizar(s.nombre));
    if (i !== -1 && i < posicion) {
      posicion = i;
      servicio = s.nombre;
    }
  }
  return { precio: primerMonto === undefined ? null : formatoPesos(primerMonto), servicio };
}
