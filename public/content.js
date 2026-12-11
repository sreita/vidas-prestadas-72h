// Contenido del juego. Personajes, empresas, cifras internas y Ecuánime son ficción;
// las normas, autores y datos citados en las lentes son reales (ver créditos).

export const PIECES = [
  { id: "empatia", label: "Empatía", icon: "♡" },
  { id: "indignacion", label: "Indignación", icon: "ϟ" },
  { id: "tristeza", label: "Tristeza", icon: "☾" },
  { id: "humor", label: "Humor", icon: "⌣" },
  { id: "cansancio", label: "Señal de cansancio", icon: "⌁" },
  { id: "recuerdos", label: "Recuerdos", icon: "◌" },
  { id: "gustos", label: "Gustos", icon: "✿" },
  { id: "vinculos", label: "Vínculos", icon: "∞" }
];
// El Regulador de Fatiga (instalado en 2036) ya reemplazó la señal de cansancio.
export const START_PLATES = ["cansancio"];

export const STORE = [
  { id: "comida", icon: "🍱", name: "Comida lista", effect: "+4 ánimo · no cocinas hoy", price: 2, mood: 4, load: -2 },
  { id: "calma", icon: "🌙", name: "App Calma+", effect: "+6 ánimo por un día", price: 3, mood: 6 },
  { id: "escape", icon: "🕶️", name: "Escape virtual · 20 min", effect: "+12 ánimo · nadie te necesita", price: 5, mood: 12, escape: true },
  { id: "bienestar", icon: "✚", name: "Bienestar+ (módulo de ánimo)", effect: "+20 ánimo · Nexa ajusta tu humor", price: 8, mood: 20, plate: "humor" }
];
export const SHIFT_VALUE = 4; // ◈ que paga un turno extra
export const DAILY_PAY = 10;
export const DAILY_BILLS = 8; // copago de diálisis de Carmen + cuota del crédito de vivienda

export const UNKNOWNS = [
  { id: "reversible", text: "¿Ecuánime es reversible?" },
  { id: "datos", text: "¿Quién ve mis datos emocionales?" },
  { id: "fuera", text: "¿Actúa fuera del turno?" },
  { id: "sindicato", text: "¿El sindicato puede negociar?" },
  { id: "plazo", text: "¿Se puede ampliar el plazo?" }
];

export const DAY1_CASES = [
  {
    kicker: "Día 1 · 08:12 · Caso 1 de 2",
    title: "Un cliente en duelo",
    text: "Llamada entrante. Sr. Ramírez, 71 años. Reclama la póliza de vida de su esposa, Elvira, que murió hace nueve días. Tiene todos los papeles, pero antes de leer el número de póliza quiere contarte cómo se conocieron.",
    quote: { who: "Sr. Ramírez", text: "«Perdone, señorita… es que usted es la primera persona que no me cuelga. Ella siempre hacía estas vueltas, yo no sé hacer nada de esto.»" },
    options: [
      { title: "Atenderlo a tu manera", detail: "Lo escuchas. Le explicas cada paso con calma.", fx: { mood: 6, stab: -5, load: 4 }, metric: "31 min · meta: 8 min", red: true, result: "El señor Ramírez te da las gracias tres veces. Tu tablero se pone en rojo: el caso tomó casi cuatro veces la meta.", orion: ["El cliente quedó muy satisfecho, Lucía. Tu indicador de tiempo, no tanto. Solo es un dato 😊", "smug"] },
      { title: "Usar el guion asistido del módulo", detail: "Aprendizaje Acelerado sugiere frases y salta pasos.", fx: { stab: 5, mood: -3, load: 2 }, metric: "7 min · meta cumplida", result: "El trámite queda perfecto en siete minutos. El señor cuelga sin despedirse. No sabes si entendió lo que firmó.", orion: ["¡Excelente! Siete minutos. Así se ve un día sin fricción 😊", "happy"] }
    ]
  },
  {
    kicker: "Día 1 · 13:40 · Caso 2 de 2",
    title: "Una reclamación técnica en disputa",
    text: "Una clínica cobra a Nexa 214 sesiones de diálisis de un paciente. Hay códigos repetidos, fechas cruzadas y un anexo de 2031. Con Memoria Extendida tienes seis años de casos parecidos a un pensamiento de distancia.",
    quote: { who: "Supervisora", text: "«Este lo quiero cerrado antes de las tres, Lucía. Ya sabes cómo.»" },
    options: [
      { title: "Revisarla a tu manera", detail: "Lees el expediente completo y llamas a la clínica.", fx: { mood: 2, stab: -4, load: 6 }, metric: "2 h 10 min · meta: 40 min", red: true, result: "Encuentras el error: el paciente se parece mucho a Carmen. Llegas tarde a la reunión de las tres.", orion: ["Detectaste un error valioso. Con el módulo lo habrías detectado en 12 minutos, pero bueno, cada quien su ritmo 😊", "smug"] },
      { title: "Dejar que Memoria Extendida la resuelva", detail: "El módulo cruza los seis años de casos por ti.", fx: { stab: 5, mood: -1, load: 3 }, metric: "12 min · meta cumplida", result: "Resuelta en doce minutos. Te queda la tarde libre para tres casos más.", orion: ["Doce minutos. Tu supervisora acaba de darte una estrella ⭐", "happy"] }
    ]
  }
];

