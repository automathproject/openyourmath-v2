<!-- src/lib/components/maths/ChampMaths.svelte
     Champ de saisie d'une réponse mathématique (voir $lib/maths/champ.js).
     Sans JavaScript, ou si MathLive ne se charge pas, un champ de texte prend
     sa place : le moteur lit aussi « 4*racine(6)/3 » ou « ln(2) ». -->
<script>
  import { onDestroy, onMount } from 'svelte';
  import { creerChamp } from '$lib/maths/champ.js';

  /** LaTeX saisi. */
  export let valeur = '';
  /** Clavier et gabarit : { touches, lettres, lignes, colonnes, coordonnees }. */
  export let saisie = {};
  export let libelle = 'Votre réponse';
  export let verrouille = false;
  /** Appelé à la touche Entrée. */
  export let surValidation = undefined;

  let hote;
  let champ = null;
  let secours = false;
  let detruit = false;

  onMount(async () => {
    try {
      const { MathfieldElement } = await import('mathlive');
      if (detruit) return;
      champ = creerChamp(hote, {
        MathfieldElement,
        saisie,
        libelle,
        valeur,
        surSaisie: (latex) => (valeur = latex),
        surValidation: () => surValidation?.(),
      });
      valeur = champ.valeur;
    } catch {
      secours = true;
    }
  });
  onDestroy(() => {
    detruit = true;
    champ?.detruire();
  });

  $: champ?.verrouiller(verrouille);
</script>

{#if secours}
  <input
    class="champ-secours"
    type="text"
    autocomplete="off"
    autocapitalize="off"
    spellcheck="false"
    aria-label={libelle}
    readonly={verrouille}
    bind:value={valeur}
    on:keydown={(e) => e.key === 'Enter' && surValidation?.()}
  />
{:else}
  <div class="champ-maths" class:champ-maths--large={!saisie.lignes} bind:this={hote}></div>
{/if}

<style>
  .champ-maths {
    display: inline-block;
    min-width: 9rem;
    min-height: 2.9rem;
    max-width: 100%;
    vertical-align: middle;
  }

  .champ-maths--large {
    display: block;
    flex: 1 1 14rem;
  }

  .champ-maths :global(math-field) {
    display: block;
    box-sizing: border-box;
    width: 100%;
    min-height: 2.9rem;
    padding: 0.35rem 0.6rem;
    border: 1.5px solid #9ca3af;
    border-radius: 0.5rem;
    background: #fff;
    color: #111827;
    font-size: 1.2rem;
    --caret-color: var(--color-brand-700);
    --selection-background-color: var(--color-brand-100);
    --placeholder-color: #6b7280;
  }

  .champ-maths :global(math-field:focus-within) {
    outline: 2px solid var(--color-brand-600);
    outline-offset: 1px;
  }

  .champ-maths :global(math-field::part(menu-toggle)) {
    display: none;
  }

  .champ-secours {
    flex: 1 1 14rem;
    min-height: 2.9rem;
    padding: 0.35rem 0.75rem;
    border: 1.5px solid #9ca3af;
    border-radius: 0.5rem;
  }
</style>
