// ORIÓN: mascota plana de Nexa. Habla con texto que se escribe solo, tecleo y voz opcional.
import { sfx, sound } from "./audio.js";
import { voiceKey, speakable } from "./voicekey.js";

const MOUTHS = {
  smile: "M48 63 Q60 72 72 63",
  open: "M49 62 Q60 76 71 62 Q60 66 49 62 Z",
  smirk: "M48 66 Q63 67 72 60",
  flat: "M50 65 L70 65",
  o: "M56 65 Q60 59 64 65 Q60 71 56 65 Z"
};

export function botSVG() {
  return `
  <svg viewBox="0 0 120 124" role="img" aria-label="ORIÓN">
    <defs>
      <linearGradient id="og-head" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8ff0e6"/><stop offset="1" stop-color="#a48bff"/></linearGradient>
      <linearGradient id="og-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b78e8"/><stop offset="1" stop-color="#4f63b8"/></linearGradient>
      <radialGradient id="og-glow"><stop offset="0" stop-color="#75e5e2" stop-opacity=".9"/><stop offset="1" stop-color="#75e5e2" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse class="shadow" cx="60" cy="118" rx="26" ry="4" fill="#000" opacity=".45"/>
    <g class="body">
      <g class="ant"><line x1="60" y1="22" x2="60" y2="9" stroke="#8ff0e6" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="7" r="9" fill="url(#og-glow)"/><circle cx="60" cy="7" r="4" fill="#d9fffb"/></g>
      <rect class="arm-l" x="7" y="52" width="13" height="24" rx="6.5" fill="url(#og-body)"/>
      <rect class="arm-r" x="100" y="52" width="13" height="24" rx="6.5" fill="url(#og-body)"/>
      <rect x="40" y="84" width="40" height="22" rx="9" fill="url(#og-body)"/>
      <rect x="44" y="105" width="11" height="8" rx="4" fill="#4f63b8"/><rect x="65" y="105" width="11" height="8" rx="4" fill="#4f63b8"/>
      <circle class="chest" cx="60" cy="95" r="3.2" fill="#d9fffb"/>
      <rect x="16" y="20" width="88" height="66" rx="22" fill="url(#og-head)"/>
      <rect class="screen" x="25" y="30" width="70" height="46" rx="15" fill="#0b1222"/>
      <rect class="eye eye-l" x="40" y="42" width="10" height="15" rx="5" fill="#8ff0e6"/>
      <rect class="eye eye-r" x="70" y="42" width="10" height="15" rx="5" fill="#8ff0e6"/>
      <ellipse cx="35" cy="63" rx="4.5" ry="2.6" fill="#ff8fb3" opacity=".55"/><ellipse cx="85" cy="63" rx="4.5" ry="2.6" fill="#ff8fb3" opacity=".55"/>
      <path class="mouth" d="${MOUTHS.smile}" fill="none" stroke="#8ff0e6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="spark" transform-origin="102 20"><path d="M102 10 L105 18 L113 20 L105 22 L102 30 L99 22 L91 20 L99 18 Z" fill="#ffd28a"/></g>
    </g>
  </svg>`;
}