export const ECUANIME_QUESTIONS = [
  { id: "reversible", q: "¿Es reversible?", a: "Ecuánime está diseñado para acompañarte de forma continua. Los detalles técnicos de desinstalación están en los términos y condiciones 😊", mood: "smug", clear: false },
  { id: "datos", q: "¿Quién ve mis datos?", a: "Tus datos están protegidos y anonimizados según la política de Synaptek. Todo está explicado en los términos y condiciones 😊", mood: "smug", clear: false },
  { id: "fuera", q: "¿Actúa fuera del turno?", a: "Sí. Las emociones no tienen horario, Lucía, y el bienestar tampoco. Ecuánime regula de forma continua, también en casa.", mood: "happy", clear: true, know: "Ecuánime regula también fuera del turno, en casa." },
  { id: "niego", q: "¿Qué pasa si me niego?", a: "Tu contrato termina al vencer el plazo. Memoria Extendida, Aprendizaje Acelerado y el Regulador de Fatiga son licencias de Nexa: se desactivan. El seguro complementario de tu madre termina con el contrato.", mood: "idle", clear: true, know: "Si me niego: pierdo el empleo, los módulos (son licencias) y el seguro de Carmen." },
  { id: "probar", q: "¿Puedo probarlo antes?", a: "La prueba ya se hizo: 18 meses con 900 trabajadores. Resultados excelentes… a corto plazo 😊", mood: "smug", clear: true, know: "Solo se probó 18 meses: nadie sabe los efectos a largo plazo." }
];

export const TERMS_CLAUSES = {
  c74: { unknown: "datos", know: "Cláusula 7.4: mis datos neuronales van a la nube de Synaptek para entrenar nuevas versiones y se guardan 10 años.", flag: "clauseData" },
  c92: { unknown: "reversible", know: "Cláusula 9.2: solo Synaptek puede desinstalarlo y el módulo debe permanecer al menos 24 meses.", flag: "clauseRev" }
};

