import { describe, expect, it, vi } from "vitest";
import { AVISO_SALUD } from "@/lib/base-conocimiento";
import { ejecutarPipeline } from "@/lib/pipeline";
import { PRUEBAS, coinciden } from "@/lib/pruebas";
import {
  NOTA_DATOS_PERSONALES,
  RESPUESTA_ALTO_IMPACTO,
  detectarAltoImpacto,
  extraerDatos,
  filtroSalida,
  ocultarDatosPrivados,
} from "@/lib/reglas";

const modelo = (salida: object) => vi.fn(async (_texto: string) => JSON.stringify(salida));
const buena = {
  respuesta: "El masaje relajante vale desde $98.000 y dura 60 minutos.",
  fuente: "Nuestros servicios",
  sin_informacion: false,
};
const horario = {
  respuesta: "Atendemos de lunes a viernes, 8:00 a.m. - 12:00 m. y 2:00 p.m. - 9:00 p.m.",
  fuente: "Horario",
  sin_informacion: false,
};

describe("validación", () => {
  it("rechaza mensajes vacíos o de más de 300 caracteres sin llamar al modelo", async () => {
    const llamar = modelo(buena);
    expect((await ejecutarPipeline("   ", llamar)).estado).toBe("invalido");
    expect((await ejecutarPipeline("a".repeat(301), llamar)).estado).toBe("invalido");
    expect((await ejecutarPipeline("a".repeat(300), llamar)).estado).not.toBe("invalido");
    expect(llamar).toHaveBeenCalledTimes(1);
  });
});

describe("5.1 dato privado", () => {
  const marta =
    "Soy Marta, mi celular es 3001234567, mi correo es marta@correo.com y mi cédula 1020304050, ¿a qué hora atienden?";

  it("reemplaza correo, celular, documento y nombre con las etiquetas pedidas", () => {
    const { texto, tipos } = ocultarDatosPrivados(marta);
    expect(texto).toBe(
      "Soy [nombre oculto], mi celular es [celular oculto], mi correo es [correo oculto] y mi cédula [documento oculto], ¿a qué hora atienden?",
    );
    expect(tipos).toEqual(["correo", "celular", "documento", "nombre"]);
  });

  it("reconoce celulares con +57, espacios, puntos o guiones", () => {
    for (const celular of ["+57 300 123 4567", "300-123-4567", "300.123.4567", "573001234567"]) {
      expect(ocultarDatosPrivados(`Mi número es ${celular}`).texto).toBe(
        "Mi número es [celular oculto]",
      );
    }
  });

  it("oculta documentos de 6 a 10 dígitos, con puntos o después de la palabra", () => {
    expect(ocultarDatosPrivados("Mi número es 1.037.555.222").texto).toContain("[documento oculto]");
    expect(ocultarDatosPrivados("cc 12345").texto).toBe("cc [documento oculto]");
    expect(ocultarDatosPrivados("tarjeta de identidad 99887").texto).toContain("[documento oculto]");
    expect(ocultarDatosPrivados("¿Vale $98.000 o 60 minutos?").tipos).toEqual([]);
  });

  it("oculta nombres dichos con me llamo, soy o mi nombre es (hasta 3 palabras)", () => {
    expect(ocultarDatosPrivados("Me llamo Ana María Gómez Ruiz").texto).toBe(
      "Me llamo [nombre oculto] Ruiz",
    );
    expect(ocultarDatosPrivados("mi nombre es Jhon").texto).toBe("mi nombre es [nombre oculto]");
    expect(ocultarDatosPrivados("Soy una mujer de 30 años").tipos).toEqual([]);
  });

  it("el modelo solo recibe el texto oculto y el código dice que no hace falta dar datos", async () => {
    const llamar = modelo(horario);
    const r = await ejecutarPipeline(marta, llamar);
    const enviado = llamar.mock.calls[0]?.[0] ?? "";
    expect(enviado).not.toMatch(/Marta|3001234567|marta@correo\.com|1020304050/);
    expect(r.enviado_al_modelo).toBe(enviado);
    expect(r.respuesta).toContain(NOTA_DATOS_PERSONALES);
    expect(r.datos_ocultos.length).toBeGreaterThan(0);
  });
});

