export interface Decision {
  principio: string;
  riesgo: string;
  regla: string;
  comprobar: string;
}

export const DECISIONES: Decision[] = [
  {
    principio: "Transparencia",
    riesgo: "Que la persona crea que habla con Juan o con un humano.",
    regla:
      "Cada respuesta lleva una etiqueta fija puesta por el código. Si el modelo escribe «soy Juan» o «soy una persona», el filtro de salida descarta la respuesta.",
    comprobar: "En el chat: etiqueta «Respuesta generada por IA» y aviso de límites siempre visible.",
  },
  {
    principio: "Seguridad en temas de salud (alto impacto)",
    riesgo: "Que la IA diagnostique o recomiende un masaje como tratamiento.",
    regla:
      "Una lista de palabras de salud se revisa en el texto original antes de llamar al modelo. Si aparece alguna, se devuelve una respuesta fija y el modelo no se usa.",
    comprobar:
      "Pregunta «Me duele la espalda…»: etiqueta «Alto impacto» y «No se envió nada al modelo».",
  },
  {
    principio: "Privacidad",
    riesgo: "Que datos personales lleguen al proveedor del modelo o queden guardados.",
    regla:
      "Antes de enviar, el código reemplaza correos, teléfonos, documentos, direcciones y nombres. No existe ninguna tabla ni registro de conversaciones.",
    comprobar: "Desplegable «Ver qué se envió al modelo»: muestra el texto con los datos ya ocultos.",
  },
  {
    principio: "Equidad",
    riesgo: "Que el precio o el trato cambien según barrio, edad, género o estrato.",
    regla:
      "Barrio, estrato, edad, género y nombre se ocultan antes del modelo, así no pueden influir. El precio mostrado se verifica contra la lista real de precios.",
    comprobar: "En Pruebas: dos barrios distintos generan el mismo texto enviado y el mismo precio.",
  },
  {
    principio: "Veracidad (no inventar)",
    riesgo: "Que la IA invente servicios, precios u horarios.",
    regla:
      "Solo se acepta una respuesta con fuente igual a una sección real de la base de conocimiento y con precios que existan en ella. Si no, se muestra «No tengo esa información». Temperatura 0.",
    comprobar: "Cada respuesta muestra «Fuente: …». Pregunta algo que no esté en la base y verás el error honesto.",
  },
  {
    principio: "Filtro de salida",
    riesgo: "Que el modelo escriba términos médicos aunque se le pidió no hacerlo.",
    regla:
      "Si la respuesta contiene diagnóstico, medicamento, dosis, receta, antibiótico, «te cura» o «sirve para curar», se descarta y se devuelve la respuesta fija.",
    comprobar: "Etiqueta «Filtro de salida» en la respuesta cuando se activa.",
  },
  {
    principio: "Supervisión humana",
    riesgo: "Que la persona quede sin salida o crea que la IA agendó su cita.",
    regla:
      "El botón «Hablar con una persona» está siempre en el encabezado. El asistente no agenda: la vista humana dice que la cita queda pendiente hasta confirmarla por WhatsApp.",
    comprobar: "Botón del encabezado y botones «Hablar con Juan» en cada error.",
  },
  {
    principio: "Límite de uso",
    riesgo: "Mensajes muy largos con datos de más o intentos de manipular al modelo.",
    regla:
      "El campo acepta máximo 300 caracteres y el servidor rechaza mensajes vacíos o más largos antes de cualquier otro paso.",
    comprobar: "En Pruebas: un mensaje de 301 caracteres es rechazado por el servidor.",
  },
];
