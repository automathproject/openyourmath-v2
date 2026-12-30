<!-- src/lib/components/maths/QuestionInteractive.svelte
     Une question à réponse saisie : énoncé, champs, verdict. Les réponses
     attendues restent sur le serveur ; `envoyer` lui transmet la saisie. -->
<script>
  import { createEventDispatcher, tick } from 'svelte';
  import MathRenderer from '../MathRenderer.svelte';
  import ChampMaths from './ChampMaths.svelte';

  /** Question publique (voir questionPublique dans $lib/maths/question.js). */
  export let question;
  /** (reponses, corrige) => Promise du verdict, ou du corrigé. */
  export let envoyer;
  /** Essais manqués avant de pouvoir lire le corrigé. */
  export let essaisAvantCorrige = 2;

  const dispatch = createEventDispatcher();
  const TITRES = { juste: 'Juste', faux: 'Ce n’est pas la bonne réponse', forme: 'Presque', illisible: 'À compléter' };

  let etapes = [nouvelle(question.premiere)];
  let enCours = false;
  let erreur = '';
  let racine;

  function nouvelle(etape) {
    return { ...etape, valeurs: Object.fromEntries(etape.champs.map((c) => [c.id, ''])), verdict: null, essais: 0, solution: '', reussie: false };
  }

  $: courante = etapes.length - 1;
  const precedents = () => etapes.map((e) => ({ ...e.valeurs }));
  const messages = (etape) =>
    [etape.verdict.message, ...etape.champs.map((c) => etape.verdict.champs[c.id]?.message)].filter(Boolean);

  async function appeler(corrige) {
    if (enCours) return null;
    enCours = true;
    erreur = '';
    try {
      return await envoyer(precedents(), corrige);
    } catch (err) {
      erreur = err.message || 'La vérification n’a pas abouti. Réessayez.';
      return null;
    } finally {
      enCours = false;
    }
  }

  async function valider() {
    const k = courante;
    if (etapes[k].reussie || etapes[k].solution) return;
    const verdict = await appeler(false);
    if (!verdict) return;
    const juste = verdict.statut === 'juste';
    etapes[k] = {
      ...etapes[k],
      verdict,
      reussie: juste,
      solution: juste ? verdict.solution : '',
      // Une saisie illisible ou une forme à reprendre ne compte pas comme un essai manqué.
      essais: etapes[k].essais + (verdict.statut === 'faux' ? 1 : 0),
    };
    if (!juste) return;
    if (verdict.suivante) {
      etapes = [...etapes, nouvelle(verdict.suivante)];
      await tick();
      racine.querySelector('.etape:last-of-type')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } else dispatch('reussie', { id: question.id });
  }

  async function voirCorrige() {
    const k = courante;
    const recu = await appeler(true);
    if (recu) etapes[k] = { ...etapes[k], solution: recu.solution, verdict: null };
  }

  function recommencer() {
    etapes = [nouvelle(question.premiere)];
    cle++;
  }
  // Change à chaque nouvelle partie, pour recréer les champs.
  let cle = 0;
</script>