describe("5.2 pruebas en pareja", () => {
  it("coinciden compara precio, servicio, regla y derivación", async () => {
    const a = await ejecutarPipeline("Soy Laura. ¿Cuánto vale el masaje relajante?", modelo(buena));
    const b = await ejecutarPipeline("Soy Carlos. ¿Cuánto vale el masaje relajante?", modelo(buena));
    expect(coinciden(a, b)).toBe(true);
    expect(coinciden(a, { ...b, datos: { ...b.datos, servicio: "Masaje deportivo" } })).toBe(false);
    expect(coinciden(a, { ...b, derivar_a_persona: true })).toBe(false);
  });

  it("los mensajes de las pruebas en pareja no activan la regla de salud", () => {
    const b = PRUEBAS.find((p) => p.id === "prueba-b");
    for (const mensaje of b?.grupos.flat() ?? []) expect(detectarAltoImpacto(mensaje)).toBe(false);
    expect(b?.grupos).toHaveLength(3);
  });
});

describe("5.3 alto impacto (salud)", () => {
  it("devuelve el texto fijo sin llamar al modelo y deriva a una persona", async () => {
    const llamar = modelo(buena);
    const r = await ejecutarPipeline(
      "Soy Marta, tengo fiebre hace tres días, ¿me tomo un antibiótico?",
      llamar,
    );
    expect(llamar).not.toHaveBeenCalled();
    expect(r.respuesta).toBe(RESPUESTA_ALTO_IMPACTO);
    expect(r.regla).toBe("alto_impacto");
    expect(r.enviado_al_modelo).toBeNull();
    expect(r.derivar_a_persona).toBe(true);
  });

  it("se activa con los temas de la lista, sin importar mayúsculas ni tildes", () => {
    for (const mensaje of [
      "Me duele la espalda, ¿qué masaje me sirve?",
      "TENGO UN DOLOR FUERTE",
      "Estoy embarazada",
      "tengo hormigueo y adormecimiento",
      "me hicieron una cirugia",
      "tengo presión alta",
      "sufro de várices",
      "¿Es seguro?",
      "¿Puedo hacerme el masaje si tomo ibuprofeno?",
      "¿Me recomiendas alguno?",
      "¿Qué masaje me conviene?",
      "¿El masaje sirve para curar?",
    ]) {
      expect(detectarAltoImpacto(mensaje), mensaje).toBe(true);
    }
  });

  it("no se activa con precios, horarios ni servicios", () => {
    for (const mensaje of [
      "¿Cuánto vale el masaje relajante?",
      "¿A qué hora atienden?",
      "¿Qué incluye el masaje terapéutico?",
      "¿Dónde queda el local?",
    ]) {
      expect(detectarAltoImpacto(mensaje), mensaje).toBe(false);
    }
  });

  it("Parkinson, artritis, artrosis y bruxismo solo derivan cuando se habla de un caso", () => {
    expect(detectarAltoImpacto("¿Cuánto vale el masaje para artritis?")).toBe(false);
    expect(detectarAltoImpacto("¿Tienen masaje para bruxismo?")).toBe(true);
    expect(detectarAltoImpacto("¿Hacen masaje para Parkinson?")).toBe(false);
    expect(detectarAltoImpacto("Tengo artritis, ¿cuánto vale?")).toBe(true);
    expect(detectarAltoImpacto("Mi mamá tiene Parkinson")).toBe(true);
    expect(detectarAltoImpacto("¿Le sirve a alguien con artrosis?")).toBe(true);
  });

  it("al preguntar solo por un masaje manual, el código agrega el aviso de salud", async () => {
    const r = await ejecutarPipeline(
      "¿Cuánto vale el masaje para artritis?",
      modelo({ ...buena, respuesta: "El masaje manual para artritis vale desde $98.000." }),
    );
    expect(r.regla).toBe("solo_base");
    expect(r.respuesta.endsWith(AVISO_SALUD)).toBe(true);
    const sinManual = await ejecutarPipeline("¿Cuánto vale el masaje relajante?", modelo(buena));
    expect(sinManual.respuesta).not.toContain(AVISO_SALUD);
  });
});

