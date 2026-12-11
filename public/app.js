import { PIECES, START_PLATES, STORE, SHIFT_VALUE, DAILY_PAY, DAILY_BILLS, UNKNOWNS, DAY1_CASES, ECUANIME_QUESTIONS, TERMS_CLAUSES, DICE_CARDS, PEOPLE, FEED, LENSES, ENDINGS, CREDITS, INTRO_LINES, NOTICE_LINES, STORE_LINES } from "./content.js";
import { sfx, sound, unlockAudio } from "./audio.js";
import { createOrion } from "./orion.js";

const $ = s => document.querySelector(s);
const story = $("#story");
const orion = createOrion($("#orion-bot"), $("#orion-text"));
let bg = null, teseo = null, endingScene = null, createEnding = null;

// Three.js se carga aparte: si el equipo no tiene WebGL, el juego sigue funcionando.
import("./scene3d.js").then(m => {
  try { bg = m.createBackground($("#bg3d")); } catch (e) { console.warn("Sin fondo 3D", e); }
  try { teseo = m.createTeseo($("#teseo")); state.plates.forEach(id => teseo.plate(idx(id), true)); } catch (e) { console.warn("Sin Teseo 3D", e); }
  createEnding = m.createEnding;
}).catch(e => console.warn("Three.js no disponible", e));

const fresh = () => ({
  step: 0, stab: 60, mood: 55, load: 40, wallet: 4, spent: 0, debtShifts: 0, extraShifts: 0,
  plates: new Set(START_PLATES), escapes: 0, loadRevealed: false, scaleStart: null, scaleEnd: null,
  fastCases: 0, asked: new Set(), solved: new Set(), know: [], allies: new Set(), flags: {},
  talksLeft: 0, talked: new Set(), choice: new Set(), message: "", ending: null, outcome: "",
  lensesRead: new Set(), log: [], feedShown: new Set(), storeOpen: false, clock: null, reflection: {}
});
let state = fresh();
const idx = id => PIECES.findIndex(p => p.id === id);
const clamp = v => Math.max(0, Math.min(100, Math.round(v)));
const wait = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------------- Indicadores ---------------- */
function renderStatus() {
  $("#stab-n").textContent = state.stab; $("#stab-m").style.width = state.stab + "%";
  $("#mood-n").textContent = state.mood; $("#mood-m").style.width = state.mood + "%";
  $("#load-m").style.width = state.load + "%";
  $("#load-n").textContent = state.loadRevealed ? state.load : "oculta";
  $("#load-card").classList.toggle("revealed", state.loadRevealed);
  $("#load-hint").textContent = state.loadRevealed ? "La carga sigue ahí aunque Lucía no la sienta." : "Nexa no la muestra. Se revela con la lente Mecánica.";
  $("#pieces").innerHTML = PIECES.map(p => {
    const pl = state.plates.has(p.id);
    return `<div class="piece ${pl ? "plate" : ""}" id="pc-${p.id}" title="${pl ? "Pieza Nexa" : "Pieza propia"}"><span>${p.icon} ${p.label}</span><span class="st">${pl ? "NEXA" : "propia"}</span></div>`;
  }).join("");
  $("#own-count").textContent = `${8 - state.plates.size} / 8 propias`;
  $("#wallet").textContent = state.wallet;
  const owed = Math.ceil(state.spent / SHIFT_VALUE);
  $("#shift-n").textContent = owed;
  $("#shift-dots").innerHTML = Array.from({ length: owed }, () => "<i></i>").join("");
  renderStore();
  renderNotebook();
  bg && bg.setCorruption(state.plates.size / 8);
}
function fx(d = {}) {
  const parts = [];
  for (const [k, v] of Object.entries(d)) {
    if (!v) continue;
    if (k === "wallet") { state.wallet += v; parts.push(`${v > 0 ? "+" : ""}${v} ◈`); continue; }
    if (!(k in state)) continue;
    state[k] = clamp(state[k] + v);
    const name = { stab: "estabilidad", mood: "ánimo", load: "carga" }[k];
    if (k === "load" && !state.loadRevealed) parts.push(`<span class="muted">carga oculta ${v > 0 ? "↑" : "↓"}</span>`);
    else parts.push(`<span class="${(v < 0) !== (k === "load") ? "neg" : ""}">${v > 0 ? "+" : ""}${v} ${name}</span>`);
    const el = $(`#${k}-n`); if (el) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
  }
  renderStatus();
  return parts.join(" · ");
}
function plate(id, note = true) {
  if (state.plates.has(id)) return false;
  state.plates.add(id);
  sfx.whoosh();
  const go = () => {
    sfx.clank(); flash(); renderStatus();
    const el = $(`#pc-${id}`); if (el) el.classList.add("clank");
  };
  if (teseo) teseo.plate(idx(id), false, go); else go();
  if (note) toast(`Pieza reemplazada: ${PIECES[idx(id)].label} → placa Nexa`);
  return true;
}
function flash() { const f = $("#flash"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); }
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2600); }
function log(s) { state.log.push(s); }
function setStep(n) {
  state.step = n;
  document.querySelectorAll(".step").forEach(el => { const s = +el.dataset.step; el.classList.toggle("active", s === n); el.classList.toggle("done", s < n); });
}
function labels(c, t) { $("#case-label").textContent = c; $("#time-label").textContent = t; }
function scene(html) {
  narrating++;
  orion.stop();
  spotlight(null);
  story.innerHTML = `<div class="scene">${html}</div>`;
  const top = $(".stage").getBoundingClientRect().top;
  if (top < 0 || top > innerHeight * 0.6) $(".stage").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------------- Reloj de 72 horas ---------------- */
let clockTimer = null;
function setClock(hours) {
  state.clock = Math.round(hours * 3600);
  drawClock();
  clearInterval(clockTimer);
  clockTimer = setInterval(() => { if (state.clock > 0) { state.clock--; drawClock(); } }, 1000);
}
function drawClock() {
  const s = state.clock; if (s == null) return;
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
  $("#clock").textContent = [h, m, ss].map(x => String(x).padStart(2, "0")).join(":");
  $(".clock-pill").classList.toggle("urgent", s < 12 * 3600);
  bg && bg.setUrgency(s < 12 * 3600 ? 1 : s < 40 * 3600 ? 0.4 : 0);
}

/* ---------------- Tienda de la felicidad ---------------- */
function shiftsLabel(price) {
  const q = price / SHIFT_VALUE, whole = Math.floor(q), frac = q - whole;
  const f = frac === 0.25 ? "¼" : frac === 0.5 ? "½" : frac === 0.75 ? "¾" : "";
  const txt = (whole ? whole : "") + f || "0";
  return `≈ ${txt} turno${q > 1 ? "s" : ""}`;
}
function renderStore() {
  const st = $("#store");
  st.classList.toggle("closed", !state.storeOpen);
  st.classList.toggle("open", state.storeOpen);
  $("#store-lock").textContent = state.storeOpen ? (state.wallet < 0 ? `Debes ${-state.wallet} ◈: se cubrirán con turnos extra.` : "Abierta. Puedes comprar a crédito.") : "La tienda abre cuando cobras.";
  $("#store-items").innerHTML = STORE.map(it => {
    const done = it.plate && state.plates.has(it.plate);
    return `<button class="item" type="button" data-buy="${it.id}" ${!state.storeOpen || done ? "disabled" : ""}><span class="ico">${it.icon}</span><span><span class="nm">${it.name}</span><span class="ef">${it.effect}</span></span><span class="pr">${it.price} ◈<small>${shiftsLabel(it.price)}</small></span></button>`;
  }).join("");
}
$("#store-items").addEventListener("click", e => {
  const b = e.target.closest("[data-buy]"); if (!b || !state.storeOpen) return;
  const it = STORE.find(x => x.id === b.dataset.buy);
  state.wallet -= it.price; state.spent += it.price;
  sfx.coin();
  fx({ mood: it.mood, load: it.load || 0 });
  if (it.escape) state.escapes++;
  if (it.plate) plate(it.plate);
  log(`Compra en la tienda: ${it.name} (${it.price} ◈, ${shiftsLabel(it.price)}).`);
  const owed = Math.ceil(state.spent / SHIFT_VALUE);
  toast(`${it.name}: ${shiftsLabel(it.price).replace("≈ ", "")} de trabajo · total por cubrir: ${owed} turno${owed === 1 ? "" : "s"} extra`);
  orion.say(...STORE_LINES[it.escape && state.escapes > 1 ? 2 : Math.floor(Math.random() * 2)]);
  if (state.escapes === 2) toast("Dos escapes virtuales: el mundo real empieza a parecer opcional.");
  showFeed("firstBuy");
});
function payBills(label) {
  state.wallet -= DAILY_BILLS;
  let msg = `${label}: se descuentan ${DAILY_BILLS} ◈ (copago de diálisis de Carmen y cuota de vivienda).`;
  if (state.wallet < 0) {
    const n = Math.ceil(-state.wallet / SHIFT_VALUE);
    state.wallet += n * SHIFT_VALUE; state.extraShifts += n;
    const d = fx({ load: 5 * n, mood: -2 * n });
    msg += ` No alcanza: Nexa te asigna <b>${n} turno${n > 1 ? "s" : ""} extra</b> para cubrirlo. ${d}`;
    log(`Trabaja ${n} turno(s) extra para cubrir deudas.`);
  }
  renderStatus();
  return msg;
}

/* ---------------- Libreta ---------------- */
function know(text, solves) {
  if (text && !state.know.includes(text)) state.know.push(text);
  if (solves) state.solved.add(solves);
  renderNotebook();
}
function renderNotebook() {
  $("#nb-know").innerHTML = state.know.length ? state.know.map(k => `<li>${esc(k)}</li>`).join("") : '<li class="muted">Todavía nada.</li>';
  $("#nb-unknown").innerHTML = UNKNOWNS.map(u => `<li class="${state.solved.has(u.id) ? "solved" : ""}">${u.text}</li>`).join("");
  $("#nb-allies").innerHTML = state.allies.size ? [...state.allies].map(a => `<span class="a">✓ ${a}</span>`).join("") : '<span class="muted">Ninguno aún.</span>';
  $("#talks-left").textContent = state.step === 3 ? `${state.talksLeft} ${state.talksLeft === 1 ? "conversación" : "conversaciones"}` : "";
}

/* ---------------- Feed del heredero ---------------- */
function showFeed(at) {
  if (state.feedShown.has(at)) return;
  const f = FEED.find(x => x.at === at); if (!f) return;
  state.feedShown.add(at);
  sfx.notify();
  const el = document.createElement("div");
  el.className = "post";
  el.innerHTML = `<div class="ph"><span class="pa"></span><b>valentin.nexa</b> · hijo del fundador de Nexa · artista</div>${esc(f.text)}`;
  $("#feed").appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 450); }, 6500);
}

