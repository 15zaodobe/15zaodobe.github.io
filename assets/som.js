// Música do convite. O celular só libera som depois do primeiro toque, por isso começa no "Abrir convite".
(function () {
  const botao = document.getElementById("som"), musica = document.getElementById("musica"), CHAVE = "be15-mudo";
  let mudo = false, liberado = false;
  try { mudo = localStorage.getItem(CHAVE) === "1"; } catch (_) {}

  // Toca em repetição e para quando a pessoa sai da tela ou desliga o som.
  function tocar() {
    if (mudo || !liberado || document.hidden) return musica.pause();
    musica.volume = .6;
    const p = musica.play(); if (p) p.catch(() => {}); // sem internet ou bloqueada: o convite segue sem música
  }
  function pintar() {
    botao.setAttribute("aria-pressed", !mudo);
    botao.setAttribute("aria-label", mudo ? "Ligar a música" : "Desligar a música");
  }
  botao.onclick = () => {
    mudo = !mudo; pintar(); tocar();
    try { localStorage.setItem(CHAVE, mudo ? "1" : "0"); } catch (_) {}
  };
  addEventListener("pagehide", () => musica.pause());
  document.addEventListener("visibilitychange", tocar);
  pintar();

  window.Som = { liberar() { botao.hidden = false; liberado = true; tocar(); } };
})();