export function createOrion(host, textEl) {
  host.innerHTML = botSVG();
  const mouth = host.querySelector(".mouth");
  const eyes = host.querySelectorAll(".eye");
  let mood = "idle";
  let talkTimer = null;
  let typing = null;
  let voiceOn = true;

  function setMood(m) {
    mood = m;
    host.className = "bot " + m;
    mouth.setAttribute("d", m === "smug" ? MOUTHS.smirk : m === "alert" ? MOUTHS.o : m === "think" ? MOUTHS.flat : MOUTHS.smile);
    eyes.forEach(e => {
      e.setAttribute("y", m === "happy" ? 47 : 42);
      e.setAttribute("height", m === "happy" ? 6 : 15);
      e.setAttribute("x", e.classList.contains("eye-l") ? (m === "think" ? 36 : 40) : (m === "think" ? 66 : 70));
    });
    if (m === "happy") { host.classList.remove("happy"); void host.offsetWidth; host.classList.add("happy"); }
  }
  function startTalk() {
    host.classList.add("talk");
    let open = false;
    clearInterval(talkTimer);
    talkTimer = setInterval(() => {
      open = !open;
      mouth.setAttribute("d", open ? MOUTHS.open : (mood === "smug" ? MOUTHS.smirk : MOUTHS.smile));
    }, 120);
  }
  function stopTalk() {
    clearInterval(talkTimer); host.classList.remove("talk");
    setMood(mood);
  }
  // Voz: audios pregenerados (voice/<clave>.mp3). No se llama a ningún servicio mientras se juega.
  let manifest = new Set();
  fetch("voice/manifest.json").then(r => r.ok ? r.json() : []).then(k => { manifest = new Set(k); }).catch(() => {});
  let audio = null, raf = 0;
  function stopAudio() {
    cancelAnimationFrame(raf);
    if (audio) { audio.onended = audio.onerror = audio.onplaying = null; audio.pause(); audio.src = ""; audio = null; }
    sound.voiceActive = false;
  }

  let pending = null, current = "";
  function finishNow() {
    if (pending) { const p = pending; pending = null; p(); }
  }
  function show(text, n) {
    textEl.innerHTML = n >= text.length ? escapeHtml(text) : escapeHtml(text.slice(0, n)) + '<span class="cur"></span>';
  }
  // Escritura con tecleo (solo cuando no hay voz).
  function typeWithClicks(text, speed, onEnd) {
    let i = 0;
    show(text, 0);
    typing = setInterval(() => {
      i += 1;
      if (i % 2 === 0 && text[i] && text[i] !== " ") sfx.key();
      show(text, i);
      if (i >= text.length) { clearInterval(typing); onEnd(); }
    }, speed);
  }
  // Escritura guiada por el audio: el texto avanza al mismo ritmo que la voz y termina cuando ella termina.
  function typeWithVoice(text, a, onEnd) {
    const tail = 0.45; // eco final del filtro
    const step = () => {
      if (audio !== a) return;
      const dur = Math.max(0.5, (a.duration || 1) - tail);
      show(text, Math.ceil(text.length * Math.min(1, a.currentTime / dur)));
      if (!a.ended) raf = requestAnimationFrame(step);
    };
    a.onplaying = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(step); };
    a.onended = () => { show(text, text.length); stopAudio(); onEnd(); };
  }
  function say(text, m = "idle", opts = {}) {
    // Si llega una línea nueva, la anterior se corta de inmediato (voz y texto).
    clearInterval(typing); stopAudio(); finishNow();
    current = text;
    return new Promise(resolve => {
      pending = resolve;
      const end = () => { if (pending === resolve) { pending = null; stopTalk(); resolve(); } };
      setMood(m);
      if (opts.wave) { host.classList.add("wave"); setTimeout(() => host.classList.remove("wave"), 1600); }
      startTalk();
      const key = voiceKey(text);
      const fallback = () => { if (pending === resolve) { stopAudio(); typeWithClicks(text, opts.fast ? 9 : 24, end); } };
      if (voiceOn && sound.on && manifest.has(key)) {
        const a = new Audio(`voice/${key}.mp3`);
        audio = a;
        sound.voiceActive = true;
        show(text, 0);
        typeWithVoice(text, a, end);
        a.onerror = fallback;
        a.play().catch(fallback);
      } else {
        if (voiceOn && !manifest.has(key)) console.warn("ORIÓN sin audio para:", text);
        typeWithClicks(text, opts.fast ? 9 : 24, end);
      }
    });
  }
  function stop() {
    clearInterval(typing); stopAudio(); stopTalk(); finishNow();
    if (current) textEl.innerHTML = escapeHtml(current);
  }

  setMood("idle");
  return {
    say, setMood, stop,
    get voice() { return voiceOn; },
    set voice(v) { voiceOn = v; if (!v) stop(); }
  };
}

function escapeHtml(s) { return s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])); }