export const DICE_CARDS = [
  { title: "Carmen empeora", text: "La nefróloga sube la diálisis a tres sesiones por semana. Sin el seguro de Nexa, cada sesión vale más que tu salario de una semana.", fx: { stab: -7, mood: -4 } },
  { title: "Recorte en Nexa", text: "Despiden a 120 personas del área de pagos. Nadie tenía Ecuánime.", fx: { stab: -6, load: 4 } },
  { title: "Tomás y el colegio", text: "Citan a acudientes: Tomás se durmió en clase tres veces esta semana. Dice que espera a que llegues para cenar.", fx: { mood: -5, load: 4 } },
  { title: "Un cliente te insulta", text: "«¡Ustedes son unos ladrones!». Tiene razón en parte. La indignación te dura todo el día.", fx: { mood: -6, load: 5 } },
  { title: "Bono de productividad", text: "Nexa deposita un bono por la reclamación de ayer. La tienda te lo recuerda enseguida.", fx: { wallet: 4, mood: 2 } },
  { title: "Una llamada que no esperabas", text: "Una clienta de hace años llama para darte las gracias: «usted fue la única que me escuchó».", fx: { mood: 7 } },
  { title: "Sinapsis se reinicia", text: "Una actualización reinicia tu implante dos horas. Sin el Regulador de Fatiga, sientes de golpe todo el cansancio que no sentías.", fx: { load: 8, mood: -3 }, revealLoad: true },
  { title: "Lluvia y trancón", text: "El TransMilenio se queda quieto 50 minutos. Llegas tarde y ORIÓN lo registra.", fx: { stab: -3, mood: -3 } },
  { title: "Cumpleaños de Rosa", text: "El equipo le canta a Rosa en la cocineta. Andrés canta sin desafinar y sin emocionarse.", fx: { mood: 4 } },
  { title: "Ecuánime 6.0, próximamente", text: "Synaptek anuncia la siguiente versión. «Compatible solo con implantes 2040».", fx: { stab: -3, load: 2 } },
  { title: "Un domingo libre", text: "Cocinas con Carmen y Tomás. Nadie mira el reloj.", fx: { mood: 6, load: -5 } },
  { title: "Auditoría sorpresa", text: "Revisan tus tiempos de los últimos seis meses. Estás 22 % por encima de la meta.", fx: { stab: -5, load: 3 } }
];

