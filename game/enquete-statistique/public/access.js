// Adaptateur HTTP, interchangeable avec le mode démo local. L’adresse relative
// vise /enquete-statistique/api : chaque jeu du catalogue garde son API sous son préfixe.
export async function call(q) {
  const res = await fetch("api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(q),
    cache: "no-store",
    keepalive: ["collect", "saveDraft", "pause"].includes(q.action),
  });
  if (!res.headers.get("content-type")?.includes("json"))
    throw Error("Connexion au serveur interrompue.");
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "Séance indisponible.");
  return data;
}
export const offline = false;
