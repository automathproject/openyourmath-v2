// Délégation des actions des vues, y compris après remplacement de leur HTML.
export function bindNavigation(root, { action, submit }) {
  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-act]");
    if (button) action(button.dataset.act);
  });
  root.addEventListener("submit", (event) => {
    event.preventDefault();
    submit(event.target);
  });
}

export function display(main, page, views, header, top) {
  main.className = page;
  main.innerHTML = (page === "home" ? "" : header()) + views[page]();
  if (top) window.scrollTo(0, 0);
}