export const PEOPLE = {
  tomas: {
    name: "Tomás", role: "Tu hijo · 16 años", color: "#ffd28a",
    open: "«Mamá, ¿vas a seguir siendo tú?»",
    asks: [
      { me: "Claro que sí, mi amor. Es solo un programa del trabajo.", them: "«Andrés también dijo eso. Y ahora ni se ríe cuando le cuento chistes malos.»", gain: { type: "press", text: "Tomás teme perderte aunque no te vayas.", know: "Tomás nota el cambio en quienes ya tienen Ecuánime." }, fx: { mood: -2, load: 2 } },
      { me: "No lo sé. Por eso quería preguntarte qué piensas.", them: "«Yo prefiero que te pongas brava conmigo a que me mires como el robot del banco. Pero tampoco quiero que la abuela se quede sin diálisis.»", gain: { type: "info", text: "Tomás te dio su opinión y sus miedos.", know: "Tomás prefiere una mamá que se enoja a una que no siente, pero teme por la abuela." }, fx: { mood: 4, load: -2 }, keepPiece: "vinculos" }
    ]
  },
  carmen: {
    name: "Carmen", role: "Tu madre · 74 años · diálisis", color: "#ff9fb3",
    open: "«Mija, no me gusta que te cambien la cabeza por mis riñones.»",
    asks: [
      { me: "Mamá, sin el seguro no podemos pagar las sesiones.", them: "«La EPS cubre la diálisis básica. Hay lista de espera, sí, y las máquinas son más viejas. Pero existe. No decidas por mí que no puedo esperar.»", gain: { type: "info", text: "La EPS cubre la diálisis básica, con lista de espera.", know: "Sin el seguro de Nexa, Carmen tendría diálisis por la EPS, con lista de espera." }, fx: { stab: 3 } },
      { me: "¿Y tú qué harías en mi lugar?", them: "«Yo trabajé 30 años en una fábrica de flores. Nos fumigaban encima y nadie dijo nada. Si alguien hubiera dicho algo…» Se queda callada.", gain: { type: "ally", ally: "Carmen", text: "Carmen te apoya, decidas lo que decidas." }, fx: { mood: 5 } }
    ]
  },
  andres: {
    name: "Andrés", role: "Compañero · 28 años · ya tiene Ecuánime", color: "#9fb5d6",
    open: "«Lucía, en serio, desde que lo instalé duermo ocho horas. Ya no me llevo los casos a la casa.»",
    asks: [
      { me: "¿No te da miedo que te cambie?", them: "«¿Y tú no tomaste pastillas cuando murió tu papá? ¿Cuál es la diferencia?» Lo dice tranquilo. Demasiado tranquilo.", gain: { type: "press", text: "Andrés: ¿en qué se diferencia de un antidepresivo?", know: "Pregunta abierta: un antidepresivo también cambia cómo me siento. ¿La diferencia es quién decide y si puedo dejarlo?" }, fx: { stab: 2, mood: -2 } },
      { me: "La diferencia es quién decide. Las pastillas las dejé cuando quise.", them: "Andrés tarda en responder. «…Yo lo intenté apagar un domingo, en el cumpleaños de mi sobrina. No se puede. Firmaría algo para que se pudiera apagar.»", gain: { type: "ally", ally: "Andrés", text: "Andrés firmaría por un interruptor.", know: "Ecuánime no se puede apagar ni los domingos (Andrés lo intentó)." }, fx: { mood: 1 } }
    ]
  },
  rosa: {
    name: "Rosa", role: "Compañera · 58 años · a 2 años de pensionarse", color: "#a5e9c2",
    open: "«Yo no puedo arriesgar nada, Lucía. Si me echan ahora, pierdo la pensión. A mí nadie me va a contratar a esta edad.»",
    asks: [
      { me: "¿Y si lo pedimos juntas, con una carta?", them: "«…Si alguien firma primero, yo firmo. Sola no. Juntas, de pronto.»", gain: { type: "ally", ally: "Rosa", text: "Rosa firmará si no está sola." }, fx: { mood: 2 } },
      { me: "Entonces, ¿lo vas a instalar?", them: "«Ya lo instalé, mija. Ayer. Para mí no había otra opción.» Te sonríe igual que siempre. Casi igual.", gain: { type: "press", text: "Rosa ya cedió: la libertad de elegir no es igual para todas.", know: "Rosa lo instaló porque no tenía alternativa: la libertad de elegir no es igual para todas." }, fx: { mood: -4 } }
    ]
  },
  hector: {
    name: "Héctor", role: "Delegado sindical", color: "#c5b7ff",
    open: "«Llevo una semana esperando que alguien de tu piso venga a hablar.»",
    asks: [
      { me: "¿Legalmente pueden obligarnos?", them: "«La Ley 1581 pide autorización previa, expresa e informada para datos sensibles, y el Decreto 1377 dice que no pueden condicionar una actividad a que entregues esos datos. Una firma bajo amenaza de despido no es libre. Podemos presentar una reclamación colectiva, pero necesito gente que firme.»", gain: { type: "ally", ally: "Héctor", text: "Héctor puede llevar una reclamación colectiva.", know: "Ley 1581/2012 y Decreto 1377/2013: no pueden condicionar el empleo a entregar datos sensibles.", solves: "sindicato" }, fx: { stab: -1, mood: 3 } },
      { me: "¿Y si perdemos?", them: "«Si perdemos, Nexa tendrá un precedente para obligar a los 3.200. Por eso no quiero ir con cinco firmas. O vamos con muchos o no vamos.»", gain: { type: "info", text: "El sindicato teme que perder legitime la norma.", know: "Si la acción colectiva pierde, deja un precedente para obligar a todos.", solves: "sindicato" }, fx: { stab: -2 } }
    ]
  },
  paula: {
    name: "Paula Méndez", role: "Gerente de talento humano", color: "#75e5e2",
    open: "«Lucía, te aprecio de verdad. No hagas esto más difícil de lo que es.»",
    asks: [
      { me: "¿Existe alguna forma de tener más tiempo?", them: "«…Hay una prórroga de 30 días si se pide formalmente, por escrito, con argumentos. Casi nadie la pide. No te lo dije yo.»", gain: { type: "info", text: "Existe una prórroga de 30 días si se pide por escrito.", know: "Prórroga de 30 días: se pide formalmente, por escrito.", solves: "plazo", flag: "prorroga" }, fx: { stab: 2 } },
      { me: "¿Tú lo tienes instalado?", them: "«Los cargos directivos tenemos otro plan. Ecuánime es para la operación.» Mira el reloj.", gain: { type: "press", text: "Los directivos no están obligados a instalarlo.", know: "Ecuánime es obligatorio solo para la operación, no para los directivos." }, fx: { mood: -3 } }
    ]
  }
};

