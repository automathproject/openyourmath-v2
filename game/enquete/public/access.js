// Adaptateur HTTP, interchangeable avec le mode démo local.
export async function call(q) {
  const res = await fetch("/api/game", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(q),
    cache: "no-store",
  });
  if (!res.headers.get("content-type")?.includes("json"))
    throw Error("Connexion au serveur interrompue.");
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "Séance indisponible.");
  return data;
}
export const offline = false;
