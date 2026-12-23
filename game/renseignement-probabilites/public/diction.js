// Le générateur de voix et le navigateur calculent cette clé de la même façon.
// La clé d’une réplique ne dit rien de son texte : la liste des voix est publique.
export function cle(qui, texte) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const c of `${qui}|${texte}`) {
    a = Math.imul(a ^ c.codePointAt(0), 2654435761);
    b = Math.imul(b ^ c.codePointAt(0), 1597334677);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
