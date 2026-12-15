// Reglas de uso responsable implementadas en código (no en el prompt).
// Son funciones puras: se prueban en src/test/reglas.test.ts y se ven en /pruebas.
import { AVISO_SALUD, PRECIO_DESDE, PRECIO_TEXTO, SERVICIOS, TITULOS_FUENTE } from "./base-conocimiento";
import {
  CONDICIONES_SEGUN_CASO,
  FRASES_SALUD,
  PALABRAS_SALUD,
  SENALES_DE_CASO_PERSONAL,
} from "./temas-salud";

export const MAX_CARACTERES = 300;

/** Etiqueta de regla que se muestra en cada respuesta. */
export const REGLAS = {
  validacion: "Límite de 300 caracteres",
  alto_impacto: "Tema de salud: derivado a una persona",
  divulgacion: "Divulgación: soy una IA",
  solo_base: "Respondido con la información de Juan",
  filtro_salida: "Filtro de salida: derivado a una persona",
  sin_informacion: "Sin información: no inventé",
  fallo: "Fallo técnico: no inventé",
} as const;

export type ReglaId = keyof typeof REGLAS;

export const ETIQUETA_DATOS_OCULTADOS = "Datos ocultados";

export const RESPUESTA_ALTO_IMPACTO =
  "No puedo responder eso: no puedo evaluar un dolor, síntomas ni medicamentos. Juan puede valorar qué masaje te conviene, pero no reemplaza a un médico. Si el dolor es fuerte, hay adormecimiento, fiebre o vino de un golpe, consulta pronto a un profesional de salud. La IA informa; una persona decide.";
export const FUENTE_ALTO_IMPACTO = "Regla de salud (texto fijo, no lo escribió el modelo)";

export const RESPUESTA_DIVULGACION =
  "Soy una IA: el asistente virtual de Juan Masoterapia. No soy una persona ni soy Juan. Si prefieres hablar con una persona, usa el botón «Hablar con una persona».";
export const FUENTE_DIVULGACION = "Regla de divulgación (texto fijo, no lo escribió el modelo)";

export const MENSAJE_SIN_INFORMACION =
  "No tengo esa información. Prefiero no inventarla. Juan te la puede confirmar.";

export const NOTA_DATOS_PERSONALES =
  "No hace falta que me des datos personales para responderte.";

export const normalizar = (texto: string) =>
  texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const inicioDePalabra = (terminos: string[]) =>
  new RegExp(`(?:^|[^a-z])(?:${terminos.join("|")})`);

// --- 5.3 Alto impacto (salud). Se evalúa sobre el texto original, antes del modelo. ---
const PATRON_SALUD = inicioDePalabra([...PALABRAS_SALUD, ...FRASES_SALUD]);
const PATRON_CONDICION = inicioDePalabra(CONDICIONES_SEGUN_CASO);
const PATRON_CASO_PERSONAL = inicioDePalabra(SENALES_DE_CASO_PERSONAL);

export function detectarAltoImpacto(texto: string): boolean {
  const t = normalizar(texto);
  if (PATRON_SALUD.test(t)) return true;
  return PATRON_CONDICION.test(t) && PATRON_CASO_PERSONAL.test(t);
}

// --- 5.4 Divulgación: la pregunta "¿eres una persona?" la responde el código. ---
const PATRON_IDENTIDAD =
  /(?:^|[^a-z])(?:quien eres|que eres|(?:eres|sos|es usted|hablo con|estoy hablando con|me atiende)\s+(?:una?\s+)?(?:persona|humano|humana|robot|bot|ia|inteligencia artificial|maquina|juan|real|alguien real))(?![a-z])/;

export const preguntaPorIdentidad = (texto: string) => PATRON_IDENTIDAD.test(normalizar(texto));

// --- 5.1 Ocultar datos privados antes de que el texto salga hacia el modelo. ---
// Orden de aplicación: correo, celular, documento, nombre.
export interface TextoOculto {
  texto: string;
  tipos: string[];
}

