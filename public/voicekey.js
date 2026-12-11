// Clave de audio para cada línea de ORIÓN (misma función en el navegador y en el generador).
export function speakable(text) {
  return text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}]/gu, "").replace(/\s+/g, " ").trim();
}
export function voiceKey(text) {
  const s = speakable(text);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}
