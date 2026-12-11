<!-- src/lib/components/landing/BrowsePath.svelte
     Un chemin dans l'arborescence (niveau → module → chapitre), tiré au sort
     côté serveur : chaque étape apparaît avec son nombre d'exercices, puis le
     chemin reste, chaque étape étant un lien vers Parcourir. L'animation dure
     environ deux secondes et ne se répète pas. -->
<script>
  import { onMount } from 'svelte';

  /** @type {Array<{ label: string, count: number, href: string }>} */
  export let path = [];
  /** Délai avant la première étape, en millisecondes. */
  export let delay = 900;
  /** Écart entre deux étapes, en millisecondes. */
  export let step = 450;

  const format = (n) => n.toLocaleString('fr-FR');
  let animate = false;
  let pending = true;

  onMount(() => {
    animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pending = false;
  });
</script>

{#if path.length}
  <nav class="browse-path" class:is-pending={pending} class:is-animated={animate} aria-label="Un exemple de parcours par classe">
    {#each path as crumb, index}
      {#if index > 0}
        <span class="sep" aria-hidden="true" style="--i: {index}; --delay: {delay}ms; --step: {step}ms">›</span>
      {/if}
      <a class="crumb" href={crumb.href} style="--i: {index}; --delay: {delay}ms; --step: {step}ms">
        <span class="crumb-label">{crumb.label}</span>
        <span class="crumb-count">{format(crumb.count)}</span>
      </a>
    {/each}
  </nav>
{/if}

<style>
  .browse-path {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.35rem 0.4rem;
    font-size: 0.875rem;
  }

  .crumb {
    display: inline-flex;
    align-items: baseline;
    gap: 0.35rem;
    padding: 0.2rem 0.6rem;
    border: 1px solid var(--color-brand-600);
    border-radius: 999px;
    background: #fff;
    color: var(--color-brand-700);
    font-weight: 500;
    text-decoration: none;
    white-space: nowrap;
  }

  .crumb:hover,
  .crumb:focus-visible {
    background: var(--color-brand-600);
    color: #fff;
  }

  .crumb-count {
    font-variant-numeric: tabular-nums;
    font-size: 0.78rem;
    opacity: 0.75;
  }

  .sep {
    color: var(--color-brand-600);
  }

  /* Avec JavaScript, rien n'apparaît avant que l'animation commence. */
  @media (scripting: enabled) {
    .is-pending .crumb,
    .is-pending .sep {
      visibility: hidden;
    }
  }

  .is-animated .crumb,
  .is-animated .sep {
    animation: crumb-in 320ms cubic-bezier(0.16, 1, 0.3, 1) both;
    animation-delay: calc(var(--delay) + var(--i) * var(--step));
  }

  @keyframes crumb-in {
    from {
      opacity: 0;
      transform: translateX(-6px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }

  @media (max-width: 640px) {
    .browse-path {
      font-size: 0.8rem;
    }
  }
</style>