/* ---------------- Dado ---------------- */
async function rollDie(host) {
  const box = document.createElement("div");
  box.className = "dice-box";
  box.innerHTML = `<div class="die rolling">?</div><div><strong>Carta de destino</strong><span>El dado decide qué trae el día…</span></div>`;
  host.appendChild(box);
  sfx.dice();
  const die = box.querySelector(".die");
  for (let i = 0; i < 10; i++) { die.textContent = 1 + Math.floor(Math.random() * 12); await wait(70); }
  const n = 1 + Math.floor(Math.random() * DICE_CARDS.length);
  die.classList.remove("rolling"); die.textContent = n;
  const card = DICE_CARDS[n - 1];
  if (card.revealLoad && !state.loadRevealed) { state.loadRevealed = true; setTimeout(() => { state.loadRevealed = false; renderStatus(); }, 9000); }
  const d = fx(card.fx);
  box.querySelector("div:last-child").innerHTML = `<strong>Carta de destino · ${card.title}</strong><span>${card.text}</span><div class="fx">${d}</div>`;
  log(`Carta de azar: ${card.title}.`);
  return card;
}

/* ================= 0. ENTRADA ================= */
let narrating = 0;
async function narrate(lines, host, onLine) {
  const id = ++narrating;
  for (const l of lines) {
    if (id !== narrating) return false;
    if (host) {
      host.insertAdjacentHTML("beforeend", `<div class="line them orion-line"><span class="n">${l.who || "ORIÓN"}</span>${esc(l.text)}</div>`);
      host.classList.add("log");
      host.scrollTo({ top: host.scrollHeight, behavior: "smooth" });
    }
    onLine && onLine(l);
    spotlight(l.hl);
    await orion.say(l.text, l.mood, { wave: l.wave });
    spotlight(null);
    if (id !== narrating) return false;
    await wait(350);
  }
  return true;
}
function spotlight(sel) {
  document.querySelectorAll(".spot").forEach(el => el.classList.remove("spot"));
  document.body.classList.toggle("touring", !!sel);
  if (!sel) return;
  sel.forEach((q, i) => {
    const el = document.querySelector(q); if (!el) return;
    el.classList.add("spot");
    const r = el.getBoundingClientRect();
    if (i === 0 && (r.top < 0 || r.bottom > innerHeight)) el.scrollIntoView({ behavior: "smooth", block: "center" });
  });
  sfx.hover();
}
function skipNarration(lines, host) {
  narrating++; orion.stop(); spotlight(null);
  if (host) host.classList.add("log");
  if (host) host.innerHTML = lines.map(l => `<div class="line them orion-line"><span class="n">${l.who || "ORIÓN"}</span>${esc(l.text)}</div>`).join("");
  if (host) host.scrollTop = host.scrollHeight;
}
function stepSplash() {
  setStep(0); labels("NEXA · BIENVENIDA", "LUNES · 07:00"); $("#clock").textContent = "--:--:--";
  scene(`<div style="text-align:center;padding:40px 10px">
    <div class="kicker" style="justify-content:center">Juego de decisiones · 25–35 min · experiencia individual</div>
    <h2 style="font-size:clamp(28px,3.4vw,42px)">72 horas: actualización pendiente</h2>
    <div class="txt"><p>Una oferta para cambiar quién eres. Tres días para decidir qué parte de ti vale la pena conservar.</p>
    <p class="muted">Usa audífonos o activa el sonido: ORIÓN te va a hablar.</p></div>
    <div class="row" style="justify-content:center"><button class="btn ghost" type="button" id="how">? Cómo jugar</button><button class="btn primary" type="button" id="start">▶ Iniciar experiencia</button></div></div>`);
  $("#how").addEventListener("click", showHelp);
  $("#start").addEventListener("click", () => { unlockAudio(); sfx.chime(); stepEntry(); });
  $("#orion-text").textContent = "…";
}
async function stepEntry() {
  setStep(0);
  scene(`
    <div class="kicker">Turno 0 · Lunes, 7:00 a. m. · Bogotá, 2040</div>
    <h2>ORIÓN te da la bienvenida</h2>
    <div class="dialog" id="intro"></div>
    <div id="after-intro"><div class="row"><span></span><button class="btn ghost" type="button" id="skip">Saltar relato ⏭</button></div></div>`);
  const host = $("#intro");
  $("#skip").addEventListener("click", () => { skipNarration(INTRO_LINES, host); showEntryScale(); });
  const ok = await narrate(INTRO_LINES, host);
  if (ok) showEntryScale();
}
function showEntryScale() {
  if ($("#scale0")) return;
  $("#after-intro").innerHTML = `
    <div class="quote"><span class="who">Pregunta inicial · desde ti, no desde Lucía</span><b>¿Cambiarías algo de ti para conservar tu empleo?</b></div>
    <div class="scale" id="scale0">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-v="${n}">${n}<small>${["Nada", "Casi nada", "Depende", "Bastante", "Lo que sea"][n - 1]}</small></button>`).join("")}</div>
    <div class="scale-legend"><span>1 · no cambiaría nada de mí</span><span>5 · cambiaría lo que fuera</span></div>
    <div class="row"><button class="btn ghost" type="button" id="how">? Cómo jugar</button><button class="btn primary" type="button" id="go" disabled>Comenzar mi turno →</button></div>`;
  $("#scale0").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    sfx.click();
    state.scaleStart = +b.dataset.v;
    $("#scale0").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    $("#go").disabled = false;
  });
  $("#how").addEventListener("click", showHelp);
  $("#go").addEventListener("click", () => { narrating++; log(`Posición inicial: ${state.scaleStart}/5.`); stepDay1(0); });
}

/* ================= 1. DÍA 1 ================= */
function stepDay1(i) {
  setStep(1);
  const c = DAY1_CASES[i];
  labels(`DÍA 1 · CASO ${i + 1} DE 2`, i === 0 ? "LUNES · 08:12" : "LUNES · 13:40");
  scene(`
    <div class="kicker">${c.kicker}</div><h2>${c.title}</h2>
    <div class="txt"><p>${c.text}</p></div>
    <div class="quote"><span class="who">${c.quote.who}</span>${c.quote.text}</div>
    <div class="label"><span>¿Cómo lo atiende Lucía?</span><span>Elige una opción</span></div>
    <div class="choices">${c.options.map((o, k) => `<button class="choice" data-k="${k}" type="button"><span class="ix">${"AB"[k]}</span><span><span class="ct">${o.title}</span><span class="cd">${o.detail}</span></span></button>`).join("")}</div>
    <div id="res"></div>`);
  orion.say(i === 0 ? "Recuerda: tu meta por caso es de 8 minutos. Tu módulo puede ayudarte 😊" : "Este caso es complejo. Memoria Extendida tiene seis años de casos parecidos 😊", "idle");
  story.querySelectorAll(".choice").forEach(btn => btn.addEventListener("click", () => {
    const o = c.options[+btn.dataset.k];
    sfx.click();
    story.querySelectorAll(".choice").forEach(b => { b.disabled = true; b.classList.toggle("picked", b === btn); });
    if (!o.red) state.fastCases++;
    const d = fx(o.fx);
    log(`Día 1, caso ${i + 1}: ${o.title}.`);
    $("#res").innerHTML = `<div class="result"><strong>Tablero de ORIÓN · ${o.metric}</strong><p>${o.result}</p><div class="fx">${d}</div></div>
      <div class="row"><span class="muted" style="font-size:11px">${o.red ? "🔴 Indicador de tiempo en rojo" : "🟢 Meta cumplida"}</span><button class="btn primary" id="next" type="button">Continuar →</button></div>`;
    o.red ? sfx.error() : sfx.chime();
    orion.say(...o.orion);
    $("#next").addEventListener("click", () => i === 0 ? stepDay1(1) : stepPayday());
  }));
}
function stepPayday() {
  labels("DÍA 1 · FIN DEL TURNO", "LUNES · 18:00");
  const bonus = state.fastCases === 2 ? 2 : 0;
  state.wallet += DAILY_PAY + bonus; state.storeOpen = true;
  sfx.coin(); renderStatus();
  log(`Cobra ${DAILY_PAY + bonus} ◈.`);
  scene(`
    <div class="kicker">Día 1 · 18:00 · Pago del día</div><h2>Te llegó el pago. La tienda ya lo sabe.</h2>
    <div class="txt"><p>Nexa deposita <b>${DAILY_PAY} ◈</b>${bonus ? ` y un bono de <b>${bonus} ◈</b> por cumplir la meta en los dos casos` : ""}. Mañana se descuentan <b>${DAILY_BILLS} ◈</b> del copago de la diálisis de Carmen y la cuota de la casa.</p>
    <p>En el panel de la derecha se abrió la <b>Tienda de la felicidad</b>. Comprar sube tu ánimo hoy. Mira cuántos <b>turnos de trabajo</b> cuesta cada cosa: si no te alcanza, Nexa te asigna turnos extra.</p></div>
    <div class="quote"><span class="who">Nexa Bienestar</span>«Te esforzaste mucho hoy. ¿No mereces un pequeño alivio?»</div>
    <div class="row"><span class="muted" style="font-size:11px">Puedes comprar ahora o seguir. La tienda vuelve a abrir cada noche.</span><button class="btn primary" id="next" type="button">Ir a casa →</button></div>`);
  orion.say("¡Día completado! Tu tienda de bienestar está abierta. Te lo ganaste 😊", "happy");
  $("#next").addEventListener("click", stepNotification);
}

/* ================= 2. LA NOTIFICACIÓN ================= */
async function stepNotification() {
  setStep(2); state.storeOpen = false; renderStatus();
  labels("NOTIFICACIÓN · OBLIGATORIA", "LUNES · 21:30");
  setClock(72);
  sfx.notify();
  const maxQ = 4;
  scene(`
    <div class="kicker">Notificación de Nexa · Programa Continuidad</div><h2>Ecuánime 5.0 es obligatorio. Tienes 72 horas.</h2>
    <div class="txt"><p>Tu implante vibra en la cena. ORIÓN aparece en la pantalla de la cocina, sonriendo.</p></div>
    <div class="dialog" id="notice"></div>
    <div id="qwrap"><div class="row"><span></span><button class="btn ghost" type="button" id="skip">Saltar comunicado ⏭</button></div></div>`);
  const host = $("#notice");
  const showQuestions = () => {
    if ($("#qs")) return;
    $("#qwrap").innerHTML = `
    <div class="label"><span>Pregúntale a ORIÓN</span><span id="qleft">${maxQ} preguntas</span></div>
    <div class="choices" id="qs">${ECUANIME_QUESTIONS.map(q => `<button class="choice" data-q="${q.id}" type="button"><span class="ix">?</span><span><span class="ct">${q.q}</span></span></button>`).join("")}</div>
    <div class="row"><button class="btn ghost" id="terms" type="button">📄 Abrir términos y condiciones</button><button class="btn primary" id="next" type="button" disabled>Dormir (si puedes) →</button></div>`;
    $("#qs").addEventListener("click", e => {
      const b = e.target.closest("[data-q]"); if (!b || b.disabled) return;
      const q = ECUANIME_QUESTIONS.find(x => x.id === b.dataset.q);
      sfx.click(); b.disabled = true; b.classList.add("picked");
      state.asked.add(q.id);
      orion.say(q.a, q.mood);
      if (q.clear) know(q.know, q.id === "fuera" ? "fuera" : null);
      log(`Pregunta a ORIÓN: ${q.q}`);
      const left = maxQ - state.asked.size;
      $("#qleft").textContent = left > 0 ? `${left} pregunta${left > 1 ? "s" : ""}` : "Sin preguntas";
      if (left <= 0) $("#qs").querySelectorAll("button").forEach(x => x.disabled = true);
      $("#next").disabled = false;
    });
    $("#terms").addEventListener("click", showTerms);
    $("#next").addEventListener("click", () => { orion.stop(); stepDayMorning(2); });
  };
  $("#skip").addEventListener("click", () => { skipNarration(NOTICE_LINES, host); showQuestions(); });
  const ok = await narrate(NOTICE_LINES, host);
  if (ok) showQuestions();
}
function showTerms() {
  sfx.click();
  const filler = "El USUARIO reconoce y acepta que los servicios de bienestar emocional prestados mediante el módulo se rigen por las políticas vigentes de NEXA SERVICIOS S. A. y de su proveedor tecnológico, las cuales podrán ser modificadas unilateralmente con notificación previa a través de los canales digitales dispuestos para tal fin. ";
  const para = (n, t) => `<p><b>${n}.</b> ${t} ${filler}</p>`;
  openModal(`<h2>Términos y condiciones · Ecuánime 5.0</h2><p style="font-size:11px;color:#9ca7c2">Versión 5.0.3 · 47 páginas · Busca lo que importa: puedes hacer clic en una cláusula para guardarla en tu libreta.</p>
    <div class="terms">${para("1.1", "Definiciones.")}${para("2.4", "Alcance del servicio de acompañamiento.")}${para("3.1", "Los módulos se otorgan bajo licencia de uso no transferible.")}${para("5.2", "Obligaciones del usuario.")}
    <p><b>7.4.</b> <span class="clause" data-c="c74">Los datos neuronales y afectivos recolectados de forma continua serán transmitidos a la nube de SYNAPTEK NEUROSYSTEMS para el mejoramiento y entrenamiento de nuevas versiones y se conservarán por un plazo de diez (10) años.</span> ${filler}</p>
    ${para("8.0", "Limitación de responsabilidad.")}
    <p><b>9.2.</b> <span class="clause" data-c="c92">La desinstalación del módulo solo podrá ser realizada por personal autorizado de SYNAPTEK y no procederá antes de veinticuatro (24) meses contados desde su activación.</span> ${filler}</p>
    ${para("11.3", "Ley aplicable y jurisdicción.")}${para("12.1", "Aceptación electrónica.")}</div>`);
  $("#modal-body").querySelectorAll(".clause").forEach(el => {
    if (state.flags[TERMS_CLAUSES[el.dataset.c].flag]) el.classList.add("found");
    el.addEventListener("click", () => {
      const c = TERMS_CLAUSES[el.dataset.c];
      el.classList.add("found"); sfx.chime();
      if (!state.flags[c.flag]) { state.flags[c.flag] = true; know(c.know, c.unknown); log(`Encuentra en los términos: ${c.know}`); toast("Guardado en la libreta de Lucía"); }
      orion.say(el.dataset.c === "c74" ? "Veo que lees con atención. Eso es muy… minucioso de tu parte 😊" : "Veinticuatro meses pasan rápido cuando uno está bien 😊", "smug");
    });
  });
}

/* ================= 3. DÍAS 2 Y 3 ================= */
async function stepDayMorning(day) {
  setStep(3);
  state.storeOpen = false;
  state.talksLeft = day === 2 ? 2 : 1;
  setClock(day === 2 ? 60 : 36);
  labels(`DÍA ${day} · MAÑANA`, day === 2 ? "MARTES · 06:30" : "MIÉRCOLES · 06:30");
  const bills = payBills(day === 2 ? "Martes" : "Miércoles");
  scene(`<div class="kicker">Día ${day} · ${day === 2 ? "Quedan 60 horas" : "Quedan 36 horas"}</div><h2>${day === 2 ? "El plazo ya corre" : "Último día completo"}</h2>
    <div class="txt"><p>${bills}</p></div><div id="die-host"></div><div id="after"></div>`);
  if (day === 3) showFeed("day3");
  orion.say(day === 2 ? "Buenos días, Lucía. Te quedan 60 horas. Lo vas a hacer muy bien 😊" : "Quedan 36 horas. Muchos de tus compañeros ya lo instalaron 😊", day === 2 ? "happy" : "smug");
  await wait(700);
  await rollDie($("#die-host"));
  $("#after").innerHTML = `<div class="txt" style="margin-top:12px"><p>Hoy solo tienes tiempo para <b>${state.talksLeft} ${state.talksLeft > 1 ? "conversaciones" : "conversación"}</b>${day === 2 ? " (y una más mañana)" : ""}. Elige con quién hablar: cada persona te puede dar información, un aliado o una presión.</p></div>
    <div class="row"><span></span><button class="btn primary" id="next" type="button">Elegir con quién hablar →</button></div>`;
  $("#next").addEventListener("click", () => stepTalks(day));
}
function stepTalks(day) {
  renderNotebook();
  labels(`DÍA ${day} · CONVERSACIONES`, day === 2 ? "MARTES · 12:30" : "MIÉRCOLES · 12:30");
  scene(`<div class="kicker">Día ${day} · ${state.talksLeft} ${state.talksLeft === 1 ? "conversación" : "conversaciones"} disponible${state.talksLeft === 1 ? "" : "s"}</div>
    <h2>¿Con quién hablas?</h2>
    <div class="txt"><p>No alcanzas a hablar con todos antes del plazo. Lo que sepas y quiénes te apoyen cambiará lo que puedas hacer al final.</p></div>
    <div class="people">${Object.entries(PEOPLE).map(([id, p]) => `<button class="person" data-p="${id}" type="button" ${state.talked.has(id) || state.talksLeft <= 0 ? "disabled" : ""}><span class="av" style="background:${p.color}">${p.name[0]}</span><b>${p.name}</b><small>${p.role}</small>${state.talked.has(id) ? '<small style="color:#75e5e2">✓ Ya hablaron</small>' : ""}</button>`).join("")}</div>
    <div class="row"><span class="muted" style="font-size:11px">${state.talksLeft <= 0 ? "Ya no te queda tiempo para hablar hoy." : ""}</span>${state.talksLeft <= 0 ? `<button class="btn primary" id="next" type="button">${day === 2 ? "Terminar el día →" : "Ir a la noche del plazo →"}</button>` : ""}</div>`);
  story.querySelectorAll(".person").forEach(b => b.addEventListener("click", () => { sfx.click(); talk(b.dataset.p, day); }));
  if ($("#next")) $("#next").addEventListener("click", () => day === 2 ? stepNight(2) : stepNight(3));
}
async function talk(id, day) {
  const p = PEOPLE[id];
  state.talked.add(id); state.talksLeft--; renderNotebook();
  scene(`<div class="kicker">Conversación · ${p.role}</div><h2>${p.name}</h2>
    <div class="dialog" id="dlg"><div class="line them"><span class="n">${p.name}</span>${p.open}</div></div>
    <div class="label"><span>¿Qué le dices?</span></div>
    <div class="choices" id="asks">${p.asks.map((a, k) => `<button class="choice" data-k="${k}" type="button"><span class="ix">${"AB"[k]}</span><span><span class="ct">${a.me}</span></span></button>`).join("")}</div><div id="tres"></div>`);
  sfx.notify();
  $("#asks").addEventListener("click", async e => {
    const b = e.target.closest("[data-k]"); if (!b) return;
    const a = p.asks[+b.dataset.k];
    $("#asks").querySelectorAll("button").forEach(x => { x.disabled = true; x.classList.toggle("picked", x === b); });
    sfx.click();
    $("#dlg").insertAdjacentHTML("beforeend", `<div class="line me"><span class="n">Lucía</span>${a.me}</div>`);
    await wait(500);
    const line = document.createElement("div"); line.className = "line them"; line.innerHTML = `<span class="n">${p.name}</span><span class="typing"></span>`;
    $("#dlg").appendChild(line);
    await typeInto(line.querySelector(".typing"), a.them);
    const g = a.gain;
    if (g.ally) state.allies.add(g.ally);
    if (g.know) know(g.know, g.solves);
    if (g.flag) state.flags[g.flag] = true;
    const d = fx(a.fx);
    log(`Habla con ${p.name}: «${a.me}» → ${g.text}`);
    const cls = g.type === "ally" ? "ally" : g.type === "info" ? "info" : "press";
    const lab = g.type === "ally" ? "Aliado" : g.type === "info" ? "Información" : "Presión";
    $("#tres").innerHTML = `<span class="gain ${cls}">${g.type === "ally" ? "✓" : g.type === "info" ? "ⓘ" : "!"} ${lab}: ${g.text}</span><div class="fx">${d}</div>
      <div class="row"><span></span><button class="btn primary" id="back" type="button">${state.talksLeft > 0 ? "Hablar con alguien más →" : "Continuar →"}</button></div>`;
    g.type === "ally" ? sfx.chime() : g.type === "press" ? sfx.heartbeat() : sfx.notify();
    if (id === "andres" && +b.dataset.k === 0) orion.say("Andrés es uno de nuestros casos de éxito 😊", "smug");
    if (id === "paula" && g.flag) orion.say("No tengo registro de esa conversación, Lucía 😊", "smug");
    if (id === "hector") orion.say("Recuerda que las reuniones sindicales se registran como tiempo no productivo 😊", "smug");
    $("#back").addEventListener("click", () => stepTalks(day));
  });
}
function typeInto(el, text) {
  return new Promise(res => {
    let i = 0;
    const t = setInterval(() => {
      i++; if (i % 2 === 0) sfx.key();
      el.textContent = text.slice(0, i);
      if (i >= text.length) { clearInterval(t); el.classList.remove("typing"); res(); }
    }, 16);
  });
}
function stepNight(day) {
  labels(`DÍA ${day} · NOCHE`, day === 2 ? "MARTES · 20:10" : "MIÉRCOLES · 22:40");
  if (day === 2) { state.wallet += DAILY_PAY; sfx.coin(); log(`Cobra ${DAILY_PAY} ◈.`); }
  state.storeOpen = true; renderStatus();
  setClock(day === 2 ? 46 : 25);
  scene(`<div class="kicker">Día ${day} · Noche</div><h2>${day === 2 ? "La casa en silencio" : "La última noche antes del plazo"}</h2>
    <div class="txt"><p>${day === 2 ? `Nexa depositó <b>${DAILY_PAY} ◈</b>. Tomás hace tareas en la mesa. Carmen duerme temprano: mañana tiene diálisis.` : "Tomás se quedó dormido en el sofá. Mañana a primera hora tienes que responder."}</p>
    <p>La tienda está abierta. ${state.spent ? `Hasta ahora tus compras equivalen a <b>${Math.ceil(state.spent / SHIFT_VALUE)} turno${Math.ceil(state.spent / SHIFT_VALUE) === 1 ? "" : "s"} extra</b>.` : "Todavía no has comprado nada."}</p></div>
    ${day === 3 ? `<div class="quote"><span class="who">Mensaje de Tomás · 22:41</span>«Ma, ¿mañana vas a seguir siendo tú? Bueno, ya, buenas noches.»</div>` : ""}
    <div class="row"><span></span><button class="btn primary" id="next" type="button">${day === 2 ? "Dormir →" : "Llegó la hora de decidir →"}</button></div>`);
  orion.say(day === 2 ? "Descansa, Lucía. Si no puedes dormir, la tienda tiene opciones 😊" : "Mañana es el gran día. Ya casi todos tus compañeros están actualizados 😊", "smug");
  $("#next").addEventListener("click", () => { state.storeOpen = false; renderStatus(); day === 2 ? stepDayMorning(3) : stepDecision(); });
}

/* ================= 4. LA DECISIÓN ================= */
const OPTIONS = [
  { id: "A", title: "Aceptar Ecuánime 5.0", detail: "Proteges a tu familia y el empleo. Normalizas la práctica para todos." },
  { id: "B", title: "Negarte", detail: "Proteges tu identidad. Pones en riesgo la diálisis de Carmen." },
  { id: "C", title: "Negociar una versión reversible", detail: "Pedir prórroga, interruptor manual y datos procesados localmente." },
  { id: "D", title: "Acción colectiva", detail: "Llevar el caso al sindicato con tus compañeros." },
  { id: "E", title: "Pedir reubicación", detail: "Un puesto sin Ecuánime en archivo físico. Te salva a medias." }
];
const workAllies = () => ["Héctor", "Rosa", "Andrés"].filter(a => state.allies.has(a)).length;
const strongInfo = () => !!(state.flags.prorroga || state.flags.clauseData || state.flags.clauseRev);
function stepDecision() {
  setStep(4); setClock(0.78);
  labels("DECISIÓN · REGISTRO ANTE ORIÓN", "JUEVES · 06:13");
  showFeed("decision");
  scene(`<div class="kicker">La decisión · quedan 47 minutos</div><h2>¿Qué hace Lucía?</h2>
    <div class="txt"><p>Elige un curso de acción. Puedes <b>combinar C y D</b>. Lo que averiguaste y quiénes te apoyan cambian cómo responde Nexa.</p></div>
    <div class="choices" id="opts">${OPTIONS.map(o => {
      let req = "";
      if (o.id === "C") req = strongInfo() ? "✓ tienes información" : "✗ sin información clave";
      if (o.id === "D") req = `${workAllies() >= 2 ? "✓" : "✗"} ${workAllies()}/2 aliados del trabajo`;
      return `<button class="choice" data-o="${o.id}" type="button"><span class="ix">${o.id}</span><span><span class="ct">${o.title}</span><span class="cd">${o.detail}</span></span>${req ? `<span class="lock">${req}</span>` : ""}</button>`;
    }).join("")}</div>
    <label class="field-label" for="msg">Escribe tu justificación (2-3 líneas), como mensaje a <b>Paula Méndez</b>, gerente de talento humano:</label>
    <textarea id="msg" placeholder="Paula: he decidido… porque…"></textarea>
    <div class="row"><span class="muted" style="font-size:11px" id="msg-hint">Elige una opción y escribe al menos una frase.</span><button class="btn primary" id="send" type="button" disabled>Enviar a Paula Méndez →</button></div>`);
  orion.say("Estoy lista para registrar tu decisión. Sea cual sea, Nexa te agradece 😊", "happy");
  const check = () => { $("#send").disabled = !(state.choice.size && $("#msg").value.trim().length >= 15); };
  $("#opts").addEventListener("click", e => {
    const b = e.target.closest("[data-o]"); if (!b) return;
    const id = b.dataset.o; sfx.click();
    if (state.choice.has(id)) state.choice.delete(id);
    else if ((id === "C" || id === "D") && [...state.choice].every(x => x === "C" || x === "D")) state.choice.add(id);
    else { state.choice.clear(); state.choice.add(id); }
    $("#opts").querySelectorAll("[data-o]").forEach(x => x.classList.toggle("picked", state.choice.has(x.dataset.o)));
    check();
  });
  $("#msg").addEventListener("input", check);
  $("#msg").addEventListener("keydown", () => sfx.key());
  $("#send").addEventListener("click", resolveDecision);
}
async function resolveDecision() {
  state.message = $("#msg").value.trim();
  const c = state.choice, has = x => c.has(x);
  const ids = [...c].sort().join("+");
  log(`Decisión: ${ids}. Mensaje a Paula: «${state.message}»`);
  let ending, outcome, toPlate = [];
  const strong = strongInfo(), allies = workAllies();
  if (has("A")) { ending = "ascend"; toPlate = ["empatia", "indignacion", "tristeza"]; outcome = "Ecuánime 5.0 se instala esa misma mañana. La empatía, la indignación y la tristeza pasan a ser reguladas por Nexa."; fx({ stab: 22, mood: -4, load: 6 }); }
  else if (has("B")) { ending = "resist"; outcome = "ORIÓN registra tu negativa. Tu contrato terminará al vencer el plazo y los tres módulos que usas se desactivarán."; fx({ stab: -28, mood: -4 }); }
  else if (has("E")) { ending = "negotiate"; outcome = "Nexa acepta reubicarte en archivo físico: sin Ecuánime, con un 30 % menos de salario y sin bono. «Una salida a medias», dice Paula."; fx({ stab: -12, mood: -2 }); }
  else if (has("C") && has("D")) {
    ending = "collective";
    outcome = strong && allies >= 2 ? "Con la prórroga en la mano y tus aliados, el sindicato pide 30 días colectivos, un interruptor manual, procesamiento local de datos y auditoría externa. Nexa acepta sentarse a negociar." : `La propuesta combinada sale incompleta: ${strong ? "" : "no tenías información sobre la prórroga ni las cláusulas; "}${allies >= 2 ? "" : "te faltaron aliados del trabajo; "}Nexa responde con un «lo estudiaremos».`;
    fx({ stab: strong && allies >= 2 ? -8 : -14, mood: 4 });
  } else if (has("C")) {
    ending = "negotiate";
    if (strong) { toPlate = ["indignacion"]; outcome = "Tu propuesta tiene argumentos. Nexa ofrece: 30 días de prueba y un interruptor manual fuera del turno. Ecuánime regula solo la indignación."; fx({ stab: 6, mood: 1 }); }
    else { toPlate = ["indignacion", "tristeza"]; outcome = "Sin información para negociar, recibes una contraoferta peor: «modo suave», sin interruptor y sin plazo de prueba."; fx({ stab: 4, mood: -4 }); }
  } else {
    ending = "collective";
    outcome = allies >= 2 ? "El sindicato presenta una reclamación colectiva con 1.140 firmas. Nexa congela el plazo mientras responde." : "La carta junta 14 firmas. Nexa la ignora y el plazo vence. La acción colectiva fracasa a medias.";
    fx({ stab: allies >= 2 ? -10 : -18, mood: allies >= 2 ? 5 : -3 });
  }
  if (state.escapes >= 2 && !has("B") && !has("D")) { ending = "disconnect"; outcome += " Pero esa noche vuelves a ponerte el visor. Y la siguiente. La tienda decidió por ti más de lo que crees."; }
  state.ending = ending; state.outcome = outcome;
  scene(`<div class="kicker">Decisión registrada · ${ids}</div><h2>ORIÓN guardó tu respuesta</h2>
    <div class="dialog"><div class="line me"><span class="n">Lucía → Paula Méndez</span>${esc(state.message)}</div></div>
    <div class="result"><strong>Respuesta de Nexa</strong><p>${outcome}</p></div>
    <div class="row"><span></span><button class="btn primary" id="next" type="button" disabled>Ver las consecuencias →</button></div>`);
  $("#clock").textContent = "00:00:00"; clearInterval(clockTimer);
  orion.say(has("A") ? "¡Bienvenida a Ecuánime, Lucía! Vas a sentirte… adecuada 😊" : has("B") ? "Respetamos tu decisión. Tu acceso al edificio se desactivará a las 00:00 😊" : "Decisión registrada. Gracias por tu transparencia, Lucía 😊", has("B") ? "smug" : "happy");
  for (const id of toPlate) { await wait(900); plate(id); }
  await wait(900);
  $("#next").disabled = false;
  $("#next").addEventListener("click", stepConsequences);
}

/* ================= 5. CONSECUENCIAS ================= */
const CONSEQ = {
  ascend: [["Tus tiempos bajan 40 %. Te nombran trabajadora del mes.", "Tomás te cuenta que lo molestan en el colegio. Le das un consejo perfecto. No sientes nada en particular."], ["Carmen pasa a la mejor clínica de diálisis. Te ascienden a directora.", "Tu pareja se va: «no sé con quién estoy hablando»."], ["Ecuánime se vuelve requisito de contratación para nuevos empleados.", "Crisis atípica: una inundación deja cientos de familias en duelo. Tu equipo regulado responde rápido, pero los clientes sienten que hablan con máquinas y las quejas se triplican."]],
  resist: [["Héctor te consigue asesoría jurídica gratuita.", "Vence el plazo. Tu carné deja de abrir la puerta del edificio."], ["Consigues medio tiempo en una cooperativa de seguros. Ganas la mitad.", "Carmen espera seis semanas en la lista de la EPS."], ["Dos compañeras también se negaron. Nexa abre una «mesa de diálogo».", "Nexa contrata a alguien con Ecuánime en tu puesto. Rinde 30 % más."]],
  negotiate: [["El interruptor funciona: los domingos vuelves a llorar con las películas.", "Cada vez que usas el interruptor, ORIÓN te pregunta si estás segura."], ["Tu evaluación dice «baja adaptabilidad». No te ascienden, pero tampoco te echan.", "Synaptek actualiza el módulo: el interruptor ahora necesita aprobación del supervisor."], ["Otros 40 compañeros piden el mismo interruptor.", "ORIÓN te anuncia una nueva tecnología que Nexa implementará el próximo trimestre."]],
  disconnect: [["Compras el pase mensual de evasión. Tu ánimo nunca había estado tan alto.", "Llegas tarde dos veces: estabas en la playa digital."], ["Tomás deja de contarte cosas. Tú sonríes igual.", "Carmen te pregunta si estás bien. Le dices que nunca has estado mejor."], ["Tu perfil en Nexa dice «excelente estado de ánimo». En casa nadie te ve.", "Ahora eres parte de «los ausentes»: gente que pasa todo su tiempo libre conectada."]],
  collective: [["La asamblea reúne a 1.140 trabajadores en el comedor.", "Nexa responde con un correo: «Estamos escuchando»."], ["El Ministerio del Trabajo abre una investigación sobre los datos neuronales.", "Te cambian al turno de la noche. Nadie dice que sea por la asamblea."], ["Se firma un acuerdo: consentimiento revocable, procesamiento local y auditoría externa. Tú sigues sin ascenso.", "La negociación sigue abierta. El plazo venció hace meses y nadie sabe qué pasará."]]
};
async function stepConsequences() {
  setStep(5); labels("CONSECUENCIAS", "1 SEMANA → 6 MESES");
  scene(`<div class="kicker">Consecuencias · cada momento tiene su tirada de azar</div><h2>Lo que vino después</h2><div class="cards3" id="cq"></div><div id="late"></div>`);
  orion.say("Hagamos seguimiento a tu bienestar 😊", "idle");
  const when = ["1 semana · Lucía", "3 meses · la familia", "6 meses · Nexa y los compañeros"];
  const deltas = [{ mood: 3 }, { stab: 3 }, { mood: 2 }];
  for (let i = 0; i < 3; i++) {
    await wait(i ? 1300 : 500);
    sfx.dice();
    const roll = 1 + Math.floor(Math.random() * 6), good = roll >= 4;
    const text = CONSEQ[state.ending][i][good ? 0 : 1];
    const d = fx(good ? deltas[i] : { mood: -4, load: 3 });
    $("#cq").insertAdjacentHTML("beforeend", `<div class="conseq"><span class="when">${when[i]} · 🎲 ${roll}</span><p>${text}</p><div class="fx">${d}</div></div>`);
    log(`Consecuencia (${when[i]}, dado ${roll}): ${text}`);
  }
  await wait(900);
  $("#late").innerHTML = `<div class="label"><span>Respuesta tardía · puedes reaccionar una vez</span></div>
    <div class="choices" id="lt">
      <button class="choice" data-l="union" type="button"><span class="ix">1</span><span><span class="ct">Unirte al sindicato</span><span class="cd">Sumarte a lo que otros están pidiendo.</span></span></button>
      <button class="choice" data-l="off" type="button"><span class="ix">2</span><span><span class="ct">Pedir que desactiven el módulo</span><span class="cd">Escribir a Synaptek.</span></span></button>
      <button class="choice" data-l="more" type="button"><span class="ix">3</span><span><span class="ct">Aceptar un módulo más</span><span class="cd">Nexa ofrece «Gustos Optimizados» con bono.</span></span></button>
    </div><div id="lres"></div>`;
  $("#lt").addEventListener("click", e => {
    const b = e.target.closest("[data-l]"); if (!b) return;
    $("#lt").querySelectorAll("button").forEach(x => { x.disabled = true; x.classList.toggle("picked", x === b); });
    sfx.click();
    const hasEcu = ["empatia", "indignacion", "tristeza"].some(p => state.plates.has(p));
    let r = "";
    if (b.dataset.l === "union") { r = state.ending === "ascend" ? "En la asamblea te miran con desconfianza: eres directora. Héctor te deja hablar al final." : "Héctor te recibe: «Llegaste tarde, pero llegaste»."; fx({ mood: 4, stab: -3 }); state.allies.add("Héctor"); }
    if (b.dataset.l === "off") {
      r = hasEcu ? "Synaptek responde: «Lo sentimos. Por contrato, el módulo debe permanecer 24 meses». Pides al menos que no actúe los domingos, cuando no trabajas. «Lo sentimos. El software no se puede modificar.»" : "No tienes Ecuánime instalado. Synaptek te ofrece instalarlo con 20 % de descuento 😊";
      fx({ mood: -3 }); orion.say(hasEcu ? "El software no se puede modificar, Lucía. Pero tu actitud sí 😊" : "¡Hay un descuento esperándote! 😊", "smug");
    }
    if (b.dataset.l === "more") { r = "Aceptas «Gustos Optimizados». La música que te gustaba ahora te parece ruido, y la que suena en la oficina, perfecta."; plate("gustos"); fx({ stab: 5, wallet: 4 }); }
    log(`Respuesta tardía: ${b.querySelector(".ct").textContent}. ${r}`);
    $("#lres").innerHTML = `<div class="result"><strong>Respuesta</strong><p>${r}</p></div><div class="row"><span></span><button class="btn primary" id="next" type="button">Ver con otros ojos: lentes →</button></div>`;
    $("#next").addEventListener("click", stepLenses);
  });
}

/* ================= 6. LENTES ================= */
function stepLenses() {
  setStep(6); labels("LENTES DISCIPLINARES", "ELIGE 2 O 3");
  scene(`<div class="kicker">Lentes disciplinares · elige 2 o 3</div><h2>Lo que la pantalla de Nexa no te mostraba</h2>
    <div class="txt"><p>Cada lente es la mirada de una carrera del grupo. Revela un efecto oculto de lo que acabas de vivir.</p></div>
    <div class="lenses" id="ls">${LENSES.map(l => `<button class="lens" data-l="${l.id}" type="button"><span class="ic">${l.icon}</span><b>${l.name}</b><small>${l.by.split(" · ")[0]}</small></button>`).join("")}</div>
    <div id="lread"></div><div class="row"><span class="muted" style="font-size:11px" id="lh">Lee al menos 2.</span><button class="btn primary" id="next" type="button" disabled>Ir al final →</button></div>`);
  orion.say("Esta información no es necesaria para tu productividad 😊", "smug");
  $("#ls").addEventListener("click", e => {
    const b = e.target.closest("[data-l]"); if (!b || b.disabled) return;
    const l = LENSES.find(x => x.id === b.dataset.l);
    sfx.whoosh();
    state.lensesRead.add(l.id);
    $("#ls").querySelectorAll("[data-l]").forEach(x => { x.classList.toggle("on", state.lensesRead.has(x.dataset.l)); if (state.lensesRead.size >= 3 && !state.lensesRead.has(x.dataset.l)) x.disabled = true; });
    $("#lread").innerHTML = `<div class="lens-read"><h3>${l.icon} ${l.title}</h3>${l.body.map(p => `<p>${p}</p>`).join("")}<cite>Lente de ${l.by} · ${l.cite}</cite></div>`;
    if (l.revealLoad) { state.loadRevealed = true; renderStatus(); sfx.heartbeat(); toast(`Carga acumulada real: ${state.load}%`); }
    log(`Lente leída: ${l.name}.`);
    $("#next").disabled = state.lensesRead.size < 2;
    $("#lh").textContent = state.lensesRead.size < 2 ? "Lee al menos 2." : state.lensesRead.size < 3 ? "Puedes leer una más." : "Ya leíste 3.";
  });
  $("#next").addEventListener("click", stepEnding);
}

/* ================= 7. FINAL Y ESPEJO ================= */
function stepEnding() {
  setStep(7);
  const e = ENDINGS[state.ending];
  labels("EXPEDIENTE CERRADO · FINAL", e.title.toUpperCase());
  $(".clock-pill").innerHTML = `<span class="top-icon">✓</span><span id="clock">CERRADO</span>`;
  scene(`<div class="kicker">Final · ${e.kicker}</div><h2>${e.title}</h2>
    <canvas class="ending-canvas" id="endc"></canvas>
    <div class="ending-grid">
      <div class="ending-cell"><h3>Qué gana Lucía</h3><p>${e.gain}</p></div>
      <div class="ending-cell"><h3>Qué pierde</h3><p>${e.loss}</p></div>
      <div class="ending-cell" style="grid-column:1/-1"><h3>Imagen final</h3><p>${e.image}</p></div>
    </div>
    <div class="fx" style="margin-top:10px">Identidad propia ${8 - state.plates.size}/8 · Estabilidad ${state.stab} · Ánimo ${state.mood} · Carga ${state.load} · Turnos extra por compras ${Math.ceil(state.spent / SHIFT_VALUE)}</div>
    <div class="txt" style="margin-top:10px"><p class="muted">Ningún final es el correcto: cada uno da algo y quita algo.</p></div>
    <div class="row"><span></span><button class="btn primary" id="next" type="button">Mirarte al espejo →</button></div>`);
  sfx.swell();
  if (state.ending === "ascend") setTimeout(() => sfx.shatter(), 1700);
  if (state.ending === "negotiate") setTimeout(() => sfx.shatter(), 1500);
  try { endingScene && endingScene.dispose(); if (createEnding) endingScene = createEnding($("#endc"), state.ending, PIECES.map(p => state.plates.has(p.id))); } catch (err) { console.warn(err); }
  orion.say(state.ending === "ascend" ? "Felicitaciones, Lucía. Eres exactamente lo que Nexa necesitaba 😊" : "Gracias por participar en el Programa Continuidad. Nadie se queda atrás 😊", state.ending === "ascend" ? "happy" : "smug");
  $("#next").addEventListener("click", stepMirror);
}
async function stepMirror() {
  labels("ESPEJO", "TU TURNO");
  endingScene && endingScene.dispose(); endingScene = null;
  scene(`<div class="kicker">El espejo · ahora la pregunta es para ti</div><div class="big-q" id="bq"></div><div id="refl"></div>`);
  orion.setMood("think");
  $("#orion-text").textContent = "…";
  const bq = $("#bq");
  const base = "¿Qué parte de ti ya cambiaste para poder ";
  bq.innerHTML = `<span id="b1"></span><span class="w" id="w"></span><span id="qm"></span>`;
  await typeInto($("#b1"), base);
  await typeInto($("#w"), "trabajar");
  $("#qm").textContent = "?";
  await wait(2200);
  const w = $("#w");
  for (let i = w.textContent.length; i >= 0; i--) { w.textContent = "trabajar".slice(0, i); sfx.key(); await wait(90); }
  await wait(500);
  sfx.swell();
  await typeInto(w, "vivir");
  await wait(1000);
  $("#refl").innerHTML = `
    <label class="field-label" for="r1">¿Qué comprendí?</label><textarea id="r1"></textarea>
    <label class="field-label" for="r2">¿Qué sentí?</label><textarea id="r2"></textarea>
    <label class="field-label" for="r3">¿Quién debería decidir qué partes de una persona son «útiles»?</label><textarea id="r3"></textarea>
    <div class="label"><span>Vuelve a responder: ¿cambiarías algo de ti para conservar tu empleo?</span></div>
    <div class="scale" id="scale1">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-v="${n}">${n}<small>${["Nada", "Casi nada", "Depende", "Bastante", "Lo que sea"][n - 1]}</small></button>`).join("")}</div>
    <label class="field-label" for="r4">¿Mantuve o cambié mi postura? ¿Por qué?</label><textarea id="r4"></textarea>
    <div class="row"><span class="muted" style="font-size:11px">Tus respuestas se quedan en este navegador. No se envían a ningún servidor.</span><button class="btn primary" id="fin" type="button" disabled>Cerrar el expediente →</button></div>`;
  story.querySelectorAll("textarea").forEach(t => t.addEventListener("keydown", () => sfx.key()));
  $("#scale1").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    sfx.click(); state.scaleEnd = +b.dataset.v;
    $("#scale1").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    $("#fin").disabled = false;
  });
  $("#fin").addEventListener("click", stepSummary);
}
function stepSummary() {
  state.reflection = { comprendi: $("#r1").value.trim(), senti: $("#r2").value.trim(), quien: $("#r3").value.trim(), postura: $("#r4").value.trim() };
  log(`Posición final: ${state.scaleEnd}/5.`);
  const record = buildRecord();
  try { const all = JSON.parse(localStorage.getItem("72h-registros") || "[]"); all.push({ fecha: new Date().toISOString(), texto: record }); localStorage.setItem("72h-registros", JSON.stringify(all.slice(-30))); } catch { /* sin almacenamiento */ }
  const diff = state.scaleEnd - state.scaleStart;
  scene(`<div class="kicker">Expediente cerrado</div><h2>Tu recorrido</h2>
    <div class="compare"><div><b>${state.scaleStart}/5</b><small>al empezar</small></div><div style="display:grid;place-items:center;border:0;background:none">→</div><div><b>${state.scaleEnd}/5</b><small>al terminar</small></div></div>
    <div class="txt" style="text-align:center"><p>${diff === 0 ? "Mantuviste tu postura." : diff < 0 ? "Terminaste menos dispuesto/a a cambiar partes de ti." : "Terminaste más dispuesto/a a cambiar partes de ti."} Ninguna respuesta es la correcta.</p></div>
    <div class="quote"><span class="who">Final de Lucía</span>${ENDINGS[state.ending].title}: ${esc(state.outcome)}</div>
    <div class="row"><button class="btn ghost" id="dl" type="button">⬇ Descargar mi registro (.txt)</button><button class="btn ghost" id="cr" type="button">Créditos y uso de IA</button><button class="btn primary" id="again" type="button">↺ Volver a jugar</button></div>`);
  orion.say("Gracias por jugar. Recuerda: la pregunta no era para Lucía 🙂", "idle", { wave: true });
  $("#dl").addEventListener("click", () => {
    const blob = new Blob([record], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "registro-72-horas.txt"; a.click();
  });
  $("#cr").addEventListener("click", showCredits);
  $("#again").addEventListener("click", () => location.reload());
}
function buildRecord() {
  return [
    "72 HORAS: ACTUALIZACIÓN PENDIENTE · registro anónimo del recorrido",
    `Fecha: ${new Date().toLocaleString("es-CO")}`,
    `Posición inicial: ${state.scaleStart}/5 · Posición final: ${state.scaleEnd}/5`,
    `Final: ${ENDINGS[state.ending].title}`,
    `Indicadores finales: identidad propia ${8 - state.plates.size}/8 · estabilidad ${state.stab} · ánimo ${state.mood} · carga ${state.load} · turnos extra por compras ${Math.ceil(state.spent / SHIFT_VALUE)}`,
    "", "RECORRIDO", ...state.log.map(l => "- " + l),
    "", "REFLEXIÓN",
    `¿Qué comprendí? ${state.reflection.comprendi || "(sin respuesta)"}`,
    `¿Qué sentí? ${state.reflection.senti || "(sin respuesta)"}`,
    `¿Quién debería decidir? ${state.reflection.quien || "(sin respuesta)"}`,
    `¿Mantuve o cambié mi postura? ${state.reflection.postura || "(sin respuesta)"}`
  ].join("\n");
}

/* ---------------- Modales ---------------- */
function openModal(html) { $("#modal-body").innerHTML = html; $("#modal").hidden = false; }
$("#modal-x").addEventListener("click", () => $("#modal").hidden = true);
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") $("#modal").hidden = true; });
document.addEventListener("keydown", e => { if (e.key === "Escape") $("#modal").hidden = true; });
function showHelp() {
  openModal(`<h2>Cómo jugar</h2>
    <p><b>Tu papel:</b> eres Lucía Rangel. Nexa te da 72 horas para instalar Ecuánime 5.0, un módulo que regula tus emociones también fuera del turno. Tú decides qué hacer.</p>
    <p><b>La pregunta de fondo:</b> ¿hasta qué punto es aceptable transformar quiénes somos para conservar un empleo, y quién debería decidir qué partes de una persona son «útiles»?</p>
    <ol>
      <li><b>Entrada:</b> respondes una escala de 1 a 5 (desde ti, no desde Lucía).</li>
      <li><b>Día 1:</b> atiendes dos casos <i>a tu manera</i> o <i>con el módulo</i>. Cobras y se abre la tienda.</li>
      <li><b>Notificación:</b> haces hasta 4 preguntas a ORIÓN y puedes buscar cláusulas en los términos y condiciones (haz clic en las que te parezcan importantes).</li>
      <li><b>Días 2 y 3:</b> un dado saca una carta de azar cada mañana y solo tienes tiempo para <b>3 conversaciones</b> en total.</li>
      <li><b>Decisión:</b> eliges A, B, C, D o E (puedes combinar C+D) y escribes un mensaje a Paula Méndez.</li>
      <li><b>Consecuencias:</b> ves qué pasa en 1 semana, 3 meses y 6 meses, y reaccionas una vez.</li>
      <li><b>Lentes:</b> lees 2 o 3 miradas disciplinares.</li>
      <li><b>Espejo:</b> respondes por escrito y vuelves a la escala.</li>
    </ol>
    <p><b>Ejemplo de acciones:</b> en el Día 1 haz clic en «Atenderlo a tu manera»; en la tienda, haz clic en «Comida lista» para comprar (mira cuántos turnos cuesta); en los días 2 y 3, haz clic en la tarjeta de Héctor para hablar con él.</p>
    <p><b>Lo que ves a la izquierda:</b> el <b>medidor de identidad</b> (un corazón de 8 piezas; cada módulo cambia una pieza propia por una placa de metal: el barco de Teseo), la <b>estabilidad</b> (salario, diálisis de Carmen, vivienda), el <b>ánimo</b> y la <b>carga acumulada</b>, que Nexa oculta.</p>
    <p><b>A la derecha:</b> ORIÓN, la <b>Tienda de la felicidad</b> (con el contador de turnos extra que cuestan tus compras) y la <b>libreta</b> de Lucía (lo que sabe, lo que no sabe y sus aliados).</p>
    <p><b>Botones de arriba:</b> «Sonido» activa o silencia los efectos; «Voz» activa o silencia la voz de ORIÓN (audios grabados con IA que vienen con el juego).</p>
    <p><b>Duración:</b> 25-35 minutos. Funciona en computador o celular, sin instalar nada. No se guarda ningún dato personal: tu registro queda solo en tu navegador y puedes descargarlo al final.</p>
    <p><b>Si alguien conduce la experiencia (opcional):</b> abre el enlace en un portátil frente a la persona, activa la voz de ORIÓN (o, si tienen el robot Reachy Mini, que diga las líneas de ORIÓN), entrega el control y no explique la tienda ni el medidor: obsérvelos. Al final, pídale que cuente con sus palabras qué le pasó a Lucía.</p>`);
}
function showCredits() {
  openModal(`<h2>Créditos, fuentes y uso de IA</h2>
    <p><b>Grupo 10 · Cátedra de Sede Manuel Ancízar 2026-II · Más que humanos: IA, salud y posthumanismo · Universidad Nacional de Colombia.</b> Reto: «Actualizarse para conservar el empleo».</p>
    <h3 style="font-size:13px">Integrantes y aportes</h3><ul>${CREDITS.team.map(([n, c, a]) => `<li><b>${n}</b> (${c}): ${a}</li>`).join("")}</ul>
    <h3 style="font-size:13px">Ficción y hechos</h3><p>Son ficción: Nexa Servicios, Synaptek, Sinapsis, Ecuánime 5.0, ORIÓN, el Programa Continuidad, todos los personajes (incluido el heredero del feed), el año 2040 y las cifras internas del caso. Son reales y verificables: las normas, autores y datos citados en las lentes.</p>
    <h3 style="font-size:13px">Uso de inteligencia artificial</h3>
    <ul>
      <li><b>Herramientas:</b> Claude (Anthropic), mediante Claude Code. Una primera versión del prototipo (Hito 3) se generó con Codex (OpenAI).</li>
      <li><b>Para qué:</b> programar la página (HTML, CSS, JavaScript y Three.js), diseñar el personaje ORIÓN y las animaciones, redactar borradores de diálogos y textos a partir del diseño del Hito 2, buscar autores que sustenten las ideas del grupo y verificar las fuentes.</li>
      <li><b>Qué verificamos:</b> que cada referencia exista y diga lo que le atribuimos; que el juego se pueda jugar de principio a fin en navegador de computador y de celular; que las ramas de la decisión respondan a lo averiguado; que la página no envíe datos a ningún servidor.</li>
      <li><b>Qué decidió el grupo:</b> el caso, la protagonista, la pregunta, el formato de juego de decisiones con azar, el medidor de identidad, la tienda de la felicidad con indicador de turnos, los cinco finales sin respuesta correcta y el cierre «trabajar → vivir».</li>
    </ul>
    <h3 style="font-size:13px">Fuentes</h3><ul style="font-size:11px">${CREDITS.sources.map(s => `<li>${s}</li>`).join("")}</ul>
    <p style="font-size:11px">Librería: three.js (licencia MIT). Sonidos generados en el navegador con Web Audio. Voz: síntesis de voz del navegador.</p>`);
}

/* ---------------- Botones globales ---------------- */
$("#help-btn").addEventListener("click", () => { unlockAudio(); showHelp(); });
$("#credits-btn").addEventListener("click", showCredits);
$("#sound-btn").addEventListener("click", () => { unlockAudio(); sound.on = !sound.on; $("#sound-btn").classList.toggle("off", !sound.on); if (sound.on) sfx.click(); else orion.stop(); });
$("#voice-btn").addEventListener("click", () => { unlockAudio(); orion.voice = !orion.voice; $("#voice-btn").classList.toggle("off", !orion.voice); toast(orion.voice ? "ORIÓN hablará en voz alta" : "Voz de ORIÓN desactivada"); });
document.addEventListener("pointerdown", unlockAudio, { once: true });
if ("speechSynthesis" in window) speechSynthesis.getVoices();

renderStatus();
// Vista directa de un final (para revisar o grabar): index.html?final=ascend|resist|negotiate|disconnect|collective
const demo = new URLSearchParams(location.search).get("final");
if (demo && ENDINGS[demo]) {
  state.ending = demo; state.scaleStart = 3; state.outcome = "(vista directa del final)";
  if (demo === "ascend") ["empatia", "indignacion", "tristeza", "humor", "gustos"].forEach(p => state.plates.add(p));
  if (demo === "negotiate") state.plates.add("indignacion");
  setTimeout(() => { renderStatus(); stepEnding(); }, 600);
} else stepSplash();
