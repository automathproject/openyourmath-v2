export function notifications(t, dialog) {
  let tipTimer;
  function toast(msg) {
    t.hidden = false;
    t.textContent = msg;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => (t.hidden = true), 4200);
  }
  function error(msg) {
    if (dialog.open) dialog.querySelector(".error").textContent = msg;
    else toast(msg);
  }
  return { toast, error };
}