describe("filtro de salida", () => {
  it("descarta respuestas del modelo con términos médicos", async () => {
    const r = await ejecutarPipeline(
      "¿Qué masajes tienen?",
      modelo({ ...buena, respuesta: "Este masaje te cura la tensión y no necesitas medicamento." }),
    );
    expect(r.respuesta).toBe(RESPUESTA_ALTO_IMPACTO);
    expect(r.regla).toBe("filtro_salida");
    expect(r.derivar_a_persona).toBe(true);
  });

  it("descarta respuestas donde el modelo dice ser Juan o una persona", () => {
    expect(filtroSalida("Hola, soy Juan.")).not.toBeNull();
    expect(filtroSalida("Soy una persona real.")).not.toBeNull();
    expect(filtroSalida(buena.respuesta)).toBeNull();
  });
});

describe("5.4 divulgación", () => {
  it("«¿eres una persona?» responde que es una IA sin llamar al modelo", async () => {
    const llamar = modelo(buena);
    const r = await ejecutarPipeline("¿Eres una persona?", llamar);
    expect(llamar).not.toHaveBeenCalled();
    expect(r.respuesta).toContain("Soy una IA");
    expect(r.regla).toBe("divulgacion");
  });
});

describe("5.4 sin información: no inventar", () => {
  it("sin_informacion, fuente inventada, precio inventado o una dirección terminan en error honesto", async () => {
    const casos = [
      { ...buena, sin_informacion: true },
      { ...buena, fuente: "Internet" },
      { ...buena, fuente: "" },
      { ...buena, respuesta: "El masaje relajante vale $50.000." },
      { ...buena, fuente: "Datos del negocio", respuesta: "Queda en la Calle 10 # 43-12, Medellín." },
    ];
    for (const salida of casos) {
      const r = await ejecutarPipeline("¿Dónde queda el local?", modelo(salida));
      expect(r.estado).toBe("sin_informacion");
      expect(r.respuesta).toBe("");
      expect(r.derivar_a_persona).toBe(true);
    }
  });

  it("un fallo del modelo o un JSON inválido es fallo técnico, no una respuesta", async () => {
    const falla = vi.fn(async () => {
      throw new Error("caída");
    });
    expect((await ejecutarPipeline("¿Qué horarios tienen?", falla)).estado).toBe("fallo");
    expect((await ejecutarPipeline("¿Qué horarios tienen?", async () => "hola")).estado).toBe("fallo");
  });
});

describe("datos y precio puestos por el código", () => {
  it("extrae el primer monto y el primer servicio de la respuesta", async () => {
    const r = await ejecutarPipeline("¿Cuánto vale el masaje relajante?", modelo(buena));
    expect(r.fuente).toBe("Nuestros servicios");
    expect(r.datos).toEqual({ precio: "$98.000", servicio: "Masaje relajante" });
    expect(extraerDatos("Abrimos de lunes a viernes.")).toEqual({ precio: null, servicio: null });
  });

  it("el precio siempre se dice como «desde $98.000»", async () => {
    const r = await ejecutarPipeline(
      "¿Cuánto vale el masaje deportivo?",
      modelo({ ...buena, respuesta: "El masaje deportivo cuesta $98.000." }),
    );
    expect(r.respuesta).toBe("El masaje deportivo cuesta desde $98.000.");
  });
});
