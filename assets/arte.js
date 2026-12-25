// Muro neon no fundo: tinta espirrada e pichação. Tudo desenhado aqui, sem imagem.
// Nada pisca rápido, para ser seguro para quem é sensível a flashes.
(function () {
  const cv = document.getElementById("arte"), ctx = cv.getContext("2d");
  const CORES = ["#5dff1f", "#19c8ff", "#ffc81e", "#ff3fd0"];
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const D = Math.min(devicePixelRatio || 1, 2), R = Math.random, TAU = Math.PI * 2;
  let W = 0, H = 0, pecas = [], rodando = false, antes = 0, proxima = 0, vez = 0, corVez = 0;

  // Lugares nas bordas, para não brigar com o texto do meio.
  const LUGARES = [[.2, .12], [.82, .13], [.16, .9], [.84, .87], [.5, .955], [.06, .52], [.94, .5], [.5, .05]];
  const ROTEIRO = ["tinta", "picho"];
  const cor = () => CORES[corVez++ % CORES.length];
  const folha = t => { const c = document.createElement("canvas"); c.width = c.height = Math.ceil(t * D); const x = c.getContext("2d"); x.scale(D, D); x.translate(t / 2, t / 2); x.lineCap = x.lineJoin = "round"; return [c, x]; };

  /* ---------- Tinta espirrada ---------- */
  function tinta(x, y, raio, vida = 9000) {
    const c = cor(), t = raio * 5, [img, g] = folha(t);
    g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 16 * D;
    // miolo com pontas irregulares
    const n = 15, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU + (R() - .5) * .25, r = raio * (i % 2 ? .62 + R() * .18 : .9 + R() * .55); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    g.beginPath();
    pts.forEach((p, i) => { const q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? g.quadraticCurveTo(p[0], p[1], m[0], m[1]) : g.moveTo(m[0], m[1]); });
    const q = pts[1], p0 = pts[0]; g.quadraticCurveTo(p0[0], p0[1], (p0[0] + q[0]) / 2, (p0[1] + q[1]) / 2); g.fill();
    // gotas que voaram
    for (let i = 0; i < 26; i++) {
      const a = R() * TAU, d = raio * (1.1 + R() * 1.15), s = raio * (.03 + R() * R() * .16);
      g.save(); g.rotate(a); g.beginPath(); g.ellipse(d, 0, s * (1 + R() * 1.6), s, 0, 0, TAU); g.fill(); g.restore();
    }
    // brilho molhado
    g.shadowBlur = 0; g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = raio * .07;
    g.beginPath(); g.arc(0, 0, raio * .5, Math.PI * 1.08, Math.PI * 1.45); g.stroke();
    const pingos = Array.from({ length: 3 }, (_, i) => ({ x: (i - 1) * raio * .42 + (R() - .5) * raio * .2, l: raio * (1.1 + R() * 1.5), w: raio * (.09 + R() * .08) }));
    entrar({ tipo: "tinta", img, t, x, y, c, raio, pingos, vida, alfa: 1 });
  }

  /* ---------- Pichação: o traço vai sendo feito com spray ---------- */
  const TRACOS = {
    be: [[[-.9, -.6], [-.9, .6]], [[-.9, -.6], [-.4, -.55], [-.35, -.15], [-.85, 0], [-.25, .1], [-.3, .55], [-.95, .6]], [[.85, -.65], [.15, -.55], [.1, 0], [.65, -.05]], [[.1, 0], [.1, .6], [.95, .5]], [[-1, .95], [0, .82], [1.05, .9]]],
    quinze: [[[-.85, -.35], [-.5, -.7], [-.5, .6]], [[.75, -.7], [.05, -.62], [0, -.08], [.55, -.12], [.8, .25], [.5, .6], [-.05, .55]], [[-1, .92], [1, .84]]],
    estrela: [[[-.6, .8], [0, -.9], [.6, .8], [-.85, -.2], [.85, -.2], [-.6, .8]]],
    coroa: [[[-.8, .6], [-1, -.5], [-.4, .1], [0, -.8], [.4, .1], [1, -.5], [.8, .6], [-.8, .6]], [[-.8, .88], [.8, .86]]],
    seta: [[[-1, .5], [-.5, -.3], [-.1, .4], [.3, -.4], [.9, -.4]], [[.55, -.8], [1, -.4], [.6, .05]]],
    xis: [[[-.7, -.7], [.7, .7]], [[.7, -.7], [-.7, .7]]]
  };
  let tracoVez = Math.floor(R() * 6);
  function picho(x, y, tam, vida = 11000) {
    const nomes = Object.keys(TRACOS), t = tam * 2.2, [img, g] = folha(t), c = cor(), s = tam / 2;
    g.rotate((R() - .5) * .35); g.fillStyle = g.strokeStyle = c;
    const pontos = [];
    for (const l of TRACOS[nomes[tracoVez++ % nomes.length]]) for (let i = 1; i < l.length; i++) {
      const [ax, ay] = l[i - 1], [bx, by] = l[i], k = Math.ceil(Math.hypot(bx - ax, by - ay) * s / 2.5);
      for (let j = 0; j <= k; j++) pontos.push([(ax + (bx - ax) * j / k) * s, (ay + (by - ay) * j / k) * s]);
    }
    const spray = ([px, py]) => {
      const w = s * .085;
      g.globalAlpha = .1; g.beginPath(); g.arc(px, py, w * 2.1, 0, TAU); g.fill();
      g.globalAlpha = .75; g.beginPath(); g.arc(px, py, w, 0, TAU); g.fill();
      g.globalAlpha = .55; for (let i = 0; i < 3; i++) { const a = R() * TAU, d = w * (1 + R() * 2.4); g.fillRect(px + Math.cos(a) * d, py + Math.sin(a) * d, 1.3, 1.3); }
    };
    entrar({ tipo: "picho", img, t, x, y, vida, alfa: .85, pontos, spray, feito: 0 });
  }

  /* ---------- Animação ---------- */
  function entrar(p) {
    p.idade = 0; pecas.push(p);
    const demais = pecas.filter(q => q.idade < q.vida - 900);
    if (demais.length > 10) demais[0].idade = demais[0].vida - 900; // a mais antiga sai de mansinho
    ligar();
  }
  // A peça inteira (com os escorridos) precisa ficar fora da área do nome.
  function pisaNoNome(x, y) {
    const r = document.getElementById("protegido").getBoundingClientRect(), m = Math.min(W, 620), lado = m * .17, folga = 24;
    return x + lado > r.left - folga && x - lado < r.right + folga && y + m * .3 > r.top - folga && y - lado < r.bottom + folga;
  }
  // Na capa, as faixas livres acima do nome do convidado e abaixo do botão. O tamanho se ajusta à faixa.
  function faixas() {
    const nome = document.getElementById("protegido").getBoundingClientRect(), b = document.getElementById("abrir").getBoundingClientRect();
    const aviso = document.getElementById("teste").getBoundingClientRect().bottom, m = Math.min(W, 620), l = [];
    const encher = (de, ate) => {
      const h = ate - de, linhas = Math.max(1, Math.round(h / (m * .36)));
      if (h < 56) return;
      for (let n = 0; n < linhas; n++) for (const a of [.17, .5, .83]) l.push([a * W, de + h * (n + .5) / linhas, h / linhas]);
    };
    encher(aviso, nome.top - 34); encher(b.bottom + 24, H);
    if (nome.left > m * .3) for (const a of [nome.left / 2, W - nome.left / 2]) l.push([a, H * .35, m * .36], [a, H * .68, m * .36]);
    return l;
  }
  function livre() {
    const deitado = W > H; // tela larga: só nas laterais
    const todos = document.body.classList.contains("aberto")
      ? LUGARES.filter(([a, b]) => !(deitado && a === .5) && !pisaNoNome(a * W, b * H)).map(([a, b]) => [a * W, b * H, 999]) : faixas();
    const l = todos.filter(([x, y]) => !pecas.some(p => p.idade < p.vida - 900 && Math.hypot(p.x - x, p.y - y) < Math.min(W, H) * .22));
    return l.length ? l[Math.floor(R() * l.length)] : null;
  }
  function nova() {
    const lugar = livre(); if (!lugar) return;
    const m = Math.min(W, 620), [x, y, h] = lugar;
    if (ROTEIRO[vez++ % ROTEIRO.length] === "tinta") { const r = Math.min(m * (.065 + R() * .03), h * .2); tinta(x, y - Math.min(r * .8, h * .12), r); }
    else picho(x, y, Math.min(m * .27, h * .72));
  }
  function desenhar() {
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H);
    for (const p of pecas) {
      const some = Math.min(1, Math.max(0, (p.vida - p.idade) / 900));
      let escala = 1, a = p.alfa * some;
      if (p.tipo === "tinta") { const k = Math.min(1, p.idade / 170); escala = .25 + .75 * (1 - Math.pow(1 - k, 3)); }
      if (p.tipo === "picho") { const ate = Math.min(p.pontos.length, Math.floor(p.idade / 1100 * p.pontos.length)); while (p.feito < ate) p.spray(p.pontos[p.feito++]); }
      ctx.globalAlpha = a;
      if (p.pingos) {
        ctx.strokeStyle = p.c; ctx.lineCap = "round";
        const k = 1 - Math.pow(1 - Math.min(1, Math.max(0, p.idade - 250) / 3800), 2);
        for (const g of p.pingos) { ctx.lineWidth = g.w; ctx.beginPath(); ctx.moveTo(p.x + g.x, p.y + p.raio * .3); ctx.lineTo(p.x + g.x, p.y + p.raio * .5 + g.l * k); ctx.stroke(); }
      }
      const t = p.t * escala; ctx.drawImage(p.img, p.x - t / 2, p.y - t / 2, t, t);
    }
    ctx.globalAlpha = 1;
  }
  function quadro(agora) {
    if (document.hidden) { rodando = false; return; }
    const dt = Math.min(50, agora - antes); antes = agora;
    proxima -= dt;
    if (proxima <= 0) { nova(); proxima = pecas.length < 6 ? 320 : 1500 + R() * 900; }
    pecas.forEach(p => p.idade += dt);
    pecas = pecas.filter(p => p.idade < p.vida);
    desenhar(); requestAnimationFrame(quadro);
  }
  function ligar() { if (rodando || calmo) return; rodando = true; antes = performance.now(); requestAnimationFrame(quadro); }

  function medir() {
    const w = innerWidth, h = cv.clientHeight || innerHeight;
    if (w === W && h === H) return;
    pecas.forEach(p => { if (W) { p.x *= w / W; p.y *= h / H; } });
    W = w; H = h; cv.width = W * D; cv.height = H * D;
    if (calmo) { pecas = []; for (let i = 0; i < 7; i++) nova(); pecas.forEach(p => p.idade = 5000); desenhar(); }
  }
  addEventListener("resize", medir);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) ligar(); });
  medir(); ligar();

  // Toque no fundo: espirra tinta no dedo.
  let ultimo = 0;
  addEventListener("click", e => {
    if (calmo || e.target.closest("a,button,input,label,form,.protegido") || performance.now() - ultimo < 250) return;
    ultimo = performance.now();
    tinta(e.clientX, e.clientY, Math.min(W, 620) * (.06 + R() * .03), 6000);
  });

  window.Arte = {
    festa(el) {
      if (calmo) return;
      const r = el.getBoundingClientRect(), m = Math.min(W, 620), nome = el.closest(".protegido");
      // Ao abrir, a tinta bate logo abaixo do nome, nunca em cima.
      const y = nome ? nome.offsetTop + nome.offsetHeight + m * .32 : Math.min(H * .8, Math.max(H * .15, r.top + r.height / 2));
      const esq = Math.max(m * .06, r.left), dir = Math.min(W - m * .06, r.right);
      tinta(esq, y - m * .1, m * .13, 7000);
      setTimeout(() => { tinta(dir, y + m * .12, m * .15, 7000); }, 230);
      proxima = 900;
    }
  };
})();