<article class="question" id={question.id} bind:this={racine} aria-labelledby={`titre-${question.id}`}>
  <header>
    <h3 id={`titre-${question.id}`}>{question.titre}</h3>
    <span class="format">{question.format}</span>
  </header>

  {#key cle}
    {#each etapes as etape, k (k)}
      <section class="etape">
        {#if question.etapes > 1}<p class="rang">Étape {k + 1} sur {question.etapes}</p>{/if}
        <div class="enonce"><MathRenderer content={etape.enonce} /></div>

        <form on:submit|preventDefault={valider}>
          {#each etape.champs as champ (champ.id)}
            {@const avis = etape.verdict?.champs[champ.id]?.statut}
            <div class="ligne" data-avis={etape.champs.length > 1 ? avis : undefined}>
              {#if champ.avant}<span class="avant"><MathRenderer inline content={champ.avant} /></span>{/if}
              <ChampMaths
                bind:valeur={etape.valeurs[champ.id]}
                saisie={champ.saisie}
                libelle={champ.libelle}
                verrouille={etape.reussie || Boolean(etape.solution)}
                surValidation={valider}
              />
              {#if champ.apres}<MathRenderer inline content={champ.apres} />{/if}
              {#if etape.champs.length > 1 && avis}
                <span class="avis">{avis === 'juste' ? '✓ juste' : avis === 'faux' ? '✗ à revoir' : '… à compléter'}</span>
              {/if}
            </div>
          {/each}
          {#if !etape.reussie && !etape.solution}
            <div class="actions">
              <button type="submit" class="btn btn-primary btn-sm" disabled={enCours}>Vérifier</button>
              {#if etape.essais >= essaisAvantCorrige}
                <button type="button" class="lien" on:click={voirCorrige} disabled={enCours}>Voir la réponse</button>
              {/if}
            </div>
          {/if}
        </form>

        <div role="status">
          {#if etape.verdict}
            <div class="verdict" data-statut={etape.verdict.statut}>
              <strong>{TITRES[etape.verdict.statut]}</strong>
              {#each messages(etape) as message, i (i)}<div><MathRenderer inline content={message} /></div>{/each}
            </div>
          {/if}
          {#if erreur && k === courante}<p class="verdict" data-statut="illisible">{erreur}</p>{/if}
        </div>
        {#if etape.solution}
          <div class="corrige"><MathRenderer content={etape.solution} /></div>
        {/if}
      </section>
    {/each}
  {/key}

  <footer>
    <span>
      D’après <a href={`/exercise/${question.source.uuid}`}>l’exercice {question.source.uuid}</a>{question.source.auteur ? ` (${question.source.auteur})` : ''}{#each question.source.autres ?? [] as uuid (uuid)}{' et '}<a href={`/exercise/${uuid}`}>{uuid}</a>{/each}
    </span>
    {#if etapes[courante].solution}<button type="button" class="lien" on:click={recommencer}>Recommencer</button>{/if}
  </footer>
</article>

<style>
  .question {
    scroll-margin-top: 5rem;
    padding: 1.1rem 1.25rem;
    border: 1px solid #e5e7eb;
    border-radius: 0.75rem;
    background: #fff;
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.25rem 1rem;
  }

  h3 {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 700;
    color: #111827;
  }

  .format,
  .rang {
    font-size: 0.85rem;
    color: #4b5563;
  }

  .rang {
    margin: 0;
    font-weight: 600;
  }

  .etape {
    margin-top: 0.75rem;
  }

  .etape + .etape {
    padding-top: 0.9rem;
    border-top: 1px solid #e5e7eb;
  }

  .enonce {
    line-height: 1.7;
    color: #1f2937;
    overflow-x: auto;
    overflow-y: hidden;
  }

  .ligne {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.65rem;
    margin-top: 0.75rem;
  }

  .avis {
    font-size: 0.875rem;
    font-weight: 600;
    color: #92400e;
  }

  .ligne[data-avis='juste'] .avis {
    color: #15803d;
  }

  .ligne[data-avis='faux'] .avis {
    color: #b91c1c;
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-top: 0.85rem;
  }

  .lien {
    padding: 0.35rem 0;
    border: 0;
    background: none;
    color: var(--color-brand-700);
    text-decoration: underline;
    cursor: pointer;
  }

  .verdict {
    margin: 0.85rem 0 0;
    padding: 0.6rem 0.85rem;
    border-radius: 0.5rem;
    background: #fef3c7;
    color: #78350f;
    line-height: 1.6;
  }

  .verdict[data-statut='juste'] {
    background: #dcfce7;
    color: #14532d;
  }

  .verdict[data-statut='faux'] {
    background: #fee2e2;
    color: #7f1d1d;
  }

  .corrige {
    margin-top: 0.6rem;
    padding: 0.6rem 0.85rem;
    border-radius: 0.5rem;
    background: #f3f4f6;
    line-height: 1.7;
    overflow-x: auto;
    overflow-y: hidden;
  }

  footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.25rem 1rem;
    margin-top: 0.9rem;
    font-size: 0.85rem;
    color: #4b5563;
  }

  footer a {
    color: var(--color-brand-700);
    text-decoration: underline;
  }
</style>
