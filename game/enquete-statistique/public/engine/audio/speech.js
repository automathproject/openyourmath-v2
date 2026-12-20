export function speak(text, locale = "fr-FR") {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  if (!text) return;
  const voice = speechSynthesis
    .getVoices()
    .find((v) => v.localService && v.lang.startsWith(locale.split("-")[0]));
  if (voice) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = locale;
    u.voice = voice;
    speechSynthesis.speak(u);
  }
}
