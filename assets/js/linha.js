// Linha de dados (v5): um traço que atravessa a página e se desenha com a rolagem.
// Em cada [data-motivo] ele desenha o trabalho do grupo: inicio (gráfico que sobe), grafico (vendido contra a meta),
// fluxo (passos ligados) e onda (áudio da transcrição). Cada desenho se faz enquanto o título do grupo está na tela.
// Entre os motivos, corre pela margem direita. Movimento reduzido e ?screenshot=1: a linha aparece inteira e parada.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const q = new URLSearchParams(location.search);
  const root = document.documentElement;
  const parado = q.has('screenshot') || q.has('reducedMotion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const el = (tag, attrs = {}, pai) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (pai) pai.append(e); return e; };
  const semente = n => () => ((n = (n * 1664525 + 1013904223) >>> 0) / 4294967296);

  const svg = el('svg', { class: 'linha-dados', 'aria-hidden': 'true', focusable: 'false' });
  document.body.prepend(svg);
  const defs = el('defs', {}, svg);
  const grad = el('linearGradient', { id: 'p5-area', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: 0, 'stop-color': '#d9b373', 'stop-opacity': .2 }, grad);
  el('stop', { offset: 1, 'stop-color': '#d9b373', 'stop-opacity': 0 }, grad);
  const extras = el('g', {}, svg);
  const traco = el('path', { class: 'traco' }, svg);
  const cabeca = el('circle', { class: 'cabeca', r: 4 }, svg);

  let L = 0, amostras = null, marcas = [], trechos = [], introDesenho = parado ? Infinity : 0, introIni = 0;

  function construir() {
    svg.setAttribute('height', 0);
    const W = root.clientWidth, H = root.scrollHeight;
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    extras.replaceChildren(); marcas = []; trechos = [];
    let camada = extras; const marcos = []; // {g, b, ini, fim}: posições no texto do caminho
    const pg = r => ({ left: r.left, right: r.right, top: r.top + scrollY, bottom: r.bottom + scrollY, width: r.width, height: r.height });
    const casca = document.querySelector('.abertura .casca').getBoundingClientRect();
    const gx = Math.min(W - 10, casca.right + (W - casca.right) / 2);
    const topoAlt = document.querySelector('.topo').getBoundingClientRect().height;
    const motivos = [...document.querySelectorAll('[data-motivo]')].filter(m => m.getBoundingClientRect().width > 0);
    let d = '';
    const pontosMarca = []; // {x,y,el,tipo}
    const M = (x, y) => { d += `M${x.toFixed(1)} ${y.toFixed(1)}`; };
    const Lt = (x, y) => { d += `L${x.toFixed(1)} ${y.toFixed(1)}`; };
    const C = (x1, y1, x2, y2, x, y) => { d += `C${x1.toFixed(1)} ${y1.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; };
    const no = (x, y, rotulo, acima) => {
      const c = el('circle', { class: 'no', cx: x, cy: y, r: 5.5 }, camada);
      pontosMarca.push({ x, y, el: c });
      if (rotulo) { const t = el('text', { class: 'rotulo', x, y: acima ? y - 16 : y + 26, 'text-anchor': 'middle' }, camada); t.textContent = rotulo; pontosMarca.push({ x, y, el: t }); }
    };
    let iniciou = false;
    const entrar = b => {
      if (!iniciou) { M(gx, topoAlt + scrollY * 0 + 8); iniciou = true; }
      Lt(gx, b.bottom); Lt(b.left, b.bottom); // eixo: entra pela base do motivo
    };
    for (const m of motivos) {
      const b = pg(m.getBoundingClientRect());
      const tipo = m.dataset.motivo;
      camada = el('g', { class: 'motivo-g' }, extras);
      const marco = { g: camada, b };
      const rnd = semente(b.top | 0);
      if (tipo === 'inicio') {
        // gráfico que sobe, com área por baixo
        if (!iniciou) { M(b.left, b.bottom); iniciou = true; } else entrar(b);
        marco.ini = d.length;
        const n = 10, pts = [];
        for (let i = 0; i <= n; i++) { const t = i / n; pts.push([b.left + t * b.width, b.bottom - (Math.pow(t, 1.35) * .9 + (i % 2 ? .06 : -.02) * (i < n ? 1 : 0) + rnd() * .04) * b.height]); }
        pts[n][1] = b.top;
        pts.forEach(([x, y], i) => { Lt(x, y); if (i === 3 || i === 7) no(x, y); });
        no(pts[n][0], pts[n][1]);
        const area = el('path', { class: 'area', fill: 'url(#p5-area)', d: `M${b.left} ${b.bottom}` + pts.map(([x, y]) => `L${x} ${y}`).join('') + `L${b.right} ${b.bottom}Z` }, camada);
        pontosMarca.push({ x: b.right, y: b.top, el: area });
        marco.fim = d.length; marcos.push(marco);
        Lt(gx, b.top);
        continue;
      }
      entrar(b);
      marco.ini = d.length;
      if (tipo === 'grafico') {
        for (let i = 1; i < 6; i++) el('line', { class: 'grade', x1: b.left + i * b.width / 6, x2: b.left + i * b.width / 6, y1: b.top, y2: b.bottom }, camada);
        const ym = b.top + b.height * .32;
        el('line', { class: 'meta', x1: b.left, x2: b.right, y1: ym, y2: ym }, camada);
        const tm = el('text', { class: 'rotulo', x: b.left, y: ym - 12 }, camada); tm.textContent = 'meta';
        const n = 16, pts = [];
        for (let i = 0; i <= n; i++) { const t = i / n; pts.push([b.left + t * b.width, b.bottom - (t * .82 + (rnd() - .5) * .07 * (i > 0 && i < n)) * b.height]); }
        pts.forEach(([x, y]) => Lt(x, y));
        const [ex, ey] = pts[n];
        const area = el('path', { class: 'area', fill: 'url(#p5-area)', d: `M${b.left} ${b.bottom}` + pts.map(([x, y]) => `L${x} ${y}`).join('') + `L${b.right} ${b.bottom}Z` }, camada);
        pontosMarca.push({ x: ex, y: ey, el: area });
        const c = el('circle', { class: 'no', cx: ex, cy: ey, r: 5.5 }, camada); pontosMarca.push({ x: ex, y: ey, el: c });
        const tv = el('text', { class: 'rotulo', x: ex - 10, y: ey - 14, 'text-anchor': 'end' }, camada); tv.textContent = 'vendido'; pontosMarca.push({ x: ex, y: ey, el: tv });
        marco.fim = d.length;
        Lt(gx, ey);
      } else if (tipo === 'fluxo') {
        const passos = (m.dataset.passos || '').split('|').filter(Boolean);
        const n = passos.length;
        let px = b.left, py = b.bottom;
        passos.forEach((p, i) => {
          const x = b.left + (i + .5) * b.width / n, y = b.top + b.height * (i % 2 ? .66 : .3);
          const mx = (px + x) / 2;
          C(mx, py, mx, y, x, y);
          no(x, y, p, i % 2 === 0);
          px = x; py = y;
        });
        C((px + b.right) / 2, py, (px + b.right) / 2, b.top + b.height / 2, b.right, b.top + b.height / 2);
        marco.fim = d.length;
        Lt(gx, b.top + b.height / 2);
      } else if (tipo === 'onda') {
        const meio = b.top + b.height / 2;
        Lt(b.left, meio);
        for (let x = 0; x <= b.width; x += 4) {
          const t = x / b.width;
          const env = (.18 + .82 * Math.abs(Math.sin(t * Math.PI * 2.3 + .4))) * (1 - Math.pow(Math.abs(t - .5) * 2, 6));
          Lt(b.left + x, meio + Math.sin(x * .19) * env * b.height * .42 * (.75 + rnd() * .25));
        }
        Lt(b.right, meio);
        marco.fim = d.length;
        Lt(gx, meio);
      }
      if (marco.fim) marcos.push(marco);
    }
    camada = extras;
    // o traço termina no e-mail do rodapé
    const email = document.querySelector('.rodape-email a');
    if (email && iniciou) {
      const e = pg(email.getBoundingClientRect());
      // ao lado do e-mail quando cabe; no celular, logo abaixo dele
      const cabe = e.right + 28 <= gx - 24;
      const ym = cabe ? e.top + e.height / 2 : e.bottom + 14, xf = cabe ? e.right + 28 : e.left;
      Lt(gx, ym); Lt(xf, ym);
      const c = el('circle', { class: 'no', cx: xf, cy: ym, r: 5.5 }, extras); pontosMarca.push({ x: xf, y: ym, el: c });
    }
    traco.setAttribute('d', d);
    L = traco.getTotalLength();
    // cada desenho de grupo: o trecho do caminho e a janela de rolagem em que ele se faz
    // (começa quando a base do desenho chega a 72% da tela e termina 38% de tela depois;
    // o gráfico da abertura já nasce com 70% feito, e a rolagem completa o resto)
    const medida = el('path', {}, defs);
    const vh = innerHeight, janela = vh * .38;
    trechos = marcos.map(({ g, b, ini, fim }, i) => {
      medida.setAttribute('d', d.slice(0, ini)); const li = medida.getTotalLength();
      medida.setAttribute('d', d.slice(0, fim)); const lf = medida.getTotalLength();
      const s0 = i === 0 && motivos[0].dataset.motivo === 'inicio' ? -janela * .7 : b.bottom - vh * .72;
      return { g, ini: li, fim: lf, s0, s1: s0 + janela };
    });
    medida.remove();
    traco.style.strokeDasharray = `${L} ${L}`;
    // amostras para achar o comprimento por altura e o comprimento de cada marca
    // getPointAtLength custa ~0,3 ms por chamada neste traço: 1000 amostras bastam (uma a cada ~37 px)
    const N = Math.max(400, Math.min(1000, Math.round(L / 30)));
    amostras = new Float64Array(N + 1);
    const pts = [];
    let maxY = -Infinity;
    for (let i = 0; i <= N; i++) { const p = traco.getPointAtLength(i / N * L); pts.push(p); maxY = Math.max(maxY, p.y); amostras[i] = maxY; }
    marcas = pontosMarca.map(({ x, y, el: e }) => {
      let melhor = 0, dist = Infinity;
      for (let i = 0; i <= N; i++) { const dx = pts[i].x - x, dy = pts[i].y - y, dd = dx * dx + dy * dy; if (dd < dist) { dist = dd; melhor = i; } }
      return { el: e, len: melhor / N * L - 1 };
    });
    desenhar();
  }

  function lenAtY(Y) {
    if (!amostras) return 0;
    let lo = 0, hi = amostras.length - 1;
    if (amostras[hi] <= Y) return L;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (amostras[mid] < Y) lo = mid + 1; else hi = mid; }
    return lo / (amostras.length - 1) * L;
  }

  let frame = 0;
  function desenhar() {
    frame = 0;
    const vh = innerHeight;
    // no fim da página o alvo não alcança o e-mail do rodapé: ali o traço fecha inteiro
    const fim = scrollY >= root.scrollHeight - vh - 2;
    let feito = parado ? L : Math.min(fim ? L : lenAtY(scrollY + vh * .72), introDesenho);
    // dentro de um desenho de grupo, o traço avança com a rolagem em vez de aparecer de uma vez
    for (const t of trechos) {
      const p = parado ? 1 : clamp((scrollY - t.s0) / (t.s1 - t.s0));
      t.g.style.opacity = parado ? 1 : clamp(p * 1.6).toFixed(3);
      if (!parado && !fim && feito > t.ini && p < 1) feito = Math.min(feito, t.ini + p * (t.fim - t.ini));
    }
    traco.style.strokeDashoffset = (L - feito).toFixed(1);
    if (!parado && feito > 2 && feito < L - 2) { const p = traco.getPointAtLength(feito); cabeca.setAttribute('cx', p.x); cabeca.setAttribute('cy', p.y); cabeca.style.display = ''; }
    else cabeca.style.display = 'none';
    for (const k of marcas) k.el.classList.toggle('aceso', feito >= k.len);
  }
  const pedir = () => { if (!frame) frame = requestAnimationFrame(desenhar); };
  addEventListener('scroll', pedir, { passive: true });

  // reconstrói quando a página muda de tamanho (imagens carregando, janela)
  let refazer = 0;
  // espera a página assentar (várias imagens carregam juntas) antes de refazer o traço
  const agendar = () => { clearTimeout(refazer); refazer = setTimeout(construir, 180); };
  new ResizeObserver(agendar).observe(document.querySelector('main'));
  addEventListener('resize', agendar);
  document.fonts.ready.then(agendar);
  construir();

  // abertura: o traço nasce desenhando o primeiro trecho
  if (!parado) {
    introIni = performance.now();
    const passo = t => { const k = clamp((t - introIni) / 1600); introDesenho = k >= 1 ? Infinity : (1 - Math.pow(1 - k, 3)) * lenAtY(scrollY + innerHeight * .72); desenhar(); if (k < 1) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  }
})();
