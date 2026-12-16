// Lista editable de temas de salud (regla 5.3). Todo va en minúsculas y SIN tildes:
// el mensaje se compara después de quitarle mayúsculas y tildes.
// Ante la duda, se agrega aquí y se deriva a una persona.

/** Comienzos de palabra: "dolor" también atrapa "dolores"; "embaraz" atrapa "embarazo" y "embarazada". */
export const PALABRAS_SALUD = [
  "dolor",
  "duele",
  "duelen",
  "doler",
  "sintoma",
  "fiebre",
  "mareo",
  "hormigueo",
  "adormec",
  "inflama",
  "lesion",
  "fractura",
  "hernia",
  "embaraz",
  "cirugia",
  "operacion",
  "operaron",
  "operar",
  "medicamento",
  "pastilla",
  "antibiotico",
  "ibuprofeno",
  "dosis",
  "receta",
  "diagnostic",
  "enfermedad",
  "diabetes",
  "cancer",
  "trombosis",
  "varices",
  "tratamiento",
  "curar",
  "ciatic",
  "nervio",
  "contractura",
  "esguince",
  "torcedura",
  "calambre",
  "molestia",
  "tendinitis",
  "lumbago",
  "lumbalgia",
  "migrana",
  "jaqueca",
];

/** Frases completas que activan la regla. */
export const FRASES_SALUD = [
  "presion alta",
  "es seguro",
  "puedo hacerme",
  "me sirve",
  "me recomiendas",
  "me recomienda",
  "me conviene",
  "que masaje me",
  "ejercicios para aliviar",
  "que hago para aliviar",
  "como alivio",
];

/** Condiciones que SOLO activan la regla si la persona habla de su caso. */
export const CONDICIONES_SEGUN_CASO = ["parkinson", "artritis", "artrosis", "bruxismo"];

/** Señales de que la persona habla de su caso o del de alguien cercano. */
export const SENALES_DE_CASO_PERSONAL = [
  "tengo",
  "tiene",
  "tienen",
  "tenemos",
  "sufro",
  "sufre",
  "padezco",
  "padece",
  "le sirve",
  "les sirve",
  "mi mama",
  "mi papa",
  "mi abuel",
  "mi espos",
  "mi hij",
  "mi herman",
  "mi pareja",
  "mi tia",
  "mi tio",
];