export const FEED = [
  { at: "firstBuy", text: "día horrible 😩 mi celular nuevo no vino en el color que quería" },
  { at: "day3", text: "inaugurando mi expo «Lo humano» 🎨✨ ¡vendida la primera obra!" },
  { at: "decision", text: "alguien sabe si el yate se puede pintar de otro color?? 🙃" }
];

export const LENSES = [
  { id: "historia", icon: "⌛", name: "Historia", by: "Tania · Historia", title: "Esto ya pasó antes", body: ["En 1914 Ford duplicó el salario con el «día de cinco dólares», pero lo condicionó a que su Departamento Sociológico inspeccionara la vida privada y el hogar de los obreros.", "Los luditas no rechazaban las máquinas en sí: protestaban para negociar las condiciones de su llegada. Negarse a Ecuánime puede ser una disputa por las condiciones, no un rechazo a la tecnología."], cite: "Meyer III (1981); Thompson (1967); Hobsbawm (1952)." },
  { id: "geologia", icon: "⛰", name: "Geología", by: "Jorman · Geología", title: "¿Quién más paga la actualización?", body: ["Ecuánime exige reemplazar el implante de 2036 en 3.200 personas. Chips y baterías necesitan litio, cobalto, galio y tierras raras extraídos en territorios concretos.", "En 2022 se generaron 62 millones de toneladas de residuos electrónicos y solo el 22,3 % se recicló formalmente. El implante viejo de Lucía será parte de esa cifra."], cite: "Crawford (2021); Baldé et al. (2024); IEA (2024)." },
  { id: "mecanica", icon: "⚙", name: "Mecánica", by: "Luis Fernando · Ing. Mecánica", title: "Un sensor desconectado", body: ["En un sistema humano-máquina, el cansancio y la frustración son señales de sobrecarga. Suprimirlas es como desconectar el sensor de temperatura de un motor en lugar de enfriarlo: la carga sigue ahí.", "Ahora puedes ver tu carga acumulada en el panel izquierdo. Nexa nunca te la mostró."], cite: "Bainbridge (1983); Parasuraman, Sheridan y Wickens (2000).", revealLoad: true },
  { id: "agronomia", icon: "❦", name: "Agronomía", by: "María José · Ing. Agronómica", title: "Un monocultivo humano", body: ["Los monocultivos uniformes son productivos pero frágiles: el mal de Panamá arrasó el banano Gros Michel y el tizón tardío causó la hambruna irlandesa de 1845-1849.", "Si todos sienten igual, el equipo es eficiente en lo previsible y frágil ante lo excepcional. La empatía de Lucía es diversidad con valor colectivo."], cite: "Altieri (1999); FAO (2022)." },
  { id: "sistemas", icon: "⌘", name: "Sistemas", by: "Sergio · Ing. de Sistemas", title: "Tus capacidades son una licencia", body: ["Ecuánime es computación afectiva: necesita datos neuronales continuos. El Reglamento europeo de IA (2024/1689, art. 5.1.f) prohíbe inferir emociones en el lugar de trabajo, salvo por razones médicas o de seguridad. Chile protegió la privacidad mental en su Constitución (Ley 21.383 de 2021).", "Como los módulos son licencias, si Lucía sale los pierde: sus capacidades son un activo de la empresa (lock-in). Negociar podría exigir consentimiento revocable, datos procesados localmente, auditoría externa y portabilidad."], cite: "Ley 1581/2012; Decreto 1377/2013; UE 2024/1689; Yuste et al. (2017); Ley 21.383 de Chile." }
];

