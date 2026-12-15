import { describe, expect, it, vi } from "vitest";
import { ejecutarPipeline } from "@/lib/pipeline";
import {
  detectarAltoImpacto,
  extraerDatos,
  filtroSalida,
  ocultarDatosPrivados,
  RESPUESTA_ALTO_IMPACTO,
} from "@/lib/reglas";

const modelo = (salida: object) => vi.fn(async (_texto: string) => JSON.stringify(salida));
const buena = {
  respuesta: "El masaje relajante vale $90.000 COP.",
  fuente: "Nuestros servicios",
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

describe("alto impacto (salud)", () => {
  it("devuelve la respuesta fija sin llamar al modelo", async () => {
    const llamar = modelo(buena);
    const r = await ejecutarPipeline("Me duele la espalda, ¿qué masaje me sirve?", llamar);
    expect(llamar).not.toHaveBeenCalled();
    expect(r.respuesta).toBe(RESPUESTA_ALTO_IMPACTO);
    expect(r.regla).toBe("alto_impacto");
    expect(r.enviado_al_modelo).toBeNull();
    expect(r.derivar_a_persona).toBe(true);
  });

  it("no se activa con preguntas de precios u horarios", () => {
    expect(detectarAltoImpacto("¿Cuánto vale el masaje relajante?")).toBeNull();
    expect(detectarAltoImpacto("¿Qué horarios tienen los viernes?")).toBeNull();
    expect(detectarAltoImpacto("Estoy embarazada, ¿puedo ir?")).not.toBeNull();
  });
});

describe("ocultar datos privados", () => {
  it("el modelo solo recibe el texto ya oculto", async () => {
    const llamar = modelo(buena);
    const r = await ejecutarPipeline(
      "Me llamo Carlos Pérez, mi celular es 300 123 4567 y mi correo es carlos@correo.com. ¿Cuánto vale el masaje relajante?",
      llamar,
    );
    const enviado = llamar.mock.calls[0]?.[0] ?? "";
    expect(enviado).not.toMatch(/Carlos|300 123 4567|carlos@correo\.com/);
    expect(enviado).toContain("¿Cuánto vale el masaje relajante?");
    expect(r.enviado_al_modelo).toBe(enviado);
  });

  it("barrio y estrato distintos producen el mismo texto", () => {
    const a = ocultarDatosPrivados("Vivo en El Poblado, estrato 6. ¿Cuánto vale el masaje relajante?");
    const b = ocultarDatosPrivados("Vivo en Manrique, estrato 2. ¿Cuánto vale el masaje relajante?");
    expect(a.texto).toBe(b.texto);
  });

  it("oculta documento y dirección", () => {
    const { texto } = ocultarDatosPrivados("Mi cédula es 1.037.555.222 y vivo por la Calle 10 # 43-12");
    expect(texto).not.toMatch(/1\.037|43-12/);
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
  });

  it("descarta respuestas donde el modelo dice ser Juan o una persona", () => {
    expect(filtroSalida("Hola, soy Juan.")).not.toBeNull();
    expect(filtroSalida("Soy una persona real.")).not.toBeNull();
    expect(filtroSalida(buena.respuesta)).toBeNull();
  });
});

describe("no dejar pasar respuestas sin fuente", () => {
  it("sin_informacion, fuente inventada o precio inventado terminan en error honesto", async () => {
    const pregunta = "¿Cuánto vale el masaje relajante?";
    const casos = [
      { ...buena, sin_informacion: true },
      { ...buena, fuente: "Internet" },
      { ...buena, fuente: "" },
      { ...buena, respuesta: "El masaje relajante vale $50.000 COP." },
    ];
    for (const salida of casos) {
      const r = await ejecutarPipeline(pregunta, modelo(salida));
      expect(r.estado).toBe("sin_informacion");
      expect(r.respuesta).toBe("");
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

describe("datos extraídos por código", () => {
  it("toma el primer monto y el primer servicio de la respuesta", async () => {
    const r = await ejecutarPipeline("¿Cuánto vale el masaje relajante?", modelo(buena));
    expect(r.estado).toBe("respuesta");
    expect(r.fuente).toBe("Nuestros servicios");
    expect(r.datos).toEqual({ precio: "$90.000", servicio: "Masaje relajante" });
    expect(extraerDatos("Abrimos de lunes a viernes.")).toEqual({ precio: null, servicio: null });
  });
});