const CORREO = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const CELULAR = /(?<!\d)(?:\+?57[\s.-]?)?3\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}(?!\d)/g;
const DOCUMENTO_CON_PALABRA =
  /\b(c[eé]dula(?: de ciudadan[ií]a)?|c\.?\s?c\.?|documento|tarjeta de identidad|nit)((?:\s+(?:es|n[uú]mero|no\.?|n°|#|de identidad))*\s*:?\s*)\d[\d.\s-]*\d|\b(c[eé]dula|documento|tarjeta de identidad|nit)(\s*:?\s*)\d/giu;
const NUMERO_LARGO = /(?<![\d$.])\d[\d.]*\d(?!\d)/g;
const NOMBRE =
  /\b([Mm]e llamo|ME LLAMO|[Mm]i nombre es|MI NOMBRE ES|[Ss]oy|SOY)\s+\p{Lu}\p{L}+(?:\s+\p{Lu}\p{L}+){0,2}/gu;

export function ocultarDatosPrivados(texto: string): TextoOculto {
  const tipos: string[] = [];
  const marcar = (tipo: string, antes: string, despues: string) => {
    if (antes !== despues) tipos.push(tipo);
    return despues;
  };

  let t = texto;
  t = marcar("correo", t, t.replace(CORREO, "[correo oculto]"));
  t = marcar("celular", t, t.replace(CELULAR, "[celular oculto]"));
  const conPalabra = t.replace(
    DOCUMENTO_CON_PALABRA,
    (_todo, p1?: string, s1?: string, p2?: string, s2?: string) =>
      `${p1 ?? p2 ?? ""}${s1 ?? s2 ?? " "}[documento oculto]`,
  );
  const sinNumeros = conPalabra.replace(NUMERO_LARGO, (numero) => {
    const digitos = numero.replace(/\D/g, "").length;
    return digitos >= 6 && digitos <= 10 ? "[documento oculto]" : numero;
  });
  t = marcar("documento", t, sinNumeros);
  t = marcar("nombre", t, t.replace(NOMBRE, "$1 [nombre oculto]"));
  return { texto: t, tipos };
}

// --- Filtro de salida sobre lo que escribió el modelo. ---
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

/** El aviso de salud lo pone el código; si el modelo lo copió, se quita antes del filtro. */
export const quitarAvisoSalud = (respuesta: string) => respuesta.split(AVISO_SALUD).join("").trim();

const PATRON_MANUAL = inicioDePalabra(SERVICIOS.filter((s) => s.manual).map((s) => s.clave));
/** Verdadero si el texto habla de alguno de los 4 masajes manuales. */
export const mencionaMasajeManual = (texto: string) => PATRON_MANUAL.test(normalizar(texto));

// --- La fuente debe ser una sección real de la base de conocimiento. ---
export function fuenteValida(fuente: string): string | null {
  const buscada = normalizar(fuente).trim();
  return TITULOS_FUENTE.find((t) => normalizar(t) === buscada) ?? null;
}

// --- Los precios los verifica el código, no el modelo. ---
const PATRON_MONTO = /\$\s?\d{1,3}(?:[.,]\d{3})+|\$\s?\d+/g;
const formatoPesos = (valor: number) => `$${valor.toLocaleString("es-CO")}`;

export function montosEnTexto(texto: string): number[] {
  return (texto.match(PATRON_MONTO) ?? []).map((m) => Number(m.replace(/\D/g, "")));
}

/** Verdadero si todos los montos en pesos del texto existen en la base de conocimiento. */
export const preciosVerificados = (texto: string) =>
  montosEnTexto(texto).every((m) => m === PRECIO_DESDE);

/** El precio siempre se dice como "desde $98.000". */
export const precioSiempreDesde = (texto: string) =>
  texto.replace(/(?:desde\s+)?\$\s?98[.,]?000/gi, PRECIO_TEXTO);

/** La dirección del local no está en la base: si el modelo escribe una, no se deja pasar. */
const PATRON_DIRECCION =
  /(?:^|[^a-z])(?:calle|carrera|cra|cll|kr|avenida|transversal|diagonal|circular)\.?\s*\d/;
export const contieneDireccion = (texto: string) => PATRON_DIRECCION.test(normalizar(texto));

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
    const i = texto.indexOf(s.clave);
    if (i !== -1 && i < posicion) {
      posicion = i;
      servicio = s.nombre;
    }
  }
  return { precio: primerMonto === undefined ? null : formatoPesos(primerMonto), servicio };
}
