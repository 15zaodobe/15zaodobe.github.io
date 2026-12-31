// Usado pelas quatro páginas: conversa com o Apps Script, código da festa e guarda-imagens.
(function () {
  const URL_API = ((window.FOTOS && window.FOTOS.API_URL) || "").trim(), TESTE = !URL_API;
  const guarda = {
    ler(k) { try { return localStorage.getItem("be15-fotos-" + k); } catch (_) { return null; } },
    por(k, v) { try { localStorage.setItem("be15-fotos-" + k, v); } catch (_) {} }
  };
  const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, "0")).join("");

  // O código da festa vem no QR, depois do #. Ele não fica escrito no site, que é público.
  const doLink = decodeURIComponent(location.hash.slice(1)).replace(/[^a-z0-9]/gi, "");
  if (doLink) guarda.por("codigo", doLink);
  const codigo = doLink || guarda.ler("codigo") || "";
  let aparelho = guarda.ler("aparelho");
  if (!aparelho) guarda.por("aparelho", aparelho = "a" + novoId());

  async function real(acao, dados, limite) {
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), limite);
    try {
      // text/plain evita a checagem CORS que o Apps Script não responde.
      const r = await fetch(URL_API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ acao, codigo, aparelho, ...dados }), signal: ctrl.signal });
      return await r.json();
    } catch (_) { return { ok: false, erro: "rede" }; } finally { clearTimeout(t); }
  }

  /* ---------- Modo teste: fotos de mentira, só neste aparelho ---------- */
  let banco = null;
  function desenho(i) {
    const c = document.createElement("canvas"), alto = i % 3 === 1; c.width = alto ? 720 : 1080; c.height = alto ? 1000 : 760;
    const x = c.getContext("2d"), cores = ["#19c8ff", "#5dff1f", "#ff3fd0", "#ffc81e"], W = c.width, H = c.height;
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#1a0b3d"); g.addColorStop(1, "#04202e"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let n = 0; n < 16; n++) { x.globalAlpha = .28; x.fillStyle = cores[(n + i) % 4]; x.beginPath(); x.arc((n * 197 + i * 83) % W, (n * 131 + i * 59) % (H * .6), 18 + (n * 29) % 60, 0, 7); x.fill(); }
    x.globalAlpha = 1;
    for (let n = 0; n < 4; n++) { const px = W * (.16 + n * .23), s = 62 + (n * 37 + i * 13) % 26, py = H - 250 - (n * 53 + i * 31) % 70; x.fillStyle = "#070a14"; x.strokeStyle = cores[(n + i) % 4]; x.lineWidth = 7; x.beginPath(); x.ellipse(px, H + 20, s * 1.7, H - py - s * .7, 0, Math.PI, 0); x.fill(); x.stroke(); x.beginPath(); x.arc(px, py, s, 0, 7); x.fill(); x.stroke(); }
    return c.toDataURL("image/jpeg", .8).split(",")[1];
  }
  function teste() {
    if (banco) return banco;
    try { banco = JSON.parse(guarda.ler("teste-1")); } catch (_) {}
    if (!banco) {
      const l = [["Ana Exemplo", ""], ["Tia Exemplo", "Be, parabéns! Que a vida te dê sempre muita festa."], ["Davi Exemplo", "Melhor festa do ano"], ["Clara Exemplo", ""], ["Vó Exemplo", "Meu neto lindo, a vó te ama demais. Deus te abençoe!", 1], ["Bruno Exemplo", ""], ["Elisa Exemplo", "15zão!"], ["Fotógrafo Exemplo", ""]];
      banco = { pausado: false, envios: true, itens: l.map(([nome, recado, so], i) => ({ id: "f" + i, quando: Date.now() - i * 240000, nome, recado, foto: !so, d: i, favorita: i === 1, status: i === 5 ? "denunciada" : "ok", telao: [0, 1, 2, 7].includes(i) })) };
    }
    return banco;
  }
  const imgTeste = o => o.b || desenho(o.d);
  async function falso(acao, d) {
    await new Promise(r => setTimeout(r, acao === "enviar" ? 900 : 250));
    const b = teste(), o = b.itens.find(x => x.id === d.id), sem = ({ b: _, d: __, ...x }) => ({ ...x });
    const salvar = () => { guarda.por("teste-1", JSON.stringify(b)); return { ok: true }; };
    switch (acao) {
      case "estado": return { ok: true, aberto: b.envios };
      case "enviar": if (!b.envios) return { ok: false, erro: "fechado" };
        b.itens.unshift({ id: "f" + novoId(), quando: Date.now(), nome: d.nome, recado: d.recado || "", foto: !!d.foto, b: d.mini, favorita: false, status: "ok", telao: false, minha: true }); return salvar();
      case "album": return { ok: true, itens: b.itens.filter(x => x.status === "ok").map(sem) };
      case "telao": return { ok: true, pausado: b.pausado, itens: b.itens.filter(x => x.status === "ok" && x.telao && x.foto).map(sem).reverse() };
      case "minis": return { ok: true, imagens: Object.fromEntries(b.itens.filter(x => d.ids.includes(x.id) && x.foto).map(x => [x.id, imgTeste(x)])) };
      case "foto": return o ? { ok: true, imagem: imgTeste(o) } : { ok: false, erro: "sumiu" };
      case "esconder": o.status = o.minha ? "oculta" : "denunciada"; return salvar();
      case "entrar": return d.senha === "teste" ? { ok: true, token: "teste" } : { ok: false, erro: "senha" };
      case "painel": return { ok: true, pausado: b.pausado, envios: b.envios, itens: b.itens.map(sem) };
      case "mudar": if (d.campo === "mostrar") o.status = d.valor ? "ok" : "oculta"; else o[d.campo] = !!d.valor; return salvar();
      case "chave": b[d.qual] = !!d.valor; return salvar();
    }
  }
  const chamar = (acao, dados = {}, limite = 45000) => (TESTE ? falso : real)(acao, dados, limite);

  /* ---------- Imagens: o que já baixou fica guardado e abre até sem internet ---------- */
  const abertas = new Map();
  const cofre = () => (TESTE || !window.caches ? Promise.resolve(null) : caches.open("be15-fotos").catch(() => null));
  const chave = (tipo, id) => new URL("_img/" + tipo + "-" + id, location.href.split("#")[0]).href;
  async function doCofre(tipo, id) {
    const k = tipo + id; if (abertas.has(k)) return abertas.get(k);
    const c = await cofre(), r = c && await c.match(chave(tipo, id)).catch(() => null);
    if (!r) return null;
    const u = URL.createObjectURL(await r.blob()); abertas.set(k, u); return u;
  }
  async function proCofre(tipo, id, b64) {
    const bin = atob(b64), v = new Uint8Array(bin.length); for (let i = 0; i < v.length; i++) v[i] = bin.charCodeAt(i);
    const blob = new Blob([v], { type: "image/jpeg" }), c = await cofre();
    if (c) c.put(chave(tipo, id), new Response(blob)).catch(() => {});
    const u = URL.createObjectURL(blob); abertas.set(tipo + id, u); return u;
  }
  async function foto(id, token) {
    const ja = await doCofre("foto", id); if (ja) return ja;
    const r = await chamar("foto", { id, token });
    return r.ok ? proCofre("foto", id, r.imagem) : null;
  }
  // Miniaturas: junta os pedidos e busca de 12 em 12, só do que está perto da tela.
  const fila = new Map(); let hora = 0, indo = 0, tokenMini = "";
  async function despachar() {
    if (!fila.size || indo >= 2) return;
    indo++;
    const lote = [...fila.keys()].slice(0, 12), donos = lote.map(id => fila.get(id)); lote.forEach(id => fila.delete(id));
    const r = await chamar("minis", { ids: lote, token: tokenMini });
    await Promise.all(lote.map(async (id, i) => { const b = r.ok && r.imagens[id]; donos[i](b ? await proCofre("mini", id, b) : null); }));
    indo--; despachar();
  }
  async function mini(id, token) {
    const ja = await doCofre("mini", id); if (ja) return ja;
    tokenMini = token || "";
    return new Promise(ok => { const antes = fila.get(id); fila.set(id, u => { ok(u); if (antes) antes(u); }); clearTimeout(hora); hora = setTimeout(() => { despachar(); despachar(); }, 60); });
  }
  const olho = new IntersectionObserver(l => l.forEach(async e => {
    if (!e.isIntersecting) return;
    olho.unobserve(e.target);
    const u = await mini(e.target.dataset.id, e.target.dataset.token);
    if (u) { e.target.src = u; e.target.classList.add("veio"); } else setTimeout(() => e.target.isConnected && olho.observe(e.target), 6000);
  }), { rootMargin: "500px" });
  function imagem(o, token) {
    const i = new Image(); i.dataset.id = o.id; if (token) i.dataset.token = token; i.alt = "Foto de " + o.nome; olho.observe(i); return i;
  }

  const faixa = document.getElementById("teste"); if (faixa) faixa.hidden = !TESTE;
  document.querySelectorAll("a[data-festa]").forEach(a => { if (codigo) a.href += "#" + codigo; });
  window.Festa = {
    teste: TESTE, codigo, temCodigo: TESTE || !!codigo, guarda, novoId, chamar, foto, imagem,
    // Cria elemento sem innerHTML: nome e recado de convidado nunca viram código na página.
    el(tag, classe, texto) { const e = document.createElement(tag); if (classe) e.className = classe; if (texto != null) e.textContent = texto; return e; }
  };
})();