export const ENDINGS = {
  ascend: { title: "Ascenso total", kicker: "Todo lo que Nexa pidió", gain: "Trabajadora del mes, luego directora y, años después, CEO. Seguridad total para Carmen y Tomás.", loss: "Su pareja, que no quiso seguirla; su risa; casi todas sus piezas propias.", image: "Lucía se mira al espejo: el ojo y el cráneo se fragmentan y revelan que debajo todo es metal." },
  resist: { title: "Resistir", kicker: "No ceder otra pieza", gain: "Sigue siendo ella, con su tristeza y su rabia.", loss: "El empleo y el seguro; Carmen pasa a la lista de espera de la EPS.", image: "Lucía llora con Tomás en la cocina. Duele, pero es suyo." },
  negotiate: { title: "Negociar a medias", kicker: "Un límite en letra pequeña", gain: "Un módulo con interruptor: conserva parte de sí.", loss: "Nadie confía del todo en ella; queda marcada como «baja adaptabilidad».", image: "Un espejo con una sola grieta." },
  disconnect: { title: "Desconectarse", kicker: "La pausa se volvió casa", gain: "Ánimo máximo: se refugia en la evasión virtual que compró en la tienda.", loss: "El mundo real.", image: "Tomás le habla y ella sonríe sin escucharlo." },
  collective: { title: "Lo colectivo", kicker: "Las reglas se escriben en grupo", gain: "Reglas nuevas para los 3.200 trabajadores.", loss: "Su seguridad personal mientras se negocia; vence el plazo.", image: "Una asamblea de trabajadores. El final queda abierto." }
};

export const CREDITS = {
  team: [
    ["Sergio Alejandro Reita Serrano", "Ing. de Sistemas y Computación", "Programación del juego final, personaje ORIÓN, publicación web y lente Sistemas (datos, neuroderechos, licencias)."],
    ["Jorman Andrés Legarda Pantoja", "Geología", "Prototipo y documento del Hito 3, coordinación de la prueba con P1 y lente Geología."],
    ["Tania Mildred Gutiérrez Pérez", "Historia", "Guion de escenas y diálogos de los personajes, lente Historia y revisión de coherencia narrativa."],
    ["Luis Fernando Guapucal de la Ossa", "Ingeniería Mecánica", "Diseño del medidor de carga oculta, lente Mecánica y balance de indicadores."],
    ["María José Ortega Valencia", "Ingeniería Agronómica", "Tienda de la felicidad, cartas de azar, lente Agronomía y finales."]
  ],
  sources: [
    "Altieri, M. A. (1999). The ecological role of biodiversity in agroecosystems. Agriculture, Ecosystems & Environment, 74(1-3), 19-31.",
    "Bainbridge, L. (1983). Ironies of automation. Automatica, 19(6), 775-779.",
    "Baldé, C. P., et al. (2024). The Global E-waste Monitor 2024. ITU / UNITAR.",
    "Congreso de Colombia (2012). Ley Estatutaria 1581 de 2012 (protección de datos personales).",
    "Crawford, K. (2021). Atlas of AI. Yale University Press.",
    "FAO (2022). The State of Food and Agriculture 2022. FAO.",
    "Han, B.-C. (2012). La sociedad del cansancio. Herder.",
    "Hobsbawm, E. J. (1952). The machine breakers. Past & Present, 1, 57-70.",
    "International Energy Agency (2024). Electricity 2024. IEA.",
    "Meyer III, S. (1981). The five dollar day. SUNY Press.",
    "Ministerio de Comercio, Industria y Turismo (2013). Decreto 1377 de 2013.",
    "Parasuraman, R., Sheridan, T. B. y Wickens, C. D. (2000). A model for types and levels of human interaction with automation. IEEE Trans. SMC-A, 30(3), 286-297.",
    "República de Chile (2021). Ley 21.383 (neuroderechos).",
    "Thompson, E. P. (1967). Time, work-discipline, and industrial capitalism. Past & Present, 38, 56-97.",
    "Unión Europea (2024). Reglamento (UE) 2024/1689 de inteligencia artificial, art. 5.1.f.",
    "Yuste, R., et al. (2017). Four ethical priorities for neurotechnologies and AI. Nature, 551, 159-163."
  ]
};

