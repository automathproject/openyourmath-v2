<!-- src/routes/prototype/questions/+page.svelte
     Démonstration du moteur de saisie : aucune page du site n'y renvoie. -->
<script>
  import QuestionInteractive from '$lib/components/maths/QuestionInteractive.svelte';

  export let data;

  let reussies = new Set();
  $: total = data.themes.reduce((n, t) => n + t.questions.length, 0);

  const envoyer = (question) => async (reponses, corrige) => {
    const reponse = await fetch('/api/prototype/reponse', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question, reponses, corrige }),
    }).catch(() => null);
    if (!reponse) throw new Error('Connexion perdue. Votre saisie est conservée : réessayez.');
    const corps = await reponse.json().catch(() => ({}));
    if (!reponse.ok) throw new Error(corps.error || 'La vérification n’a pas abouti. Réessayez.');
    return corps;
  };
</script>

<svelte:head>
  <title>Questions interactives (prototype) - OpenYourMath</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="page">
  <header>
    <h1>Questions interactives</h1>
    <p>
      Prototype : {total} questions tirées de la banque. Écrivez comme sur une copie, au clavier ou avec les touches à
      l’écran. Une écriture incomplète n’est jamais comptée fausse.
    </p>
    <p class="bilan" role="status">{reussies.size} réussie{reussies.size > 1 ? 's' : ''} sur {total}</p>
    <nav aria-label="Thèmes">
      {#each data.themes as theme, k (theme.nom)}<a href={`#theme-${k}`}>{theme.nom}</a>{/each}
    </nav>
  </header>

  {#each data.themes as theme, k (theme.nom)}
    <section id={`theme-${k}`} aria-labelledby={`nom-theme-${k}`}>
      <h2 id={`nom-theme-${k}`}>{theme.nom}</h2>
      {#each theme.questions as question (question.id)}
        <QuestionInteractive
          {question}
          envoyer={envoyer(question.id)}
          on:reussie={(e) => (reussies = new Set([...reussies, e.detail.id]))}
        />
      {/each}
    </section>
  {/each}
</div>

<style>
  .page {
    max-width: 48rem;
    margin: 0 auto;
    padding: 1.5rem 1rem 4rem;
  }

  h1 {
    margin: 0;
    font-size: 1.75rem;
    font-weight: 700;
    color: #111827;
  }

  header p {
    margin: 0.5rem 0 0;
    color: #374151;
    line-height: 1.6;
  }

  .bilan {
    font-weight: 600;
  }

  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1rem;
    margin-top: 0.75rem;
  }

  nav a {
    padding: 0.25rem 0;
    color: var(--color-brand-700);
    text-decoration: underline;
  }

  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    margin-top: 2rem;
    scroll-margin-top: 5rem;
  }

  h2 {
    margin: 0;
    font-size: 1.3rem;
    font-weight: 700;
    color: #111827;
  }
</style>
