<!-- src/lib/components/landing/LandingCount.svelte
     Nombre d'exercices de l'accueil : rendu final côté serveur (sans JavaScript,
     c'est lui qu'on lit), puis compté de 0 au nombre réel en un peu plus d'une
     seconde au chargement. Rien ne bouge si le visiteur demande moins d'animations. -->
<script>
  import { onMount } from 'svelte';

  /** Nombre réel d'exercices. */
  export let total = 0;
  /** Durée du comptage, en millisecondes. */
  export let duration = 1100;

  const format = (n) => Math.round(n).toLocaleString('fr-FR');
  let shown = format(total);
  let pending = true;

  onMount(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !total) {
      pending = false;
      return;
    }
    let frame;
    let start;
    const tick = (now) => {
      start ??= now;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      shown = format(total * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    shown = format(0);
    pending = false;
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  });
</script>

<!-- Le nombre lu par les lecteurs d'écran reste le nombre final. -->
<span class="count" class:count-pending={pending} aria-hidden="true">{shown}</span><span class="sr-only">{format(total)}</span>

<style>
  .count {
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    color: var(--color-brand-700);
  }

  /* Avec JavaScript, le nombre final rendu par le serveur reste caché le temps
     que le comptage démarre : il ne s'affiche pas puis ne retombe pas à 0. */
  @media (scripting: enabled) {
    .count-pending {
      visibility: hidden;
    }
  }
</style>
