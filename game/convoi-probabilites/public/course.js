// La course d’un défi : un camion par équipe, ou par joueur pour les premiers et soi-même.
// Un camion avance avec les points, comme le classement : répondre vite et faux ne le
// fait pas avancer.
import { esc } from "./kit/forms.js";
import { camion, CHOIX, dessinCamion, grade, tete } from "./kit/personnage.js";

const MONTRES = 6;
const points = (n) => n.toLocaleString("fr-FR").replace("-", "−");

/** Les camions à montrer, du premier au dernier. */
export function coureurs({ teams, board, me }, maximum) {
  const part = (score) => Math.min(1, Math.max(0, score / (maximum || 1)));
  const equipes = teams.filter((t) => t.players);
  if (equipes.length)
    return equipes.map((t) => ({ id: t.name, nom: t.name, rang: teams.map((x) => x.name).sort().indexOf(t.name), moi: t.name === me.team, score: t.score, part: part(t.score) }));
  const rang = board.findIndex((p) => p.id === me.id);
  // Au-delà des premiers, le joueur prend la dernière voie.
  const choisis = rang < MONTRES ? board.slice(0, MONTRES) : [...board.slice(0, MONTRES - 1), board[rang]];
  return choisis.map((p) => ({ id: p.id, nom: p.name, avatar: p.avatar, moi: p.id === me.id, score: p.score, part: part(p.score) }));
}

// Le camion d’une équipe : une couleur et un emblème par équipe, sans portrait.
const cle = (liste, k) => liste.choix[k % liste.choix.length].cle;
const equipe = (k) => dessinCamion(cle(CHOIX.camion, k * 5 + 2), cle(CHOIX.embleme, k));

export function creerCourse() {
  const element = document.createElement("section");
  element.className = "course";
  element.innerHTML = "<h2>La course</h2><ol></ol><p class=\"conseil\"></p>";
  const liste = element.querySelector("ol"), voies = new Map();
  return {
    element,
    suivre({ challenge, maximum, status }) {
      if (!challenge) return;
      const camions = coureurs(challenge, maximum);
      element.hidden = !camions.length;
      const presents = new Set(camions.map((c) => c.id));
      for (const [id, li] of voies)
        if (!presents.has(id)) {
          li.remove();
          voies.delete(id);
        }
      camions.forEach((c, k) => {
        let li = voies.get(c.id);
        if (!li) {
          li = document.createElement("li");
          li.innerHTML = `<span class="tete"></span><span class="nom"></span><span class="voie"></span><b></b>`;
          voies.set(c.id, li);
        }
        // Redessiné seulement si le joueur change de personnage avant le départ.
        const allure = c.avatar ?? `equipe-${c.rang}`;
        if (li.dataset.allure !== allure) {
          li.dataset.allure = allure;
          li.querySelector(".tete").innerHTML = c.avatar ? tete(c.avatar) : "";
          li.querySelector(".nom").innerHTML = `${c.avatar ? `<abbr title="${grade(c.avatar).nom}">${grade(c.avatar).abrege}</abbr> ` : ""}${esc(c.nom)}`;
          li.querySelector(".voie").innerHTML = c.avatar ? camion(c.avatar) : equipe(c.rang);
        }
        li.classList.toggle("equipe", !c.avatar);
        li.classList.toggle("moi", c.moi);
        li.style.setProperty("--part", c.part.toFixed(4));
        const total = li.querySelector("b"), score = points(c.score);
        if (total.textContent !== score) total.textContent = score;
        // Déplacer une ligne coupe son mouvement : seulement si l’ordre change.
        if (liste.children[k] !== li) liste.insertBefore(li, liste.children[k] ?? null);
      });
      const autres = challenge.teams.some((t) => t.players) ? 0 : challenge.board.length - camions.length;
      element.querySelector("p").textContent = status === "waiting"
        ? "Les camions partiront au signal de l’organisateur."
        : `Chaque camion avance avec les points${challenge.teams.length ? " de son équipe, en moyenne" : " de son joueur"}. L’arrivée représente ${points(maximum)} points.${autres > 0 ? ` ${autres} ${autres > 1 ? "autres joueurs" : "autre joueur"} au classement.` : ""}`;
    },
  };
}