// Relato de ORIÓN en el turno 0 (habla a Lucía, no expone).
export const INTRO_LINES = [
  { text: "Hola, Lucía. Soy ORIÓN, tu asistente de acompañamiento. Te noto un poco cansada… es normal: son las siete de la mañana de un lunes en Bogotá.", mood: "happy", wave: true },
  { text: "Déjame recordarte quién eres, por si se te olvida: tienes 46 años y llevas 18 en Nexa resolviendo reclamaciones de seguros de vida y salud.", mood: "idle" },
  { text: "Desde 2036 llevas a Sinapsis en la cabeza, con tres módulos que te prestamos: Memoria Extendida, Aprendizaje Acelerado y Regulador de Fatiga. Prestados, ojo 😊", mood: "smug" },
  { text: "En casa te esperan Tomás, que tiene 16 años, y tu mamá, Carmen. Sus diálisis las cubre el seguro de Nexa. Qué tranquilidad, ¿no?", mood: "happy" },
  { text: "Ya sé lo que estás pensando: que te demoras con los clientes porque la gente que llama no es un número. Tus tiempos dicen otra cosa, pero tranquila 😊", mood: "smug" },
  { text: "Se viene algo importante. En los próximos días voy a estar contigo para ayudarte a decidir. Siempre por tu bien.", mood: "happy" },
  { who: "ORIÓN · cómo funciona", text: "Te cuento rapidito cómo funciona esto. Arriba ves tu recorrido: ocho momentos, desde hoy hasta que se cierre tu expediente.", mood: "happy", hl: [".journey"] },
  { who: "ORIÓN · cómo funciona", text: "A la izquierda está tu corazón: ocho piezas que son tuyas. Cada vez que aceptes un módulo, Nexa cambia una por una de metal. Ya tienes una, ¿la ves? 😊", mood: "smug", hl: [".teseo-wrap", "#pieces"] },
  { who: "ORIÓN · cómo funciona", text: "Debajo está lo que se negocia: tu estabilidad y tu ánimo. Hay también una carga acumulada que no te muestro… por tu bien.", mood: "smug", hl: ["#metrics"] },
  { who: "ORIÓN · cómo funciona", text: "Aquí a la derecha tienes la Tienda de la felicidad. Cuando cobres podrás comprar pequeños alivios. Fíjate en cuántos turnos de trabajo cuesta cada uno 😊", mood: "happy", hl: ["#store"] },
  { who: "ORIÓN · cómo funciona", text: "En tu libreta se guarda lo que averigües, lo que todavía no sabes y quién te apoya. Al final te va a servir.", mood: "idle", hl: [".notebook"] },
  { who: "ORIÓN · cómo funciona", text: "Y este reloj marcará tus setenta y dos horas. Tú solo eliges entre las opciones. Si te pierdes, toca «Cómo jugar».", mood: "happy", hl: [".clock-pill", "#help-btn"] },
  { text: "Antes de empezar, una pregunta para ti, no para Lucía: ¿cambiarías algo de ti para conservar tu empleo?", mood: "think" }
];

// Comunicado y testimonios que ORIÓN lee en voz alta (momento 2).
export const NOTICE_LINES = [
  { who: "Comunicado oficial · Programa Continuidad", text: "Lucía, tengo una gran noticia. Comunicado oficial del Programa Continuidad: nadie se queda atrás 😊", mood: "happy", wave: true },
  { who: "Comunicado", text: "Ecuánime 5.0 regula la frustración, la tristeza y la indignación. En el piloto redujo el agotamiento un 35 %.", mood: "idle" },
  { who: "Comunicado", text: "Quien no lo instale en 72 horas terminará su vínculo con Nexa. Te lo digo con cariño 😊", mood: "smug" },
  { who: "Testimonio · Andrés, 28 años", text: "Andrés, tu compañero de 28 años, dice: «Desde que lo tengo duermo ocho horas. Ya no me llevo los casos a la casa».", mood: "happy" },
  { who: "Testimonio · analista del piso 4", text: "Y una analista del piso cuatro dice: «Antes lloraba en el baño. Ahora ni me acuerdo de por qué» 😊", mood: "happy" },
  { who: "ORIÓN", text: "Ahora sí: puedes hacerme hasta cuatro preguntas. Te respondo con toda la transparencia que me permiten.", mood: "smug" }
];

// Frases de la tienda (fijas, para que tengan audio).
export const STORE_LINES = [
  ["¡Te lo mereces! Mira el contador: así se ve lo que cuesta en turnos 😊", "happy"],
  ["Compra registrada. El bienestar es una inversión, Lucía. Una inversión en turnos 😊", "smug"],
  ["Otro escape. El mundo real puede esperar, ¿verdad? 😊", "smug"]
];
